import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getExperienceBySlug,
  getProductBySlug,
  getRentalBySlug,
  getStayBySlug,
} from "@/lib/cms";
import {
  calculateLineCommission,
  getCommissionRateMap,
  type OwnerType,
} from "@/lib/commissions";
import { getSessionUser } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import { sendBookingInitiatedNotification } from "@/lib/host-emails";
import { getActivePaymentProvider } from "@/lib/payments/config";
import { PaymentService } from "@/lib/payments/service";
import { getPayingGuestCount, normalizeGuestBreakdown } from "@/lib/pricing";
import { enforceRateLimit, RATE_LIMIT_POLICIES } from "@/lib/rate-limit";
import { AFFILIATE_COOKIE_NAME, parseAffiliateCookie } from "@/lib/referrals";
import { calculateNights } from "@/lib/utils";
import type { CartItem } from "@/types";

const cartItemSchema = z.object({
  id: z.string().optional(),
  kind: z.enum(["stay", "experience", "rental", "store"]),
  itemId: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().optional(),
  subtitle: z.string().optional(),
  image: z.string().optional(),
  quantity: z.number().int().min(1).max(100),
  checkIn: z.string().optional(),
  checkOut: z.string().optional(),
  date: z.string().optional(),
  timeSlot: z.string().optional(),
  guests: z.number().int().min(1).optional(),
  guestBreakdown: z
    .object({
      adults: z.number().int().min(1),
      children: z.number().int().min(0),
      infants: z.number().int().min(0),
    })
    .optional(),
  metaLabel: z.string().optional(),
});

const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required."),
  customerEmail: z.string().email("Valid email address is required."),
  customerPhone: z.string().trim().min(10, "Valid mobile number is required."),
  items: z.array(cartItemSchema).min(1, "Cart is empty."),
  notes: z.string().optional(),
  includeGst: z.boolean().optional().default(false),
  provider: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

function rangesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export async function POST(request: Request) {
  const limited = enforceRateLimit(request, RATE_LIMIT_POLICIES.checkoutOrder);
  if (limited) return limited;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid checkout payload." },
      { status: 400 }
    );
  }

  const session = await getSessionUser();
  const data = parsed.data;
  const pool = await ensureHostSchema();
  const idempotencyKey =
    request.headers.get("Idempotency-Key")?.trim() ||
    data.idempotencyKey?.trim() ||
    crypto.randomUUID();

  // If this idempotencyKey already created a booking/order, reuse it cleanly
  const existingTx = await pool.query<{
    booking_id: string;
    provider: string;
    mode: "TEST" | "LIVE";
    provider_order_id: string;
    amount_paise: number;
    currency: string;
    reference_code: string;
  }>(
    `SELECT t.booking_id, t.provider, t.mode, t.provider_order_id, t.amount_paise,
            t.currency, b.reference_code
     FROM payment_transactions t
     JOIN customer_bookings b ON b.id = t.booking_id
     WHERE t.idempotency_key = $1
     LIMIT 1`,
    [idempotencyKey]
  );

  if (existingTx.rows[0]?.provider_order_id) {
    const row = existingTx.rows[0];
    const gatewayOrder = await PaymentService.createGatewayOrder({
      bookingId: row.booking_id,
      referenceCode: row.reference_code,
      amountInr: Math.round(row.amount_paise / 100),
      idempotencyKey,
      customerEmail: data.customerEmail,
      providerOverride: row.provider,
    });
    return NextResponse.json({
      ok: true,
      ...gatewayOrder,
      orderId: gatewayOrder.providerOrderId,
      bookingId: row.booking_id,
      referenceCode: row.reference_code,
    });
  }

  const verifiedItems: CartItem[] = [];
  let subtotal = 0;

  for (const raw of data.items) {
    if (raw.kind === "stay") {
      const stay = await getStayBySlug(raw.slug);
      if (!stay) {
        return NextResponse.json(
          { error: `Stay "${raw.slug}" is no longer available.` },
          { status: 400 }
        );
      }
      if (!raw.checkIn || !raw.checkOut || raw.checkOut <= raw.checkIn) {
        return NextResponse.json(
          { error: `Invalid check-in/check-out dates for ${stay.title}.` },
          { status: 400 }
        );
      }

      const blackoutRes = await pool.query<{ blocked_date: string }>(
        `SELECT b.blocked_date::text
         FROM host_listing_blackouts b
         JOIN host_listings l ON l.id = b.listing_id
         WHERE l.slug = $1
           AND b.blocked_date >= $2::date
           AND b.blocked_date < $3::date
         LIMIT 1`,
        [stay.slug, raw.checkIn, raw.checkOut]
      );
      if (blackoutRes.rows[0]) {
        return NextResponse.json(
          {
            error: `${stay.title} is unavailable on ${blackoutRes.rows[0].blocked_date}. Please pick different dates.`,
          },
          { status: 409 }
        );
      }

      const existingBookings = await pool.query<{ items: CartItem[] }>(
        `SELECT items FROM customer_bookings
         WHERE status IN ('Confirmed', 'Upcoming')
           AND items @> $1::jsonb`,
        [JSON.stringify([{ kind: "stay", slug: stay.slug }])]
      );
      for (const row of existingBookings.rows) {
        const bookedItems = Array.isArray(row.items) ? row.items : [];
        for (const booked of bookedItems) {
          if (
            booked.kind === "stay" &&
            booked.slug === stay.slug &&
            booked.checkIn &&
            booked.checkOut &&
            rangesOverlap(raw.checkIn, raw.checkOut, booked.checkIn, booked.checkOut)
          ) {
            return NextResponse.json(
              {
                error: `${stay.title} is already reserved between ${booked.checkIn} and ${booked.checkOut}. Please select different dates.`,
              },
              { status: 409 }
            );
          }
        }
      }

      const nights = calculateNights(raw.checkIn, raw.checkOut);
      const breakdown = normalizeGuestBreakdown(
        raw.guestBreakdown ?? { adults: raw.guests ?? 2, children: 0, infants: 0 },
        stay.maxGuests
      );
      const payingGuests = getPayingGuestCount(breakdown);
      const unitPrice = stay.pricePerNight;
      subtotal += unitPrice * nights;

      verifiedItems.push({
        id: raw.id || `stay-${crypto.randomUUID().slice(0, 8)}`,
        kind: "stay",
        itemId: stay.id,
        slug: stay.slug,
        title: stay.title,
        subtitle: `${stay.location} · ${nights} ${nights === 1 ? "Night" : "Nights"}`,
        image: stay.image,
        unitPrice,
        quantity: nights,
        checkIn: raw.checkIn,
        checkOut: raw.checkOut,
        guests: payingGuests,
        guestBreakdown: breakdown,
        metaLabel: raw.metaLabel,
      });
      continue;
    }

    if (raw.kind === "experience") {
      const exp = await getExperienceBySlug(raw.slug);
      if (!exp) {
        return NextResponse.json(
          { error: `Experience "${raw.slug}" is no longer available.` },
          { status: 400 }
        );
      }
      const breakdown = normalizeGuestBreakdown(
        raw.guestBreakdown ?? { adults: raw.quantity, children: 0, infants: 0 },
        12
      );
      const payingGuests = getPayingGuestCount(breakdown);
      const unitPrice = exp.pricePerPerson;
      subtotal += unitPrice * payingGuests;

      verifiedItems.push({
        id: raw.id || `exp-${crypto.randomUUID().slice(0, 8)}`,
        kind: "experience",
        itemId: exp.id,
        slug: exp.slug,
        title: exp.title,
        subtitle: raw.subtitle || `${exp.location}${raw.date ? ` · ${raw.date}` : ""}`,
        image: exp.image,
        unitPrice,
        quantity: payingGuests,
        date: raw.date,
        timeSlot: raw.timeSlot,
        guests: payingGuests,
        guestBreakdown: breakdown,
        metaLabel: raw.metaLabel,
      });
      continue;
    }

    if (raw.kind === "rental") {
      const rental = await getRentalBySlug(raw.slug);
      if (!rental) {
        return NextResponse.json(
          { error: `Rental "${raw.slug}" is no longer available.` },
          { status: 400 }
        );
      }
      const qty = Math.max(1, Math.min(30, raw.quantity));
      const unitPrice = rental.price;
      subtotal += unitPrice * qty;

      verifiedItems.push({
        id: raw.id || `rental-${crypto.randomUUID().slice(0, 8)}`,
        kind: "rental",
        itemId: rental.id,
        slug: rental.slug,
        title: rental.title,
        subtitle: raw.subtitle || `${rental.location} · ${qty} ${rental.priceUnit}(s)`,
        image: rental.image,
        unitPrice,
        quantity: qty,
        date: raw.date,
        guests: raw.guests,
        guestBreakdown: raw.guestBreakdown,
        metaLabel: raw.metaLabel,
      });
      continue;
    }

    const product = await getProductBySlug(raw.slug);
    if (!product) {
      return NextResponse.json(
        { error: `Product "${raw.slug}" is no longer available.` },
        { status: 400 }
      );
    }
    const qty = Math.max(1, Math.min(20, raw.quantity));
    const unitPrice = product.price;
    subtotal += unitPrice * qty;

    verifiedItems.push({
      id: raw.id || `store-${crypto.randomUUID().slice(0, 8)}`,
      kind: "store",
      itemId: product.id,
      slug: product.slug,
      title: product.title,
      subtitle: product.origin,
      image: product.image,
      unitPrice,
      quantity: qty,
      metaLabel: product.weightOrSize,
    });
  }

  const serviceFee = Math.round(subtotal * 0.05);
  const taxAmount = data.includeGst ? Math.round(subtotal * 0.18) : 0;
  const total = subtotal + serviceFee + taxAmount;

  const itemSlugs = verifiedItems.map((i) => i.slug);
  const ownerTypeMap = new Map<string, OwnerType>();
  if (itemSlugs.length > 0) {
    const ownerRes = await pool.query<{ slug: string; owner_type: string }>(
      "SELECT slug, owner_type FROM host_listings WHERE slug = ANY($1::text[])",
      [itemSlugs]
    );
    for (const row of ownerRes.rows) {
      ownerTypeMap.set(
        row.slug,
        row.owner_type === "external" ? "external" : "internal"
      );
    }
  }

  const rateMap = await getCommissionRateMap();
  let totalCommission = 0;
  let totalHostPayout = 0;

  const cookieStore = await cookies();
  const attrMap = parseAffiliateCookie(
    cookieStore.get(AFFILIATE_COOKIE_NAME)?.value
  );
  const attributedLinkIds = new Set<string>();

  const enrichedItems: CartItem[] = verifiedItems.map((item) => {
    const ownerType: OwnerType = ownerTypeMap.get(item.slug) ?? "internal";
    const lineAmount = item.unitPrice * item.quantity;
    const calc = calculateLineCommission({
      amount: lineAmount,
      ownerType,
      serviceType: item.kind,
      rateMap,
    });
    totalCommission += calc.commissionAmount;
    totalHostPayout += calc.hostPayoutAmount;

    const attr = attrMap.items[item.slug];
    if (attr?.linkId) attributedLinkIds.add(attr.linkId);

    return {
      ...item,
      ...calc,
      ...(attr
        ? {
            affiliateLinkId: attr.linkId,
            attributionClickId: attr.clickId,
            earnerUserId: attr.earnerUserId,
            earnerReferralCode: attr.earnerReferralCode,
            hostReferralCode: attr.hostReferralCode,
            attributionSource: attr.source,
            attributionChannel: attr.channel || "direct",
            attributionClickedAt: new Date(attr.clickedAt).toISOString(),
          }
        : { attributionSource: "direct" as const }),
    };
  });

  const bookingId = crypto.randomUUID();
  const referenceCode = `TRP-GOA-${Math.floor(1000 + Math.random() * 9000)}`;
  const provider = (data.provider || getActivePaymentProvider()).trim().toLowerCase();

  await pool.query(
    `INSERT INTO customer_bookings (
      id, user_id, reference_code, status, payment_status, payment_provider,
      customer_name, customer_email, customer_phone, items, subtotal, service_fee,
      tax_amount, total, total_commission, total_host_payout, notes
    ) VALUES (
      $1, $2, $3, 'Pending Payment', 'pending', $4,
      $5, $6, $7, $8::jsonb, $9, $10,
      $11, $12, $13, $14, $15
    )`,
    [
      bookingId,
      session?.userId ?? null,
      referenceCode,
      provider,
      data.customerName,
      data.customerEmail,
      data.customerPhone,
      JSON.stringify(enrichedItems),
      subtotal,
      serviceFee,
      taxAmount,
      total,
      totalCommission,
      totalHostPayout,
      data.notes ?? null,
    ]
  );

  try {
    const gatewayOrder = await PaymentService.createGatewayOrder({
      bookingId,
      referenceCode,
      amountInr: total,
      idempotencyKey,
      customerEmail: data.customerEmail,
      providerOverride: provider,
    });

    void sendBookingInitiatedNotification({
      bookingId,
      userId: session?.userId ?? null,
      referenceCode,
      customerName: data.customerName,
      customerEmail: data.customerEmail,
      totalInr: total,
      providerOrderId: gatewayOrder.providerOrderId,
    });

    if (attributedLinkIds.size > 0) {
      const buyerEmailLower = data.customerEmail.trim().toLowerCase();
      void pool
        .query(
          `UPDATE affiliate_links al
           SET leads_count = al.leads_count + 1, updated_at = NOW()
           FROM earner_profiles ep
           JOIN app_users u ON u.id = ep.user_id
           WHERE al.id = ANY($1::uuid[])
             AND al.is_active = TRUE
             AND ep.user_id = al.earner_user_id
             AND ep.status = 'approved'
             AND u.account_status != 'suspended'
             AND ($2::uuid IS NULL OR ep.user_id != $2::uuid)
             AND LOWER(ep.email) != $3`,
          [Array.from(attributedLinkIds), session?.userId ?? null, buyerEmailLower]
        )
        .catch(() => {});
    }

    return NextResponse.json(
      {
        ok: true,
        ...gatewayOrder,
        orderId: gatewayOrder.providerOrderId,
        bookingId,
        referenceCode,
        subtotal,
        serviceFee,
        total,
      },
      { status: 201 }
    );
  } catch (err) {
    await pool.query(
      `UPDATE customer_bookings SET payment_status = 'failed' WHERE id = $1`,
      [bookingId]
    );
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Unable to create payment order with gateway.",
      },
      { status: 502 }
    );
  }
}
