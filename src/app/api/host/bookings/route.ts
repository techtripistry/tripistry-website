import { NextResponse } from "next/server";
import { calculateLineCommission, getCommissionRateMap } from "@/lib/commissions";
import { ensureHostSchema } from "@/lib/host-db";
import { requireHostSession } from "@/lib/host-auth";
import type { CartItem } from "@/types";

export async function GET() {
  const session = await requireHostSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [pool, rateMap] = await Promise.all([
    ensureHostSchema(),
    getCommissionRateMap(),
  ]);
  const hostListingsRes = await pool.query<{ slug: string; title: string }>(
    "SELECT slug, title FROM host_listings WHERE host_user_id = $1",
    [session.userId]
  );

  const slugs = hostListingsRes.rows.map((r) => r.slug);
  if (slugs.length === 0) {
    return NextResponse.json({ bookings: [] });
  }

  const bookingsRes = await pool.query<{
    id: string;
    reference_code: string;
    created_at: Date;
    status: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    items: CartItem[];
    total: number;
    notes: string | null;
  }>(
    `SELECT id, reference_code, created_at, status, customer_name,
            customer_email, customer_phone, items, total, notes
     FROM customer_bookings
     WHERE payment_status = 'paid'
        OR (status IN ('Confirmed', 'Upcoming', 'Completed') AND payment_status != 'pending')
     ORDER BY created_at DESC`
  );

  const slugSet = new Set(slugs);
  const matched = bookingsRes.rows
    .map((b) => {
      const hostItems = (Array.isArray(b.items) ? b.items : []).filter((item) =>
        slugSet.has(item.slug)
      );
      if (hostItems.length === 0) return null;

      let hostSubtotal = 0;
      let commissionDeducted = 0;
      let hostNetEarnings = 0;

      const enrichedItems = hostItems.map((item) => {
        const lineTotal = item.unitPrice * item.quantity;
        hostSubtotal += lineTotal;
        if (
          typeof item.commissionAmount === "number" &&
          typeof item.hostPayoutAmount === "number"
        ) {
          commissionDeducted += item.commissionAmount;
          hostNetEarnings += item.hostPayoutAmount;
          return item;
        }
        const calc = calculateLineCommission({
          amount: lineTotal,
          ownerType: "external",
          serviceType: item.kind,
          rateMap,
        });
        commissionDeducted += calc.commissionAmount;
        hostNetEarnings += calc.hostPayoutAmount;
        return { ...item, ...calc };
      });

      return {
        id: b.id,
        referenceCode: b.reference_code,
        createdAt: b.created_at,
        status: b.status,
        customerName: b.customer_name,
        customerEmail: b.customer_email,
        customerPhone: b.customer_phone,
        items: enrichedItems,
        hostSubtotal,
        commissionDeducted,
        hostNetEarnings,
        notes: b.notes,
      };
    })
    .filter(Boolean);

  return NextResponse.json({ bookings: matched });
}
