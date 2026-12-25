"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Check, Copy, Link2, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { formatDateShort, formatINR } from "@/lib/utils";

interface HostReferralsData {
  referralCode: string;
  referredByHostCode: string | null;
  propertyLinks: Array<{
    id: string;
    title: string;
    slug: string;
    listingType: string;
    status: string;
    affiliateEnabled: boolean;
    referralUrl: string | null;
  }>;
  affiliateActivity: {
    earnerLinksCount: number;
    clicksCount: number;
    leadsCount: number;
    conversionsCount: number;
  };
  hostRecruitmentReferrals: Array<{
    id: string;
    referredHostName: string;
    referredHostEmail: string;
    referredHostStatus: string;
    status: string;
    rewardAmount: number;
    qualificationNote: string | null;
    createdAt: string;
  }>;
  ledger: Array<{
    id: string;
    commissionType: string;
    commissionSource: string;
    sourceChannel: string;
    bookingReference: string | null;
    listingTitle: string | null;
    grossItemAmount: number;
    commissionAmount: number;
    netPayoutAmount: number;
    status: string;
    createdAt: string;
  }>;
  balances: {
    pending: number;
    eligible: number;
    approved: number;
    paid: number;
    availableToRequest: number;
  };
  settings: {
    minPayoutAmount: number;
    validationPeriodDays: number;
  };
}

interface PayoutRequestRow {
  id: string;
  requestCode: string;
  grossRequestedAmount: number;
  status: string;
  createdAt: string;
}

interface ManualPayoutRow {
  id: string;
  grossAmount: number;
  otherDeductions: number;
  netPayableAmount: number;
  gstApplicable: boolean;
  gstPercent: number;
  gstAmount: number;
  paymentDate: string;
  paymentMethod: string;
  transactionReference: string;
}

const BADGE_MAP: Record<string, "blue" | "neutral" | "success" | "sand" | "danger"> = {
  approved: "success",
  paid: "success",
  eligible: "blue",
  pending: "sand",
  pending_review: "sand",
  rejected: "danger",
  voided: "neutral",
  reversed: "danger",
};

const TYPE_LABELS: Record<string, string> = {
  host_platform_fee: "Property Booking (Net Host Payout)",
  host_property_referral: "Host Property Referral Reward",
  host_recruitment: "Host-to-Host Recruitment Bonus",
};

export function HostReferralsPanel() {
  const [data, setData] = useState<HostReferralsData | null>(null);
  const [requests, setRequests] = useState<PayoutRequestRow[]>([]);
  const [payouts, setPayouts] = useState<ManualPayoutRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [reqAmount, setReqAmount] = useState("");
  const [reqNote, setReqNote] = useState("");
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [refRes, reqRes, payRes] = await Promise.all([
        fetch("/api/host/referrals"),
        fetch("/api/host/payout-requests"),
        fetch("/api/host/payouts"),
      ]);
      if (refRes.ok) setData(await refRes.json());
      if (reqRes.ok) setRequests((await reqRes.json()).requests || []);
      if (payRes.ok) setPayouts((await payRes.json()).payouts || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  async function handleRequestPayout(e: FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/host/payout-requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(reqAmount), note: reqNote || undefined }),
    });
    const json = await res.json();
    if (!res.ok) {
      setMessage({ type: "err", text: json.error || "Unable to submit request." });
      return;
    }
    setReqAmount("");
    setReqNote("");
    setMessage({ type: "ok", text: `Payout request ${json.request.requestCode} submitted.` });
    void load();
  }

  if (loading || !data) {
    return (
      <div className="rounded-2xl border border-[#E8E7E2] bg-white p-8 text-center text-sm text-[#666666]">
        Loading referrals &amp; payouts...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Host Unique Code Card */}
      <div className="rounded-2xl border border-[#E8E7E2] bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#056CB9]">
              Your Unique Host Referral Code
            </span>
            <p className="mt-1 text-xs text-[#666666] max-w-xl">
              Share your code when inviting new Hosts to Tripistry (Host-to-Host Recruitment) or share property referral links below to track direct bookings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => copy(data.referralCode, "host-code")}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#056CB9]/40 bg-[#EAF4FB] px-5 py-3 font-mono text-lg font-bold tracking-widest text-[#056CB9]"
          >
            {data.referralCode || "Pending"}
            {copiedKey === "host-code" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Earner Affiliate Links", value: data.affiliateActivity.earnerLinksCount },
            { label: "Affiliate Clicks", value: data.affiliateActivity.clicksCount },
            { label: "Affiliate Leads", value: data.affiliateActivity.leadsCount },
            { label: "Affiliate Bookings", value: data.affiliateActivity.conversionsCount },
          ].map((k) => (
            <div key={k.label} className="rounded-xl border border-[#E8E7E2] bg-[#FAF9F5] p-3.5">
              <div className="text-xs text-[#666666]">{k.label}</div>
              <div className="mt-1 text-xl font-bold text-[#171717]">{k.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Property Referral Links */}
      <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
        <div className="flex items-center gap-2 border-b border-[#E8E7E2] px-5 py-4">
          <Link2 className="h-4 w-4 text-[#056CB9]" />
          <h3 className="text-sm font-bold text-[#171717]">Property Referral Links</h3>
        </div>
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-[#E8E7E2] bg-[#FAF9F5] text-xs uppercase text-[#666666]">
            <tr>
              <th className="px-4 py-3">Property</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Share Link</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E7E2]">
            {data.propertyLinks.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-[#666666]">
                  No properties added yet.
                </td>
              </tr>
            ) : (
              data.propertyLinks.map((pl) => (
                <tr key={pl.id}>
                  <td className="px-4 py-3 font-medium text-[#171717]">{pl.title}</td>
                  <td className="px-4 py-3 text-xs uppercase text-[#666666]">{pl.listingType}</td>
                  <td className="px-4 py-3">
                    <Badge tone={BADGE_MAP[pl.status] || "neutral"}>
                      {pl.status.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {pl.referralUrl ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => copy(pl.referralUrl!, pl.id)}
                      >
                        {copiedKey === pl.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copiedKey === pl.id ? "Copied" : "Copy Link"}
                      </Button>
                    ) : (
                      <span className="text-xs text-[#888888]">—</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Host-to-Host Recruitment Referrals (Separate from Earner affiliate commissions) */}
      <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
        <div className="flex items-center gap-2 border-b border-[#E8E7E2] px-5 py-4">
          <Users className="h-4 w-4 text-[#056CB9]" />
          <div>
            <h3 className="text-sm font-bold text-[#171717]">Host-to-Host Recruitment Referrals</h3>
            <p className="text-xs text-[#666666]">Tracked separately from Earner affiliate commissions.</p>
          </div>
        </div>
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="border-b border-[#E8E7E2] bg-[#FAF9F5] text-xs uppercase text-[#666666]">
            <tr>
              <th className="px-4 py-3">Invited Host</th>
              <th className="px-4 py-3">Host Status</th>
              <th className="px-4 py-3">Reward Status</th>
              <th className="px-4 py-3 text-right">Reward</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E7E2]">
            {data.hostRecruitmentReferrals.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-[#666666]">
                  No hosts invited with {data.referralCode || "your code"} yet.
                </td>
              </tr>
            ) : (
              data.hostRecruitmentReferrals.map((hr) => (
                <tr key={hr.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#171717]">{hr.referredHostName}</div>
                    <div className="text-xs text-[#666666]">{hr.referredHostEmail}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={BADGE_MAP[hr.referredHostStatus] || "neutral"}>
                      {hr.referredHostStatus.replace("_", " ")}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={BADGE_MAP[hr.status] || "neutral"}>{hr.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold">{formatINR(hr.rewardAmount)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Balances, Payout Request & History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E8E7E2] bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#056CB9]" />
            <h3 className="text-sm font-bold text-[#171717]">Request Manual Payout</h3>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg bg-[#FAF9F5] p-3 border border-[#E8E7E2]">
              <div className="text-[#666666]">Pending</div>
              <div className="mt-0.5 text-base font-bold">{formatINR(data.balances.pending)}</div>
            </div>
            <div className="rounded-lg bg-[#EAF4FB] p-3 border border-[#056CB9]/20">
              <div className="text-[#056CB9]">Available to Request</div>
              <div className="mt-0.5 text-base font-bold text-[#056CB9]">
                {formatINR(data.balances.availableToRequest)}
              </div>
            </div>
          </div>

          {message && (
            <div className={`rounded-lg px-3 py-2 text-xs ${message.type === "ok" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-red-50 text-red-700 border border-red-200"}`}>
              {message.text}
            </div>
          )}

          <form onSubmit={handleRequestPayout} className="space-y-3">
            <Input
              label={`Amount (₹ · min ₹${data.settings.minPayoutAmount})`}
              type="number"
              required
              min={data.settings.minPayoutAmount}
              value={reqAmount}
              onChange={(e) => setReqAmount(e.target.value)}
            />
            <Input
              label="Note (optional)"
              value={reqNote}
              onChange={(e) => setReqNote(e.target.value)}
            />
            <Button
              type="submit"
              variant="primary"
              fullWidth
              disabled={data.balances.availableToRequest < data.settings.minPayoutAmount}
            >
              Submit Payout Request
            </Button>
          </form>

          {requests.length > 0 && (
            <div className="border-t border-[#E8E7E2] pt-3 space-y-2">
              <div className="text-xs font-semibold text-[#666666]">Recent Requests</div>
              {requests.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-lg border border-[#E8E7E2] p-2.5 text-xs">
                  <div>
                    <div className="font-mono font-semibold">{r.requestCode}</div>
                    <div className="text-[#666666]">{formatDateShort(r.createdAt)}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">{formatINR(r.grossRequestedAmount)}</div>
                    <Badge tone={BADGE_MAP[r.status] || "neutral"}>{r.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
          <div className="border-b border-[#E8E7E2] px-5 py-4">
            <h3 className="text-sm font-bold text-[#171717]">Completed Payout History</h3>
          </div>
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
              <tr>
                <th className="px-4 py-2.5">Date / Ref</th>
                <th className="px-4 py-2.5 text-right">Gross</th>
                <th className="px-4 py-2.5 text-right">Deductions</th>
                <th className="px-4 py-2.5 text-right">Net Paid</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E7E2]">
              {payouts.length === 0 ? (
                <tr><td colSpan={4} className="px-4 py-8 text-center text-[#666666]">No completed payouts yet.</td></tr>
              ) : payouts.map((p) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5">
                    <div className="font-semibold">{p.paymentDate}</div>
                    <div className="font-mono text-[#666666]">{p.transactionReference}</div>
                  </td>
                  <td className="px-4 py-2.5 text-right">{formatINR(p.grossAmount)}</td>
                  <td className="px-4 py-2.5 text-right text-red-700">{formatINR(p.otherDeductions)}</td>
                  <td className="px-4 py-2.5 text-right font-bold text-[#056CB9]">{formatINR(p.netPayableAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Host Ledger */}
      <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
        <div className="border-b border-[#E8E7E2] px-5 py-4">
          <h3 className="text-sm font-bold text-[#171717]">Host Earnings &amp; Referral Ledger</h3>
        </div>
        <table className="w-full min-w-[660px] text-left text-xs">
          <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
            <tr>
              <th className="px-4 py-2.5">Date / Ref</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Item</th>
              <th className="px-4 py-2.5 text-right">Net Amount</th>
              <th className="px-4 py-2.5">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E7E2]">
            {data.ledger.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-6 text-center text-[#666666]">No ledger entries yet.</td></tr>
            ) : data.ledger.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-2.5">
                  <div className="font-mono font-semibold">{l.bookingReference || "—"}</div>
                  <div className="text-[#666666]">{formatDateShort(l.createdAt)}</div>
                </td>
                <td className="px-4 py-2.5">{TYPE_LABELS[l.commissionType] || l.commissionType}</td>
                <td className="px-4 py-2.5">{l.listingTitle || "Host Recruitment"}</td>
                <td className="px-4 py-2.5 text-right font-bold text-[#056CB9]">{formatINR(l.netPayoutAmount)}</td>
                <td className="px-4 py-2.5"><Badge tone={BADGE_MAP[l.status] || "neutral"}>{l.status}</Badge></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
