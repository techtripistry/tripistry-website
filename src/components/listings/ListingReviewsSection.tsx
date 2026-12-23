import { Star } from "lucide-react";
import type { ListingReview } from "@/types";
import { formatDateShort } from "@/lib/utils";

export function ListingReviewsSection({
  reviews,
  averageRating,
  reviewCount,
}: {
  reviews: ListingReview[];
  averageRating: number;
  reviewCount: number;
}) {
  return (
    <div className="border-t border-[#E8E7E2] pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-semibold text-[#171717]">
            Verified Guest Reviews
          </h2>
          <p className="mt-1 text-[14px] text-[#666666]">
            {reviewCount > 0
              ? `${averageRating.toFixed(2)} out of 5 based on ${reviewCount} verified booking${reviewCount === 1 ? "" : "s"}`
              : "No guest reviews yet. Reviews unlock after a completed Tripistry booking."}
          </p>
        </div>
        {reviewCount > 0 && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF4FB] px-3.5 py-1.5 text-[14px] font-semibold text-[#056CB9]">
            <Star className="h-4 w-4 fill-[#056CB9] text-[#056CB9]" />
            {averageRating.toFixed(2)} ({reviewCount})
          </div>
        )}
      </div>

      {reviews.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-[14px] border border-[#E8E7E2] bg-white p-5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EAF4FB] text-[13px] font-bold text-[#056CB9]">
                    {rev.customerName.slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-[14px] font-semibold text-[#171717]">
                      {rev.customerName}
                    </p>
                    <p className="text-[12px] text-[#666666]">
                      {formatDateShort(rev.createdAt)} · Verified Guest
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-0.5 text-[#056CB9]">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < rev.rating
                          ? "fill-[#056CB9] text-[#056CB9]"
                          : "text-[#D9D8D2]"
                      }`}
                    />
                  ))}
                </div>
              </div>
              {rev.title && (
                <p className="text-[14px] font-semibold text-[#171717]">
                  {rev.title}
                </p>
              )}
              <p className="text-[14px] leading-relaxed text-[#555555]">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
