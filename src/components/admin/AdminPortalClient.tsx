"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FileText,
  Layers,
  ListChecks,
  Lock,
  LogOut,
  MapPin,
  Percent,
  Plus,
  ShieldCheck,
  UserCheck,
  X,
} from "lucide-react";
import {
  AdminChartsSection,
  type ServiceBreakdownPoint,
  type TimeSeriesPoint,
} from "@/components/admin/AdminChartsSection";
import {
  HostLedgerSection,
  type HostLedgerRow,
} from "@/components/admin/HostLedgerSection";
import {
  ListingDetailModal,
  type AdminListingDetail,
} from "@/components/admin/ListingDetailModal";
import { ListingOptionsManager } from "@/components/admin/ListingOptionsManager";
import { MultiSelectDropdown } from "@/components/ui/MultiSelectDropdown";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { GoaLocationPicker } from "@/components/map/GoaLocationPicker";
import { cn, formatDateShort, formatINR } from "@/lib/utils";

type AdminListing = AdminListingDetail;

interface AdminHost {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  profileImage?: string | null;
  offeringCategories: string[];
  location: string;
  listingTitle: string;
  description: string;
  documents?: string[];
  status: string;
  rejectionReason?: string | null;
  reviewedByEmail?: string | null;
  emailVerified: boolean;
  accountStatus: "pending_review" | "approved" | "suspended" | "active";
  createdAt: string;
}

interface CommissionRule {
  id: string;
  serviceType: "stay" | "experience" | "rental" | "store";
  commissionPercent: number;
  description: string | null;
  isActive: boolean;
  updatedByEmail: string | null;
  updatedAt: string;
}

interface AdminReportSummary {
  totalBookings: number;
  grossRevenue: number;
  totalServiceFees: number;
  totalCommission: number;
  totalHostPayout: number;
  internalRevenue: number;
  internalCommission: number;
  externalRevenue: number;
  externalCommission: number;
}

interface AdminReportBooking {
  id: string;
  referenceCode: string;
  status: string;
  paymentStatus?: string;
  paymentProvider?: string | null;
  transactionId?: string | null;
  customerName: string;
  customerEmail: string;
  subtotal: number;
  serviceFee: number;
  total: number;
  totalCommission: number;
  totalHostPayout: number;
  createdAt: string;
}

const CATEGORIES_BY_TYPE: Record<"stay" | "experience" | "rental", string[]> = {
  stay: [
    "Luxury Villa",
    "Private Pool Estate",
    "Heritage Portuguese Home",
    "Beachfront Cottage",
    "Boutique Hotel",
  ],
  experience: [
    "Beaches & Water Sports",
    "Adventure & Treks",
    "Dining & Nightlife",
    "Sightseeing & Tours",
    "Culture & Hidden Gems",
  ],
  rental: [
    "Private Yacht Charter",
    "Bike & Scooter",
    "Self-Drive Car",
    "Chauffeur Cab & Transfer",
  ],
};

const REGIONS = [
  "Anjuna & Vagator",
  "Assagao & Siolim",
  "Candolim & Calangute",
  "Panjim & Old Goa",
  "Palolem & Agonda",
  "Western Ghats",
  "North Goa",
  "South Goa",
];

const CMS_MODULES = [
  {
    title: "Homepage & Banners",
    desc: "Manage hero headlines, banners, featured highlights, and homepage sections.",
    href: "/admin/globals/homepage-config",
  },
  {
    title: "Pages & Static Content",
    desc: "Edit About, Contact, Privacy Policy, Terms, and custom landing pages.",
    href: "/admin/collections/pages",
  },
  {
    title: "Explore Goa Categories",
    desc: "Configure homepage category cards, icons, and links.",
    href: "/admin/collections/explore-categories",
  },
  {
    title: "Website Media & Images",
    desc: "Upload and organize website imagery, banners, and promotional assets.",
    href: "/admin/collections/media",
  },
  {
    title: "Goa Reels & Blogs",
    desc: "Publish Goa video reels and editorial travel stories.",
    href: "/admin/collections/reels",
  },
  {
    title: "SEO, Navigation & Site Settings",
    desc: "Update global SEO metadata, header/footer menus, and site-wide config.",
    href: "/admin/globals/site-settings",
  },
];

export function AdminPortalClient({
  defaultModule = "host_ops",
}: {
  defaultModule?: "cms" | "host_ops";
}) {
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [loginEmail, setLoginEmail] = useState("admin@tripistry.in");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeModule, setActiveModule] = useState<"cms" | "host_ops">(
    defaultModule
  );
  const [tab, setTab] = useState<
    "hosts" | "ledger" | "listings" | "options" | "commissions" | "reports"
  >("hosts");
  const [reportRange, setReportRange] = useState<
    "today" | "week" | "month" | "all_time"
  >("all_time");
  const [selectedListingDetail, setSelectedListingDetail] =
    useState<AdminListing | null>(null);
  const [timeSeries, setTimeSeries] = useState<TimeSeriesPoint[]>([]);
  const [serviceBreakdown, setServiceBreakdown] = useState<
    ServiceBreakdownPoint[]
  >([]);
  const [hostLedger, setHostLedger] = useState<HostLedgerRow[]>([]);
  const [listingFilter, setListingFilter] = useState<
    "pending_approval" | "approved" | "rejected" | "internal" | "external" | "all"
  >("all");

  const [listings, setListings] = useState<AdminListing[]>([]);
  const [hosts, setHosts] = useState<AdminHost[]>([]);
  const [commissions, setCommissions] = useState<CommissionRule[]>([]);
  const [reportSummary, setReportSummary] = useState<AdminReportSummary | null>(
    null
  );
  const [reportBookings, setReportBookings] = useState<AdminReportBooking[]>(
    []
  );

  // Listing / Host rejection state
  const [rejectingListingId, setRejectingListingId] = useState<string | null>(
    null
  );
  const [listingRejectionReason, setListingRejectionReason] = useState("");
  const [rejectingHostId, setRejectingHostId] = useState<string | null>(null);
  const [hostRejectionReason, setHostRejectionReason] = useState("");

  // Internal property creation state
  const [showInternalForm, setShowInternalForm] = useState(false);
  const [internalType, setInternalType] = useState<
    "stay" | "experience" | "rental"
  >("stay");
  const [internalCategory, setInternalCategory] = useState(
    CATEGORIES_BY_TYPE.stay[0]
  );
  const [internalTitle, setInternalTitle] = useState("");
  const [internalRegion, setInternalRegion] = useState("Anjuna & Vagator");
  const [internalLocation, setInternalLocation] = useState("Anjuna, North Goa");
  const [internalPrice, setInternalPrice] = useState("18000");
  const [internalPriceUnit, setInternalPriceUnit] = useState<
    "night" | "person" | "day" | "hour" | "trip"
  >("night");
  const [internalMaxGuests, setInternalMaxGuests] = useState("6");
  const [internalDescription, setInternalDescription] = useState("");
  const [internalHighlights, setInternalHighlights] = useState<string[]>([]);
  const [internalInclusions, setInternalInclusions] = useState<string[]>([]);
  const [presetHighlights, setPresetHighlights] = useState<string[]>([]);
  const [presetInclusions, setPresetInclusions] = useState<string[]>([]);
  const [internalOptionsRefresh, setInternalOptionsRefresh] = useState(0);
  const [internalImageUrl, setInternalImageUrl] = useState(
    "/images/luxury-villa-goa.jpg"
  );
  const [internalCoords, setInternalCoords] = useState({
    lat: 15.5736,
    lng: 73.7407,
  });
  const [creatingInternal, setCreatingInternal] = useState(false);

  // Commission edits
  const [commissionDrafts, setCommissionDrafts] = useState<
    Record<string, string>
  >({});

  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const fetchAdminData = useCallback(
    async (range: "today" | "week" | "month" | "all_time" = reportRange) => {
      const meRes = await fetch("/api/host/me", { cache: "no-store" });
      const meData = await meRes.json();
      const roleUpper = String(meData?.user?.role || "").toUpperCase();
      if (!meData?.user || (roleUpper !== "ADMIN" && roleUpper !== "SUPER_ADMIN")) {
        return { isAdmin: false as const };
      }

      const [listRes, commRes, repRes] = await Promise.all([
        fetch("/api/admin/listings", { cache: "no-store" }),
        fetch("/api/admin/commissions", { cache: "no-store" }),
        fetch(`/api/admin/reports?range=${encodeURIComponent(range)}`, {
          cache: "no-store",
        }),
      ]);

      const listData = listRes.ok ? await listRes.json() : { listings: [], hosts: [] };
      const commData = commRes.ok ? await commRes.json() : { rules: [] };
      const repData = repRes.ok
        ? await repRes.json()
        : {
            summary: null,
            bookings: [],
            timeSeries: [],
            serviceTypeBreakdown: [],
            hostLedger: [],
          };

      return {
        isAdmin: true as const,
        email: String(meData.user.email || ""),
        listings: (listData.listings || []) as AdminListing[],
        hosts: (listData.hosts || []) as AdminHost[],
        commissions: (commData.rules || []) as CommissionRule[],
        summary: (repData.summary || null) as AdminReportSummary | null,
        bookings: (repData.bookings || []) as AdminReportBooking[],
        timeSeries: (repData.timeSeries || []) as TimeSeriesPoint[],
        serviceBreakdown: (repData.serviceTypeBreakdown ||
          []) as ServiceBreakdownPoint[],
        hostLedger: (repData.hostLedger || []) as HostLedgerRow[],
      };
    },
    [reportRange]
  );

  const loadData = useCallback(
    async (rangeOverride?: "today" | "week" | "month" | "all_time") => {
      setLoading(true);
      try {
        const result = await fetchAdminData(rangeOverride ?? reportRange);
        if (!result.isAdmin) {
          setIsAdmin(false);
          return;
        }
        setIsAdmin(true);
        setAdminEmail(result.email);
        setListings(result.listings);
        setHosts(result.hosts);
        setCommissions(result.commissions);
        setReportSummary(result.summary);
        setReportBookings(result.bookings);
        setTimeSeries(result.timeSeries);
        setServiceBreakdown(result.serviceBreakdown);
        setHostLedger(result.hostLedger);
        const drafts: Record<string, string> = {};
        for (const r of result.commissions) {
          drafts[r.serviceType] = String(r.commissionPercent);
        }
        setCommissionDrafts(drafts);
      } catch {
        setIsAdmin(false);
      } finally {
        setLoading(false);
      }
    },
    [fetchAdminData, reportRange]
  );

  useEffect(() => {
    let active = true;
    fetchAdminData(reportRange)
      .then((result) => {
        if (!active) return;
        if (!result.isAdmin) {
          setIsAdmin(false);
          return;
        }
        setIsAdmin(true);
        setAdminEmail(result.email);
        setListings(result.listings);
        setHosts(result.hosts);
        setCommissions(result.commissions);
        setReportSummary(result.summary);
        setReportBookings(result.bookings);
        setTimeSeries(result.timeSeries);
        setServiceBreakdown(result.serviceBreakdown);
        setHostLedger(result.hostLedger);
        const drafts: Record<string, string> = {};
        for (const r of result.commissions) {
          drafts[r.serviceType] = String(r.commissionPercent);
        }
        setCommissionDrafts(drafts);
      })
      .catch(() => {
        if (active) setIsAdmin(false);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAdminData, reportRange]);

  useEffect(() => {
    let active = true;
    fetch(`/api/listing-options?listingType=${internalType}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setPresetHighlights(Array.isArray(data.highlights) ? data.highlights : []);
        setPresetInclusions(Array.isArray(data.inclusions) ? data.inclusions : []);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [internalType, internalOptionsRefresh]);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid admin credentials.");
        return;
      }
      setLoginPassword("");
      await loadData();
    } catch {
      setLoginError("Unable to reach server.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/host/logout", { method: "POST" });
    setIsAdmin(false);
    setListings([]);
    setHosts([]);
  }

  async function handleHostDecision(
    hostId: string,
    status: "approved" | "rejected" | "pending_review",
    reason?: string
  ) {
    setBusyId(hostId);
    setBanner(null);
    try {
      const res = await fetch(`/api/super-admin/hosts/${hostId}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          rejectionReason: reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error || "Failed to update host status.",
        });
        return;
      }
      setRejectingHostId(null);
      setHostRejectionReason("");
      setBanner({
        tone: "success",
        text: `Host application marked as ${status.replace("_", " ")}.`,
      });
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleListingDecision(
    id: string,
    decision: "approve" | "reject",
    reason?: string
  ) {
    setBusyId(id);
    setBanner(null);
    try {
      const res = await fetch(`/api/super-admin/listings/${id}/decision`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          decision,
          rejectionReason: reason,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error || "Unable to update listing decision.",
        });
        return;
      }
      setRejectingListingId(null);
      setListingRejectionReason("");
      setSelectedListingDetail(null);
      setBanner({
        tone: "success",
        text:
          decision === "approve"
            ? "Listing approved and published to the website."
            : "Listing rejected and host notified.",
      });
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleVerifyHostPayout(
    hostUserId: string,
    status: "verified" | "rejected"
  ) {
    setBusyId(hostUserId);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/hosts/${hostUserId}/payout-status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error || "Unable to update payout KYC status.",
        });
        return;
      }
      setBanner({
        tone: "success",
        text: `Host payout KYC marked as ${status}.`,
      });
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function handleCreateInternalProperty(e: FormEvent) {
    e.preventDefault();
    setCreatingInternal(true);
    setBanner(null);
    try {
      const res = await fetch("/api/admin/listings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingType: internalType,
          category: internalCategory,
          title: internalTitle,
          location: internalLocation,
          region: internalRegion,
          price: Number(internalPrice),
          priceUnit: internalPriceUnit,
          maxGuests: Number(internalMaxGuests),
          description: internalDescription,
          highlights: internalHighlights,
          inclusions: internalInclusions,
          images: [internalImageUrl.trim() || "/images/luxury-villa-goa.jpg"],
          lat: internalCoords.lat,
          lng: internalCoords.lng,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error || "Failed to create internal property.",
        });
        return;
      }
      setShowInternalForm(false);
      setInternalTitle("");
      setInternalDescription("");
      setInternalHighlights([]);
      setInternalInclusions([]);
      setBanner({
        tone: "success",
        text: `Internal listing "${data.listing?.title}" created with 0% commission and published live.`,
      });
      await loadData();
    } finally {
      setCreatingInternal(false);
    }
  }

  async function handleSaveCommission(
    rule: CommissionRule,
    nextActive?: boolean
  ) {
    setBusyId(rule.serviceType);
    setBanner(null);
    try {
      const pct = Number(commissionDrafts[rule.serviceType] ?? rule.commissionPercent);
      const res = await fetch("/api/admin/commissions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceType: rule.serviceType,
          commissionPercent: pct,
          isActive: nextActive ?? rule.isActive,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error || "Failed to update commission rate.",
        });
        return;
      }
      setCommissions(data.rules || []);
      setBanner({
        tone: "success",
        text: `Updated ${rule.serviceType} commission to ${pct}%.`,
      });
    } finally {
      setBusyId(null);
    }
  }

  async function handleRefundTransaction(b: AdminReportBooking) {
    if (!b.transactionId) return;
    if (
      !window.confirm(
        `Issue a full refund of ${formatINR(b.total)} for booking ${b.referenceCode}?`
      )
    ) {
      return;
    }
    setBusyId(b.id);
    setBanner(null);
    try {
      const res = await fetch(`/api/admin/payments/${b.transactionId}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Admin initiated refund" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBanner({
          tone: "error",
          text: data.error || "Unable to process refund.",
        });
        return;
      }
      setBanner({
        tone: "success",
        text: `Refund processed for ${b.referenceCode} (${data.refund?.providerRefundId || "ok"}).`,
      });
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  if (loading) {
    return (
      <section className="py-14 bg-[#FAF9F5] min-h-[70vh]">
        <div className="tripistry-container space-y-4">
          <div className="h-24 animate-pulse rounded-[16px] bg-white border border-[#E8E7E2]" />
          <div className="h-64 animate-pulse rounded-[16px] bg-white border border-[#E8E7E2]" />
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="py-16 bg-[#FAF9F5] min-h-[78vh]">
        <div className="tripistry-container max-w-md">
          <div className="rounded-[20px] border border-[#E8E7E2] bg-white p-7 sm:p-8 shadow-xs space-y-6">
            <div className="space-y-2 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#EAF4FB] text-[#056CB9]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <Badge tone="blue">Tripistry Admin Portal</Badge>
              <h1 className="text-[24px] font-bold text-[#171717]">
                Administrator Sign In
              </h1>
              <p className="text-[13px] text-[#666666]">
                Sign in with <span className="font-semibold">admin@tripistry.in</span>{" "}
                to access both Website CMS Management and Host Operations &amp;
                Commissions.
              </p>
            </div>

            {loginError && (
              <div className="rounded-[10px] border border-[#D64545]/30 bg-[#D64545]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#D64545]">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-4">
              <Input
                label="Admin Email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@tripistry.in"
              />
              <Input
                label="Password"
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter administrator password"
              />
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full"
                disabled={loggingIn}
              >
                <Lock className="h-4 w-4" />
                {loggingIn ? "Authenticating..." : "Sign In to Admin Portal"}
              </Button>
            </form>
          </div>
        </div>
      </section>
    );
  }

  const pendingHostsCount = hosts.filter((h) => h.status === "pending_review").length;
  const pendingListingsCount = listings.filter(
    (l) => l.status === "pending_approval"
  ).length;

  const filteredListings = listings.filter((l) => {
    if (listingFilter === "all") return true;
    if (listingFilter === "internal") return l.ownerType === "internal";
    if (listingFilter === "external") return l.ownerType === "external";
    return l.status === listingFilter;
  });

  return (
    <section className="py-10 md:py-14 bg-[#FAF9F5] min-h-[80vh]">
      <div className="tripistry-container space-y-6">
        {/* Top Admin Header */}
        <div className="flex flex-col gap-4 rounded-[18px] border border-[#E8E7E2] bg-white p-6 shadow-xs lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">ADMIN</Badge>
              <span className="text-[12px] text-[#666666]">{adminEmail}</span>
            </div>
            <h1 className="mt-1.5 text-[24px] sm:text-[28px] font-bold text-[#171717]">
              Tripistry Admin Portal
            </h1>
            <p className="text-[13px] text-[#666666]">
              Unified control over Payload Website CMS and Host Operations, Approvals &amp; Commissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setActiveModule("host_ops")}
              className={cn(
                "inline-flex items-center gap-2 rounded-[10px] px-4 py-2.5 text-[13px] font-semibold transition-colors",
                activeModule === "host_ops"
                  ? "bg-[#056CB9] text-white"
                  : "border border-[#E8E7E2] bg-[#FAF9F5] text-[#171717] hover:bg-[#EAF4FB]"
              )}
            >
              <Building2 className="h-4 w-4" />
              Host Management &amp; Commissions
            </button>
            <button
              type="button"
              onClick={() => setActiveModule("cms")}
              className={cn(
                "inline-flex items-center gap-2 rounded-[10px] px-4 py-2.5 text-[13px] font-semibold transition-colors",
                activeModule === "cms"
                  ? "bg-[#056CB9] text-white"
                  : "border border-[#E8E7E2] bg-[#FAF9F5] text-[#171717] hover:bg-[#EAF4FB]"
              )}
            >
              <Layers className="h-4 w-4" />
              CMS Management
            </button>
            <Button variant="outline" size="md" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>

        {banner && (
          <div
            className={cn(
              "rounded-[12px] border px-4 py-3 text-[13px] font-medium",
              banner.tone === "success"
                ? "border-[#23865A]/30 bg-[#23865A]/10 text-[#23865A]"
                : "border-[#D64545]/30 bg-[#D64545]/10 text-[#D64545]"
            )}
          >
            {banner.text}
          </div>
        )}

        {/* MODULE 1: PAYLOAD CMS MANAGEMENT */}
        {activeModule === "cms" && (
          <div className="space-y-6">
            <div className="flex flex-col gap-4 rounded-[18px] border border-[#E8E7E2] bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <Badge tone="blue">Payload CMS</Badge>
                <h2 className="mt-1.5 text-[22px] font-bold text-[#171717]">
                  Website Content &amp; Editorial Management
                </h2>
                <p className="text-[14px] text-[#666666]">
                  All website pages, banners, media assets, SEO metadata, and editorial collections are managed through Payload CMS.
                </p>
              </div>
              <Link
                href="/admin"
                target="_blank"
                className={buttonStyles({ variant: "primary", size: "lg" })}
              >
                <ExternalLink className="h-4 w-4" />
                Open Payload CMS (/admin)
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {CMS_MODULES.map((mod) => (
                <Link
                  key={mod.title}
                  href={mod.href}
                  target="_blank"
                  className="group rounded-[16px] border border-[#E8E7E2] bg-white p-5 transition-all hover:border-[#056CB9] hover:shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-[16px] font-bold text-[#171717] group-hover:text-[#056CB9]">
                      {mod.title}
                    </h3>
                    <ExternalLink className="h-4 w-4 text-[#666666] group-hover:text-[#056CB9]" />
                  </div>
                  <p className="mt-2 text-[13px] text-[#666666]">{mod.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* MODULE 2: HOST OPERATIONS, LISTINGS, COMMISSIONS & REPORTS */}
        {activeModule === "host_ops" && (
          <div className="space-y-6">
            {/* Global Timeframe Filter + Sub-navigation Tabs */}
            <div className="flex flex-col gap-3 border-b border-[#E8E7E2] pb-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {[
                  {
                    id: "hosts" as const,
                    label: `Host Approvals (${pendingHostsCount} pending)`,
                    icon: UserCheck,
                  },
                  {
                    id: "ledger" as const,
                    label: `Host Ledger (${hostLedger.length})`,
                    icon: BookOpen,
                  },
                  {
                    id: "listings" as const,
                    label: `Properties & Listings (${pendingListingsCount} pending)`,
                    icon: Building2,
                  },
                  {
                    id: "options" as const,
                    label: "Listing Options",
                    icon: ListChecks,
                  },
                  {
                    id: "commissions" as const,
                    label: "Commission Management",
                    icon: Percent,
                  },
                  {
                    id: "reports" as const,
                    label: "Revenue & Commission Reports",
                    icon: BarChart3,
                  },
                ].map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-[10px] px-3.5 py-2 text-[13px] font-semibold transition-colors cursor-pointer",
                        tab === t.id
                          ? "bg-[#056CB9] text-white"
                          : "bg-white border border-[#E8E7E2] text-[#171717] hover:bg-[#EAF4FB]"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1 rounded-[10px] border border-[#E8E7E2] bg-white p-1 shrink-0">
                {(
                  [
                    ["today", "Today"],
                    ["week", "This Week"],
                    ["month", "This Month"],
                    ["all_time", "All Time"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setReportRange(key)}
                    className={cn(
                      "rounded-[8px] px-3 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer",
                      reportRange === key
                        ? "bg-[#056CB9] text-white"
                        : "text-[#666666] hover:text-[#171717]"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {tab === "ledger" && (
              <HostLedgerSection
                ledger={hostLedger}
                busyId={busyId}
                onVerifyPayout={handleVerifyHostPayout}
              />
            )}

            {tab === "options" && (
              <ListingOptionsManager
                onOptionsChangedAction={() =>
                  setInternalOptionsRefresh((prev) => prev + 1)
                }
              />
            )}

            {/* TAB 1: HOST APPROVALS */}
            {tab === "hosts" && (
              <div className="space-y-4">
                {hosts.length === 0 ? (
                  <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-10 text-center text-[14px] text-[#666666]">
                    No host registrations yet.
                  </div>
                ) : (
                  hosts.map((h) => (
                    <div
                      key={h.id}
                      className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 space-y-4 shadow-xs"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase",
                                h.status === "approved"
                                  ? "bg-[#23865A]/15 text-[#23865A]"
                                  : h.status === "rejected"
                                  ? "bg-[#D64545]/15 text-[#D64545]"
                                  : "bg-[#EAF4FB] text-[#056CB9]"
                              )}
                            >
                              {h.status.replace("_", " ")}
                            </span>
                            <Badge tone="sand">{h.location}</Badge>
                            <span className="text-[12px] text-[#666666]">
                              Registered {formatDateShort(h.createdAt)}
                            </span>
                          </div>
                          <h3 className="text-[18px] font-bold text-[#171717]">
                            {h.fullName} · {h.listingTitle}
                          </h3>
                          <p className="text-[13px] text-[#666666]">
                            {h.email} · {h.phone}
                          </p>
                          <p className="text-[13px] text-[#444444]">
                            {h.description}
                          </p>
                          {h.offeringCategories.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {h.offeringCategories.map((cat) => (
                                <span
                                  key={cat}
                                  className="rounded-md bg-[#FAF9F5] border border-[#E8E7E2] px-2 py-0.5 text-[11px] font-medium text-[#171717]"
                                >
                                  {cat}
                                </span>
                              ))}
                            </div>
                          )}
                          {h.documents && h.documents.length > 0 && (
                            <div className="flex flex-wrap gap-2 pt-2">
                              {h.documents.map((docUrl, i) => (
                                <a
                                  key={docUrl}
                                  href={docUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 rounded-lg border border-[#E8E7E2] bg-[#FAF9F5] px-2.5 py-1 text-[12px] font-medium text-[#056CB9] hover:underline"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  Document {i + 1}
                                </a>
                              ))}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap gap-2 shrink-0">
                          {h.status !== "approved" && (
                            <Button
                              variant="primary"
                              size="sm"
                              disabled={busyId === h.id}
                              onClick={() => handleHostDecision(h.id, "approved")}
                            >
                              <Check className="h-4 w-4" />
                              Approve Host
                            </Button>
                          )}
                          {h.status !== "rejected" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="border-[#D64545]/40 text-[#D64545] hover:bg-[#D64545]/10"
                              disabled={busyId === h.id}
                              onClick={() => {
                                setRejectingHostId(h.id);
                                setHostRejectionReason("");
                              }}
                            >
                              <X className="h-4 w-4" />
                              Reject Host
                            </Button>
                          )}
                        </div>
                      </div>

                      {h.status === "rejected" && h.rejectionReason && (
                        <div className="rounded-[10px] border border-[#D64545]/30 bg-[#D64545]/10 px-3.5 py-2.5 text-[13px] text-[#D64545]">
                          Rejection Reason: {h.rejectionReason}
                        </div>
                      )}

                      {rejectingHostId === h.id && (
                        <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 space-y-3">
                          <Textarea
                            label="Host Rejection Reason (Required)"
                            value={hostRejectionReason}
                            onChange={(e) => setHostRejectionReason(e.target.value)}
                            placeholder="Explain why this host application was rejected..."
                            rows={2}
                          />
                          <div className="flex gap-2">
                            <Button
                              variant="primary"
                              size="sm"
                              className="bg-[#D64545] hover:bg-[#b83737]"
                              disabled={
                                busyId === h.id ||
                                hostRejectionReason.trim().length < 5
                              }
                              onClick={() =>
                                handleHostDecision(
                                  h.id,
                                  "rejected",
                                  hostRejectionReason
                                )
                              }
                            >
                              Confirm Rejection
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setRejectingHostId(null)}
                            >
                              Cancel
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 2: PROPERTIES & LISTINGS (INTERNAL + EXTERNAL) */}
            {tab === "listings" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        ["all", "All"],
                        ["pending_approval", "Pending Approval"],
                        ["approved", "Approved"],
                        ["rejected", "Rejected"],
                        ["internal", "Internal (0% Comm.)"],
                        ["external", "External (Host)"],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setListingFilter(key)}
                        className={cn(
                          "rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors",
                          listingFilter === key
                            ? "bg-[#056CB9] text-white"
                            : "bg-white border border-[#E8E7E2] text-[#171717] hover:bg-[#EAF4FB]"
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => setShowInternalForm((v) => !v)}
                  >
                    <Plus className="h-4 w-4" />
                    {showInternalForm
                      ? "Close Internal Property Form"
                      : "Add Internal Property (0% Commission)"}
                  </Button>
                </div>

                {showInternalForm && (
                  <form
                    onSubmit={handleCreateInternalProperty}
                    className="rounded-[18px] border border-[#056CB9]/30 bg-white p-6 space-y-5 shadow-xs"
                  >
                    <div className="flex items-center justify-between border-b border-[#E8E7E2] pb-3">
                      <div>
                        <Badge tone="blue">owner_type = internal · 0% Commission</Badge>
                        <h3 className="mt-1 text-[18px] font-bold text-[#171717]">
                          Add Tripistry Internal Property / Service
                        </h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <Select
                        label="Service Type"
                        value={internalType}
                        onChange={(e) => {
                          const next = e.target.value as
                            | "stay"
                            | "experience"
                            | "rental";
                          setInternalType(next);
                          setInternalCategory(CATEGORIES_BY_TYPE[next][0]);
                          setInternalPriceUnit(
                            next === "stay"
                              ? "night"
                              : next === "experience"
                              ? "person"
                              : "day"
                          );
                        }}
                      >
                        <option value="stay">Stay / Villa</option>
                        <option value="experience">Experience / Tour</option>
                        <option value="rental">Rental / Yacht</option>
                      </Select>
                      <Select
                        label="Category"
                        value={internalCategory}
                        onChange={(e) => setInternalCategory(e.target.value)}
                      >
                        {CATEGORIES_BY_TYPE[internalType].map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </Select>
                      <Select
                        label="Goa Region"
                        value={internalRegion}
                        onChange={(e) => setInternalRegion(e.target.value)}
                      >
                        {REGIONS.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Input
                        label="Property / Service Title"
                        required
                        value={internalTitle}
                        onChange={(e) => setInternalTitle(e.target.value)}
                        placeholder="e.g. Tripistry Signature Cliff Villa"
                      />
                      <Input
                        label="Neighborhood / Location"
                        required
                        value={internalLocation}
                        onChange={(e) => setInternalLocation(e.target.value)}
                        placeholder="e.g. Vagator, North Goa"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <Input
                        label="Price (INR)"
                        type="number"
                        required
                        min={100}
                        value={internalPrice}
                        onChange={(e) => setInternalPrice(e.target.value)}
                      />
                      <Select
                        label="Price Unit"
                        value={internalPriceUnit}
                        onChange={(e) =>
                          setInternalPriceUnit(
                            e.target.value as
                              | "night"
                              | "person"
                              | "day"
                              | "hour"
                              | "trip"
                          )
                        }
                      >
                        <option value="night">Per Night</option>
                        <option value="person">Per Person</option>
                        <option value="day">Per Day</option>
                        <option value="hour">Per Hour</option>
                        <option value="trip">Per Trip</option>
                      </Select>
                      <Input
                        label="Max Guests"
                        type="number"
                        min={1}
                        max={50}
                        value={internalMaxGuests}
                        onChange={(e) => setInternalMaxGuests(e.target.value)}
                      />
                    </div>

                    <Input
                      label="Primary Image URL"
                      required
                      value={internalImageUrl}
                      onChange={(e) => setInternalImageUrl(e.target.value)}
                    />

                    <GoaLocationPicker
                      lat={internalCoords.lat}
                      lng={internalCoords.lng}
                      onChange={setInternalCoords}
                    />

                    <Textarea
                      label="Description"
                      required
                      rows={3}
                      value={internalDescription}
                      onChange={(e) => setInternalDescription(e.target.value)}
                      placeholder="Describe this Tripistry-owned property or experience..."
                    />

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <MultiSelectDropdown
                        label="Key Highlights"
                        options={presetHighlights}
                        selected={internalHighlights}
                        onChange={setInternalHighlights}
                        placeholder={`Select ${internalType} highlights...`}
                      />
                      <MultiSelectDropdown
                        label="Amenities / Inclusions"
                        options={presetInclusions}
                        selected={internalInclusions}
                        onChange={setInternalInclusions}
                        placeholder={`Select ${internalType} amenities / inclusions...`}
                      />
                    </div>

                    <div className="flex gap-3">
                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        disabled={creatingInternal}
                      >
                        {creatingInternal
                          ? "Publishing..."
                          : "Publish Internal Property (0% Commission)"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="md"
                        onClick={() => setShowInternalForm(false)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </form>
                )}

                {filteredListings.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setSelectedListingDetail(item)}
                    className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 space-y-3 shadow-xs hover:border-[#056CB9] transition-colors cursor-pointer"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <div className="aspect-[4/3] w-full sm:w-44 shrink-0 overflow-hidden rounded-[12px] bg-[#FAF9F5]">
                        <img
                          src={item.images[0] || "/images/luxury-villa-goa.jpg"}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                              item.status === "approved"
                                ? "bg-[#23865A]/15 text-[#23865A]"
                                : item.status === "rejected"
                                ? "bg-[#D64545]/15 text-[#D64545]"
                                : "bg-[#EAF4FB] text-[#056CB9]"
                            )}
                          >
                            {item.status === "approved" ? (
                              <CheckCircle2 className="h-3 w-3" />
                            ) : item.status === "rejected" ? (
                              <AlertCircle className="h-3 w-3" />
                            ) : (
                              <Clock className="h-3 w-3" />
                            )}
                            {item.status.replace("_", " ")}
                          </span>

                          <Badge
                            tone={
                              item.ownerType === "internal" ? "success" : "blue"
                            }
                          >
                            {item.ownerType === "internal"
                              ? "Internal · 0% Commission"
                              : `External · ${item.commissionPercent}% Commission`}
                          </Badge>

                          <Badge tone="sand">{item.category}</Badge>
                        </div>

                        <h3 className="text-[18px] font-bold text-[#171717]">
                          {item.title}
                        </h3>

                        <p className="inline-flex items-center gap-1 text-[13px] text-[#666666]">
                          <MapPin className="h-3.5 w-3.5 text-[#056CB9]" />
                          {item.location} · {item.region} ·{" "}
                          <span className="font-semibold text-[#056CB9]">
                            {formatINR(item.price)} / {item.priceUnit}
                          </span>
                        </p>

                        <p className="text-[12px] text-[#666666]">
                          Owner: {item.host.fullName} ({item.host.email})
                        </p>
                      </div>

                      <div
                        className="flex sm:flex-col gap-2 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSelectedListingDetail(item)}
                        >
                          <Eye className="h-4 w-4" />
                          Review Details
                        </Button>
                        {item.ownerType === "external" && item.status !== "approved" && (
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={busyId === item.id}
                            onClick={() =>
                              handleListingDecision(item.id, "approve")
                            }
                          >
                            <Check className="h-4 w-4" />
                            Approve
                          </Button>
                        )}
                        {item.ownerType === "external" && item.status !== "rejected" && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-[#D64545]/40 text-[#D64545] hover:bg-[#D64545]/10"
                            disabled={busyId === item.id}
                            onClick={() => {
                              setRejectingListingId(item.id);
                              setListingRejectionReason("");
                            }}
                          >
                            <X className="h-4 w-4" />
                            Reject
                          </Button>
                        )}
                      </div>
                    </div>

                    {rejectingListingId === item.id && (
                      <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 space-y-3">
                        <Textarea
                          label="Listing Rejection Reason (Required)"
                          value={listingRejectionReason}
                          onChange={(e) =>
                            setListingRejectionReason(e.target.value)
                          }
                          placeholder="Explain what needs to be fixed..."
                          rows={2}
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="primary"
                            size="sm"
                            className="bg-[#D64545] hover:bg-[#b83737]"
                            disabled={
                              busyId === item.id ||
                              listingRejectionReason.trim().length < 5
                            }
                            onClick={() =>
                              handleListingDecision(
                                item.id,
                                "reject",
                                listingRejectionReason
                              )
                            }
                          >
                            Confirm Rejection
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setRejectingListingId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* TAB 3: COMMISSION MANAGEMENT */}
            {tab === "commissions" && (
              <div className="space-y-4">
                <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 space-y-2">
                  <h2 className="text-[18px] font-bold text-[#171717]">
                    Commission Rules by Service Type
                  </h2>
                  <p className="text-[13px] text-[#666666]">
                    Properties with <code className="font-mono">owner_type = internal</code>{" "}
                    always incur <strong>0% commission</strong>. External host
                    listings automatically apply the service-type rate below at
                    booking time and in host payouts &amp; reports.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {commissions.map((rule) => (
                    <div
                      key={rule.id}
                      className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 space-y-4 shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <Badge tone="blue" className="uppercase">
                            {rule.serviceType}
                          </Badge>
                          <p className="mt-1.5 text-[13px] text-[#666666]">
                            {rule.description ||
                              `Commission on external ${rule.serviceType} bookings`}
                          </p>
                        </div>
                        <span className="text-[24px] font-bold text-[#056CB9]">
                          {rule.commissionPercent}%
                        </span>
                      </div>

                      <div className="flex items-end gap-3">
                        <div className="flex-1">
                          <Input
                            label="Commission Percentage (%)"
                            type="number"
                            min={0}
                            max={100}
                            step="0.5"
                            value={
                              commissionDrafts[rule.serviceType] ??
                              String(rule.commissionPercent)
                            }
                            onChange={(e) =>
                              setCommissionDrafts((prev) => ({
                                ...prev,
                                [rule.serviceType]: e.target.value,
                              }))
                            }
                          />
                        </div>
                        <Button
                          variant="primary"
                          size="md"
                          disabled={busyId === rule.serviceType}
                          onClick={() => handleSaveCommission(rule)}
                        >
                          Save Rate
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 4: REVENUE & COMMISSION REPORTS */}
            {tab === "reports" && (
              <div className="space-y-5">
                {reportSummary && (
                  <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                      {[
                        {
                          label: "Total Bookings",
                          value: String(reportSummary.totalBookings),
                        },
                        {
                          label: "Gross Revenue",
                          value: formatINR(reportSummary.grossRevenue),
                        },
                        {
                          label: "Internal Rev (0% Comm.)",
                          value: formatINR(reportSummary.internalRevenue),
                        },
                        {
                          label: "Platform Commission",
                          value: formatINR(reportSummary.totalCommission),
                        },
                        {
                          label: "Net Host Payouts",
                          value: formatINR(reportSummary.totalHostPayout),
                        },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-[14px] border border-[#E8E7E2] bg-white p-4"
                        >
                          <p className="text-[12px] font-medium text-[#666666]">
                            {stat.label}
                          </p>
                          <p className="mt-1 text-[22px] font-bold text-[#171717]">
                            {stat.value}
                          </p>
                        </div>
                      ))}
                    </div>

                    <AdminChartsSection
                      timeSeries={timeSeries}
                      serviceTypeBreakdown={serviceBreakdown}
                      internalRevenue={reportSummary.internalRevenue}
                      externalRevenue={reportSummary.externalRevenue}
                    />
                  </>
                )}

                <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 overflow-x-auto">
                  <h3 className="mb-3 text-[17px] font-bold text-[#171717]">
                    Recent Bookings &amp; Commission Ledger
                  </h3>
                  {reportBookings.length === 0 ? (
                    <p className="text-[14px] text-[#666666]">
                      No bookings recorded yet.
                    </p>
                  ) : (
                    <table className="w-full text-left text-[13px]">
                      <thead>
                        <tr className="border-b border-[#E8E7E2] text-[#666666]">
                          <th className="py-2 pr-4">Reference</th>
                          <th className="py-2 pr-4">Customer</th>
                          <th className="py-2 pr-4">Payment</th>
                          <th className="py-2 pr-4">Subtotal</th>
                          <th className="py-2 pr-4">Commission</th>
                          <th className="py-2 pr-4">Host Payout</th>
                          <th className="py-2 pr-4">Date</th>
                          <th className="py-2">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {reportBookings.map((b) => (
                          <tr
                            key={b.id}
                            className="border-b border-[#E8E7E2]/60 last:border-0"
                          >
                            <td className="py-2.5 pr-4 font-semibold text-[#056CB9]">
                              {b.referenceCode}
                            </td>
                            <td className="py-2.5 pr-4">{b.customerName}</td>
                            <td className="py-2.5 pr-4 capitalize">
                              {b.paymentStatus || "paid"}
                            </td>
                            <td className="py-2.5 pr-4">
                              {formatINR(b.subtotal)}
                            </td>
                            <td className="py-2.5 pr-4 font-semibold text-[#23865A]">
                              {formatINR(b.totalCommission)}
                            </td>
                            <td className="py-2.5 pr-4">
                              {formatINR(b.totalHostPayout)}
                            </td>
                            <td className="py-2.5 pr-4 text-[#666666]">
                              {formatDateShort(b.createdAt)}
                            </td>
                            <td className="py-2.5">
                              {b.transactionId && b.paymentStatus === "paid" && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={busyId === b.id}
                                  onClick={() => handleRefundTransaction(b)}
                                >
                                  Refund
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
      <ListingDetailModal
        listing={selectedListingDetail}
        busy={busyId === selectedListingDetail?.id}
        onClose={() => setSelectedListingDetail(null)}
        onDecision={handleListingDecision}
      />
    </section>
  );
}
