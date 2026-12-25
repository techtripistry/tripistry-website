import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";
import { getListingReviews } from "@/lib/reviews";
import type { CartItem } from "@/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim();
  if (!slug) {
    return NextResponse.json(
      { error: "Listing slug is required." },
      { status: 400 }
    );
  }
  const data = await getListingReviews(slug);
  return NextResponse.json(data);
}

const createReviewSchema = z.object({
  bookingId: z.string().uuid("Valid booking ID is required."),
  listingSlug: z.string().trim().min(1, "Listing slug is required."),
  listingKind: z.enum(["stay", "experience", "rental", "store"]),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional(),
  comment: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters in your review.")
    .max(1500),
});

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json(
      { error: "Please sign in to submit a review." },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid review payload." },
      { status: 400 }
    );
  }

  const { bookingId, listingSlug, listingKind, rating, title, comment } =
    parsed.data;

  const pool = await ensureHostSchema();
  const bkRes = await pool.query<{
    id: string;
    user_id: string | null;
    status: string;
    payment_status: string;
    customer_name: string;
    items: CartItem[];
  }>(
    `SELECT id, user_id, status, payment_status, customer_name, items
     FROM customer_bookings
     WHERE id = $1
     LIMIT 1`,
    [bookingId]
  );

  const booking = bkRes.rows[0];
  if (!booking || booking.user_id !== session.userId) {
    return NextResponse.json(
      { error: "Booking not found for your account." },
      { status: 404 }
    );
  }

  if (booking.status !== "Completed" || booking.payment_status !== "paid") {
    return NextResponse.json(
      {
        error:
          "Reviews can only be submitted after your booking is Completed and paid.",
      },
      { status: 403 }
    );
  }

  const items = Array.isArray(booking.items) ? booking.items : [];
  const hasListing = items.some((i) => i.slug === listingSlug);
  if (!hasListing) {
    return NextResponse.json(
      { error: "This listing was not part of the selected booking." },
      { status: 400 }
    );
  }

  const existing = await pool.query<{ id: string }>(
    `SELECT id FROM listing_reviews
     WHERE booking_id = $1 AND listing_slug = $2
     LIMIT 1`,
    [bookingId, listingSlug]
  );
  if (existing.rows[0]) {
    return NextResponse.json(
      { error: "You have already submitted a review for this booking." },
      { status: 409 }
    );
  }

  const id = crypto.randomUUID();
  const inserted = await pool.query<{ created_at: Date }>(
    `INSERT INTO listing_reviews (
      id, booking_id, user_id, listing_slug, listing_kind,
      customer_name, rating, title, comment, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'approved')
    RETURNING created_at`,
    [
      id,
      bookingId,
      session.userId,
      listingSlug,
      listingKind,
      booking.customer_name,
      rating,
      title || null,
      comment,
    ]
  );

  const hostRes = await pool.query<{ host_profile_id: string | null }>(
    `SELECT host_profile_id FROM host_listings WHERE LOWER(slug) = LOWER($1) LIMIT 1`,
    [listingSlug]
  );

  revalidatePath("/");
  revalidatePath("/stays");
  revalidatePath("/experiences");
  revalidatePath("/rentals");
  revalidatePath("/store");
  revalidatePath("/hosts");
  revalidatePath(`/stays/${listingSlug}`);
  revalidatePath(`/experiences/${listingSlug}`);
  revalidatePath(`/rentals/${listingSlug}`);
  revalidatePath(`/store/${listingSlug}`);
  if (hostRes.rows[0]?.host_profile_id) {
    revalidatePath(`/hosts/${hostRes.rows[0].host_profile_id}`);
  }

  return NextResponse.json(
    {
      ok: true,
      review: {
        id,
        bookingId,
        listingSlug,
        listingKind,
        customerName: booking.customer_name,
        rating,
        title: title || undefined,
        comment,
        status: "approved",
        createdAt: inserted.rows[0].created_at,
      },
    },
    { status: 201 }
  );
}
