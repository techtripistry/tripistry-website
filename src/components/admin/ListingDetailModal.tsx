"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Mail,
  MapPin,
  Phone,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Input";
import { formatDateShort, formatINR } from "@/lib/utils";

export interface AdminListingDetail {
  id: string;
  listingType: "stay" | "experience" | "rental";
  ownerType: "internal" | "external";
  commissionPercent: number;
  category: string;
  title: string;
  slug: string;
  location: string;
  region: string;
  price: number;
  priceUnit: string;
  maxGuests: number;
  duration?: string | null;
  description: string;
  highlights?: string[];
  inclusions?: string[];
  images: string[];
  videos?: string[];
  documents: string[];
  fileTitles?: Record<string, string>;
  lat?: number;
  lng?: number;
  status: "pending_approval" | "approved" | "rejected";
  rejectionReason?: string | null;
  reviewedByEmail?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
  host: {
    profileId: string;
    userId: string;
    fullName: string;
    email: string;
    phone: string;
    avatar?: string | null;
    status: string;
  };
}

export function ListingDetailModal({
  listing,
  busy,
  onClose,
  onDecision,
}: {
  listing: AdminListingDetail | null;
  busy: boolean;
  onClose: () => void;
  onDecision: (
    id: string,
    decision: "approve" | "reject",
    reason?: string
  ) => Promise<void>;
}) {
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");

  if (!listing) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/50 p-4 backdrop-blur-[1px]">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[20px] border border-[#E8E7E2] bg-white p-6 sm:p-7 shadow-2xl space-y-5">
        <div className="flex items-start justify-between gap-4 border-b border-[#E8E7E2] pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  listing.status === "approved"
                    ? "success"
                    : listing.status === "rejected"
                    ? "danger"
                    : "blue"
                }
              >
                {listing.status === "approved" ? (
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                ) : listing.status === "rejected" ? (
                  <AlertCircle className="mr-1 h-3 w-3" />
                ) : (
                  <Clock className="mr-1 h-3 w-3" />
                )}
                {listing.status.replace("_", " ")}
              </Badge>
              <Badge tone={listing.ownerType === "internal" ? "success" : "blue"}>
                {listing.ownerType === "internal"
                  ? "Internal · 0% Commission"
                  : `External · ${listing.commissionPercent}% Commission`}
              </Badge>
              <Badge tone="sand">{listing.category}</Badge>
            </div>
            <h2 className="text-[22px] font-bold text-[#171717]">
              {listing.title}
            </h2>
            <p className="inline-flex items-center gap-1.5 text-[13px] text-[#666666]">
              <MapPin className="h-4 w-4 text-[#056CB9]" />
              {listing.location} · {listing.region}
              {listing.lat && listing.lng
                ? ` (${listing.lat.toFixed(4)}, ${listing.lng.toFixed(4)})`
                : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close property detail"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-[#E8E7E2] text-[#666666] hover:bg-[#FAF9F5] hover:text-[#171717] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Media Gallery: Images + Uploaded Videos */}
        {listing.images.length > 0 && (
          <div className="space-y-2">
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#666666]">
              Property Photos ({listing.images.length})
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {listing.images.map((src, i) => (
                <div
                  key={`${src}-${i}`}
                  className="overflow-hidden rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5]"
                >
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={src}
                      alt={
                        listing.fileTitles?.[src] ||
                        `${listing.title} photo ${i + 1}`
                      }
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="truncate px-2.5 py-1.5 text-[11px] font-medium text-[#444444] bg-white border-t border-[#E8E7E2]">
                    {listing.fileTitles?.[src] || `Photo ${i + 1}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {listing.videos && listing.videos.length > 0 && (
          <div className="space-y-2">
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#666666]">
              Property Videos ({listing.videos.length})
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {listing.videos.map((src, i) => (
                <div
                  key={`${src}-${i}`}
                  className="overflow-hidden rounded-[12px] border border-[#E8E7E2] bg-white"
                >
                  <video
                    src={src}
                    controls
                    className="h-44 w-full bg-black object-cover"
                  />
                  <p className="truncate px-3 py-1.5 text-[12px] font-medium text-[#444444] border-t border-[#E8E7E2]">
                    {listing.fileTitles?.[src] || `Video ${i + 1}`}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pricing & Specs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 text-[13px]">
          <div>
            <p className="text-[#666666]">Rate</p>
            <p className="font-bold text-[#056CB9]">
              {formatINR(listing.price)} / {listing.priceUnit}
            </p>
          </div>
          <div>
            <p className="text-[#666666]">Capacity</p>
            <p className="inline-flex items-center gap-1 font-bold text-[#171717]">
              <Users className="h-3.5 w-3.5 text-[#056CB9]" />
              Up to {listing.maxGuests}
            </p>
          </div>
          <div>
            <p className="text-[#666666]">Service Type</p>
            <p className="font-bold capitalize text-[#171717]">
              {listing.listingType}
            </p>
          </div>
          <div>
            <p className="text-[#666666]">Submitted</p>
            <p className="font-bold text-[#171717]">
              {formatDateShort(listing.createdAt)}
            </p>
          </div>
        </div>

        {/* Description, Highlights & Inclusions */}
        <div className="space-y-3">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-wider text-[#666666]">
              Description
            </p>
            <p className="mt-1 text-[14px] leading-relaxed text-[#333333]">
              {listing.description}
            </p>
          </div>

          {listing.highlights && listing.highlights.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {listing.highlights.map((h) => (
                <Badge key={h} tone="sand">
                  {h}
                </Badge>
              ))}
            </div>
          )}

          {listing.inclusions && listing.inclusions.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {listing.inclusions.map((inc) => (
                <Badge key={inc} tone="neutral">
                  {inc}
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Host Details & Documents */}
        <div className="rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 space-y-2">
          <p className="text-[12px] font-bold uppercase tracking-wider text-[#666666]">
            Submitted By Host
          </p>
          <div className="flex flex-wrap items-center gap-4 text-[13px]">
            <span className="font-bold text-[#171717]">
              {listing.host.fullName}
            </span>
            <span className="inline-flex items-center gap-1 text-[#056CB9]">
              <Mail className="h-3.5 w-3.5" />
              {listing.host.email}
            </span>
            {listing.host.phone && (
              <span className="inline-flex items-center gap-1 text-[#444444]">
                <Phone className="h-3.5 w-3.5 text-[#056CB9]" />
                {listing.host.phone}
              </span>
            )}
          </div>
          {listing.documents.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {listing.documents.map((docUrl, i) => (
                <a
                  key={docUrl}
                  href={docUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-[8px] border border-[#E8E7E2] bg-white px-2.5 py-1 text-[12px] font-medium text-[#056CB9] hover:underline"
                >
                  <FileText className="h-3.5 w-3.5" />
                  {listing.fileTitles?.[docUrl] || `Verification Doc ${i + 1}`}
                </a>
              ))}
            </div>
          )}
        </div>

        {listing.status === "rejected" && listing.rejectionReason && (
          <div className="rounded-[10px] border border-[#D64545]/30 bg-[#D64545]/10 px-4 py-3 text-[13px] text-[#D64545]">
            <strong>Rejection Reason:</strong> {listing.rejectionReason}
          </div>
        )}

        {/* Approval / Rejection Actions */}
        {listing.ownerType === "external" && (
          <div className="border-t border-[#E8E7E2] pt-4 space-y-3">
            {rejectOpen && (
              <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 space-y-3">
                <Textarea
                  label="Rejection Reason (Required)"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide a clear reason for the host..."
                  rows={2}
                />
                <div className="flex gap-2">
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={busy || reason.trim().length < 5}
                    onClick={async () => {
                      await onDecision(listing.id, "reject", reason.trim());
                      setRejectOpen(false);
                      setReason("");
                    }}
                  >
                    Confirm Rejection
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setRejectOpen(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              {listing.status !== "approved" && (
                <Button
                  variant="primary"
                  size="md"
                  disabled={busy}
                  onClick={() => onDecision(listing.id, "approve")}
                >
                  <Check className="h-4 w-4" />
                  Approve &amp; Publish Listing
                </Button>
              )}
              {listing.status !== "rejected" && !rejectOpen && (
                <Button
                  variant="outline"
                  size="md"
                  className="border-[#D64545]/40 text-[#D64545] hover:bg-[#D64545]/10"
                  disabled={busy}
                  onClick={() => setRejectOpen(true)}
                >
                  <X className="h-4 w-4" />
                  Reject Listing
                </Button>
              )}
              <Button variant="secondary" size="md" onClick={onClose}>
                Close
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
