"use client";

import { useState } from "react";
import { BadgeCheck, Star } from "lucide-react";
import type { ListingReview } from "@/types";

function formatRelativeReviewDate(dateStr: string): string {
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return "";
  const diffDays = Math.max(0, Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24)));
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 7) return `${diffDays} days ago`;
  const weeks = Math.floor(diffDays / 7);
  if (weeks === 1) return "1 week ago";
  if (weeks < 5) return `${weeks} weeks ago`;
  return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
}

const AVATAR_TONES = [
  "bg-[#EAE6F8] text-[#4C3D99]",
  "bg-[#EAF4FB] text-[#056CB9]",
  "bg-[#F6E8F2] text-[#8F3573]",
  "bg-[#E7F4EE] text-[#23865A]",
];

export function ListingReviewsSection({
  reviews,
  averageRating,
  reviewCount,
}: {
  reviews: ListingReview[];
  averageRating: number;
  reviewCount: number;
}) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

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
        <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-8 sm:grid-cols-2">
          {reviews.map((rev, idx) => {
            const isExpanded = Boolean(expandedIds[rev.id]);
            const needsToggle = rev.comment.length > 140;
            const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];

            return (
              <div key={rev.id} className="space-y-2.5">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold ${avatarTone}`}
                  >
                    {rev.customerName.slice(0, 1).toUpperCase() || "G"}
                  </div>
                  <div>
                    <p className="text-[15px] font-semibold text-[#171717]">
                      {rev.customerName}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[13px] text-[#666666]">
                      <BadgeCheck className="h-3.5 w-3.5 text-[#056CB9]" />
                      Verified Tripistry Guest
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[13px] text-[#666666]">
                  <div className="inline-flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className={`h-3 w-3 ${
                          i < rev.rating
                            ? "fill-[#056CB9] text-[#056CB9]"
                            : "text-[#D9D8D2]"
                        }`}
                      />
                    ))}
                  </div>
                  <span>·</span>
                  <span>{formatRelativeReviewDate(rev.createdAt)}</span>
                </div>

                {rev.title && (
                  <p className="text-[14px] font-semibold text-[#171717]">
                    {rev.title}
                  </p>
                )}

                <p
                  className={`text-[14px] leading-relaxed text-[#222222] ${
                    !isExpanded && needsToggle ? "line-clamp-3" : ""
                  }`}
                >
                  {rev.comment}
                </p>

                {needsToggle && (
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedIds((prev) => ({
                        ...prev,
                        [rev.id]: !prev[rev.id],
                      }))
                    }
                    className="text-[14px] font-semibold text-[#171717] underline underline-offset-2 hover:text-[#056CB9] cursor-pointer"
                  >
                    {isExpanded ? "Show less" : "Show more"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
