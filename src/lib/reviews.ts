import { ensureHostSchema } from "@/lib/host-db";
import type { ListingReview } from "@/types";

export async function getListingReviews(slug: string): Promise<{
  reviews: ListingReview[];
  averageRating: number;
  reviewCount: number;
}> {
  try {
    const pool = await ensureHostSchema();
    const res = await pool.query<{
      id: string;
      booking_id: string;
      listing_slug: string;
      listing_kind: "stay" | "experience" | "rental" | "store";
      customer_name: string;
      rating: number;
      title: string | null;
      comment: string;
      status: "pending" | "approved" | "rejected";
      created_at: Date;
    }>(
      `SELECT id, booking_id, listing_slug, listing_kind, customer_name,
              rating, title, comment, status, created_at
       FROM listing_reviews
       WHERE listing_slug = $1 AND status = 'approved'
       ORDER BY created_at DESC
       LIMIT 50`,
      [slug]
    );

    const reviews: ListingReview[] = res.rows.map((r) => ({
      id: r.id,
      bookingId: r.booking_id,
      listingSlug: r.listing_slug,
      listingKind: r.listing_kind,
      customerName: r.customer_name,
      rating: Number(r.rating),
      title: r.title || undefined,
      comment: r.comment,
      status: r.status,
      createdAt:
        r.created_at instanceof Date
          ? r.created_at.toISOString()
          : String(r.created_at),
    }));

    const reviewCount = reviews.length;
    const averageRating =
      reviewCount > 0
        ? Number(
            (
              reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
            ).toFixed(2)
          )
        : 0;

    return { reviews, averageRating, reviewCount };
  } catch {
    return { reviews: [], averageRating: 0, reviewCount: 0 };
  }
}
