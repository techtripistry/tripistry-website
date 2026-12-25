"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  Link2,
  LogOut,
  Search,
  Share2,
  User,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { useTripistry } from "@/context/TripistryProvider";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { cn, formatDateShort, formatINR } from "@/lib/utils";

type TabId = "overview" | "properties" | "links" | "earnings" | "payouts" | "profile";

interface EarnerProfile {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  bio: string;
  socialLinks: { instagram?: string; youtube?: string; website?: string };
  referralCode: string;
  status: string;
  rejectionReason: string | null;
}

interface Balances {
  pending: number;
  eligible: number;
  approved: number;
  paid: number;
  reversedOrVoided: number;
  reservedInRequests: number;
  availableToRequest: number;
  totalEarned: number;
}

interface PropertyItem {
  id: string;
  slug: string;
  title: string;
  listingType: "stay" | "experience" | "rental" | "store";
  category: string;
  location: string;
  price: number;
  image: string;
  ownerType: "internal" | "external";
  hostReferralCode: string | null;
  targetPath: string;
  affiliateEnabled: boolean;
  ruleLabel: string;
  estimatedCommission: number;
  existingLinkCode: string | null;
}

interface AffiliateLinkRow {
  id: string;
  linkCode: string;
  shortUrl: string | null;
  hostReferralCode: string | null;
  ownerType: string;
  listingType: string;
  listingTitle: string;
  listingSlug: string;
  defaultSource: string | null;
  campaignTag: string | null;
  isActive: boolean;
  clicksCount: number;
  leadsCount: number;
  conversionsCount: number;
  createdAt: string;
}

interface CommissionRow {
  id: string;
  commissionSource: string;
  sourceChannel: string;
  bookingReference: string | null;
  bookingStatus: string | null;
  listingTitle: string | null;
  serviceType: string | null;
  grossItemAmount: number;
  ruleCalculationType: string;
  rulePercent: number;
  ruleFixedAmount: number;
  commissionAmount: number;
  status: string;
  eligibleAt: string | null;
  createdAt: string;
}

interface PayoutRequestRow {
  id: string;
  requestCode: string;
  grossRequestedAmount: number;
  status: string;
  adminNote: string | null;
  rejectionReason: string | null;
  paidAt: string | null;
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

const STATUS_BADGE: Record<string, "blue" | "neutral" | "success" | "sand" | "danger"> = {
  approved: "success",
  paid: "success",
  eligible: "blue",
  pending: "sand",
  pending_review: "sand",
  rejected: "danger",
  suspended: "danger",
  voided: "neutral",
  reversed: "danger",
};

export default function EarnerDashboardPage() {
  const { refreshSession } = useTripistry();
  const [tab, setTab] = useState<TabId>("overview");
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  const [profile, setProfile] = useState<EarnerProfile | null>(null);
  const [stats, setStats] = useState({ linksCount: 0, clicksCount: 0, leadsCount: 0, conversionsCount: 0 });
  const [balances, setBalances] = useState<Balances | null>(null);
  const [settings, setSettings] = useState({ cookieDurationDays: 30, validationPeriodDays: 7, minPayoutAmount: 500 });

  const [properties, setProperties] = useState<PropertyItem[]>([]);
  const [propSearch, setPropSearch] = useState("");
  const [propType, setPropType] = useState("all");
  const [shareChannel, setShareChannel] = useState("");
  const [links, setLinks] = useState<AffiliateLinkRow[]>([]);
  const [commissions, setCommissions] = useState<CommissionRow[]>([]);
  const [payoutRequests, setPayoutRequests] = useState<PayoutRequestRow[]>([]);
  const [payouts, setPayouts] = useState<ManualPayoutRow[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Payout account state
  const [bankAccount, setBankAccount] = useState<{
    accountHolderName: string;
    bankName: string;
    accountType: string;
    accountNumberMasked: string;
    ifscCode: string;
    upiIdMasked: string | null;
    panMasked: string;
    gstin: string | null;
    verificationStatus: string;
  } | null>(null);
  const [bankForm, setBankForm] = useState({
    accountHolderName: "",
    bankName: "",
    accountType: "savings",
    accountNumber: "",
    ifscCode: "",
    upiId: "",
    panNumber: "",
    gstin: "",
    consentAccepted: false,
  });
  const [reqAmount, setReqAmount] = useState("");
  const [reqNote, setReqNote] = useState("");

  // Profile edit state
  const [editProfile, setEditProfile] = useState({
    fullName: "",
    phone: "",
    city: "",
    bio: "",
    instagram: "",
    youtube: "",
    website: "",
  });

  const flash = (type: "ok" | "err", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const meRes = await fetch("/api/earner/me");
      if (meRes.status === 401) {
        setUnauthorized(true);
        setLoading(false);
        return;
      }
      const meJson = await meRes.json();
      setProfile(meJson.profile);
      setStats(meJson.stats);
      setBalances(meJson.balances);
      setSettings(meJson.settings);
      setEditProfile({
        fullName: meJson.profile.fullName || "",
        phone: meJson.profile.phone || "",
        city: meJson.profile.city || "",
        bio: meJson.profile.bio || "",
        instagram: meJson.profile.socialLinks?.instagram || "",
        youtube: meJson.profile.socialLinks?.youtube || "",
        website: meJson.profile.socialLinks?.website || "",
      });

      const [propsRes, linksRes, commRes, acctRes, reqRes, payRes] = await Promise.all([
        fetch("/api/earner/properties"),
        fetch("/api/earner/links"),
        fetch("/api/earner/commissions"),
        fetch("/api/earner/payout-account"),
        fetch("/api/earner/payout-requests"),
        fetch("/api/earner/payouts"),
      ]);
      if (propsRes.ok) setProperties((await propsRes.json()).properties || []);
      if (linksRes.ok) setLinks((await linksRes.json()).links || []);
      if (commRes.ok) {
        const cj = await commRes.json();
        setCommissions(cj.commissions || []);
        if (cj.balances) setBalances(cj.balances);
      }
      if (acctRes.ok) setBankAccount((await acctRes.json()).payoutAccount || null);
      if (reqRes.ok) setPayoutRequests((await reqRes.json()).requests || []);
      if (payRes.ok) setPayouts((await payRes.json()).payouts || []);
    } catch {
      flash("err", "Unable to load earner dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab") as TabId | null;
    if (t && ["overview", "properties", "links", "earnings", "payouts", "profile"].includes(t)) {
      setTab(t);
    }
    void loadAll();
  }, [loadAll]);

  async function handleGenerateLink(item: PropertyItem) {
    try {
      const res = await fetch("/api/earner/links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingType: item.listingType,
          listingSlug: item.slug,
          defaultSource: shareChannel || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        flash("err", json.error || "Unable to generate affiliate link.");
        return;
      }
      copyText(json.link.shortUrl, item.slug);
      flash("ok", "Affiliate link generated and copied to clipboard!");
      void loadAll();
    } catch {
      flash("err", "Network error while generating link.");
    }
  }

  async function handleSaveBank(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/earner/payout-account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...bankForm,
          upiId: bankForm.upiId || undefined,
          gstin: bankForm.gstin || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        flash("err", json.error || "Could not save payout account.");
        return;
      }
      flash("ok", "Payout account saved securely and sent for verification.");
      void loadAll();
    } catch {
      flash("err", "Network error saving bank details.");
    }
  }

  async function handleRequestPayout(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/earner/payout-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(reqAmount), note: reqNote || undefined }),
      });
      const json = await res.json();
      if (!res.ok) {
        flash("err", json.error || "Could not submit payout request.");
        return;
      }
      setReqAmount("");
      setReqNote("");
      flash("ok", `Payout request ${json.request.requestCode} submitted!`);
      void loadAll();
    } catch {
      flash("err", "Network error submitting payout request.");
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch("/api/earner/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: editProfile.fullName,
          phone: editProfile.phone,
          city: editProfile.city,
          bio: editProfile.bio,
          socialLinks: {
            instagram: editProfile.instagram || undefined,
            youtube: editProfile.youtube || undefined,
            website: editProfile.website || undefined,
          },
        }),
      });
      if (!res.ok) {
        flash("err", "Unable to update profile.");
        return;
      }
      flash("ok", "Profile updated.");
      void loadAll();
    } catch {
      flash("err", "Network error updating profile.");
    }
  }

  async function handleLogout() {
    await fetch("/api/host/logout", { method: "POST" });
    await refreshSession();
    window.location.href = "/earner-login";
  }

  if (loading) {
    return (
      <div className="bg-[#FAF9F5] py-24 text-center text-sm text-[#666666]">
        Loading Earner Dashboard...
      </div>
    );
  }

  if (unauthorized || !profile) {
    return (
      <div className="bg-[#FAF9F5] py-20 px-4">
        <div className="mx-auto max-w-md rounded-2xl border border-[#E8E7E2] bg-white p-8 text-center">
          <Share2 className="mx-auto h-10 w-10 text-[#056CB9]" />
          <h1 className="mt-4 text-xl font-bold text-[#171717]">Earner Sign In Required</h1>
          <p className="mt-2 text-sm text-[#666666]">
            Sign in with your Earner account to manage affiliate links and commissions.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/earner-login" className={buttonStyles({ variant: "primary", size: "md" })}>
              Earner Sign In
            </Link>
            <Link href="/become-an-earner" className={buttonStyles({ variant: "outline", size: "md" })}>
              Become an Earner
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredProps = properties.filter((p) => {
    if (propType !== "all" && p.listingType !== propType) return false;
    if (propSearch.trim()) {
      const q = propSearch.toLowerCase();
      if (!`${p.title} ${p.category} ${p.location} ${p.ownerType}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const tabs: Array<{ id: TabId; label: string; icon: typeof BarChart3 }> = [
    { id: "overview", label: "Overview", icon: BarChart3 },
    { id: "properties", label: "Browse Properties", icon: Search },
    { id: "links", label: "My Links", icon: Link2 },
    { id: "earnings", label: "Earnings", icon: Share2 },
    { id: "payouts", label: "Payouts", icon: Wallet },
    { id: "profile", label: "Profile", icon: User },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F5] py-6 sm:py-10 px-4">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header Card */}
        <div className="flex flex-col gap-4 rounded-2xl border border-[#E8E7E2] bg-white p-5 sm:p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#056CB9]">
                Tripistry Earner Dashboard
              </span>
              <Badge tone={STATUS_BADGE[profile.status] || "neutral"}>
                {profile.status.replace("_", " ")}
              </Badge>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-[#171717]">{profile.fullName}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#666666]">
              <span>Your Earner Code:</span>
              <button
                type="button"
                onClick={() => copyText(profile.referralCode, "code")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#056CB9]/30 bg-[#EAF4FB] px-2.5 py-1 font-mono font-bold text-[#056CB9]"
              >
                {profile.referralCode}
                {copiedId === "code" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
              <span className="hidden sm:inline">· {settings.cookieDurationDays}-day referral window</span>
            </div>
          </div>

          <Button variant="outline" size="sm" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>

        {profile.status !== "approved" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            <strong>Account status: {profile.status.replace("_", " ")}.</strong>{" "}
            {profile.status === "pending_review"
              ? "Our Admin team is reviewing your application. You can browse properties now; affiliate link generation unlocks once approved."
              : profile.rejectionReason || "Please contact help@tripistry.in for support."}
          </div>
        )}

        {feedback && (
          <div
            className={cn(
              "rounded-xl border px-4 py-3 text-sm",
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-700"
            )}
          >
            {feedback.text}
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition",
                tab === t.id
                  ? "border-[#056CB9] bg-[#056CB9] text-white"
                  : "border-[#E8E7E2] bg-white text-[#444444] hover:border-[#056CB9]/40"
              )}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
            </button>
          ))}
        </div>

        {/* OVERVIEW */}
        {tab === "overview" && balances && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Total Clicks", value: stats.clicksCount.toLocaleString("en-IN") },
                { label: "Leads Initiated", value: stats.leadsCount.toLocaleString("en-IN") },
                { label: "Confirmed Bookings", value: stats.conversionsCount.toLocaleString("en-IN") },
                { label: "Active Links", value: stats.linksCount.toLocaleString("en-IN") },
                { label: "Pending Commission", value: formatINR(balances.pending) },
                { label: "Eligible / Approved", value: formatINR(balances.eligible + balances.approved) },
                { label: "Paid Out", value: formatINR(balances.paid) },
                { label: "Available to Request", value: formatINR(balances.availableToRequest) },
              ].map((kpi) => (
                <div key={kpi.label} className="rounded-xl border border-[#E8E7E2] bg-white p-4">
                  <div className="text-xs font-medium text-[#666666]">{kpi.label}</div>
                  <div className="mt-1 text-xl font-bold text-[#171717]">{kpi.value}</div>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-[#E8E7E2] bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-bold text-[#171717]">How Commissions Work</h2>
                <button
                  type="button"
                  onClick={() => setTab("properties")}
                  className="text-sm font-semibold text-[#056CB9] hover:underline"
                >
                  Browse Eligible Properties →
                </button>
              </div>
              <p className="mt-2 text-sm text-[#666666] leading-relaxed">
                Generate a unique link for any eligible property, tour, rental, or store product. When a guest books that property within {settings.cookieDurationDays} days of clicking your link, your commission starts as <strong>Pending</strong>, becomes <strong>Eligible</strong> {settings.validationPeriodDays} days after stay/service completion, and can be requested for manual Bank/UPI payout (minimum {formatINR(settings.minPayoutAmount)}).
              </p>
            </div>
          </div>
        )}

        {/* BROWSE PROPERTIES */}
        {tab === "properties" && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-[#E8E7E2] bg-white p-4 sm:flex-row sm:items-center">
              <input
                type="text"
                value={propSearch}
                onChange={(e) => setPropSearch(e.target.value)}
                placeholder="Search properties, tours, rentals, or store items..."
                className="flex-1 rounded-lg border border-[#E8E7E2] px-3 py-2 text-sm outline-none focus:border-[#056CB9]"
              />
              <select
                value={propType}
                onChange={(e) => setPropType(e.target.value)}
                className="rounded-lg border border-[#E8E7E2] px-3 py-2 text-sm"
              >
                <option value="all">All Services</option>
                <option value="stay">Stays</option>
                <option value="experience">Experiences & Tours</option>
                <option value="rental">Rentals & Yachts</option>
                <option value="store">Store Products</option>
              </select>
              <select
                value={shareChannel}
                onChange={(e) => setShareChannel(e.target.value)}
                className="rounded-lg border border-[#E8E7E2] px-3 py-2 text-sm"
                title="Default source channel tag"
              >
                <option value="">Source: Auto-detect</option>
                <option value="whatsapp">Source: WhatsApp</option>
                <option value="instagram">Source: Instagram</option>
                <option value="facebook">Source: Facebook</option>
                <option value="youtube">Source: YouTube</option>
                <option value="blog">Source: Blog</option>
                <option value="direct">Source: Direct</option>
              </select>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProps.map((item) => (
                <div key={item.slug} className="flex flex-col overflow-hidden rounded-2xl border border-[#E8E7E2] bg-white">
                  <img src={item.image} alt={item.title} className="h-40 w-full object-cover" />
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider">
                      <span className="text-[#056CB9]">
                        {item.listingType} · {item.ownerType === "internal" ? "Tripistry" : "Host"}
                      </span>
                      <Badge tone={item.affiliateEnabled ? "success" : "neutral"}>
                        {item.affiliateEnabled ? item.ruleLabel : "Disabled"}
                      </Badge>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-[#171717] line-clamp-1">{item.title}</h3>
                    <p className="text-xs text-[#666666]">{item.location} · {formatINR(item.price)}</p>
                    {item.affiliateEnabled && (
                      <p className="mt-2 rounded-lg bg-[#EAF4FB] px-2.5 py-1.5 text-xs font-semibold text-[#056CB9]">
                        Est. commission: {formatINR(item.estimatedCommission)} / unit
                      </p>
                    )}
                    <div className="mt-auto pt-3 flex items-center gap-2">
                      <Button
                        variant="primary"
                        size="sm"
                        fullWidth
                        disabled={!item.affiliateEnabled || profile.status !== "approved"}
                        onClick={() => handleGenerateLink(item)}
                      >
                        {copiedId === item.slug ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                        {copiedId === item.slug
                          ? "Copied!"
                          : item.existingLinkCode
                            ? "Copy Affiliate Link"
                            : "Generate Link"}
                      </Button>
                      <Link
                        href={item.targetPath}
                        target="_blank"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#E8E7E2] text-[#555555] hover:border-[#056CB9]"
                        aria-label="Preview listing"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* MY LINKS */}
        {tab === "links" && (
          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-[#E8E7E2] bg-[#FAF9F5] text-xs uppercase text-[#666666]">
                <tr>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Affiliate Link</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3 text-right">Clicks</th>
                  <th className="px-4 py-3 text-right">Leads</th>
                  <th className="px-4 py-3 text-right">Sales</th>
                  <th className="px-4 py-3 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {links.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#666666]">
                      No affiliate links yet. Go to <strong>Browse Properties</strong> to create your first link.
                    </td>
                  </tr>
                ) : (
                  links.map((l) => (
                    <tr key={l.id}>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-[#171717]">{l.listingTitle}</div>
                        <div className="text-xs text-[#666666] uppercase">
                          {l.listingType} · {l.ownerType}
                          {l.hostReferralCode ? ` · Host ${l.hostReferralCode}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {profile.status === "approved" && l.shortUrl ? (
                          <button
                            type="button"
                            onClick={() => copyText(l.shortUrl!, l.id)}
                            className="inline-flex items-center gap-1.5 font-mono text-xs text-[#056CB9] hover:underline"
                          >
                            /r/{l.linkCode}
                            {copiedId === l.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          </button>
                        ) : (
                          <span className="text-xs text-[#888888]">Locked (approval required)</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-[#555555]">{l.defaultSource || "direct"}</td>
                      <td className="px-4 py-3 text-right font-semibold">{l.clicksCount}</td>
                      <td className="px-4 py-3 text-right">{l.leadsCount}</td>
                      <td className="px-4 py-3 text-right font-semibold text-emerald-700">{l.conversionsCount}</td>
                      <td className="px-4 py-3 text-right">
                        {profile.status === "approved" && l.shortUrl ? (
                          <a
                            href={`https://wa.me/?text=${encodeURIComponent(`Check out ${l.listingTitle} on Tripistry: ${l.shortUrl}`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center rounded-lg border border-[#E8E7E2] px-2.5 py-1 text-xs font-medium text-[#171717] hover:border-[#056CB9]"
                          >
                            WhatsApp
                          </a>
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
        )}

        {/* EARNINGS */}
        {tab === "earnings" && (
          <div className="rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="border-b border-[#E8E7E2] bg-[#FAF9F5] text-xs uppercase text-[#666666]">
                <tr>
                  <th className="px-4 py-3">Date / Booking</th>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3 text-right">Item Amount</th>
                  <th className="px-4 py-3 text-right">Rule</th>
                  <th className="px-4 py-3 text-right">Commission</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E7E2]">
                {commissions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-[#666666]">
                      No commissions recorded yet.
                    </td>
                  </tr>
                ) : (
                  commissions.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-semibold text-[#171717]">{c.bookingReference || "—"}</div>
                        <div className="text-xs text-[#666666]">{formatDateShort(c.createdAt)}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#171717]">{c.listingTitle}</div>
                        <div className="text-xs text-[#666666]">Booking: {c.bookingStatus || "—"}</div>
                      </td>
                      <td className="px-4 py-3 text-xs capitalize text-[#555555]">{c.sourceChannel}</td>
                      <td className="px-4 py-3 text-right">{formatINR(c.grossItemAmount)}</td>
                      <td className="px-4 py-3 text-right text-xs">
                        {c.ruleCalculationType === "fixed"
                          ? `₹${c.ruleFixedAmount}`
                          : `${c.rulePercent}%`}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#056CB9]">{formatINR(c.commissionAmount)}</td>
                      <td className="px-4 py-3">
                        <Badge tone={STATUS_BADGE[c.status] || "neutral"}>{c.status}</Badge>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* PAYOUTS */}
        {tab === "payouts" && balances && (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#E8E7E2] bg-white p-5 sm:p-6 space-y-4">
              <h2 className="text-base font-bold text-[#171717]">Request Manual Payout</h2>
              <div className="rounded-xl bg-[#EAF4FB] p-4 flex items-center justify-between">
                <span className="text-sm text-[#056CB9]">Available to Request</span>
                <span className="text-xl font-bold text-[#056CB9]">{formatINR(balances.availableToRequest)}</span>
              </div>
              <form onSubmit={handleRequestPayout} className="space-y-3">
                <Input
                  label={`Amount (₹ · min ₹${settings.minPayoutAmount})`}
                  type="number"
                  required
                  min={settings.minPayoutAmount}
                  max={Math.max(settings.minPayoutAmount, balances.availableToRequest)}
                  value={reqAmount}
                  onChange={(e) => setReqAmount(e.target.value)}
                  placeholder="e.g. 2500"
                />
                <Input
                  label="Optional Note"
                  value={reqNote}
                  onChange={(e) => setReqNote(e.target.value)}
                  placeholder="Any payout note for admin"
                />
                <Button
                  type="submit"
                  variant="primary"
                  fullWidth
                  disabled={profile.status !== "approved" || balances.availableToRequest < settings.minPayoutAmount}
                >
                  Submit Payout Request
                </Button>
              </form>

              <div className="pt-3 border-t border-[#E8E7E2]">
                <h3 className="text-sm font-semibold text-[#171717] mb-2">Request History</h3>
                {payoutRequests.length === 0 ? (
                  <p className="text-xs text-[#666666]">No payout requests submitted yet.</p>
                ) : (
                  <div className="space-y-2">
                    {payoutRequests.map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-lg border border-[#E8E7E2] p-3 text-xs">
                        <div>
                          <div className="font-mono font-bold text-[#171717]">{r.requestCode}</div>
                          <div className="text-[#666666]">{formatDateShort(r.createdAt)}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold">{formatINR(r.grossRequestedAmount)}</div>
                          <Badge tone={STATUS_BADGE[r.status] || "neutral"}>{r.status}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-[#E8E7E2] bg-white p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#171717]">Bank / UPI &amp; KYC Details</h2>
                {bankAccount && (
                  <Badge tone={STATUS_BADGE[bankAccount.verificationStatus] || "neutral"}>
                    {bankAccount.verificationStatus}
                  </Badge>
                )}
              </div>
              {bankAccount && (
                <div className="rounded-xl bg-[#FAF9F5] border border-[#E8E7E2] p-3 text-xs text-[#444444] space-y-1">
                  <div><strong>{bankAccount.accountHolderName}</strong> · {bankAccount.bankName}</div>
                  <div>A/C: {bankAccount.accountNumberMasked} · IFSC: {bankAccount.ifscCode}</div>
                  <div>PAN: {bankAccount.panMasked}{bankAccount.gstin ? ` · GSTIN: ${bankAccount.gstin}` : ""}</div>
                </div>
              )}
              <form onSubmit={handleSaveBank} className="grid gap-3 sm:grid-cols-2">
                <Input label="Account Holder Name *" required value={bankForm.accountHolderName} onChange={(e) => setBankForm({ ...bankForm, accountHolderName: e.target.value })} />
                <Input label="Bank Name *" required value={bankForm.bankName} onChange={(e) => setBankForm({ ...bankForm, bankName: e.target.value })} />
                <Select label="Account Type" value={bankForm.accountType} onChange={(e) => setBankForm({ ...bankForm, accountType: e.target.value })}>
                  <option value="savings">Savings</option>
                  <option value="current">Current</option>
                </Select>
                <Input label="Account Number *" required value={bankForm.accountNumber} onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })} />
                <Input label="IFSC Code *" required value={bankForm.ifscCode} onChange={(e) => setBankForm({ ...bankForm, ifscCode: e.target.value.toUpperCase() })} />
                <Input label="UPI ID (optional)" value={bankForm.upiId} onChange={(e) => setBankForm({ ...bankForm, upiId: e.target.value })} />
                <Input label="PAN Number *" required value={bankForm.panNumber} onChange={(e) => setBankForm({ ...bankForm, panNumber: e.target.value.toUpperCase() })} />
                <Input label="GSTIN (optional)" value={bankForm.gstin} onChange={(e) => setBankForm({ ...bankForm, gstin: e.target.value.toUpperCase() })} />
                <label className="sm:col-span-2 flex items-start gap-2 text-xs text-[#555555]">
                  <input type="checkbox" checked={bankForm.consentAccepted} onChange={(e) => setBankForm({ ...bankForm, consentAccepted: e.target.checked })} className="mt-0.5" />
                  <span>I authorize Tripistry to store these payout details encrypted for manual commission transfers.</span>
                </label>
                <div className="sm:col-span-2">
                  <Button type="submit" variant="secondary" fullWidth>Save Payout Account</Button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-2 rounded-2xl border border-[#E8E7E2] bg-white overflow-x-auto">
              <div className="px-5 py-4 border-b border-[#E8E7E2]">
                <h2 className="text-base font-bold text-[#171717]">Completed Payout History</h2>
              </div>
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-[#FAF9F5] border-b border-[#E8E7E2] text-xs uppercase text-[#666666]">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Method &amp; Reference</th>
                    <th className="px-4 py-3 text-right">Gross</th>
                    <th className="px-4 py-3 text-right">Deductions</th>
                    <th className="px-4 py-3 text-right">GST (info)</th>
                    <th className="px-4 py-3 text-right">Net Received</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E8E7E2]">
                  {payouts.length === 0 ? (
                    <tr><td colSpan={6} className="px-4 py-8 text-center text-[#666666]">No completed payouts yet.</td></tr>
                  ) : payouts.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3">{p.paymentDate}</td>
                      <td className="px-4 py-3">
                        <div className="text-xs font-semibold uppercase">{p.paymentMethod.replace(/_/g, " ")}</div>
                        <div className="font-mono text-xs text-[#666666]">{p.transactionReference}</div>
                      </td>
                      <td className="px-4 py-3 text-right">{formatINR(p.grossAmount)}</td>
                      <td className="px-4 py-3 text-right text-xs text-red-700">
                        {p.otherDeductions > 0 ? formatINR(p.otherDeductions) : "₹0"}
                      </td>
                      <td className="px-4 py-3 text-right text-xs text-[#666666]">
                        {p.gstApplicable ? `${p.gstPercent}% (${formatINR(p.gstAmount)})` : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[#056CB9]">{formatINR(p.netPayableAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* PROFILE */}
        {tab === "profile" && (
          <form onSubmit={handleSaveProfile} className="max-w-2xl rounded-2xl border border-[#E8E7E2] bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-[#171717]">Earner Account &amp; Social Profile</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Full Name" value={editProfile.fullName} onChange={(e) => setEditProfile({ ...editProfile, fullName: e.target.value })} />
              <Input label="Email (read-only)" value={profile.email} disabled />
              <Input label="Phone" value={editProfile.phone} onChange={(e) => setEditProfile({ ...editProfile, phone: e.target.value })} />
              <Input label="City" value={editProfile.city} onChange={(e) => setEditProfile({ ...editProfile, city: e.target.value })} />
              <Input label="Instagram" value={editProfile.instagram} onChange={(e) => setEditProfile({ ...editProfile, instagram: e.target.value })} />
              <Input label="YouTube" value={editProfile.youtube} onChange={(e) => setEditProfile({ ...editProfile, youtube: e.target.value })} />
              <Input label="Website / Blog" value={editProfile.website} onChange={(e) => setEditProfile({ ...editProfile, website: e.target.value })} />
            </div>
            <Textarea label="Bio / Promotion Channels" value={editProfile.bio} onChange={(e) => setEditProfile({ ...editProfile, bio: e.target.value })} rows={3} />
            <Button type="submit" variant="primary">Save Profile</Button>
          </form>
        )}
      </div>
    </div>
  );
}
