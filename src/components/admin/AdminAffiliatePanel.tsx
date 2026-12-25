"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Check, Download, Eye, Link2, Percent, RotateCcw, Search, Settings, Users, Wallet, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { cn, formatDateShort, formatINR } from "@/lib/utils";

type SubTab = "rules" | "earners" | "referrals" | "payouts" | "reports";

interface RuleRow {
  id: string;
  ruleKind: "host_platform_fee" | "earner_affiliate";
  recipientRole: "HOST" | "EARNER";
  serviceType: "stay" | "experience" | "rental" | "store";
  commissionPercent: number;
  description: string | null;
  isActive: boolean;
}

interface ReferralSettings {
  cookieDurationDays: number;
  validationPeriodDays: number;
  allowSelfReferral: boolean;
  earnerAutoApprove: boolean;
  minPayoutAmount: number;
}

interface EarnerRow {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  referralCode: string;
  status: string;
  payoutStatus: string | null;
  accountNumberMasked: string | null;
  ifscCode: string | null;
  gstin: string | null;
  linksCount: number;
  clicksCount: number;
  conversionsCount: number;
  pendingAmount: number;
  eligibleAmount: number;
  approvedAmount: number;
  paidAmount: number;
}

interface PayoutRequestRow {
  id: string;
  requestCode: string;
  recipientRole: "HOST" | "EARNER";
  recipientUserId: string;
  recipientName: string;
  recipientEmail: string;
  recipientCode: string;
  grossRequestedAmount: number;
  status: string;
  payoutSnapshot: { bankName?: string; accountNumberMasked?: string; ifscCode?: string; gstin?: string } | null;
  createdAt: string;
}

interface ManualPayoutRecord {
  id: string;
  recipientRole: "HOST" | "EARNER";
  recipientName: string;
  recipientCode: string;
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

interface LedgerEntry {
  id: string;
  commissionType: string;
  commissionSource?: string;
  sourceChannel: string;
  bookingReference: string | null;
  listingTitle: string | null;
  serviceType?: string | null;
  ownerType?: string | null;
  recipientRole: string;
  recipientName: string;
  recipientEmail?: string;
  recipientCode: string;
  grossItemAmount?: number;
  ruleCalculationType?: string;
  rulePercent?: number;
  ruleFixedAmount?: number;
  commissionAmount: number;
  netPayoutAmount: number;
  status: string;
  eligibleAt?: string | null;
  reversalReason?: string | null;
  notes?: string | null;
  createdAt: string;
}

const BADGE_MAP: Record<string, "blue" | "neutral" | "success" | "sand" | "danger"> = {
  approved: "success",
  paid: "success",
  verified: "success",
  eligible: "blue",
  pending: "sand",
  pending_review: "sand",
  rejected: "danger",
  suspended: "danger",
  voided: "neutral",
  reversed: "danger",
};

export function AdminAffiliatePanel() {
  const [subTab, setSubTab] = useState<SubTab>("rules");
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [rules, setRules] = useState<RuleRow[]>([]);
  const [settings, setSettings] = useState<ReferralSettings>({
    cookieDurationDays: 30,
    validationPeriodDays: 7,
    allowSelfReferral: false,
    earnerAutoApprove: false,
    minPayoutAmount: 500,
  });
  const [earners, setEarners] = useState<EarnerRow[]>([]);
  const [referrals, setReferrals] = useState<{
    hostCodes: Array<{ id: string; fullName: string; email: string; referralCode: string | null; referredByHostCode: string | null; status: string; listingsCount: number }>;
    affiliateLinks: Array<{ id: string; linkCode: string; earnerName: string; earnerCode: string; listingTitle: string; listingType: string; ownerType: string; defaultSource: string | null; clicksCount: number; leadsCount: number; conversionsCount: number }>;
    hostRecruitments: Array<{ id: string; referrerCode: string; referrerName: string; referredName: string; referredStatus: string; status: string; rewardAmount: number }>;
    channelBreakdown?: Array<{ referralSource: string; channel: string; clicks: number; conversions: number }>;
  }>({ hostCodes: [], affiliateLinks: [], hostRecruitments: [], channelBreakdown: [] });
  const [ledgerEntries, setLedgerEntries] = useState<LedgerEntry[]>([]);
  const [detailLedgerEntry, setDetailLedgerEntry] = useState<LedgerEntry | null>(null);
  const [rejectModal, setRejectModal] = useState<{
    id: string;
    bookingReference: string | null;
    recipientName: string;
  } | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [payoutTotals, setPayoutTotals] = useState({ pending: 0, eligible: 0, approved: 0, paid: 0 });
  const [payoutRequests, setPayoutRequests] = useState<PayoutRequestRow[]>([]);
  const [payoutRecords, setPayoutRecords] = useState<ManualPayoutRecord[]>([]);
  const [reportRange, setReportRange] = useState("all_time");
  const [reportData, setReportData] = useState<{ earners: Array<Record<string, unknown>>; hosts: Array<Record<string, unknown>> }>({ earners: [], hosts: [] });

  const [rateDrafts, setRateDrafts] = useState<Record<string, string>>({});

  // Search, Filter & Sort controls
  const [earnerSearch, setEarnerSearch] = useState("");
  const [earnerStatusFilter, setEarnerStatusFilter] = useState("all");
  const [earnerSort, setEarnerSort] = useState<"conversions_desc" | "paid_desc" | "clicks_desc" | "name_asc">("conversions_desc");

  const [refSearch, setRefSearch] = useState("");
  const [refSort, setRefSort] = useState<"clicks_desc" | "conversions_desc" | "name_asc">("clicks_desc");

  const [payoutReqSearch, setPayoutReqSearch] = useState("");
  const [payoutReqStatus, setPayoutReqStatus] = useState("all");
  const [payoutReqSort, setPayoutReqSort] = useState<"newest" | "amount_desc" | "amount_asc">("newest");

  const [ledgerSearch, setLedgerSearch] = useState("");
  const [ledgerStatus, setLedgerStatus] = useState("all");
  const [ledgerSort, setLedgerSort] = useState<"newest" | "amount_desc" | "amount_asc">("newest");

  const filteredEarners = useMemo(() => {
    const q = earnerSearch.trim().toLowerCase();
    return [...earners]
      .filter((e) => {
        if (earnerStatusFilter !== "all" && e.status !== earnerStatusFilter) return false;
        if (!q) return true;
        return (
          e.fullName.toLowerCase().includes(q) ||
          e.email.toLowerCase().includes(q) ||
          e.referralCode.toLowerCase().includes(q) ||
          e.city.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (earnerSort === "paid_desc") return b.paidAmount - a.paidAmount;
        if (earnerSort === "clicks_desc") return b.clicksCount - a.clicksCount;
        if (earnerSort === "name_asc") return a.fullName.localeCompare(b.fullName);
        return b.conversionsCount - a.conversionsCount;
      });
  }, [earners, earnerSearch, earnerStatusFilter, earnerSort]);

  const filteredHostCodes = useMemo(() => {
    const q = refSearch.trim().toLowerCase();
    return referrals.hostCodes.filter((h) => {
      if (!q) return true;
      return (
        h.fullName.toLowerCase().includes(q) ||
        h.email.toLowerCase().includes(q) ||
        (h.referralCode || "").toLowerCase().includes(q)
      );
    });
  }, [referrals.hostCodes, refSearch]);

  const filteredAffiliateLinks = useMemo(() => {
    const q = refSearch.trim().toLowerCase();
    return [...referrals.affiliateLinks]
      .filter((al) => {
        if (!q) return true;
        return (
          al.earnerName.toLowerCase().includes(q) ||
          al.earnerCode.toLowerCase().includes(q) ||
          al.listingTitle.toLowerCase().includes(q) ||
          al.linkCode.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (refSort === "conversions_desc") return b.conversionsCount - a.conversionsCount;
        if (refSort === "name_asc") return a.listingTitle.localeCompare(b.listingTitle);
        return b.clicksCount - a.clicksCount;
      });
  }, [referrals.affiliateLinks, refSearch, refSort]);

  const channelChartData = useMemo(() => {
    return (referrals.channelBreakdown || []).slice(0, 8).map((cb) => ({
      name: `${cb.referralSource.replace(/_/g, " ")} (${cb.channel})`,
      clicks: cb.clicks,
      conversions: cb.conversions,
    }));
  }, [referrals.channelBreakdown]);

  const filteredPayoutRequests = useMemo(() => {
    const q = payoutReqSearch.trim().toLowerCase();
    return [...payoutRequests]
      .filter((pr) => {
        if (payoutReqStatus !== "all" && pr.status !== payoutReqStatus) return false;
        if (!q) return true;
        return (
          pr.requestCode.toLowerCase().includes(q) ||
          pr.recipientName.toLowerCase().includes(q) ||
          pr.recipientEmail.toLowerCase().includes(q) ||
          pr.recipientCode.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (payoutReqSort === "amount_desc") return b.grossRequestedAmount - a.grossRequestedAmount;
        if (payoutReqSort === "amount_asc") return a.grossRequestedAmount - b.grossRequestedAmount;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [payoutRequests, payoutReqSearch, payoutReqStatus, payoutReqSort]);

  const filteredLedgerEntries = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    return [...ledgerEntries]
      .filter((le) => {
        if (ledgerStatus !== "all" && le.status !== ledgerStatus) return false;
        if (!q) return true;
        return (
          (le.bookingReference || "").toLowerCase().includes(q) ||
          le.recipientName.toLowerCase().includes(q) ||
          le.recipientCode.toLowerCase().includes(q) ||
          le.sourceChannel.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (ledgerSort === "amount_desc") return b.netPayoutAmount - a.netPayoutAmount;
        if (ledgerSort === "amount_asc") return a.netPayoutAmount - b.netPayoutAmount;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [ledgerEntries, ledgerSearch, ledgerStatus, ledgerSort]);

  // Record Manual Payout Modal/Form
  const [payModal, setPayModal] = useState<PayoutRequestRow | null>(null);
  const [payForm, setPayForm] = useState({
    grossAmount: "",
    otherDeductions: "0",
    otherDeductionNotes: "",
    gstApplicable: false,
    gstPercent: "18",
    recipientGstin: "",
    paymentDate: new Date().toISOString().slice(0, 10),
    paymentMethod: "bank_transfer",
    transactionReference: "",
    adminNotes: "",
  });

  const flash = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [rulesRes, setRes, earRes, refRes, payRes, repRes, ledRes] = await Promise.all([
        fetch("/api/admin/commissions"),
        fetch("/api/admin/referral-settings"),
        fetch("/api/admin/earners"),
        fetch("/api/admin/referrals"),
        fetch("/api/admin/payouts"),
        fetch(`/api/admin/reports/referrals?range=${reportRange}`),
        fetch("/api/admin/commission-ledger"),
      ]);
      if (rulesRes.ok) {
        const fetchedRules: RuleRow[] = (await rulesRes.json()).rules || [];
        setRules(fetchedRules);
        const drafts: Record<string, string> = {};
        for (const r of fetchedRules) {
          if (r.ruleKind === "earner_affiliate") {
            drafts[r.serviceType] = String(r.commissionPercent);
          }
        }
        setRateDrafts(drafts);
      }
      if (setRes.ok) {
        const s = (await setRes.json()).settings;
        if (s) setSettings(s);
      }
      if (earRes.ok) setEarners((await earRes.json()).earners || []);
      if (refRes.ok) setReferrals(await refRes.json());
      if (payRes.ok) {
        const pj = await payRes.json();
        setPayoutTotals(pj.totals || { pending: 0, eligible: 0, approved: 0, paid: 0 });
        setPayoutRequests(pj.requests || []);
        setPayoutRecords(pj.records || []);
      }
      if (repRes.ok) setReportData(await repRes.json());
      if (ledRes.ok) setLedgerEntries((await ledRes.json()).entries || []);
    } finally {
      setLoading(false);
    }
  }, [reportRange]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function saveSettings(e: FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/referral-settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (!res.ok) return flash("err", "Failed to save referral settings.");
    flash("ok", "Global referral settings saved.");
    void loadAll();
  }

  async function saveServiceRate(r: RuleRow, nextActive?: boolean) {
    const pct = Number(rateDrafts[r.serviceType] ?? r.commissionPercent);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      return flash("err", "Commission percentage must be between 0 and 100.");
    }
    const res = await fetch("/api/admin/commissions", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ruleKind: "earner_affiliate",
        serviceType: r.serviceType,
        commissionPercent: pct,
        isActive: nextActive ?? r.isActive,
      }),
    });
    if (!res.ok) return flash("err", "Failed to save commission percentage.");
    flash("ok", `Updated ${r.serviceType} Earner commission to ${pct}%.`);
    void loadAll();
  }

  async function updateEarnerStatus(id: string, status: "approved" | "rejected" | "suspended") {
    const rejectionReason =
      status === "rejected"
        ? window.prompt("Enter rejection reason (min 5 chars):") || ""
        : undefined;
    if (status === "rejected" && (!rejectionReason || rejectionReason.length < 5)) return;

    const res = await fetch(`/api/admin/earners/${id}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, rejectionReason }),
    });
    const json = await res.json();
    if (!res.ok) return flash("err", json.error || "Unable to update earner status.");
    flash("ok", `Earner marked ${status}.`);
    void loadAll();
  }

  async function updateEarnerKycStatus(userId: string, status: "verified" | "rejected") {
    const res = await fetch(`/api/admin/earners/${userId}/payout-status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (!res.ok) return flash("err", json.error || "Unable to update earner KYC status.");
    flash("ok", `Earner payout KYC marked ${status}.`);
    void loadAll();
  }

  async function updateLedgerStatus(
    id: string,
    status: "approved" | "rejected" | "voided" | "reversed",
    notes?: string
  ) {
    const res = await fetch("/api/admin/commission-ledger", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, notes }),
    });
    const json = await res.json();
    if (!res.ok) return flash("err", json.error || "Unable to update commission status.");
    flash("ok", `Commission marked ${status}.`);
    void loadAll();
  }

  async function submitRejectLedger(e: FormEvent) {
    e.preventDefault();
    if (!rejectModal) return;
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      return flash("err", "Please enter a rejection reason (at least 3 characters).");
    }
    await updateLedgerStatus(rejectModal.id, "rejected", reason);
    setRejectModal(null);
    setRejectReason("");
  }

  async function decidePayoutRequest(id: string, status: "approved" | "rejected") {
    const note = window.prompt(`Optional note for ${status}:`) || undefined;
    const res = await fetch(`/api/admin/payouts/${id}/decision`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status, note }),
    });
    if (!res.ok) return flash("err", "Unable to update payout request.");
    flash("ok", `Payout request ${status}.`);
    void loadAll();
  }

  async function submitManualPayout(e: FormEvent) {
    e.preventDefault();
    if (!payModal) return;
    const res = await fetch("/api/admin/payouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        payoutRequestId: payModal.id,
        recipientRole: payModal.recipientRole,
        recipientUserId: payModal.recipientUserId,
        grossAmount: Number(payForm.grossAmount),
        otherDeductions: Number(payForm.otherDeductions) || 0,
        otherDeductionNotes: payForm.otherDeductionNotes || undefined,
        gstApplicable: payForm.gstApplicable,
        gstPercent: Number(payForm.gstPercent) || 0,
        recipientGstin: payForm.recipientGstin || undefined,
        paymentDate: payForm.paymentDate,
        paymentMethod: payForm.paymentMethod,
        transactionReference: payForm.transactionReference,
        adminNotes: payForm.adminNotes || undefined,
      }),
    });
    const json = await res.json();
    if (!res.ok) return flash("err", json.error || "Unable to record payout.");
    setPayModal(null);
    flash("ok", "Manual payout recorded & confirmation email sent!");
    void loadAll();
  }

  const grossPreview = Math.max(0, Number(payForm.grossAmount) || 0);
  const otherPreview = Math.max(0, Number(payForm.otherDeductions) || 0);
  const netPreview = Math.max(0, grossPreview - otherPreview);
  const gstPreview = payForm.gstApplicable
    ? Math.round((grossPreview * (Number(payForm.gstPercent) || 0)) / 100)
    : 0;

  return (
    <div className="space-y-5">
      {toast && (
        <div
          className={cn(
            "rounded-xl border px-4 py-3 text-sm",
            toast.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          )}
        >
          {toast.text}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { id: "rules" as SubTab, label: "Commission Rules & Settings", icon: Percent },
          { id: "earners" as SubTab, label: `Earners (${earners.length})`, icon: Users },
          { id: "referrals" as SubTab, label: "Codes & Affiliate Links", icon: Link2 },
          { id: "payouts" as SubTab, label: `Manual Payouts (${payoutRequests.filter((r) => r.status === "pending").length})`, icon: Wallet },
          { id: "reports" as SubTab, label: "Referral Reports", icon: Download },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition",
              subTab === t.id
                ? "border-[#056CB9] bg-[#056CB9] text-white"
                : "border-[#E8E7E2] bg-white text-[#444444] hover:border-[#056CB9]/40"
            )}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-[#E8E7E2] bg-white p-8 text-center text-sm text-[#666666]">
          Loading affiliate module...
        </div>
      ) : null}

      {/* RULES & GLOBAL SETTINGS */}
      {!loading && subTab === "rules" && (
        <div className="space-y-6">
          <form onSubmit={saveSettings} className="rounded-2xl border border-[#E8E7E2] bg-white p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-[#056CB9]" />
              <h3 className="text-sm font-bold text-[#171717]">Global Referral &amp; Attribution Settings</h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input label="Cookie Duration (days)" type="number" min={1} max={365} value={settings.cookieDurationDays} onChange={(e) => setSettings({ ...settings, cookieDurationDays: Number(e.target.value) })} />
              <Input label="Validation Window (days)" type="number" min={0} max={90} value={settings.validationPeriodDays} onChange={(e) => setSettings({ ...settings, validationPeriodDays: Number(e.target.value) })} />
              <Input label="Min Payout Amount (₹)" type="number" min={0} value={settings.minPayoutAmount} onChange={(e) => setSettings({ ...settings, minPayoutAmount: Number(e.target.value) })} />
            </div>
            <div className="flex flex-wrap gap-5 text-xs text-[#444444]">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={settings.earnerAutoApprove} onChange={(e) => setSettings({ ...settings, earnerAutoApprove: e.target.checked })} />
                Auto-approve new Earner accounts
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={settings.allowSelfReferral} onChange={(e) => setSettings({ ...settings, allowSelfReferral: e.target.checked })} />
                Allow self-referrals (recommended: OFF)
              </label>
            </div>
            <Button type="submit" variant="primary" size="sm">Save Settings</Button>
          </form>

          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <div className="border-b border-[#E8E7E2] px-5 py-4">
              <h3 className="text-sm font-bold text-[#171717]">Earner Commission Percentage by Service Type</h3>
              <p className="mt-0.5 text-xs text-[#666666]">
                Configure the affiliate commission percentage earners receive on confirmed purchases made through their referral links.
              </p>
            </div>
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
                <tr>
                  <th className="px-4 py-3">Service Type</th>
                  <th className="px-4 py-3">Commission (%)</th>
                  <th className="px-4 py-3 text-center">Active</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {rules
                  .filter((r) => r.ruleKind === "earner_affiliate")
                  .map((r) => (
                    <tr key={r.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold uppercase text-[#171717]">{r.serviceType}</div>
                        <div className="text-[#666666]">{r.description || `Earner referral commission for ${r.serviceType}`}</div>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          step="0.25"
                          value={rateDrafts[r.serviceType] ?? String(r.commissionPercent)}
                          onChange={(e) =>
                            setRateDrafts((prev) => ({
                              ...prev,
                              [r.serviceType]: e.target.value,
                            }))
                          }
                          className="h-9 w-24 rounded-lg border border-[#E8E7E2] bg-white px-2.5 text-sm font-semibold text-[#171717] focus:border-[#056CB9] focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button type="button" onClick={() => saveServiceRate(r, !r.isActive)}>
                          <Badge tone={r.isActive ? "success" : "neutral"}>{r.isActive ? "ON" : "OFF"}</Badge>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button type="button" variant="primary" size="sm" onClick={() => saveServiceRate(r)}>
                          Save
                        </Button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EARNERS */}
      {!loading && subTab === "earners" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8E7E2] bg-white p-3.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
              <input
                type="search"
                value={earnerSearch}
                onChange={(e) => setEarnerSearch(e.target.value)}
                placeholder="Search earner name, email, ERN code, or city..."
                className="h-9 w-full rounded-xl border border-[#E8E7E2] bg-[#FAF9F5] pl-9 pr-3 text-xs text-[#171717] placeholder:text-[#888888] focus:border-[#056CB9] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={earnerStatusFilter}
                onChange={(e) => setEarnerStatusFilter(e.target.value)}
                aria-label="Filter earners by status"
                className="h-9 rounded-xl border border-[#E8E7E2] bg-white px-3 text-xs font-medium text-[#171717] focus:border-[#056CB9] focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="pending_review">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="suspended">Suspended</option>
              </select>
              <select
                value={earnerSort}
                onChange={(e) => setEarnerSort(e.target.value as typeof earnerSort)}
                aria-label="Sort earners"
                className="h-9 rounded-xl border border-[#E8E7E2] bg-white px-3 text-xs font-medium text-[#171717] focus:border-[#056CB9] focus:outline-none"
              >
                <option value="conversions_desc">Most Sales</option>
                <option value="clicks_desc">Most Clicks</option>
                <option value="paid_desc">Highest Paid</option>
                <option value="name_asc">Name (A–Z)</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
                <tr>
                  <th className="px-4 py-3">Earner / Code</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Clicks / Sales</th>
                  <th className="px-4 py-3 text-right">Pending</th>
                  <th className="px-4 py-3 text-right">Eligible/Appr.</th>
                  <th className="px-4 py-3 text-right">Paid</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {filteredEarners.length === 0 ? (
                  <tr><td colSpan={7} className="px-4 py-8 text-center text-[#666666]">No Earners match the current filter.</td></tr>
                ) : filteredEarners.map((e) => (
                <tr key={e.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-[#171717]">{e.fullName}</div>
                    <div className="text-[#666666]">{e.email} · <span className="font-mono font-bold text-[#056CB9]">{e.referralCode}</span></div>
                  </td>
                  <td className="px-4 py-3"><Badge tone={BADGE_MAP[e.status] || "neutral"}>{e.status.replace("_", " ")}</Badge></td>
                  <td className="px-4 py-3 text-right">{e.clicksCount} / <strong>{e.conversionsCount}</strong></td>
                  <td className="px-4 py-3 text-right">{formatINR(e.pendingAmount)}</td>
                  <td className="px-4 py-3 text-right font-semibold text-[#056CB9]">{formatINR(e.eligibleAmount + e.approvedAmount)}</td>
                  <td className="px-4 py-3 text-right">{formatINR(e.paidAmount)}</td>
                  <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                    {e.status !== "approved" && (
                      <Button variant="primary" size="sm" onClick={() => updateEarnerStatus(e.id, "approved")}>Approve</Button>
                    )}
                    {e.status === "pending_review" && (
                      <Button variant="outline" size="sm" onClick={() => updateEarnerStatus(e.id, "rejected")}>Reject</Button>
                    )}
                    {e.status === "approved" && (
                      <Button variant="outline" size="sm" onClick={() => updateEarnerStatus(e.id, "suspended")}>Suspend</Button>
                    )}
                    {e.payoutStatus === "pending" && (
                      <>
                        <Button variant="secondary" size="sm" onClick={() => updateEarnerKycStatus(e.userId, "verified")}>Verify KYC</Button>
                        <Button variant="outline" size="sm" onClick={() => updateEarnerKycStatus(e.userId, "rejected")}>Reject KYC</Button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </div>
      )}

      {/* CODES & AFFILIATE LINKS */}
      {!loading && subTab === "referrals" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8E7E2] bg-white p-3.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666666]" />
              <input
                type="search"
                value={refSearch}
                onChange={(e) => setRefSearch(e.target.value)}
                placeholder="Search host, earner, TRP/ERN code, property, or link code..."
                className="h-9 w-full rounded-xl border border-[#E8E7E2] bg-[#FAF9F5] pl-9 pr-3 text-xs text-[#171717] placeholder:text-[#888888] focus:border-[#056CB9] focus:bg-white focus:outline-none"
              />
            </div>
            <select
              value={refSort}
              onChange={(e) => setRefSort(e.target.value as typeof refSort)}
              aria-label="Sort affiliate links"
              className="h-9 rounded-xl border border-[#E8E7E2] bg-white px-3 text-xs font-medium text-[#171717] focus:border-[#056CB9] focus:outline-none"
            >
              <option value="clicks_desc">Most Clicks</option>
              <option value="conversions_desc">Most Sales</option>
              <option value="name_asc">Property (A–Z)</option>
            </select>
          </div>

          {channelChartData.length > 0 && (
            <div className="rounded-2xl border border-[#E8E7E2] bg-white p-5">
              <div className="mb-3">
                <h3 className="text-sm font-bold text-[#171717]">Referral Traffic &amp; Conversion Funnel</h3>
                <p className="text-xs text-[#666666]">Clicks vs. confirmed conversions across tracked referral sources and channels</p>
              </div>
              <ChartContainer
                config={{
                  clicks: { label: "Clicks", color: "#056CB9" },
                  conversions: { label: "Conversions", color: "#23865A" },
                }}
                className="h-[240px] w-full"
              >
                <BarChart data={channelChartData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#E8E7E2" strokeDasharray="3 3" />
                  <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "#666666" }} />
                  <YAxis tickLine={false} axisLine={false} width={36} tick={{ fontSize: 11, fill: "#666666" }} allowDecimals={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <ChartLegend content={<ChartLegendContent />} />
                  <Bar dataKey="clicks" fill="#056CB9" radius={[6, 6, 0, 0]} maxBarSize={32} />
                  <Bar dataKey="conversions" fill="#23865A" radius={[6, 6, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ChartContainer>
            </div>
          )}

          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#E8E7E2] font-bold text-sm">Host Referral Codes (TRP-XXXXX)</div>
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
                <tr><th className="px-4 py-2.5">Host</th><th className="px-4 py-2.5">Code</th><th className="px-4 py-2.5">Recruited By</th><th className="px-4 py-2.5 text-right">Listings</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {filteredHostCodes.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-[#666666]">No host codes match your search.</td></tr>
                ) : filteredHostCodes.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-2.5"><strong>{h.fullName}</strong> · {h.email}</td>
                    <td className="px-4 py-2.5 font-mono font-bold text-[#056CB9]">{h.referralCode || "—"}</td>
                    <td className="px-4 py-2.5 font-mono text-[#666666]">{h.referredByHostCode || "Direct"}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{h.listingsCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#E8E7E2] font-bold text-sm">Earner Affiliate Links</div>
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
                <tr><th className="px-4 py-2.5">Earner</th><th className="px-4 py-2.5">Property</th><th className="px-4 py-2.5">Link</th><th className="px-4 py-2.5 text-right">Clicks / Leads / Sales</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {filteredAffiliateLinks.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-[#666666]">No affiliate links match your search.</td></tr>
                ) : filteredAffiliateLinks.map((al) => (
                  <tr key={al.id}>
                    <td className="px-4 py-2.5">{al.earnerName} <span className="font-mono text-[#056CB9]">({al.earnerCode})</span></td>
                    <td className="px-4 py-2.5">{al.listingTitle}</td>
                    <td className="px-4 py-2.5 font-mono">/r/{al.linkCode}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{al.clicksCount} / {al.leadsCount} / <strong>{al.conversionsCount}</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#E8E7E2] font-bold text-sm">Traffic Source &amp; Channel Analytics</div>
            <table className="w-full min-w-[520px] text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
                <tr><th className="px-4 py-2.5">Source</th><th className="px-4 py-2.5">Channel</th><th className="px-4 py-2.5 text-right">Clicks</th><th className="px-4 py-2.5 text-right">Conversions</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {!referrals.channelBreakdown?.length ? (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-[#666666]">No tracked referral clicks yet.</td></tr>
                ) : referrals.channelBreakdown.map((cb, idx) => (
                  <tr key={`${cb.referralSource}-${cb.channel}-${idx}`}>
                    <td className="px-4 py-2.5 font-medium">{cb.referralSource.replace(/_/g, " ")}</td>
                    <td className="px-4 py-2.5 capitalize">{cb.channel}</td>
                    <td className="px-4 py-2.5 text-right">{cb.clicks}</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-emerald-700">{cb.conversions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MANUAL PAYOUTS */}
      {!loading && subTab === "payouts" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Pending Ledger", value: formatINR(payoutTotals.pending) },
              { label: "Eligible", value: formatINR(payoutTotals.eligible) },
              { label: "Approved", value: formatINR(payoutTotals.approved) },
              { label: "Total Paid", value: formatINR(payoutTotals.paid) },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-[#E8E7E2] bg-white p-4">
                <div className="text-xs text-[#666666]">{k.label}</div>
                <div className="mt-1 text-lg font-bold text-[#171717]">{k.value}</div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-[#E8E7E2]">
              <span className="font-bold text-sm">Payout Requests</span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={payoutReqSearch}
                  onChange={(e) => setPayoutReqSearch(e.target.value)}
                  placeholder="Search request or recipient..."
                  className="h-8 w-48 rounded-lg border border-[#E8E7E2] bg-[#FAF9F5] px-2.5 text-xs focus:border-[#056CB9] focus:bg-white focus:outline-none"
                />
                <select
                  value={payoutReqStatus}
                  onChange={(e) => setPayoutReqStatus(e.target.value)}
                  aria-label="Filter payout requests by status"
                  className="h-8 rounded-lg border border-[#E8E7E2] bg-white px-2.5 text-xs font-medium focus:border-[#056CB9] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="paid">Paid</option>
                  <option value="rejected">Rejected</option>
                </select>
                <select
                  value={payoutReqSort}
                  onChange={(e) => setPayoutReqSort(e.target.value as typeof payoutReqSort)}
                  aria-label="Sort payout requests"
                  className="h-8 rounded-lg border border-[#E8E7E2] bg-white px-2.5 text-xs font-medium focus:border-[#056CB9] focus:outline-none"
                >
                  <option value="newest">Newest</option>
                  <option value="amount_desc">Amount: High → Low</option>
                  <option value="amount_asc">Amount: Low → High</option>
                </select>
              </div>
            </div>
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
                <tr><th className="px-4 py-2.5">Request</th><th className="px-4 py-2.5">Recipient</th><th className="px-4 py-2.5 text-right">Amount</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {filteredPayoutRequests.length === 0 ? (
                  <tr><td colSpan={5} className="px-4 py-6 text-center text-[#666666]">No payout requests match the current filter.</td></tr>
                ) : filteredPayoutRequests.map((pr) => (
                  <tr key={pr.id}>
                    <td className="px-4 py-2.5">
                      <div className="font-mono font-bold">{pr.requestCode}</div>
                      <div className="text-[#666666]">{formatDateShort(pr.createdAt)}</div>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="font-semibold">{pr.recipientName} ({pr.recipientRole})</div>
                      <div className="text-[#666666]">{pr.recipientCode} · {pr.recipientEmail}</div>
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold">{formatINR(pr.grossRequestedAmount)}</td>
                    <td className="px-4 py-2.5"><Badge tone={BADGE_MAP[pr.status] || "neutral"}>{pr.status}</Badge></td>
                    <td className="px-4 py-2.5 text-right space-x-1.5 whitespace-nowrap">
                      {pr.status === "pending" && (
                        <>
                          <Button variant="outline" size="sm" onClick={() => decidePayoutRequest(pr.id, "approved")}>Approve</Button>
                          <Button variant="outline" size="sm" onClick={() => decidePayoutRequest(pr.id, "rejected")}>Reject</Button>
                        </>
                      )}
                      {(pr.status === "pending" || pr.status === "approved") && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setPayModal(pr);
                            setPayForm({
                              grossAmount: String(pr.grossRequestedAmount),
                              otherDeductions: "0",
                              otherDeductionNotes: "",
                              gstApplicable: Boolean(pr.payoutSnapshot?.gstin),
                              gstPercent: "18",
                              recipientGstin: pr.payoutSnapshot?.gstin || "",
                              paymentDate: new Date().toISOString().slice(0, 10),
                              paymentMethod: "bank_transfer",
                              transactionReference: "",
                              adminNotes: "",
                            });
                          }}
                        >
                          Mark Paid
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {payModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <form onSubmit={submitManualPayout} className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 space-y-4">
                <h3 className="text-base font-bold">Record Manual Payout · {payModal.requestCode}</h3>
                <p className="text-xs text-[#666666]">
                  Recipient: <strong>{payModal.recipientName}</strong> ({payModal.recipientRole} · {payModal.recipientCode})
                </p>
                {payModal.payoutSnapshot && (payModal.payoutSnapshot as { verificationStatus?: string }).verificationStatus !== "verified" && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Warning: Recipient&apos;s bank/KYC account is not marked verified yet. Verify account details before transferring funds.
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Gross Commission (₹) *" type="number" required value={payForm.grossAmount} onChange={(e) => setPayForm({ ...payForm, grossAmount: e.target.value })} />
                  <Input label="Deductions (₹)" type="number" min={0} value={payForm.otherDeductions} onChange={(e) => setPayForm({ ...payForm, otherDeductions: e.target.value })} />
                  <div className="sm:col-span-2">
                    <Input label="Deduction Reason (optional)" value={payForm.otherDeductionNotes} onChange={(e) => setPayForm({ ...payForm, otherDeductionNotes: e.target.value })} />
                  </div>
                  <Input label="Payment Date *" type="date" required value={payForm.paymentDate} onChange={(e) => setPayForm({ ...payForm, paymentDate: e.target.value })} />
                  <Select
                    label="Payment Method *"
                    value={payForm.paymentMethod}
                    onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                  >
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="upi">UPI</option>
                    <option value="neft">NEFT</option>
                    <option value="rtgs">RTGS</option>
                    <option value="imps">IMPS</option>
                    <option value="cheque">Cheque</option>
                    <option value="cash">Cash</option>
                    <option value="other">Other</option>
                  </Select>
                  <div className="sm:col-span-2">
                    <Input label="Transaction Reference *" required value={payForm.transactionReference} onChange={(e) => setPayForm({ ...payForm, transactionReference: e.target.value })} placeholder="UTR / UPI Ref / Cheque No." />
                  </div>
                </div>

                <div className="rounded-xl border border-[#E8E7E2] bg-[#FAF9F5] p-3 text-xs space-y-2">
                  <label className="flex items-center gap-2 font-semibold text-[#171717]">
                    <input type="checkbox" checked={payForm.gstApplicable} onChange={(e) => setPayForm({ ...payForm, gstApplicable: e.target.checked })} />
                    Include GST Invoice Metadata
                  </label>
                  {payForm.gstApplicable && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <Input label="GST %" type="number" min={0} max={100} value={payForm.gstPercent} onChange={(e) => setPayForm({ ...payForm, gstPercent: e.target.value })} />
                      <Input label="Recipient GSTIN" value={payForm.recipientGstin} onChange={(e) => setPayForm({ ...payForm, recipientGstin: e.target.value.toUpperCase() })} />
                    </div>
                  )}
                </div>

                <div className="rounded-xl bg-[#EAF4FB] p-3.5 text-xs space-y-1">
                  <div className="flex justify-between"><span>Gross Commission</span><strong>{formatINR(grossPreview)}</strong></div>
                  <div className="flex justify-between text-red-700"><span>Deductions</span><span>−{formatINR(otherPreview)}</span></div>
                  <div className="flex justify-between border-t border-[#056CB9]/20 pt-1 text-sm font-bold text-[#056CB9]"><span>Net Payable</span><span>{formatINR(netPreview)}</span></div>
                  {payForm.gstApplicable && <div className="flex justify-between text-[#555555] pt-1"><span>GST Metadata (separate)</span><span>{formatINR(gstPreview)}</span></div>}
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setPayModal(null)}>Cancel</Button>
                  <Button type="submit" variant="primary">Confirm &amp; Mark Paid</Button>
                </div>
              </form>
            </div>
          )}

          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-[#E8E7E2]">
              <span className="font-bold text-sm">Commission Ledger Approval &amp; Audit</span>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  placeholder="Search ref, recipient, channel..."
                  className="h-8 w-48 rounded-lg border border-[#E8E7E2] bg-[#FAF9F5] px-2.5 text-xs focus:border-[#056CB9] focus:bg-white focus:outline-none"
                />
                <select
                  value={ledgerStatus}
                  onChange={(e) => setLedgerStatus(e.target.value)}
                  aria-label="Filter commission ledger by status"
                  className="h-8 rounded-lg border border-[#E8E7E2] bg-white px-2.5 text-xs font-medium focus:border-[#056CB9] focus:outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="eligible">Eligible</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="paid">Paid</option>
                  <option value="voided">Voided</option>
                </select>
                <select
                  value={ledgerSort}
                  onChange={(e) => setLedgerSort(e.target.value as typeof ledgerSort)}
                  aria-label="Sort commission ledger"
                  className="h-8 rounded-lg border border-[#E8E7E2] bg-white px-2.5 text-xs font-medium focus:border-[#056CB9] focus:outline-none"
                >
                  <option value="newest">Newest</option>
                  <option value="amount_desc">Amount: High → Low</option>
                  <option value="amount_asc">Amount: Low → High</option>
                </select>
              </div>
            </div>
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
                <tr><th className="px-4 py-2.5">Ref / Date</th><th className="px-4 py-2.5">Recipient / Type</th><th className="px-4 py-2.5">Source</th><th className="px-4 py-2.5 text-right">Amount</th><th className="px-4 py-2.5">Status</th><th className="px-4 py-2.5 text-right">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {filteredLedgerEntries.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-[#666666]">No commission ledger entries match the current filter.</td></tr>
                ) : filteredLedgerEntries.map((le) => (
                  <tr key={le.id}>
                    <td className="px-4 py-2.5"><div className="font-mono font-semibold">{le.bookingReference || "—"}</div><div className="text-[#666666]">{formatDateShort(le.createdAt)}</div></td>
                    <td className="px-4 py-2.5"><strong>{le.recipientName}</strong> ({le.recipientRole})<div className="text-[#666666]">{le.commissionType.replace(/_/g, " ")}</div></td>
                    <td className="px-4 py-2.5">
                      <div className="font-medium capitalize text-[#171717]">{le.sourceChannel}</div>
                      {le.recipientCode && (
                        <div className="font-mono text-[11px] text-[#056CB9]">{le.recipientCode}</div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold text-[#056CB9]">{formatINR(le.netPayoutAmount)}</td>
                    <td className="px-4 py-2.5">
                      <Badge tone={BADGE_MAP[le.status] || "neutral"}>{le.status}</Badge>
                      {le.reversalReason && (
                        <div className="mt-1 max-w-[200px] text-[11px] text-[#666666]">{le.reversalReason}</div>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right space-x-1 whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        title="View Details"
                        aria-label="View Details"
                        onClick={() => setDetailLedgerEntry(le)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      {(le.status === "pending" || le.status === "eligible") && (
                        <Button
                          variant="primary"
                          size="sm"
                          title="Approve"
                          aria-label="Approve"
                          onClick={() => updateLedgerStatus(le.id, "approved")}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {(le.status === "rejected" || le.status === "voided") && (
                        <Button
                          variant="primary"
                          size="sm"
                          title="Re-approve"
                          aria-label="Re-approve"
                          onClick={() => updateLedgerStatus(le.id, "approved")}
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </Button>
                      )}
                      {le.status !== "paid" && le.status !== "rejected" && le.status !== "voided" && (
                        <Button
                          variant="outline"
                          size="sm"
                          title="Reject"
                          aria-label="Reject"
                          onClick={() => {
                            setRejectModal({
                              id: le.id,
                              bookingReference: le.bookingReference,
                              recipientName: le.recipientName,
                            });
                            setRejectReason("");
                          }}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {rejectModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
              <form onSubmit={submitRejectLedger} className="w-full max-w-md rounded-2xl bg-white p-6 space-y-4">
                <h3 className="text-base font-bold text-[#171717]">
                  Reject Referral Commission{rejectModal.bookingReference ? ` · ${rejectModal.bookingReference}` : ""}
                </h3>
                <p className="text-xs text-[#666666]">
                  Recipient: <strong>{rejectModal.recipientName}</strong>. Provide a reason for rejecting this referral. You can re-approve it later if needed.
                </p>
                <Input
                  label="Rejection Reason *"
                  required
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Duplicate referral or policy mismatch"
                />
                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setRejectModal(null)}>Cancel</Button>
                  <Button type="submit" variant="primary" className="bg-[#D64545] hover:bg-[#b83737]">Reject Referral</Button>
                </div>
              </form>
            </div>
          )}

          {detailLedgerEntry && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
              onClick={() => setDetailLedgerEntry(null)}
            >
              <div
                className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 space-y-4 shadow-xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3 border-b border-[#E8E7E2] pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#056CB9]">
                        {detailLedgerEntry.bookingReference || "—"}
                      </span>
                      <Badge tone={BADGE_MAP[detailLedgerEntry.status] || "neutral"}>
                        {detailLedgerEntry.status}
                      </Badge>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-[#171717]">
                      Commission Calculation Breakdown
                    </h3>
                    <p className="text-xs text-[#666666]">
                      Recorded on {formatDateShort(detailLedgerEntry.createdAt)}
                    </p>
                  </div>
                  <Button type="button" variant="outline" size="sm" onClick={() => setDetailLedgerEntry(null)}>
                    Close
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E8E7E2] bg-[#FAF9F5] p-3.5 text-xs">
                  <div>
                    <div className="text-[#666666]">Recipient</div>
                    <div className="font-semibold text-[#171717]">
                      {detailLedgerEntry.recipientName} ({detailLedgerEntry.recipientRole})
                    </div>
                    {detailLedgerEntry.recipientEmail && (
                      <div className="text-[#666666]">{detailLedgerEntry.recipientEmail}</div>
                    )}
                  </div>
                  <div>
                    <div className="text-[#666666]">Referral Source / Channel</div>
                    <div className="font-semibold capitalize text-[#171717]">
                      {detailLedgerEntry.sourceChannel}
                    </div>
                    {detailLedgerEntry.recipientCode && (
                      <div className="font-mono text-[#056CB9]">{detailLedgerEntry.recipientCode}</div>
                    )}
                  </div>
                  <div>
                    <div className="text-[#666666]">Property / Service</div>
                    <div className="font-semibold text-[#171717]">
                      {detailLedgerEntry.listingTitle || "—"}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#666666]">Service Type &amp; Ownership</div>
                    <div className="font-semibold uppercase text-[#171717]">
                      {detailLedgerEntry.serviceType || "—"} · {detailLedgerEntry.ownerType || "—"}
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-[#056CB9]/20 bg-[#EAF4FB]/60 p-4 space-y-2 text-xs">
                  <div className="font-bold uppercase tracking-wider text-[#056CB9]">
                    Amount Calculation ({detailLedgerEntry.commissionType.replace(/_/g, " ")})
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#555555]">Gross Booking / Item Amount</span>
                    <strong className="tabular-nums text-[#171717]">
                      {formatINR(detailLedgerEntry.grossItemAmount ?? 0)}
                    </strong>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[#555555]">Applied Rate / Rule</span>
                    <strong className="tabular-nums text-[#171717]">
                      {detailLedgerEntry.ruleCalculationType === "fixed"
                        ? `${formatINR(detailLedgerEntry.ruleFixedAmount ?? 0)} fixed`
                        : `${detailLedgerEntry.rulePercent ?? 0}% (${detailLedgerEntry.serviceType || "service"})`}
                    </strong>
                  </div>

                  {detailLedgerEntry.commissionType === "host_platform_fee" ? (
                    <>
                      <div className="flex items-center justify-between text-red-700">
                        <span>
                          Platform Fee Deducted ({formatINR(detailLedgerEntry.grossItemAmount ?? 0)} ×{" "}
                          {detailLedgerEntry.rulePercent ?? 0}%)
                        </span>
                        <span className="tabular-nums font-semibold">
                          − {formatINR(detailLedgerEntry.commissionAmount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#056CB9]/20 pt-2 text-sm font-bold text-[#056CB9]">
                        <span>
                          Final Host Payout ({formatINR(detailLedgerEntry.grossItemAmount ?? 0)} −{" "}
                          {formatINR(detailLedgerEntry.commissionAmount)})
                        </span>
                        <span className="tabular-nums">{formatINR(detailLedgerEntry.netPayoutAmount)}</span>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-[#555555]">
                          Commission Formula ({formatINR(detailLedgerEntry.grossItemAmount ?? 0)} ×{" "}
                          {detailLedgerEntry.rulePercent ?? 0}%)
                        </span>
                        <span className="tabular-nums font-semibold text-[#171717]">
                          {formatINR(detailLedgerEntry.commissionAmount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#056CB9]/20 pt-2 text-sm font-bold text-[#056CB9]">
                        <span>Final Commission Payable</span>
                        <span className="tabular-nums">{formatINR(detailLedgerEntry.netPayoutAmount)}</span>
                      </div>
                    </>
                  )}
                </div>

                {(detailLedgerEntry.eligibleAt || detailLedgerEntry.reversalReason || detailLedgerEntry.notes) && (
                  <div className="rounded-xl border border-[#E8E7E2] bg-white p-3.5 text-xs space-y-1.5">
                    {detailLedgerEntry.eligibleAt && (
                      <div>
                        <span className="font-semibold text-[#171717]">Payout Eligible At:</span>{" "}
                        <span className="text-[#666666]">{formatDateShort(detailLedgerEntry.eligibleAt)}</span>
                      </div>
                    )}
                    {detailLedgerEntry.reversalReason && (
                      <div className="text-red-700">
                        <span className="font-semibold">Rejection / Reversal Reason:</span>{" "}
                        {detailLedgerEntry.reversalReason}
                      </div>
                    )}
                    {detailLedgerEntry.notes && (
                      <div className="text-[#666666]">
                        <span className="font-semibold text-[#171717]">Audit Notes:</span>{" "}
                        {detailLedgerEntry.notes}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#E8E7E2] font-bold text-sm">Manual Payout Audit Log</div>
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
                <tr><th className="px-4 py-2.5">Date / Ref</th><th className="px-4 py-2.5">Recipient</th><th className="px-4 py-2.5 text-right">Gross</th><th className="px-4 py-2.5 text-right">Deductions</th><th className="px-4 py-2.5 text-right">GST (info)</th><th className="px-4 py-2.5 text-right">Net Paid</th></tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {payoutRecords.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-[#666666]">No manual payouts recorded yet.</td></tr>
                ) : payoutRecords.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-2.5"><div>{r.paymentDate}</div><div className="font-mono text-[#666666]">{r.paymentMethod.toUpperCase()} · {r.transactionReference}</div></td>
                    <td className="px-4 py-2.5">{r.recipientName} ({r.recipientRole})</td>
                    <td className="px-4 py-2.5 text-right">{formatINR(r.grossAmount)}</td>
                    <td className="px-4 py-2.5 text-right text-red-700">{formatINR(r.otherDeductions)}</td>
                    <td className="px-4 py-2.5 text-right text-[#666666]">{r.gstApplicable ? formatINR(r.gstAmount) : "—"}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-[#056CB9]">{formatINR(r.netPayableAmount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* REPORTS */}
      {!loading && subTab === "reports" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8E7E2] bg-white p-4">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#666666]">Report Period</span>
              <select value={reportRange} onChange={(e) => setReportRange(e.target.value)} className="rounded-xl border border-[#E8E7E2] bg-white px-3 py-2 text-xs font-semibold text-[#171717] focus:border-[#056CB9] focus:outline-none">
                <option value="today">Today</option>
                <option value="week">Last 7 Days</option>
                <option value="month">This Month</option>
                <option value="all_time">All Time</option>
              </select>
            </div>
            <a
              href={`/api/admin/reports/referrals?range=${reportRange}&format=csv`}
              className="inline-flex items-center gap-2 rounded-xl bg-[#056CB9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#04589A]"
            >
              <Download className="h-4 w-4" />
              Export CSV Report
            </a>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E8E7E2] bg-white p-5">
              <div className="text-xs font-semibold uppercase text-[#666666]">Earners Tracked</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[#171717]">{reportData.earners.length}</div>
            </div>
            <div className="rounded-2xl border border-[#E8E7E2] bg-white p-5">
              <div className="text-xs font-semibold uppercase text-[#666666]">Hosts Tracked</div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-[#171717]">{reportData.hosts.length}</div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#E8E7E2] font-bold text-sm text-[#171717]">Earner Performance Report</div>
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
                <tr>
                  <th className="px-4 py-2.5">Earner</th>
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5 text-right">Clicks</th>
                  <th className="px-4 py-2.5 text-right">Sales</th>
                  <th className="px-4 py-2.5 text-right">Commission</th>
                  <th className="px-4 py-2.5 text-right">Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {reportData.earners.length === 0 ? (
                  <tr><td colSpan={6} className="px-4 py-6 text-center text-[#666666]">No earner performance records in this range.</td></tr>
                ) : reportData.earners.map((er, idx) => (
                  <tr key={String(er.id ?? er.referralCode ?? idx)}>
                    <td className="px-4 py-2.5 font-semibold text-[#171717]">{String(er.fullName || er.name || "—")}</td>
                    <td className="px-4 py-2.5 font-mono text-[#056CB9]">{String(er.referralCode || "—")}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{Number(er.clicksCount ?? er.clicks ?? 0)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{Number(er.conversionsCount ?? er.conversions ?? 0)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-[#056CB9]">{formatINR(Number(er.totalCommission ?? er.earnedAmount ?? 0))}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-[#23865A]">{formatINR(Number(er.paidAmount ?? 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <div className="px-5 py-3.5 border-b border-[#E8E7E2] font-bold text-sm text-[#171717]">Host Referral Summary</div>
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] uppercase text-[#666666]">
                <tr>
                  <th className="px-4 py-2.5">Host</th>
                  <th className="px-4 py-2.5">Referral Code</th>
                  <th className="px-4 py-2.5 text-right">Listings</th>
                  <th className="px-4 py-2.5 text-right">Recruited Hosts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {reportData.hosts.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-6 text-center text-[#666666]">No host referral records in this range.</td></tr>
                ) : reportData.hosts.map((hr, idx) => (
                  <tr key={String(hr.id ?? hr.referralCode ?? idx)}>
                    <td className="px-4 py-2.5 font-semibold text-[#171717]">{String(hr.fullName || hr.name || "—")}</td>
                    <td className="px-4 py-2.5 font-mono text-[#056CB9]">{String(hr.referralCode || "—")}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{Number(hr.listingsCount ?? 0)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{Number(hr.recruitedHostsCount ?? hr.recruitmentsCount ?? 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
