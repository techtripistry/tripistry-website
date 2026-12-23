"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Landmark,
  Mail,
  MapPin,
  Phone,
  Search,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { cn, formatDateShort, formatINR } from "@/lib/utils";

export interface HostLedgerItem {
  bookingId: string;
  referenceCode: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  listingTitle: string;
  serviceType: string;
  grossAmount: number;
  commissionPercent: number;
  commissionAmount: number;
  netPayout: number;
  paymentStatus: string;
}

export interface HostLedgerRow {
  hostProfileId: string;
  hostUserId: string;
  hostName: string;
  hostEmail: string;
  hostPhone: string;
  location: string;
  hostStatus: string;
  payoutStatus: string;
  accountNumberMasked: string | null;
  ifscCode: string | null;
  panMasked: string | null;
  totalListings: number;
  approvedListings: number;
  pendingListings: number;
  bookingsCount: number;
  grossRevenue: number;
  commissionDeducted: number;
  netHostPayout: number;
  items: HostLedgerItem[];
}

export function HostLedgerSection({
  ledger,
  busyId,
  onVerifyPayout,
}: {
  ledger: HostLedgerRow[];
  busyId: string | null;
  onVerifyPayout: (
    hostUserId: string,
    status: "verified" | "rejected"
  ) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [selectedHost, setSelectedHost] = useState<HostLedgerRow | null>(null);

  const filtered = ledger.filter((row) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      row.hostName.toLowerCase().includes(q) ||
      row.hostEmail.toLowerCase().includes(q) ||
      row.location.toLowerCase().includes(q)
    );
  });

  const activeDetail = selectedHost
    ? ledger.find((h) => h.hostProfileId === selectedHost.hostProfileId) ||
      selectedHost
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[16px] border border-[#E8E7E2] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[19px] font-bold text-[#171717]">
            Complete Host Financial &amp; Booking Ledger
          </h2>
          <p className="text-[13px] text-[#666666]">
            Click any host row to inspect itemized bookings, commission deductions, net payouts, and masked bank/KYC details.
          </p>
        </div>
        <div className="w-full sm:w-72">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#929292]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search host name, email..."
              className="pl-9"
            />
          </div>
        </div>
      </div>

      <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 overflow-x-auto shadow-xs">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-[14px] text-[#666666]">
            No hosts match your search.
          </p>
        ) : (
          <table className="w-full text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#E8E7E2] text-[#666666]">
                <th className="py-2.5 pr-4">Host</th>
                <th className="py-2.5 pr-4">Host Status</th>
                <th className="py-2.5 pr-4">Payout KYC</th>
                <th className="py-2.5 pr-4">Listings</th>
                <th className="py-2.5 pr-4">Bookings</th>
                <th className="py-2.5 pr-4">Gross</th>
                <th className="py-2.5 pr-4">Commission</th>
                <th className="py-2.5">Net Payout</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((h) => (
                <tr
                  key={h.hostProfileId}
                  onClick={() => setSelectedHost(h)}
                  className="border-b border-[#E8E7E2]/60 last:border-0 hover:bg-[#EAF4FB]/35 cursor-pointer transition-colors"
                >
                  <td className="py-3 pr-4">
                    <p className="font-bold text-[#171717]">{h.hostName}</p>
                    <p className="text-[11px] text-[#666666]">{h.hostEmail}</p>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase",
                        h.hostStatus === "approved"
                          ? "bg-[#23865A]/15 text-[#23865A]"
                          : h.hostStatus === "rejected"
                          ? "bg-[#D64545]/15 text-[#D64545]"
                          : "bg-[#EAF4FB] text-[#056CB9]"
                      )}
                    >
                      {h.hostStatus.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase",
                        h.payoutStatus === "verified"
                          ? "bg-[#23865A]/15 text-[#23865A]"
                          : h.payoutStatus === "pending"
                          ? "bg-[#FEF3C7] text-[#92400E]"
                          : "bg-[#F3F4F6] text-[#666666]"
                      )}
                    >
                      {h.payoutStatus.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-3 pr-4">
                    {h.approvedListings} live / {h.totalListings} total
                  </td>
                  <td className="py-3 pr-4 font-semibold">{h.bookingsCount}</td>
                  <td className="py-3 pr-4 font-semibold">
                    {formatINR(h.grossRevenue)}
                  </td>
                  <td className="py-3 pr-4 font-semibold text-[#056CB9]">
                    {formatINR(h.commissionDeducted)}
                  </td>
                  <td className="py-3 font-bold text-[#23865A]">
                    {formatINR(h.netHostPayout)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Host Ledger Drill-Down Modal */}
      {activeDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/50 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-[20px] border border-[#E8E7E2] bg-white p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-[#E8E7E2] pb-4">
              <div>
                <Badge tone="blue">Host Financial Ledger</Badge>
                <h3 className="mt-1.5 text-[22px] font-bold text-[#171717]">
                  {activeDetail.hostName}
                </h3>
                <div className="mt-1 flex flex-wrap gap-3 text-[12px] text-[#666666]">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="h-3.5 w-3.5 text-[#056CB9]" />
                    {activeDetail.hostEmail}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-[#056CB9]" />
                    {activeDetail.hostPhone}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#056CB9]" />
                    {activeDetail.location}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHost(null)}
                aria-label="Close host ledger"
                className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E8E7E2] text-[#666666] hover:bg-[#FAF9F5] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* KPI Summary */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-3.5">
                <p className="text-[11px] text-[#666666]">Paid Bookings</p>
                <p className="text-[19px] font-bold text-[#171717]">
                  {activeDetail.bookingsCount}
                </p>
              </div>
              <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-3.5">
                <p className="text-[11px] text-[#666666]">Gross Revenue</p>
                <p className="text-[19px] font-bold text-[#171717]">
                  {formatINR(activeDetail.grossRevenue)}
                </p>
              </div>
              <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-3.5">
                <p className="text-[11px] text-[#666666]">Commission</p>
                <p className="text-[19px] font-bold text-[#056CB9]">
                  {formatINR(activeDetail.commissionDeducted)}
                </p>
              </div>
              <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-3.5">
                <p className="text-[11px] text-[#666666]">Net Host Payout</p>
                <p className="text-[19px] font-bold text-[#23865A]">
                  {formatINR(activeDetail.netHostPayout)}
                </p>
              </div>
            </div>

            {/* Encrypted Bank & KYC Summary */}
            <div className="rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1.5 text-[12px] font-bold uppercase tracking-wider text-[#666666]">
                  <Landmark className="h-3.5 w-3.5 text-[#056CB9]" />
                  Payout Bank &amp; KYC ({activeDetail.payoutStatus.replace("_", " ")})
                </p>
                {activeDetail.accountNumberMasked ? (
                  <p className="text-[13px] text-[#171717]">
                    Account: <strong>{activeDetail.accountNumberMasked}</strong> ·
                    IFSC: <strong>{activeDetail.ifscCode}</strong> · PAN:{" "}
                    <strong>{activeDetail.panMasked}</strong>
                  </p>
                ) : (
                  <p className="text-[13px] text-[#666666]">
                    Host has not submitted bank/payout details yet.
                  </p>
                )}
              </div>

              {activeDetail.accountNumberMasked &&
                activeDetail.payoutStatus !== "verified" && (
                  <div className="flex gap-2 shrink-0">
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={busyId === activeDetail.hostUserId}
                      onClick={() =>
                        onVerifyPayout(activeDetail.hostUserId, "verified")
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verify Payout KYC
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-[#D64545]/40 text-[#D64545]"
                      disabled={busyId === activeDetail.hostUserId}
                      onClick={() =>
                        onVerifyPayout(activeDetail.hostUserId, "rejected")
                      }
                    >
                      Reject
                    </Button>
                  </div>
                )}
            </div>

            {/* Itemized Booking Ledger */}
            <div className="space-y-2">
              <h4 className="text-[15px] font-bold text-[#171717]">
                Itemized Reservation Ledger ({activeDetail.items.length})
              </h4>
              {activeDetail.items.length === 0 ? (
                <p className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-6 text-center text-[13px] text-[#666666]">
                  No paid bookings recorded for this host in the selected timeframe.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-[12px] border border-[#E8E7E2]">
                  <table className="w-full text-left text-[12px]">
                    <thead className="bg-[#FAF9F5] text-[#666666]">
                      <tr>
                        <th className="p-2.5">Ref</th>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Listing</th>
                        <th className="p-2.5">Customer</th>
                        <th className="p-2.5">Gross</th>
                        <th className="p-2.5">Comm.</th>
                        <th className="p-2.5">Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeDetail.items.map((it, idx) => (
                        <tr
                          key={`${it.bookingId}-${idx}`}
                          className="border-t border-[#E8E7E2]"
                        >
                          <td className="p-2.5 font-semibold text-[#056CB9]">
                            {it.referenceCode}
                          </td>
                          <td className="p-2.5 text-[#666666]">
                            {formatDateShort(it.createdAt)}
                          </td>
                          <td className="p-2.5 font-medium text-[#171717]">
                            {it.listingTitle}
                          </td>
                          <td className="p-2.5">{it.customerName}</td>
                          <td className="p-2.5">{formatINR(it.grossAmount)}</td>
                          <td className="p-2.5 text-[#056CB9]">
                            {formatINR(it.commissionAmount)} ({it.commissionPercent}%)
                          </td>
                          <td className="p-2.5 font-bold text-[#23865A]">
                            {formatINR(it.netPayout)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
