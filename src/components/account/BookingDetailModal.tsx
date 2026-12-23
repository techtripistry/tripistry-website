"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Star,
  X,
  XCircle,
} from "lucide-react";
import type { CartItem, DemoBooking } from "@/types";
import { formatDateShort, formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

function paymentTone(
  status?: string
): "success" | "sand" | "danger" | "neutral" | "blue" {
  switch ((status || "paid").toLowerCase()) {
    case "paid":
      return "success";
    case "pending":
      return "sand";
    case "failed":
      return "danger";
    case "refunded":
    case "partially_refunded":
      return "blue";
    default:
      return "neutral";
  }
}

function bookingTone(
  status: string
): "success" | "sand" | "danger" | "neutral" | "blue" {
  switch (status) {
    case "Confirmed":
    case "Completed":
      return "success";
    case "Upcoming":
      return "blue";
    case "Pending Payment":
      return "sand";
    case "Cancelled":
      return "danger";
    default:
      return "neutral";
  }
}

function itemHref(item: CartItem): string {
  const prefix =
    item.kind === "stay"
      ? "stays"
      : item.kind === "experience"
      ? "experiences"
      : item.kind === "rental"
      ? "rentals"
      : "store";
  return `/${prefix}/${item.slug}`;
}

const CANCELLATION_REASONS = [
  "Change in travel dates or plans",
  "Booked by mistake / duplicate booking",
  "Found another stay or experience",
  "Weather or travel disruption",
  "Other",
] as const;

function formatTxLabel(status?: string): string {
  switch ((status || "").toLowerCase()) {
    case "captured":
    case "paid":
      return "Paid";
    case "authorized":
      return "Authorized";
    case "created":
    case "pending":
      return "Pending";
    case "failed":
      return "Failed";
    case "refunded":
      return "Refunded";
    case "partially_refunded":
      return "Partially Refunded";
    default:
      return (status || "Pending").toUpperCase();
  }
}

export function BookingDetailModal({
  booking,
  onCloseAction,
  onBookingUpdatedAction,
}: {
  booking: DemoBooking;
  onCloseAction: () => void;
  onBookingUpdatedAction: () => Promise<void> | void;
}) {
  const [showCancelForm, setShowCancelForm] = useState(false);
  const [cancelReason, setCancelReason] = useState<string>("");
  const [cancelNotes, setCancelNotes] = useState("");
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [cancelSuccess, setCancelSuccess] = useState("");
  const [reviewItem, setReviewItem] = useState<CartItem | null>(null);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewError, setReviewError] = useState("");

  const paymentStatus = booking.paymentStatus || "paid";
  const isReviewEligible =
    booking.status === "Completed" && paymentStatus === "paid";
  const canCancel =
    booking.status === "Pending Payment" ||
    booking.status === "Confirmed" ||
    booking.status === "Upcoming";
  const reviewedSet = new Set(booking.reviewedSlugs || []);

  const isCancelValid =
    Boolean(cancelReason) &&
    (cancelReason !== "Other" || cancelNotes.trim().length >= 5);

  async function handleCancelBooking(e: FormEvent) {
    e.preventDefault();
    if (!isCancelValid) return;
    setCancelError("");
    setCancelSuccess("");
    setCancelling(true);
    try {
      const res = await fetch(`/api/bookings/${booking.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: cancelReason,
          notes: cancelNotes.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCancelError(data.error || "Unable to cancel booking.");
      } else {
        setShowCancelForm(false);
        setCancelSuccess(
          data.autoRefundInitiated
            ? `Booking cancelled. Refund of ${formatINR(data.refundEligibleInr || 0)} has been initiated to your original payment method (5–7 business days).`
            : data.refundEligibleInr > 0
            ? `Booking cancelled. Eligible refund of ${formatINR(data.refundEligibleInr)} is queued for processing.`
            : "Booking cancelled."
        );
        await onBookingUpdatedAction();
      }
    } catch {
      setCancelError("Network error while cancelling booking.");
    } finally {
      setCancelling(false);
    }
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    if (!reviewItem) return;
    setReviewError("");
    setReviewMessage("");
    setReviewSubmitting(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: booking.id,
          listingSlug: reviewItem.slug,
          listingKind: reviewItem.kind,
          rating,
          title: reviewTitle.trim() || undefined,
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error || "Could not submit review.");
      } else {
        setReviewMessage(
          `Thank you! Your review for ${reviewItem.title} is now live.`
        );
        setReviewItem(null);
        setReviewTitle("");
        setReviewComment("");
        await onBookingUpdatedAction();
      }
    } catch {
      setReviewError("Network error while submitting review.");
    } finally {
      setReviewSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Booking details ${booking.referenceCode}`}
    >
      <div className="my-8 w-full max-w-2xl rounded-[18px] border border-[#E8E7E2] bg-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E8E7E2] bg-[#FAF9F5] px-6 py-5">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#056CB9]">
              Booking Reference · {booking.referenceCode}
            </p>
            <h2 className="mt-1 text-[20px] font-bold text-[#171717]">
              Booking Details &amp; Invoice
            </h2>
            <p className="mt-0.5 text-[13px] text-[#666666]">
              Placed on {formatDateShort(booking.createdAt)} ·{" "}
              {booking.customerName} ({booking.customerPhone})
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseAction}
            aria-label="Close booking details"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E7E2] bg-white text-[#666666] hover:text-[#171717] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[75vh] overflow-y-auto p-6 space-y-6">
          {/* Status Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[13px] font-medium text-[#666666]">
                Booking:
              </span>
              <Badge tone={bookingTone(booking.status)}>{booking.status}</Badge>
              <span className="ml-2 text-[13px] font-medium text-[#666666]">
                Payment:
              </span>
              <Badge tone={paymentTone(paymentStatus)}>
                {paymentStatus.replace("_", " ").toUpperCase()}
              </Badge>
            </div>
            <a
              href={`/api/bookings/${booking.id}/invoice`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-[8px] bg-[#056CB9] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#04589A] transition-colors"
            >
              <Download className="h-4 w-4" />
              Download PDF Invoice
            </a>
          </div>

          {reviewMessage && (
            <div className="flex items-center gap-2 rounded-[10px] border border-[#23865A]/25 bg-[#23865A]/10 px-4 py-3 text-[13px] font-medium text-[#23865A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {reviewMessage}
            </div>
          )}

          {cancelError && (
            <div className="flex items-center gap-2 rounded-[10px] border border-[#D64545]/25 bg-[#D64545]/10 px-4 py-3 text-[13px] font-medium text-[#D64545]">
              <XCircle className="h-4 w-4 shrink-0" />
              {cancelError}
            </div>
          )}

          {/* Line Items */}
          <div className="space-y-3">
            <h3 className="text-[14px] font-semibold uppercase tracking-wider text-[#666666]">
              Reserved Items
            </h3>
            <div className="divide-y divide-[#E8E7E2] rounded-[12px] border border-[#E8E7E2]">
              {booking.items.map((item) => {
                const alreadyReviewed = reviewedSet.has(item.slug);
                return (
                  <div key={item.id} className="p-4 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <Link
                          href={itemHref(item)}
                          className="text-[15px] font-semibold text-[#171717] hover:text-[#056CB9]"
                        >
                          {item.title}
                        </Link>
                        <p className="text-[13px] text-[#666666]">
                          {item.subtitle}
                          {item.metaLabel ? ` · ${item.metaLabel}` : ""}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[15px] font-semibold text-[#171717]">
                          {formatINR(item.unitPrice * item.quantity)}
                        </p>
                        <p className="text-[12px] text-[#666666]">
                          Qty {item.quantity} × {formatINR(item.unitPrice)}
                        </p>
                      </div>
                    </div>

                    {isReviewEligible && (
                      <div className="pt-1">
                        {alreadyReviewed ? (
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#23865A]">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Review Submitted
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setReviewItem(item);
                              setReviewError("");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#056CB9]/30 bg-[#EAF4FB] px-3 py-1.5 text-[12px] font-semibold text-[#056CB9] hover:bg-[#056CB9] hover:text-white transition-colors cursor-pointer"
                          >
                            <Star className="h-3.5 w-3.5" />
                            Write a Review
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Review Form */}
          {reviewItem && (
            <form
              onSubmit={handleReviewSubmit}
              className="rounded-[12px] border border-[#056CB9]/25 bg-[#EAF4FB]/40 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-[15px] font-semibold text-[#171717]">
                  Review: {reviewItem.title}
                </h4>
                <button
                  type="button"
                  onClick={() => setReviewItem(null)}
                  className="text-[12px] text-[#666666] hover:text-[#171717] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[13px] font-medium text-[#444444] mr-2">
                  Rating:
                </span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= rating
                          ? "fill-[#056CB9] text-[#056CB9]"
                          : "text-[#D9D8D2]"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Headline (optional)"
                className="w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3 py-2 text-[14px] text-[#171717]"
              />
              <textarea
                rows={3}
                required
                minLength={10}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with other Goa travelers (min. 10 characters)..."
                className="w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3 py-2 text-[14px] text-[#171717]"
              />
              {reviewError && (
                <p className="text-[13px] text-[#D64545]">{reviewError}</p>
              )}
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={reviewSubmitting}
              >
                {reviewSubmitting ? "Submitting..." : "Submit Verified Review"}
              </Button>
            </form>
          )}

          {/* Itemized Price Breakdown */}
          <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 space-y-2 text-[14px]">
            <h3 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-[#666666]">
              <FileText className="h-4 w-4 text-[#056CB9]" />
              Itemized Charges
            </h3>
            <div className="flex justify-between text-[#555555]">
              <span>Service Price (Subtotal)</span>
              <span>{formatINR(booking.subtotal)}</span>
            </div>
            <div className="flex justify-between text-[#555555]">
              <span>Platform Service Fee (5%)</span>
              <span>{formatINR(booking.serviceFee)}</span>
            </div>
            {booking.taxAmount && booking.taxAmount > 0 ? (
              <div className="flex justify-between text-[#555555]">
                <span>GST (18% on service price)</span>
                <span>{formatINR(booking.taxAmount)}</span>
              </div>
            ) : null}
            {booking.discountAmount && booking.discountAmount > 0 ? (
              <div className="flex justify-between text-[#23865A]">
                <span>Discount</span>
                <span>-{formatINR(booking.discountAmount)}</span>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-[#E8E7E2] pt-2 text-[16px] font-bold text-[#171717]">
              <span>Total Amount</span>
              <span>{formatINR(booking.total)}</span>
            </div>
          </div>

          {/* Razorpay Payment & Refunds */}
          <div className="rounded-[12px] border border-[#E8E7E2] bg-white p-4 space-y-2 text-[13px]">
            <h3 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-wider text-[#666666]">
              <CreditCard className="h-4 w-4 text-[#056CB9]" />
              Payment &amp; Gateway Details
            </h3>
            {booking.paymentTransaction ? (
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 text-[#444444]">
                <p>
                  <strong>Gateway:</strong>{" "}
                  {booking.paymentTransaction.provider.toUpperCase()} (
                  {booking.paymentTransaction.mode})
                </p>
                <p>
                  <strong>Tx Status:</strong>{" "}
                  {formatTxLabel(booking.paymentTransaction.status)}
                </p>
                {booking.paymentTransaction.providerOrderId && (
                  <p className="break-all">
                    <strong>Order ID:</strong>{" "}
                    {booking.paymentTransaction.providerOrderId}
                  </p>
                )}
                {booking.paymentTransaction.providerPaymentId && (
                  <p className="break-all">
                    <strong>Payment ID:</strong>{" "}
                    {booking.paymentTransaction.providerPaymentId}
                  </p>
                )}
                {booking.paymentTransaction.errorMessage && (
                  <p className="sm:col-span-2 text-[#D64545]">
                    <strong>Error:</strong>{" "}
                    {booking.paymentTransaction.errorMessage}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[#666666]">
                Provider: {(booking.paymentProvider || "Razorpay").toUpperCase()} ·
                Status: {paymentStatus.toUpperCase()}
              </p>
            )}

            {booking.refunds && booking.refunds.length > 0 && (
              <div className="mt-3 border-t border-[#E8E7E2] pt-2.5 space-y-1">
                <p className="font-semibold text-[#056CB9]">Refund History</p>
                {booking.refunds.map((rf) => (
                  <p key={rf.id} className="text-[#444444]">
                    {rf.providerRefundId || rf.id} ·{" "}
                    {formatINR(Math.round(rf.amountPaise / 100))} ({rf.status})
                    {rf.reason ? ` — ${rf.reason}` : ""}
                  </p>
                ))}
              </div>
            )}
          </div>

          {cancelSuccess && (
            <div className="flex items-center gap-2 rounded-[10px] border border-[#23865A]/25 bg-[#23865A]/10 px-4 py-3 text-[13px] font-medium text-[#23865A]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {cancelSuccess}
            </div>
          )}

          {booking.status === "Cancelled" && booking.cancellationReason && (
            <div className="rounded-[12px] border border-[#D64545]/25 bg-[#D64545]/5 p-4 text-[13px] text-[#444444] space-y-1">
              <p className="font-semibold text-[#D64545]">Cancellation Details</p>
              <p>
                <strong>Reason:</strong> {booking.cancellationReason}
              </p>
              {booking.cancellationNotes && (
                <p>
                  <strong>Notes:</strong> {booking.cancellationNotes}
                </p>
              )}
              {booking.cancelledAt && (
                <p>
                  <strong>Cancelled On:</strong>{" "}
                  {formatDateShort(booking.cancelledAt)}
                </p>
              )}
            </div>
          )}

          {showCancelForm && canCancel && (
            <form
              onSubmit={handleCancelBooking}
              className="rounded-[12px] border border-[#D64545]/30 bg-[#FAF9F5] p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="text-[15px] font-semibold text-[#171717]">
                  Select Cancellation Reason
                </h4>
                <button
                  type="button"
                  onClick={() => setShowCancelForm(false)}
                  className="text-[12px] text-[#666666] hover:text-[#171717] cursor-pointer"
                >
                  Keep Booking
                </button>
              </div>
              <div className="space-y-2">
                {CANCELLATION_REASONS.map((r) => (
                  <label
                    key={r}
                    className={`flex items-center gap-2.5 rounded-[8px] border px-3 py-2 text-[13px] cursor-pointer transition-colors ${
                      cancelReason === r
                        ? "border-[#056CB9] bg-[#EAF4FB]/50 text-[#171717] font-medium"
                        : "border-[#E8E7E2] bg-white text-[#444444]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="cancelReason"
                      value={r}
                      checked={cancelReason === r}
                      onChange={() => setCancelReason(r)}
                      className="accent-[#056CB9]"
                    />
                    <span>{r}</span>
                  </label>
                ))}
              </div>
              <textarea
                rows={2}
                value={cancelNotes}
                onChange={(e) => setCancelNotes(e.target.value)}
                required={cancelReason === "Other"}
                minLength={cancelReason === "Other" ? 5 : undefined}
                placeholder={
                  cancelReason === "Other"
                    ? "Please describe your reason (required, min. 5 characters)..."
                    : "Additional details (optional)..."
                }
                className="w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3 py-2 text-[13px] text-[#171717]"
              />
              <p className="text-[12px] text-[#666666]">
                {paymentStatus === "paid"
                  ? "Refund Policy: 100% refund if cancelled 48+ hours before start, 50% if 24–48 hours before start. Credited to your original Razorpay payment method within 5–7 business days."
                  : "No payment was captured for this booking."}
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="submit"
                  variant="danger"
                  size="sm"
                  disabled={!isCancelValid || cancelling}
                >
                  {cancelling ? "Cancelling..." : "Confirm Cancellation"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowCancelForm(false)}
                >
                  Back
                </Button>
              </div>
            </form>
          )}

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {paymentStatus === "failed" || booking.status === "Pending Payment" ? (
              <Link
                href="/checkout"
                className="text-[13px] font-semibold text-[#056CB9] hover:underline"
              >
                Retry Payment in Checkout →
              </Link>
            ) : (
              <span />
            )}

            {canCancel && !showCancelForm && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-[#D64545] text-[#D64545] hover:bg-[#D64545]/10"
                onClick={() => {
                  setCancelError("");
                  setShowCancelForm(true);
                }}
              >
                Cancel Booking
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
