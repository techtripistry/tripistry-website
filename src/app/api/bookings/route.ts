import crypto from "node:crypto";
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
import { getSessionUser, requireAdminSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import {
  sendBookingConfirmationEmail,
  sendHostNewBookingEmail,
} from "@/lib/host-emails";
import { getPayingGuestCount, normalizeGuestBreakdown } from "@/lib/pricing";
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

const bookingSchema = z.object({
  customerName: z.string().trim().min(2, "Full name is required."),
  customerEmail: z.string().email("Valid email address is required."),
  customerPhone: z.string().trim().min(10, "Valid mobile number is required."),
  items: z.array(cartItemSchema).min(1, "Cart is empty."),
  notes: z.string().optional(),
  includeGst: z.boolean().optional().default(false),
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
  const adminSession = await requireAdminSession();
  if (!adminSession) {
    return NextResponse.json(
      {
        error:
          "Direct booking creation requires Admin authorization. Customers must complete payment via /api/payments/create-order and /api/payments/verify.",
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid booking payload." },
      { status: 400 }
    );
  }

  const session = await getSessionUser();
  const data = parsed.data;
  const pool = await ensureHostSchema();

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

      // Check host blackout dates if stay is a host-managed listing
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

      // Check overlapping existing stay bookings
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
      // Infants under 2 are free and never billed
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

  // Determine owner_type for each item from host_listings (defaulting to 'internal' for platform catalog items)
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
    return {
      ...item,
      ownerType: calc.ownerType,
      commissionPercent: calc.commissionPercent,
      commissionAmount: calc.commissionAmount,
      hostPayoutAmount: calc.hostPayoutAmount,
    };
  });

  const id = crypto.randomUUID();
  const referenceCode = `TRP-GOA-${Math.floor(1000 + Math.random() * 9000)}`;

  const res = await pool.query<{ created_at: Date }>(
    `INSERT INTO customer_bookings (
      id, user_id, reference_code, status, customer_name, customer_email,
      customer_phone, items, subtotal, service_fee, tax_amount, total, total_commission, total_host_payout, notes
    ) VALUES (
      $1, $2, $3, 'Confirmed', $4, $5,
      $6, $7::jsonb, $8, $9, $10, $11, $12, $13, $14
    ) RETURNING created_at`,
    [
      id,
      session?.userId ?? null,
      referenceCode,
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

  // Send confirmation email to customer
  await sendBookingConfirmationEmail({
    bookingId: id,
    referenceCode,
    customerName: data.customerName,
    customerEmail: data.customerEmail,
    totalInr: total,
    itemsSummary: enrichedItems.map((i) => ({
      title: i.title,
      subtitle: i.metaLabel ? `${i.subtitle} (${i.metaLabel})` : i.subtitle,
      lineTotal: i.unitPrice * i.quantity,
    })),
  });

  // Notify hosts for any external host-owned listings in the booking
  const slugs = enrichedItems.map((i) => i.slug);
  if (slugs.length > 0) {
    const hostRows = await pool.query<{
      slug: string;
      title: string;
      host_name: string;
      host_email: string;
    }>(
      `SELECT l.slug, l.title, p.full_name AS host_name, p.email AS host_email
       FROM host_listings l
       JOIN host_profiles p ON p.id = l.host_profile_id
       WHERE l.slug = ANY($1::text[]) AND l.owner_type = 'external'`,
      [slugs]
    );
    await Promise.all(
      hostRows.rows.map((h) => {
        const matched = enrichedItems.find((i) => i.slug === h.slug);
        return sendHostNewBookingEmail({
          bookingId: id,
          hostEmail: h.host_email,
          hostName: h.host_name,
          referenceCode,
          listingTitle: h.title,
          customerName: data.customerName,
          customerPhone: data.customerPhone,
          metaLabel: matched
            ? `${matched.subtitle}${matched.metaLabel ? ` · ${matched.metaLabel}` : ""}`
            : "New reservation",
        });
      })
    );
  }

  return NextResponse.json(
    {
      ok: true,
      booking: {
        id,
        referenceCode,
        createdAt: res.rows[0].created_at,
        status: "Confirmed",
        customerName: data.customerName,
        customerEmail: data.customerEmail,
        customerPhone: data.customerPhone,
        items: enrichedItems,
        subtotal,
        serviceFee,
        total,
        totalCommission,
        totalHostPayout,
        notes: data.notes,
      },
    },
    { status: 201 }
  );
}
