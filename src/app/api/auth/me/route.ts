import { NextResponse } from "next/server";
import { z } from "zod";
import { ensureHostSchema } from "@/lib/host-db";
import { getSessionUser } from "@/lib/host-auth";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ user: null, bookings: [] });
  }

  const pool = await ensureHostSchema();
  let profile = {
    name: session.email.split("@")[0] || "Traveler",
    email: session.email,
    phone: "",
    city: "Goa",
    role: session.role,
    signedIn: true,
  };

  if (session.role === "HOST") {
    const hostRes = await pool.query<{
      full_name: string;
      phone: string;
      location: string;
    }>(
      "SELECT full_name, phone, location FROM host_profiles WHERE user_id = $1 LIMIT 1",
      [session.userId]
    );
    if (hostRes.rows[0]) {
      profile = {
        ...profile,
        name: hostRes.rows[0].full_name,
        phone: hostRes.rows[0].phone,
        city: hostRes.rows[0].location,
      };
    }
  } else if (session.role === "CUSTOMER") {
    const custRes = await pool.query<{
      full_name: string;
      phone: string;
      city: string;
    }>(
      "SELECT full_name, phone, city FROM customer_profiles WHERE user_id = $1 LIMIT 1",
      [session.userId]
    );
    if (custRes.rows[0]) {
      profile = {
        ...profile,
        name: custRes.rows[0].full_name,
        phone: custRes.rows[0].phone,
        city: custRes.rows[0].city,
      };
    }
  } else if (session.role === "EARNER") {
    const earnerRes = await pool.query<{
      full_name: string;
      phone: string;
      city: string;
    }>(
      "SELECT full_name, phone, city FROM earner_profiles WHERE user_id = $1 LIMIT 1",
      [session.userId]
    );
    if (earnerRes.rows[0]) {
      profile = {
        ...profile,
        name: earnerRes.rows[0].full_name,
        phone: earnerRes.rows[0].phone,
        city: earnerRes.rows[0].city,
      };
    }
  } else if (session.role === "ADMIN") {
    profile = {
      ...profile,
      name: "Tripistry Admin",
    };
  }

  const bookingsRes = await pool.query<{
    id: string;
    reference_code: string;
    created_at: Date;
    status: string;
    payment_status: string;
    payment_provider: string | null;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    items: unknown[];
    subtotal: number;
    service_fee: number;
    tax_amount: number;
    discount_amount: number;
    total: number;
    notes: string | null;
    cancellation_reason: string | null;
    cancellation_notes: string | null;
    cancelled_by: string | null;
    cancelled_at: Date | null;
    refund_eligible_amount: number;
  }>(
    `SELECT id, reference_code, created_at, status, payment_status, payment_provider,
            customer_name, customer_email, customer_phone, items, subtotal,
            service_fee, tax_amount, discount_amount, total, notes,
            cancellation_reason, cancellation_notes, cancelled_by, cancelled_at, refund_eligible_amount
     FROM customer_bookings
     WHERE user_id = $1
     ORDER BY created_at DESC`,
    [session.userId]
  );

  const bookingIds = bookingsRes.rows.map((b) => b.id);
  const txByBooking = new Map<
    string,
    {
      id: string;
      provider: string;
      mode: string;
      providerOrderId?: string;
      providerPaymentId?: string;
      amountPaise: number;
      currency: string;
      status: string;
      errorMessage?: string;
      updatedAt: string;
    }
  >();
  const refundsByTx = new Map<
    string,
    Array<{
      id: string;
      providerRefundId?: string;
      amountPaise: number;
      reason?: string;
      status: string;
      createdAt: string;
    }>
  >();
  const reviewedByBooking = new Map<string, string[]>();

  if (bookingIds.length > 0) {
    const [txRes, revRes] = await Promise.all([
      pool.query<{
        id: string;
        booking_id: string;
        provider: string;
        mode: string;
        provider_order_id: string | null;
        provider_payment_id: string | null;
        amount_paise: number;
        currency: string;
        status: string;
        error_message: string | null;
        updated_at: Date;
      }>(
        `SELECT DISTINCT ON (booking_id)
                id, booking_id, provider, mode, provider_order_id, provider_payment_id,
                amount_paise, currency, status, error_message, updated_at
         FROM payment_transactions
         WHERE booking_id = ANY($1::uuid[])
         ORDER BY booking_id, created_at DESC`,
        [bookingIds]
      ),
      pool.query<{ booking_id: string; listing_slug: string }>(
        `SELECT booking_id, listing_slug
         FROM listing_reviews
         WHERE booking_id = ANY($1::uuid[]) AND user_id = $2`,
        [bookingIds, session.userId]
      ),
    ]);

    const txIds: string[] = [];
    for (const tx of txRes.rows) {
      txIds.push(tx.id);
      txByBooking.set(tx.booking_id, {
        id: tx.id,
        provider: tx.provider,
        mode: tx.mode,
        providerOrderId: tx.provider_order_id || undefined,
        providerPaymentId: tx.provider_payment_id || undefined,
        amountPaise: tx.amount_paise,
        currency: tx.currency,
        status: tx.status,
        errorMessage: tx.error_message || undefined,
        updatedAt: tx.updated_at.toISOString(),
      });
    }

    for (const rev of revRes.rows) {
      const list = reviewedByBooking.get(rev.booking_id) || [];
      list.push(rev.listing_slug);
      reviewedByBooking.set(rev.booking_id, list);
    }

    if (txIds.length > 0) {
      const rfRes = await pool.query<{
        id: string;
        transaction_id: string;
        provider_refund_id: string | null;
        amount_paise: number;
        reason: string | null;
        status: string;
        created_at: Date;
      }>(
        `SELECT id, transaction_id, provider_refund_id, amount_paise, reason, status, created_at
         FROM payment_refunds
         WHERE transaction_id = ANY($1::uuid[])
         ORDER BY created_at DESC`,
        [txIds]
      );
      for (const rf of rfRes.rows) {
        const list = refundsByTx.get(rf.transaction_id) || [];
        list.push({
          id: rf.id,
          providerRefundId: rf.provider_refund_id || undefined,
          amountPaise: rf.amount_paise,
          reason: rf.reason || undefined,
          status: rf.status,
          createdAt: rf.created_at.toISOString(),
        });
        refundsByTx.set(rf.transaction_id, list);
      }
    }
  }

  return NextResponse.json({
    user: profile,
    bookings: bookingsRes.rows.map((b) => {
      const tx = txByBooking.get(b.id) || null;
      return {
        id: b.id,
        referenceCode: b.reference_code,
        createdAt: b.created_at,
        status: b.status,
        paymentStatus: b.payment_status || "paid",
        paymentProvider: b.payment_provider || undefined,
        customerName: b.customer_name,
        customerEmail: b.customer_email,
        customerPhone: b.customer_phone,
        items: b.items || [],
        subtotal: b.subtotal,
        serviceFee: b.service_fee,
        taxAmount: b.tax_amount || 0,
        discountAmount: b.discount_amount || 0,
        total: b.total,
        notes: b.notes || undefined,
        cancellationReason: b.cancellation_reason || undefined,
        cancellationNotes: b.cancellation_notes || undefined,
        cancelledBy: b.cancelled_by || undefined,
        cancelledAt: b.cancelled_at ? b.cancelled_at.toISOString() : undefined,
        refundEligibleAmount: b.refund_eligible_amount || 0,
        paymentTransaction: tx,
        refunds: tx ? refundsByTx.get(tx.id) || [] : [],
        reviewedSlugs: reviewedByBooking.get(b.id) || [],
      };
    }),
  });
}

const patchSchema = z.object({
  name: z.string().trim().min(2).optional(),
  phone: z.string().trim().min(10).optional(),
  city: z.string().trim().min(2).optional(),
});

export async function PATCH(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile data." },
      { status: 400 }
    );
  }

  const pool = await ensureHostSchema();
  const d = parsed.data;

  if (session.role === "HOST") {
    await pool.query(
      `UPDATE host_profiles
       SET full_name = COALESCE($1, full_name),
           phone = COALESCE($2, phone),
           location = COALESCE($3, location),
           updated_at = NOW()
       WHERE user_id = $4`,
      [d.name ?? null, d.phone ?? null, d.city ?? null, session.userId]
    );
  } else if (session.role === "CUSTOMER") {
    await pool.query(
      `UPDATE customer_profiles
       SET full_name = COALESCE($1, full_name),
           phone = COALESCE($2, phone),
           city = COALESCE($3, city),
           updated_at = NOW()
       WHERE user_id = $4`,
      [d.name ?? null, d.phone ?? null, d.city ?? null, session.userId]
    );
  }

  return NextResponse.json({ ok: true });
}
