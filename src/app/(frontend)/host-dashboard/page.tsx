"use client";

import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  FileText,
  ImagePlus,
  LogOut,
  MapPin,
  Plus,
  Trash2,
  Upload,
  User,
  Video,
} from "lucide-react";
import {
  BookingDetailsModal,
  HostBookingCalendar,
  type HostBookingRecord,
} from "@/components/host/HostBookingCalendar";
import { HostReferralsPanel } from "@/components/host/HostReferralsPanel";
import { useTripistry } from "@/context/TripistryProvider";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { DatePicker } from "@/components/ui/date-picker";
import { MultiSelectDropdown } from "@/components/ui/MultiSelectDropdown";
import { GoaLocationPicker } from "@/components/map/GoaLocationPicker";
import { cn, formatDateShort, formatINR } from "@/lib/utils";

type ListingType = "stay" | "experience" | "rental";

interface HostProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  profileImage?: string | null;
  offeringCategories: string[];
  location: string;
  listingTitle: string;
  description?: string;
  status: string;
  rejectionReason?: string | null;
}

interface HostBookingItem {
  id: string;
  referenceCode: string;
  createdAt: string;
  status: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  hostSubtotal: number;
  commissionDeducted?: number;
  hostNetEarnings?: number;
  notes?: string | null;
  items: Array<{
    title: string;
    subtitle: string;
    metaLabel?: string;
    quantity: number;
    unitPrice: number;
  }>;
}

interface HostBlackout {
  id: string;
  listingId: string;
  listingTitle: string;
  blockedDate: string;
  reason: string;
}

interface HostListing {
  id: string;
  listingType: ListingType;
  ownerType?: "internal" | "external";
  commissionPercent?: number;
  category: string;
  title: string;
  slug: string;
  location: string;
  region: string;
  price: number;
  priceUnit: "night" | "person" | "day" | "hour" | "trip";
  maxGuests: number;
  duration?: string | null;
  description: string;
  highlights: string[];
  inclusions: string[];
  images: string[];
  videos?: string[];
  documents: string[];
  fileTitles?: Record<string, string>;
  lat: number;
  lng: number;
  status: "pending_approval" | "approved" | "rejected";
  rejectionReason?: string | null;
  createdAt: string;
}

const CATEGORIES_BY_TYPE: Record<ListingType, string[]> = {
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

function StatusBadge({ status }: { status: HostListing["status"] }) {
  if (status === "approved") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#23865A]/15 px-2.5 py-1 text-[11px] font-semibold text-[#23865A]">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Approved &amp; Live
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#D64545]/15 px-2.5 py-1 text-[11px] font-semibold text-[#D64545]">
        <AlertCircle className="h-3.5 w-3.5" />
        Rejected
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4FB] px-2.5 py-1 text-[11px] font-semibold text-[#056CB9]">
      <Clock className="h-3.5 w-3.5" />
      Pending Approval
    </span>
  );
}

export default function HostDashboardPage() {
  const router = useRouter();
  const { refreshSession } = useTripistry();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<HostProfile | null>(null);
  const [listings, setListings] = useState<HostListing[]>([]);
  const [hostBookings, setHostBookings] = useState<HostBookingItem[]>([]);
  const [blackouts, setBlackouts] = useState<HostBlackout[]>([]);
  const [activeTab, setActiveTab] = useState<
    "listings" | "bookings" | "calendar" | "availability" | "referrals" | "profile"
  >("listings");
  const [bookingFilter, setBookingFilter] = useState<
    "all" | "confirmed" | "upcoming" | "completed"
  >("all");
  const [selectedBooking, setSelectedBooking] =
    useState<HostBookingRecord | null>(null);
  const [authError, setAuthError] = useState(false);

  // Availability & Profile editing state
  const [blackoutListingId, setBlackoutListingId] = useState("");
  const [blackoutDate, setBlackoutDate] = useState("2026-12-31");
  const [blackoutReason, setBlackoutReason] = useState("");
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileLocation, setProfileLocation] = useState("");
  const [profileBio, setProfileBio] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Encrypted Bank & Payout Account state
  const [payoutSavedInfo, setPayoutSavedInfo] = useState<{
    accountNumberMasked: string;
    panMasked: string;
    verificationStatus: string;
  } | null>(null);
  const [payoutHolder, setPayoutHolder] = useState("");
  const [payoutBank, setPayoutBank] = useState("");
  const [payoutType, setPayoutType] = useState<"savings" | "current">("savings");
  const [payoutAccountNo, setPayoutAccountNo] = useState("");
  const [payoutIfsc, setPayoutIfsc] = useState("");
  const [payoutUpi, setPayoutUpi] = useState("");
  const [payoutPan, setPayoutPan] = useState("");
  const [payoutGstin, setPayoutGstin] = useState("");
  const [payoutConsent, setPayoutConsent] = useState(false);
  const [savingPayout, setSavingPayout] = useState(false);

  // Add / Edit form state
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [listingType, setListingType] = useState<ListingType>("stay");
  const [category, setCategory] = useState(CATEGORIES_BY_TYPE.stay[0]);
  const [title, setTitle] = useState("");
  const [region, setRegion] = useState("Anjuna & Vagator");
  const [location, setLocation] = useState("Anjuna, North Goa");
  const [price, setPrice] = useState("15000");
  const [priceUnit, setPriceUnit] = useState<HostListing["priceUnit"]>("night");
  const [maxGuests, setMaxGuests] = useState("6");
  const [duration, setDuration] = useState("3 hours");
  const [description, setDescription] = useState("");
  const [selectedHighlights, setSelectedHighlights] = useState<string[]>([]);
  const [selectedInclusions, setSelectedInclusions] = useState<string[]>([]);
  const [presetHighlights, setPresetHighlights] = useState<string[]>([]);
  const [presetInclusions, setPresetInclusions] = useState<string[]>([]);
  const [images, setImages] = useState<string[]>([]);
  const [videos, setVideos] = useState<string[]>([]);
  const [documents, setDocuments] = useState<string[]>([]);
  const [fileTitles, setFileTitles] = useState<Record<string, string>>({});
  const [imageUploadTitle, setImageUploadTitle] = useState("");
  const [videoUploadTitle, setVideoUploadTitle] = useState("");
  const [docUploadTitle, setDocUploadTitle] = useState("");
  const [coords, setCoords] = useState({ lat: 15.5736, lng: 73.7407 });
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [updatingBookingId, setUpdatingBookingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "error";
    text: string;
  } | null>(null);

  const fetchDashboardData = useCallback(async () => {
    const meRes = await fetch("/api/host/me", { cache: "no-store" });
    const meData = await meRes.json();
    if (!meData?.user || String(meData.user.role || "").toUpperCase() !== "HOST") {
      return {
        authError: true as const,
        profile: null,
        listings: [] as HostListing[],
        bookings: [] as HostBookingItem[],
        blackouts: [] as HostBlackout[],
        payoutAccount: null,
      };
    }
    const [listRes, bookingsRes, availRes, payoutRes] = await Promise.all([
      fetch("/api/host/listings", { cache: "no-store" }),
      fetch("/api/host/bookings", { cache: "no-store" }),
      fetch("/api/host/availability", { cache: "no-store" }),
      fetch("/api/host/payout-account", { cache: "no-store" }),
    ]);
    const listData = listRes.ok ? await listRes.json() : { listings: [] };
    const bookingsData = bookingsRes.ok
      ? await bookingsRes.json()
      : { bookings: [] };
    const availData = availRes.ok ? await availRes.json() : { blackouts: [] };
    const payoutData = payoutRes.ok ? await payoutRes.json() : { payoutAccount: null };
    return {
      authError: false as const,
      profile: meData.profile as HostProfile,
      listings: (listData.listings || []) as HostListing[],
      bookings: (bookingsData.bookings || []) as HostBookingItem[],
      blackouts: (availData.blackouts || []) as HostBlackout[],
      payoutAccount: payoutData.payoutAccount as {
        accountHolderName?: string;
        bankName?: string;
        accountType?: string;
        accountNumberMasked: string;
        ifscCode?: string;
        panMasked: string;
        gstin?: string | null;
        verificationStatus: string;
      } | null,
    };
  }, []);

  const applyDashboardResult = useCallback(
    (result: {
      authError: boolean;
      profile: HostProfile | null;
      listings: HostListing[];
      bookings: HostBookingItem[];
      blackouts: HostBlackout[];
      payoutAccount: {
        accountHolderName?: string;
        bankName?: string;
        accountType?: string;
        accountNumberMasked: string;
        ifscCode?: string;
        panMasked: string;
        gstin?: string | null;
        verificationStatus: string;
      } | null;
    }) => {
      setAuthError(result.authError);
      setProfile(result.profile);
      setListings(result.listings);
      setHostBookings(result.bookings);
      setBlackouts(result.blackouts);
      if (result.profile) {
        setProfileName(result.profile.fullName || "");
        setProfilePhone(result.profile.phone || "");
        setProfileLocation(result.profile.location || "");
        setProfileBio(result.profile.description || "");
      }
      if (result.payoutAccount) {
        setPayoutSavedInfo({
          accountNumberMasked: result.payoutAccount.accountNumberMasked,
          panMasked: result.payoutAccount.panMasked,
          verificationStatus: result.payoutAccount.verificationStatus,
        });
        setPayoutHolder(result.payoutAccount.accountHolderName || "");
        setPayoutBank(result.payoutAccount.bankName || "");
        setPayoutType(
          result.payoutAccount.accountType === "current" ? "current" : "savings"
        );
        setPayoutIfsc(result.payoutAccount.ifscCode || "");
        setPayoutGstin(result.payoutAccount.gstin || "");
      }
      if (result.listings.length > 0) {
        setBlackoutListingId((prev) => prev || result.listings[0].id);
      }
    },
    []
  );

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const result = await fetchDashboardData();
      applyDashboardResult(result);
    } catch {
      setAuthError(true);
    } finally {
      setLoading(false);
    }
  }, [applyDashboardResult, fetchDashboardData]);

  useEffect(() => {
    let active = true;
    fetchDashboardData()
      .then((result) => {
        if (!active) return;
        applyDashboardResult(result);
      })
      .catch(() => {
        if (active) setAuthError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [applyDashboardResult, fetchDashboardData]);

  useEffect(() => {
    let active = true;
    fetch(`/api/listing-options?listingType=${listingType}`, { cache: "no-store" })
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
  }, [listingType]);

  function resetForm() {
    setEditingId(null);
    setListingType("stay");
    setCategory(CATEGORIES_BY_TYPE.stay[0]);
    setTitle("");
    setRegion("Anjuna & Vagator");
    setLocation("Anjuna, North Goa");
    setPrice("15000");
    setPriceUnit("night");
    setMaxGuests("6");
    setDuration("3 hours");
    setDescription("");
    setSelectedHighlights([]);
    setSelectedInclusions([]);
    setImages([]);
    setVideos([]);
    setDocuments([]);
    setFileTitles({});
    setImageUploadTitle("");
    setVideoUploadTitle("");
    setDocUploadTitle("");
    setCoords({ lat: 15.5736, lng: 73.7407 });
  }

  function startCreate() {
    resetForm();
    setFeedback(null);
    setShowForm(true);
  }

  function startEdit(item: HostListing) {
    setEditingId(item.id);
    setListingType(item.listingType);
    setCategory(item.category);
    setTitle(item.title);
    setRegion(item.region);
    setLocation(item.location);
    setPrice(String(item.price));
    setPriceUnit(item.priceUnit);
    setMaxGuests(String(item.maxGuests));
    setDuration(item.duration || "3 hours");
    setDescription(item.description);
    setSelectedHighlights(item.highlights || []);
    setSelectedInclusions(item.inclusions || []);
    setImages(item.images || []);
    setVideos(item.videos || []);
    setDocuments(item.documents || []);
    setFileTitles(item.fileTitles || {});
    setCoords({ lat: item.lat, lng: item.lng });
    setFeedback(null);
    setShowForm(true);
  }

  async function handleFileUpload(
    e: ChangeEvent<HTMLInputElement>,
    kind: "image" | "video" | "document"
  ) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setFeedback(null);

    const allowedImageTypes = ["image/jpeg", "image/png", "image/webp"];
    const allowedVideoTypes = ["video/mp4", "video/webm", "video/quicktime"];
    const allowedDocTypes = ["application/pdf", ...allowedImageTypes];
    const maxBytes =
      kind === "video"
        ? 50 * 1024 * 1024
        : kind === "image"
        ? 10 * 1024 * 1024
        : 8 * 1024 * 1024;

    for (const file of files) {
      const allowed =
        kind === "video"
          ? allowedVideoTypes
          : kind === "image"
          ? allowedImageTypes
          : allowedDocTypes;
      if (!allowed.includes(file.type)) {
        setFeedback({
          tone: "error",
          text:
            kind === "video"
              ? `Unsupported video format (${file.name}). Please upload MP4, WebM, or MOV.`
              : kind === "image"
              ? `Unsupported image format (${file.name}). Please upload JPG, PNG, or WebP.`
              : `Unsupported document format (${file.name}). Please upload PDF, JPG, PNG, or WebP.`,
        });
        e.target.value = "";
        return;
      }
      if (file.size > maxBytes) {
        setFeedback({
          tone: "error",
          text:
            kind === "video"
              ? `Video "${file.name}" exceeds the 50 MB maximum limit.`
              : kind === "image"
              ? `Image "${file.name}" exceeds the 10 MB maximum limit.`
              : `Document "${file.name}" exceeds the 8 MB maximum limit.`,
        });
        e.target.value = "";
        return;
      }
    }

    if (kind === "image") setUploadingImage(true);
    else if (kind === "video") setUploadingVideo(true);
    else setUploadingDoc(true);

    try {
      const customTitle =
        kind === "image"
          ? imageUploadTitle.trim()
          : kind === "video"
          ? videoUploadTitle.trim()
          : docUploadTitle.trim();
      const uploadedItems: Array<{ url: string; title: string }> = [];
      for (const file of files) {
        const fd = new FormData();
        fd.append("kind", kind);
        if (customTitle) fd.append("title", customTitle);
        fd.append("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "File upload failed.");
        }
        uploadedItems.push({
          url: data.url,
          title: String(data.title || customTitle || file.name),
        });
      }

      const uploadedUrls = uploadedItems.map((u) => u.url);
      setFileTitles((prev) => {
        const next = { ...prev };
        for (const u of uploadedItems) {
          next[u.url] = u.title;
        }
        return next;
      });

      if (kind === "image") {
        setImages((prev) => [...prev, ...uploadedUrls]);
        setImageUploadTitle("");
      } else if (kind === "video") {
        setVideos((prev) => [...prev, ...uploadedUrls]);
        setVideoUploadTitle("");
      } else {
        setDocuments((prev) => [...prev, ...uploadedUrls]);
        setDocUploadTitle("");
      }
    } catch (err) {
      setFeedback({
        tone: "error",
        text: err instanceof Error ? err.message : "Upload failed.",
      });
    } finally {
      if (kind === "image") setUploadingImage(false);
      else if (kind === "video") setUploadingVideo(false);
      else setUploadingDoc(false);
      e.target.value = "";
    }
  }

  async function handleSubmitListing(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);

    if (images.length === 0) {
      setFeedback({
        tone: "error",
        text: "Please upload at least one property or service image.",
      });
      return;
    }

    const highlights = selectedHighlights;
    const inclusions = selectedInclusions;

    setSubmitting(true);
    try {
      const payload = {
        listingType,
        category,
        title: title.trim(),
        location: location.trim(),
        region,
        price: Number(price),
        priceUnit,
        maxGuests: Number(maxGuests),
        duration: listingType === "experience" ? duration.trim() : undefined,
        description: description.trim(),
        highlights,
        inclusions,
        images,
        videos,
        documents,
        fileTitles,
        lat: coords.lat,
        lng: coords.lng,
      };

      const url = editingId
        ? `/api/host/listings/${editingId}`
        : "/api/host/listings";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: data.error || "Unable to save listing.",
        });
        return;
      }

      setFeedback({
        tone: "success",
        text: editingId
          ? "Listing updated and resubmitted for Super Admin approval."
          : "Listing submitted with Pending Approval status. Super Admin has been notified.",
      });
      setShowForm(false);
      resetForm();
      await loadDashboard();
    } catch {
      setFeedback({
        tone: "error",
        text: "Network error while saving listing.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/host/logout", { method: "POST" });
    await refreshSession();
    router.push("/host-login");
    router.refresh();
  }

  async function handleDeleteListing(id: string, listingTitle: string) {
    if (!window.confirm(`Delete "${listingTitle}" permanently?`)) return;
    setFeedback(null);
    const res = await fetch(`/api/host/listings/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json();
      setFeedback({
        tone: "error",
        text: data.error || "Unable to delete listing.",
      });
      return;
    }
    setFeedback({ tone: "success", text: `Deleted "${listingTitle}".` });
    await loadDashboard();
  }

  async function handleUpdateBookingStatus(
    bookingId: string,
    nextStatus: "Upcoming" | "Checked In" | "Completed"
  ) {
    setFeedback(null);
    setUpdatingBookingId(bookingId);
    try {
      const res = await fetch(`/api/host/bookings/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: data.error || "Unable to update booking status.",
        });
        return;
      }
      setFeedback({
        tone: "success",
        text:
          nextStatus === "Completed"
            ? "Booking marked Completed. Customer has been notified to submit a review."
            : `Booking marked ${nextStatus}.`,
      });
      setSelectedBooking((prev) =>
        prev && prev.id === bookingId ? { ...prev, status: nextStatus } : prev
      );
      await loadDashboard();
    } catch {
      setFeedback({
        tone: "error",
        text: "Network error while updating booking status.",
      });
    } finally {
      setUpdatingBookingId(null);
    }
  }

  async function handleAddBlackout(e: FormEvent) {
    e.preventDefault();
    if (!blackoutListingId || !blackoutDate) return;
    setFeedback(null);
    const res = await fetch("/api/host/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId: blackoutListingId,
        blockedDate: blackoutDate,
        reason: blackoutReason.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setFeedback({
        tone: "error",
        text: data.error || "Unable to block date.",
      });
      return;
    }
    setBlackoutReason("");
    setFeedback({
      tone: "success",
      text: `Blocked ${blackoutDate} for reservations.`,
    });
    await loadDashboard();
  }

  async function handleRemoveBlackout(id: string) {
    const res = await fetch(`/api/host/availability?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setBlackouts((prev) => prev.filter((b) => b.id !== id));
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/host/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profileName.trim(),
          phone: profilePhone.trim(),
          location: profileLocation.trim(),
          description: profileBio.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: data.error || "Unable to update profile.",
        });
        return;
      }
      setFeedback({ tone: "success", text: "Host profile updated." });
      await loadDashboard();
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePayoutAccount(e: FormEvent) {
    e.preventDefault();
    setSavingPayout(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/host/payout-account", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountHolderName: payoutHolder,
          bankName: payoutBank,
          accountType: payoutType,
          accountNumber: payoutAccountNo,
          ifscCode: payoutIfsc,
          upiId: payoutUpi || undefined,
          panNumber: payoutPan,
          gstin: payoutGstin || undefined,
          consentAccepted: payoutConsent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({
          tone: "error",
          text: data.error || "Unable to save payout details.",
        });
        return;
      }
      setPayoutAccountNo("");
      setPayoutPan("");
      setPayoutUpi("");
      setFeedback({
        tone: "success",
        text: "Bank & KYC payout details encrypted and saved securely.",
      });
      await loadDashboard();
    } finally {
      setSavingPayout(false);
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

  if (authError || !profile) {
    return (
      <section className="py-16 bg-[#FAF9F5] min-h-[70vh]">
        <div className="tripistry-container max-w-lg text-center space-y-4 rounded-[18px] border border-[#E8E7E2] bg-white p-8 shadow-xs">
          <Badge tone="blue">Host Portal</Badge>
          <h1 className="text-[28px] font-bold text-[#171717]">
            Sign In to Access Your Host Dashboard
          </h1>
          <p className="text-[14px] text-[#666666]">
            Each host has a private dashboard to add properties, upload images
            &amp; documents, and track Super Admin approvals.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/host-login"
              className={buttonStyles({ variant: "primary", size: "lg" })}
            >
              Host Sign In
            </Link>
            <Link
              href="/become-a-host"
              className={buttonStyles({ variant: "outline", size: "lg" })}
            >
              Register as a Host
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const approvedCount = listings.filter((l) => l.status === "approved").length;
  const pendingCount = listings.filter(
    (l) => l.status === "pending_approval"
  ).length;
  const rejectedCount = listings.filter((l) => l.status === "rejected").length;

  return (
    <section className="py-10 md:py-14 bg-[#FAF9F5] min-h-[80vh]">
      <div className="tripistry-container space-y-8">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 rounded-[18px] border border-[#E8E7E2] bg-white p-6 shadow-xs sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E8E7E2] bg-[#EAF4FB] text-[18px] font-bold text-[#056CB9]">
              {profile.profileImage ? (
                <img
                  src={profile.profileImage}
                  alt={profile.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                profile.fullName.charAt(0).toUpperCase()
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="blue">Host Dashboard</Badge>
                <span className="text-[12px] text-[#666666]">
                  {profile.email} · {profile.phone}
                </span>
              </div>
              <h1 className="mt-1 text-[24px] sm:text-[28px] font-bold text-[#171717]">
                Welcome, {profile.fullName}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {profile.status === "approved" && (
              <Button variant="primary" size="md" onClick={startCreate}>
                <Plus className="h-4 w-4" />
                Add Property / Service
              </Button>
            )}
            <Button variant="outline" size="md" onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              Sign Out
            </Button>
          </div>
        </div>

        {profile.status !== "approved" && (
          <div
            className={cn(
              "rounded-[16px] border p-5 space-y-1.5",
              profile.status === "rejected"
                ? "border-[#D64545]/30 bg-[#D64545]/10 text-[#D64545]"
                : "border-[#056CB9]/30 bg-[#EAF4FB] text-[#056CB9]"
            )}
          >
            <p className="text-[15px] font-bold">
              {profile.status === "rejected"
                ? "Host Account Rejected"
                : "Host Account Pending Admin Approval"}
            </p>
            <p className="text-[13px] text-[#171717]">
              {profile.status === "rejected"
                ? profile.rejectionReason ||
                  "Your host application was rejected by the Tripistry Admin team."
                : "Your host registration is currently under review by admin@tripistry.in. Property creation and listing management will unlock once your host account is approved."}
            </p>
          </div>
        )}

        {hostBookings.filter(
          (b) => b.status === "Confirmed" || b.status === "Upcoming"
        ).length > 0 && (
          <div className="flex flex-col gap-3 rounded-[16px] border border-[#056CB9]/30 bg-[#EAF4FB] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#056CB9] text-white">
                <Bell className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="text-[14px] font-bold text-[#171717]">
                  New &amp; Upcoming Reservations (
                  {
                    hostBookings.filter(
                      (b) => b.status === "Confirmed" || b.status === "Upcoming"
                    ).length
                  }
                  )
                </p>
                <p className="text-[12px] text-[#444444]">
                  You have active traveler bookings. Review customer contact details or open the host calendar.
                </p>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <Button
                variant="primary"
                size="sm"
                onClick={() => setActiveTab("bookings")}
              >
                View Bookings
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setActiveTab("calendar")}
              >
                Open Calendar
              </Button>
            </div>
          </div>
        )}

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: "Total Listings", value: listings.length, tone: "text-[#171717]" },
            { label: "Approved & Live", value: approvedCount, tone: "text-[#23865A]" },
            { label: "Pending Approval", value: pendingCount, tone: "text-[#056CB9]" },
            { label: "Rejected", value: rejectedCount, tone: "text-[#D64545]" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-[14px] border border-[#E8E7E2] bg-white p-4"
            >
              <p className="text-[12px] font-medium text-[#666666]">
                {stat.label}
              </p>
              <p className={cn("mt-1 text-[26px] font-bold", stat.tone)}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {feedback && (
          <div
            className={cn(
              "rounded-[12px] border px-4 py-3 text-[13px] font-medium",
              feedback.tone === "success"
                ? "border-[#23865A]/30 bg-[#23865A]/10 text-[#23865A]"
                : "border-[#D64545]/30 bg-[#D64545]/10 text-[#D64545]"
            )}
          >
            {feedback.text}
          </div>
        )}

        {/* Add / Edit Property Form */}
        {showForm && (
          <form
            onSubmit={handleSubmitListing}
            className="rounded-[18px] border border-[#E8E7E2] bg-white p-6 sm:p-8 shadow-xs space-y-6"
          >
            <div className="flex items-center justify-between border-b border-[#E8E7E2] pb-4">
              <div>
                <h2 className="text-[20px] font-bold text-[#171717]">
                  {editingId
                    ? "Edit & Resubmit Listing"
                    : "Add New Property or Service Listing"}
                </h2>
                <p className="text-[13px] text-[#666666]">
                  All new or edited listings enter Pending Approval until
                  reviewed by our Super Admin.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                Cancel
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Select
                label="Listing Type *"
                value={listingType}
                disabled={Boolean(editingId)}
                onChange={(e) => {
                  const nextType = e.target.value as ListingType;
                  setListingType(nextType);
                  setCategory(CATEGORIES_BY_TYPE[nextType][0]);
                  setPriceUnit(
                    nextType === "stay"
                      ? "night"
                      : nextType === "experience"
                      ? "person"
                      : "day"
                  );
                }}
              >
                <option value="stay">Villa / Hotel / Stay</option>
                <option value="experience">Experience / Activity / Tour</option>
                <option value="rental">Yacht / Car / Bike Rental</option>
              </Select>

              <Select
                label="Category *"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES_BY_TYPE[listingType].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>

              <Select
                label="Goa Region *"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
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
                label="Property / Service Title *"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Casa Verde Private Pool Villa"
                required
              />
              <Input
                label="Exact Locality / Neighborhood *"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g., Assagao, North Goa"
                required
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <Input
                label="Price (INR) *"
                type="number"
                min={100}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                required
              />
              <Select
                label="Price Unit *"
                value={priceUnit}
                onChange={(e) =>
                  setPriceUnit(e.target.value as HostListing["priceUnit"])
                }
              >
                <option value="night">per night</option>
                <option value="person">per person</option>
                <option value="day">per day</option>
                <option value="hour">per hour</option>
                <option value="trip">per trip</option>
              </Select>
              <Input
                label="Max Guests / Capacity *"
                type="number"
                min={1}
                max={50}
                value={maxGuests}
                onChange={(e) => setMaxGuests(e.target.value)}
                required
              />
              {listingType === "experience" && (
                <Input
                  label="Duration"
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  placeholder="e.g., 4 hours"
                />
              )}
            </div>

            <GoaLocationPicker
              lat={coords.lat}
              lng={coords.lng}
              onChange={setCoords}
            />

            <Textarea
              label="Full Description *"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the property, bedrooms/fleet, experience highlights, check-in details..."
              required
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <MultiSelectDropdown
                label="Key Highlights"
                options={presetHighlights}
                selected={selectedHighlights}
                onChange={setSelectedHighlights}
                placeholder={`Select ${listingType} highlights...`}
              />
              <MultiSelectDropdown
                label="Amenities / Inclusions"
                options={presetInclusions}
                selected={selectedInclusions}
                onChange={setSelectedInclusions}
                placeholder={`Select ${listingType} amenities / inclusions...`}
              />
            </div>

            {/* Property Images Upload */}
            <div className="space-y-3 rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="text-[13px] font-semibold text-[#171717]">
                    Property / Service Images *
                  </span>
                  <p className="text-[12px] text-[#666666]">
                    Upload high-quality JPG, PNG, or WebP photos (max 10 MB each).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={imageUploadTitle}
                    onChange={(e) => setImageUploadTitle(e.target.value)}
                    placeholder="Image title (optional)"
                    className="h-9 w-44 rounded-[8px] border border-[#E8E7E2] bg-white px-2.5 text-[12px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
                  />
                  <label className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#056CB9] px-3.5 text-[13px] font-semibold text-white hover:bg-[#034F88] cursor-pointer">
                    <ImagePlus className="h-4 w-4" />
                    <span>{uploadingImage ? "Uploading..." : "Upload Images"}</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      disabled={uploadingImage}
                      onChange={(e) => handleFileUpload(e, "image")}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              {images.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-2">
                  {images.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="space-y-1.5 rounded-[10px] border border-[#E8E7E2] bg-white p-1.5"
                    >
                      <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] bg-[#FAF9F5]">
                        <img
                          src={url}
                          alt={fileTitles[url] || `Uploaded preview ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setImages((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove image"
                          className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#171717]/75 text-white hover:bg-[#D64545] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={fileTitles[url] ?? ""}
                        onChange={(e) =>
                          setFileTitles((prev) => ({
                            ...prev,
                            [url]: e.target.value,
                          }))
                        }
                        placeholder={`Photo ${idx + 1} title`}
                        className="h-8 w-full rounded-[6px] border border-[#E8E7E2] bg-[#FAF9F5] px-2 text-[11px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Property Videos Upload */}
            <div className="space-y-3 rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="text-[13px] font-semibold text-[#171717]">
                    Property / Service Videos (Optional)
                  </span>
                  <p className="text-[12px] text-[#666666]">
                    Upload walkthrough or experience videos in MP4, WebM, or MOV format (max 50 MB each).
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={videoUploadTitle}
                    onChange={(e) => setVideoUploadTitle(e.target.value)}
                    placeholder="Video title (optional)"
                    className="h-9 w-44 rounded-[8px] border border-[#E8E7E2] bg-white px-2.5 text-[12px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
                  />
                  <label className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[13px] font-semibold text-[#171717] hover:border-[#056CB9] cursor-pointer">
                    <Video className="h-4 w-4 text-[#056CB9]" />
                    <span>{uploadingVideo ? "Uploading..." : "Upload Videos"}</span>
                    <input
                      type="file"
                      multiple
                      accept="video/mp4,video/webm,video/quicktime"
                      disabled={uploadingVideo}
                      onChange={(e) => handleFileUpload(e, "video")}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              {videos.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2">
                  {videos.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="space-y-1.5 rounded-[10px] border border-[#E8E7E2] bg-white p-2"
                    >
                      <div className="relative overflow-hidden rounded-[8px] bg-black">
                        <video
                          src={url}
                          controls
                          className="h-40 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setVideos((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove video"
                          className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#171717]/75 text-white hover:bg-[#D64545] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        type="text"
                        value={fileTitles[url] ?? ""}
                        onChange={(e) =>
                          setFileTitles((prev) => ({
                            ...prev,
                            [url]: e.target.value,
                          }))
                        }
                        placeholder={`Video ${idx + 1} title`}
                        className="h-8 w-full rounded-[6px] border border-[#E8E7E2] bg-[#FAF9F5] px-2 text-[12px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Supporting Documents Upload */}
            <div className="space-y-3 rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="text-[13px] font-semibold text-[#171717]">
                    Supporting Documents (Optional / Trade License / Ownership)
                  </span>
                  <p className="text-[12px] text-[#666666]">
                    PDF, JPG, PNG, or WebP up to 8 MB for Super Admin verification.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={docUploadTitle}
                    onChange={(e) => setDocUploadTitle(e.target.value)}
                    placeholder="Document title (optional)"
                    className="h-9 w-44 rounded-[8px] border border-[#E8E7E2] bg-white px-2.5 text-[12px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
                  />
                  <label className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[13px] font-semibold text-[#171717] hover:border-[#056CB9] hover:text-[#056CB9] cursor-pointer">
                    <Upload className="h-4 w-4 text-[#056CB9]" />
                    <span>{uploadingDoc ? "Uploading..." : "Upload Document"}</span>
                    <input
                      type="file"
                      multiple
                      accept="application/pdf,image/jpeg,image/png,image/webp"
                      disabled={uploadingDoc}
                      onChange={(e) => handleFileUpload(e, "document")}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              {documents.length > 0 && (
                <div className="space-y-2 pt-1">
                  {documents.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="flex flex-wrap items-center gap-2 rounded-[8px] border border-[#E8E7E2] bg-white px-3 py-2 text-[12px]"
                    >
                      <FileText className="h-3.5 w-3.5 shrink-0 text-[#056CB9]" />
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-[#056CB9] hover:underline shrink-0"
                      >
                        {fileTitles[url] || `Document ${idx + 1}`}
                      </a>
                      <input
                        type="text"
                        value={fileTitles[url] ?? ""}
                        onChange={(e) =>
                          setFileTitles((prev) => ({
                            ...prev,
                            [url]: e.target.value,
                          }))
                        }
                        placeholder={`Edit Document ${idx + 1} title`}
                        className="h-7 flex-1 min-w-[140px] rounded-[6px] border border-[#E8E7E2] bg-[#FAF9F5] px-2 text-[11px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDocuments((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-[#D64545] cursor-pointer"
                        aria-label="Remove document"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Property Videos Upload */}
            <div className="space-y-2.5 rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[13px] font-semibold text-[#171717]">
                    Property / Service Videos (Optional)
                  </span>
                  <p className="text-[12px] text-[#666666]">
                    Upload walkthrough or experience videos in MP4, WebM, or MOV format (max 50 MB each).
                  </p>
                </div>
                <label className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[13px] font-semibold text-[#171717] hover:border-[#056CB9] cursor-pointer">
                  <Video className="h-4 w-4 text-[#056CB9]" />
                  <span>{uploadingVideo ? "Uploading..." : "Upload Videos"}</span>
                  <input
                    type="file"
                    multiple
                    accept="video/mp4,video/webm,video/quicktime"
                    disabled={uploadingVideo}
                    onChange={(e) => handleFileUpload(e, "video")}
                    className="sr-only"
                  />
                </label>
              </div>
              {videos.length > 0 && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2">
                  {videos.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className="relative overflow-hidden rounded-[10px] border border-[#E8E7E2] bg-black"
                    >
                      <video
                        src={url}
                        controls
                        className="h-40 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setVideos((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Remove video"
                        className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#171717]/75 text-white hover:bg-[#D64545] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={submitting || uploadingImage || uploadingVideo || uploadingDoc}
              >
                {submitting
                  ? "Submitting..."
                  : editingId
                  ? "Save & Resubmit for Approval"
                  : "Submit Listing for Approval"}
              </Button>
            </div>
          </form>
        )}

        {/* Dashboard Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-[#E8E7E2] pb-3">
          {[
            { id: "listings" as const, label: `My Listings (${listings.length})` },
            { id: "bookings" as const, label: `Bookings & History (${hostBookings.length})`, icon: CalendarCheck },
            { id: "calendar" as const, label: "Booking Calendar", icon: Calendar },
            { id: "availability" as const, label: `Availability (${blackouts.length})`, icon: Calendar },
            { id: "referrals" as const, label: "Referrals & Payouts", icon: CalendarCheck },
            { id: "profile" as const, label: "My Profile", icon: User },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-[14px] font-medium transition-colors cursor-pointer",
                activeTab === t.id
                  ? "bg-[#056CB9] text-white"
                  : "bg-white border border-[#E8E7E2] text-[#666666] hover:border-[#056CB9]/40 hover:text-[#056CB9]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "listings" && (
        /* My Listings */
        <div className="space-y-4">
          <h2 className="text-[22px] font-bold text-[#171717]">
            My Property &amp; Service Listings ({listings.length})
          </h2>

          {listings.length === 0 ? (
            <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-10 text-center space-y-3">
              <p className="text-[16px] font-semibold text-[#171717]">
                You haven&apos;t submitted any properties or services yet.
              </p>
              <p className="text-[14px] text-[#666666]">
                Click &ldquo;Add Property / Service&rdquo; above to submit your
                first Goa listing for Super Admin review.
              </p>
              <Button variant="primary" size="md" onClick={startCreate}>
                <Plus className="h-4 w-4" />
                Add Your First Listing
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {listings.map((item) => {
                const publicPath =
                  item.listingType === "stay"
                    ? `/stays/${item.slug}`
                    : item.listingType === "rental"
                    ? `/rentals/${item.slug}`
                    : `/experiences/${item.slug}`;

                return (
                  <div
                    key={item.id}
                    className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 shadow-xs space-y-4"
                  >
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <div className="relative aspect-[4/3] w-full sm:w-44 shrink-0 overflow-hidden rounded-[12px] bg-[#FAF9F5]">
                        <img
                          src={item.images[0] || "/images/luxury-villa-goa.jpg"}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={item.status} />
                          <Badge tone="blue">
                            External · {item.commissionPercent ?? 0}% Commission
                          </Badge>
                          <Badge tone="sand">{item.category}</Badge>
                          <span className="text-[12px] text-[#666666] capitalize">
                            {item.listingType}
                          </span>
                        </div>

                        <h3 className="text-[19px] font-bold text-[#171717]">
                          {item.title}
                        </h3>

                        <p className="inline-flex items-center gap-1 text-[13px] text-[#666666]">
                          <MapPin className="h-3.5 w-3.5 text-[#056CB9]" />
                          {item.location} · {item.region}
                        </p>

                        <p className="text-[14px] text-[#666666] line-clamp-2">
                          {item.description}
                        </p>

                        <div className="flex flex-wrap items-center gap-4 pt-1 text-[14px]">
                          <span className="font-bold text-[#056CB9]">
                            {formatINR(item.price)} / {item.priceUnit}
                          </span>
                          <span className="text-[#666666]">
                            Up to {item.maxGuests} guests
                          </span>
                          {item.documents.length > 0 && (
                            <span className="text-[12px] text-[#666666]">
                              {item.documents.length} document(s) attached
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex sm:flex-col gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => startEdit(item)}
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          {item.status === "rejected"
                            ? "Edit & Resubmit"
                            : "Edit Listing"}
                        </Button>
                        {item.status === "approved" && (
                          <Link
                            href={publicPath}
                            target="_blank"
                            className={buttonStyles({
                              variant: "primary",
                              size: "sm",
                            })}
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            View Live
                          </Link>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-[#D64545]/40 text-[#D64545] hover:bg-[#D64545]/10"
                          onClick={() => handleDeleteListing(item.id, item.title)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </Button>
                      </div>
                    </div>

                    {item.status === "rejected" && item.rejectionReason && (
                      <div className="rounded-[10px] border border-[#D64545]/30 bg-[#D64545]/10 p-3.5 text-[13px]">
                        <p className="font-semibold text-[#D64545]">
                          Super Admin Rejection Reason:
                        </p>
                        <p className="mt-1 text-[#171717]">
                          {item.rejectionReason}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        )}

        {activeTab === "bookings" && (
          <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-[22px] font-bold text-[#171717]">
                Bookings &amp; Reservation History ({hostBookings.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ["all", "All"],
                    ["confirmed", "New / Confirmed"],
                    ["upcoming", "Upcoming"],
                    ["completed", "Booking History"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setBookingFilter(key)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors cursor-pointer",
                      bookingFilter === key
                        ? "bg-[#056CB9] text-white"
                        : "bg-white border border-[#E8E7E2] text-[#171717] hover:bg-[#EAF4FB]"
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {(() => {
              const filteredBookings = hostBookings.filter((bk) => {
                if (bookingFilter === "all") return true;
                return bk.status.toLowerCase() === bookingFilter;
              });
              if (filteredBookings.length === 0) {
                return (
                  <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-10 text-center text-[15px] text-[#666666]">
                    No bookings found in this view.
                  </div>
                );
              }
              return filteredBookings.map((bk) => (
                <div
                  key={bk.id}
                  onClick={() => setSelectedBooking(bk as HostBookingRecord)}
                  className="rounded-[16px] border border-[#E8E7E2] bg-white p-5 space-y-3 shadow-xs hover:border-[#056CB9] transition-colors cursor-pointer"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge tone="blue">{bk.referenceCode}</Badge>
                      <Badge tone="success">{bk.status}</Badge>
                      <span className="text-[12px] text-[#666666]">
                        {formatDateShort(bk.createdAt)}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[17px] font-bold text-[#056CB9]">
                        Net: {formatINR(bk.hostNetEarnings ?? bk.hostSubtotal)}
                      </span>
                      <p className="text-[11px] text-[#666666]">
                        Gross {formatINR(bk.hostSubtotal)} − Commission{" "}
                        {formatINR(bk.commissionDeducted ?? 0)}
                      </p>
                    </div>
                  </div>
                  <p className="text-[14px] text-[#171717]">
                    <strong>Guest:</strong> {bk.customerName} · {bk.customerEmail} ·{" "}
                    {bk.customerPhone}
                  </p>
                  {bk.notes && (
                    <p className="text-[13px] text-[#666666]">
                      Notes: {bk.notes}
                    </p>
                  )}
                  <div className="space-y-1 border-t border-[#E8E7E2] pt-2 text-[13px]">
                    {bk.items.map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {item.title} ({item.subtitle}
                          {item.metaLabel ? ` · ${item.metaLabel}` : ""})
                        </span>
                        <span className="font-semibold">
                          {formatINR(item.unitPrice * item.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div
                      className="flex flex-wrap items-center gap-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {bk.status === "Confirmed" && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={updatingBookingId === bk.id}
                          onClick={() =>
                            handleUpdateBookingStatus(bk.id, "Upcoming")
                          }
                        >
                          Mark Upcoming
                        </Button>
                      )}
                      {(bk.status === "Confirmed" ||
                        bk.status === "Upcoming") && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={updatingBookingId === bk.id}
                          onClick={() =>
                            handleUpdateBookingStatus(bk.id, "Checked In")
                          }
                        >
                          Mark Checked In
                        </Button>
                      )}
                      {(bk.status === "Confirmed" ||
                        bk.status === "Upcoming" ||
                        bk.status === "Checked In") && (
                        <Button
                          type="button"
                          variant="primary"
                          size="sm"
                          disabled={updatingBookingId === bk.id}
                          onClick={() =>
                            handleUpdateBookingStatus(bk.id, "Completed")
                          }
                        >
                          Mark Completed
                        </Button>
                      )}
                    </div>
                    <span className="text-[12px] font-semibold text-[#056CB9]">
                      Click to view full customer &amp; booking details →
                    </span>
                  </div>
                </div>
              ));
            })()}
          </div>
        )}

        {activeTab === "calendar" && (
          <HostBookingCalendar
            bookings={hostBookings as HostBookingRecord[]}
            onSelectBooking={setSelectedBooking}
          />
        )}

        {activeTab === "availability" && (
          <div className="space-y-6">
            <form
              onSubmit={handleAddBlackout}
              className="rounded-[16px] border border-[#E8E7E2] bg-white p-6 space-y-4 shadow-xs"
            >
              <h2 className="text-[20px] font-bold text-[#171717]">
                Block Unavailable Dates
              </h2>
              {listings.length === 0 ? (
                <p className="text-[14px] text-[#666666]">
                  Add a listing first before setting blackout dates.
                </p>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 items-end">
                  <Select
                    label="Select Listing"
                    value={blackoutListingId}
                    onChange={(e) => setBlackoutListingId(e.target.value)}
                  >
                    {listings.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </Select>
                  <DatePicker
                    id="host-blackout-date"
                    label="Blocked Date"
                    value={blackoutDate}
                    onChange={setBlackoutDate}
                  />
                  <Input
                    label="Reason (Optional)"
                    value={blackoutReason}
                    onChange={(e) => setBlackoutReason(e.target.value)}
                    placeholder="Maintenance / private booking"
                  />
                </div>
              )}
              {listings.length > 0 && (
                <Button type="submit" variant="primary" size="md">
                  <Calendar className="h-4 w-4" />
                  Block Date
                </Button>
              )}
            </form>

            <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-6 space-y-3 shadow-xs">
              <h3 className="text-[17px] font-bold text-[#171717]">
                Active Blocked Dates ({blackouts.length})
              </h3>
              {blackouts.length === 0 ? (
                <p className="text-[14px] text-[#666666]">
                  No blocked dates set. All future dates are open for booking.
                </p>
              ) : (
                <div className="divide-y divide-[#E8E7E2]">
                  {blackouts.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[14px]"
                    >
                      <div>
                        <strong className="text-[#171717]">{b.blockedDate}</strong>{" "}
                        · <span className="text-[#056CB9]">{b.listingTitle}</span>
                        {b.reason && (
                          <span className="text-[#666666]"> — {b.reason}</span>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveBlackout(b.id)}
                      >
                        Unblock
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "referrals" && <HostReferralsPanel />}

        {activeTab === "profile" && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <form
              onSubmit={handleSaveProfile}
              className="rounded-[16px] border border-[#E8E7E2] bg-white p-6 space-y-4 shadow-xs"
            >
              <h2 className="text-[20px] font-bold text-[#171717]">
                Edit Host Profile
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name *"
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  required
                />
                <Input
                  label="Mobile / WhatsApp *"
                  value={profilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  required
                />
              </div>
              <Input
                label="Location *"
                value={profileLocation}
                onChange={(e) => setProfileLocation(e.target.value)}
                required
              />
              <Textarea
                label="Host Bio / Description *"
                value={profileBio}
                onChange={(e) => setProfileBio(e.target.value)}
                required
              />
              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={savingProfile}
              >
                {savingProfile ? "Saving..." : "Save Host Profile"}
              </Button>
            </form>

            <form
              onSubmit={handleSavePayoutAccount}
              className="rounded-[16px] border border-[#E8E7E2] bg-white p-6 space-y-4 shadow-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-[20px] font-bold text-[#171717]">
                    Bank &amp; Payout Details
                  </h2>
                  <p className="text-[12px] text-[#666666]">
                    Encrypted with AES-256-GCM for host booking settlements.
                  </p>
                </div>
                {payoutSavedInfo && (
                  <Badge tone="blue" className="uppercase">
                    {payoutSavedInfo.verificationStatus}
                  </Badge>
                )}
              </div>

              {payoutSavedInfo && (
                <div className="rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] p-3 text-[12px] text-[#444444]">
                  Saved Account: <strong>{payoutSavedInfo.accountNumberMasked}</strong> · PAN:{" "}
                  <strong>{payoutSavedInfo.panMasked}</strong>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Account Holder Name *"
                  value={payoutHolder}
                  onChange={(e) => setPayoutHolder(e.target.value)}
                  required
                />
                <Input
                  label="Bank Name *"
                  value={payoutBank}
                  onChange={(e) => setPayoutBank(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Bank Account Number *"
                  type="password"
                  value={payoutAccountNo}
                  onChange={(e) => setPayoutAccountNo(e.target.value)}
                  placeholder="9–18 digits"
                  required
                />
                <Input
                  label="IFSC Code *"
                  value={payoutIfsc}
                  onChange={(e) => setPayoutIfsc(e.target.value.toUpperCase())}
                  placeholder="HDFC0001234"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Select
                  label="Account Type"
                  value={payoutType}
                  onChange={(e) =>
                    setPayoutType(e.target.value as "savings" | "current")
                  }
                >
                  <option value="savings">Savings</option>
                  <option value="current">Current</option>
                </Select>
                <Input
                  label="PAN Number *"
                  value={payoutPan}
                  onChange={(e) => setPayoutPan(e.target.value.toUpperCase())}
                  placeholder="ABCDE1234F"
                  required
                />
                <Input
                  label="UPI ID (Optional)"
                  value={payoutUpi}
                  onChange={(e) => setPayoutUpi(e.target.value)}
                  placeholder="name@bank"
                />
              </div>

              <Input
                label="GSTIN (Optional)"
                value={payoutGstin}
                onChange={(e) => setPayoutGstin(e.target.value.toUpperCase())}
                placeholder="30ABCDE1234F1Z5"
              />

              <label className="flex items-start gap-2.5 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] p-3 text-[12px] text-[#444444] cursor-pointer">
                <input
                  type="checkbox"
                  checked={payoutConsent}
                  onChange={(e) => setPayoutConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#E8E7E2] text-[#056CB9]"
                />
                <span>
                  I consent to Tripistry collecting and encrypting my bank &amp; KYC
                  details strictly for host identity verification, tax compliance,
                  and booking payout settlements per the{" "}
                  <Link
                    href="/privacy-policy"
                    className="font-semibold text-[#056CB9] hover:underline"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>

              <Button
                type="submit"
                variant="primary"
                size="md"
                disabled={savingPayout || !payoutConsent}
              >
                {savingPayout ? "Encrypting & Saving..." : "Save Payout Details"}
              </Button>
            </form>
          </div>
        )}
      </div>
      <BookingDetailsModal
        booking={selectedBooking}
        onClose={() => setSelectedBooking(null)}
        onUpdateStatus={handleUpdateBookingStatus}
        updatingStatus={
          Boolean(selectedBooking && updatingBookingId === selectedBooking.id)
        }
      />
    </section>
  );
}
