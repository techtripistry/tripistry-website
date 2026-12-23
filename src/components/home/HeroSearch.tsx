"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Car,
  Compass,
  Home,
  Hotel,
  IndianRupee,
  MapPin,
  Play,
  Search,
  ShoppingBag,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { GuestBreakdownSelector } from "@/components/listings/GuestBreakdownSelector";
import {
  DEFAULT_GUEST_BREAKDOWN,
  getPayingGuestCount,
} from "@/lib/pricing";
import type { GuestBreakdown } from "@/types";

type ServiceType = "villas" | "hotels" | "experiences" | "rentals" | "store";

const SERVICE_TABS: Array<{ id: ServiceType; label: string }> = [
  { id: "villas", label: "Luxury Villas" },
  { id: "hotels", label: "Hotels & Cottages" },
  { id: "experiences", label: "Experiences & Nightlife" },
  { id: "rentals", label: "Bikes, Cars & Yachts" },
  { id: "store", label: "Tripistry Store" },
];

const VILLA_STYLES = [
  { label: "All Villa Styles", value: "All" },
  { label: "Luxury Villa", value: "Luxury Villa" },
  { label: "Private Pool Estate", value: "Private Pool Estate" },
  { label: "Heritage Portuguese Home", value: "Heritage Portuguese Home" },
];

const HOTEL_STYLES = [
  { label: "All Hotels & Cottages", value: "All" },
  { label: "Boutique Hotel", value: "Boutique Hotel" },
  { label: "Beachfront Cottage", value: "Beachfront Cottage" },
];

const STAY_REGIONS = [
  "All Goa",
  "Anjuna & Vagator",
  "Assagao & Siolim",
  "Candolim & Calangute",
  "Palolem & Agonda",
];

const EXPERIENCE_CATEGORIES = [
  "All Experiences",
  "Beaches & Water Sports",
  "Adventure & Treks",
  "Dining & Nightlife",
  "Sightseeing & Tours",
  "Culture & Hidden Gems",
];

const EXPERIENCE_REGIONS = [
  "All Goa",
  "Anjuna & Vagator",
  "Assagao & Siolim",
  "Candolim & Calangute",
  "Panjim & Old Goa",
  "Western Ghats",
  "North Goa",
];

const RENTAL_CATEGORIES = [
  "All Fleet & Yachts",
  "Private Yacht Charter",
  "Bike & Scooter",
  "Self-Drive Car",
  "Chauffeur Cab & Transfer",
];

const RENTAL_REGIONS = [
  "All Goa Hubs",
  "Anjuna & Vagator",
  "Assagao & Siolim",
  "Candolim & Calangute",
  "Panjim & Old Goa",
  "North Goa",
];

const STORE_CATEGORIES = [
  "All Products",
  "Artisanal & Souvenirs",
  "Gourmet & Spices",
  "Wellness & Organics",
  "Resort Fashion & Decor",
];

export function HeroSearch({
  heroBadge = "Anjuna · Vagator · Assagao · South Goa",
  heroTitle = "Curated Goa Stays, Yachts & Local Experiences",
  heroSubtitle = "Handpicked private-pool villas, Grand Island scuba adventures, cliffside sundowners, self-drive rides, and authentic Goan hospitality—all in one trusted marketplace.",
  reelsButtonLabel = "Watch Goa Reels",
  heroImage = "/images/hero-goa.jpg",
}: {
  heroBadge?: string;
  heroTitle?: string;
  heroSubtitle?: string;
  reelsButtonLabel?: string;
  heroImage?: string;
}) {
  const router = useRouter();
  const [serviceType, setServiceType] = useState<ServiceType>("villas");

  // Shared & service-specific fields
  const [stayCategory, setStayCategory] = useState("All");
  const [stayRegion, setStayRegion] = useState("All Goa");
  const [checkIn, setCheckIn] = useState("2026-12-26");
  const [guests, setGuests] = useState<GuestBreakdown>(DEFAULT_GUEST_BREAKDOWN);

  const [expCategory, setExpCategory] = useState("All Experiences");
  const [expRegion, setExpRegion] = useState("All Goa");
  const [expQuery, setExpQuery] = useState("");

  const [rentalCategory, setRentalCategory] = useState("All Fleet & Yachts");
  const [rentalRegion, setRentalRegion] = useState("All Goa Hubs");
  const [rentalDate, setRentalDate] = useState("2026-12-27");

  const [storeCategory, setStoreCategory] = useState("All Products");
  const [storeQuery, setStoreQuery] = useState("");
  const [storePrice, setStorePrice] = useState("all");

  function handleTabSelect(next: ServiceType) {
    setServiceType(next);
    if (next === "villas") {
      setStayCategory("All");
      setGuests((prev) => ({ ...prev, adults: 4, children: 0 }));
    } else if (next === "hotels") {
      setStayCategory("All");
      setGuests((prev) => ({ ...prev, adults: 2, children: 0 }));
    }
  }

  const payingGuests = getPayingGuestCount(guests);
  const guestButtonLabel =
    guests.infants > 0
      ? `${payingGuests} ${payingGuests === 1 ? "Guest" : "Guests"} + ${guests.infants} ${guests.infants === 1 ? "Infant" : "Infants"}`
      : `${payingGuests} ${payingGuests === 1 ? "Guest" : "Guests"}`;

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();

    if (serviceType === "villas" || serviceType === "hotels") {
      if (stayCategory !== "All") {
        params.set("category", stayCategory);
      } else {
        params.set("group", serviceType);
      }
      if (stayRegion !== "All Goa") params.set("region", stayRegion);
      params.set("guests", String(payingGuests));
      if (checkIn) params.set("checkIn", checkIn);
      const qs = params.toString();
      router.push(qs ? `/stays/?${qs}` : "/stays/");
      return;
    }

    if (serviceType === "experiences") {
      if (expCategory !== "All Experiences") params.set("category", expCategory);
      if (expRegion !== "All Goa") params.set("region", expRegion);
      if (expQuery.trim()) params.set("q", expQuery.trim());
      const qs = params.toString();
      router.push(qs ? `/experiences/?${qs}` : "/experiences/");
      return;
    }

    if (serviceType === "rentals") {
      if (rentalCategory !== "All Fleet & Yachts") {
        params.set("category", rentalCategory);
      }
      if (rentalRegion !== "All Goa Hubs") params.set("region", rentalRegion);
      if (rentalDate) params.set("date", rentalDate);
      const qs = params.toString();
      router.push(qs ? `/rentals/?${qs}` : "/rentals/");
      return;
    }

    if (storeCategory !== "All Products") params.set("category", storeCategory);
    if (storeQuery.trim()) params.set("q", storeQuery.trim());
    if (storePrice !== "all") params.set("price", storePrice);
    const qs = params.toString();
    router.push(qs ? `/store/?${qs}` : "/store/");
  }

  const ctaLabel =
    serviceType === "villas"
      ? "Search Villas"
      : serviceType === "hotels"
      ? "Search Hotels"
      : serviceType === "experiences"
      ? "Find Experiences"
      : serviceType === "rentals"
      ? "Search Fleet"
      : "Shop Store";

  return (
    <section className="relative overflow-hidden bg-[#171717]">
      <div className="absolute inset-0">
        <Image
          src={heroImage}
          alt={heroTitle}
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-[#171717]/65 via-[#171717]/45 to-[#171717]/75"
          aria-hidden="true"
        />
      </div>

      <div className="tripistry-container relative z-10 py-12 sm:py-20 lg:py-24">
        <div className="max-w-3xl">
          <span className="inline-flex max-w-full flex-wrap items-center gap-1.5 sm:gap-2 rounded-full bg-white/95 px-3 sm:px-3.5 py-1.5 text-[11px] sm:text-[12px] font-semibold uppercase tracking-wider text-[#056CB9] shadow-xs">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="break-words">{heroBadge}</span>
          </span>

          <h1 className="mt-5 text-[30px] sm:text-[46px] lg:text-[54px] font-bold leading-[1.12] tracking-tight text-white">
            {heroTitle}
          </h1>

          <p className="mt-4 max-w-2xl text-[15px] sm:text-[17px] leading-relaxed text-white/90">
            {heroSubtitle}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              suppressHydrationWarning
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("tripistry:open-reels", { detail: { index: 0 } })
                )
              }
              className="inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-white/15 px-4 text-[13px] font-semibold text-white backdrop-blur-xs transition-all duration-200 hover:bg-[#056CB9] hover:border-[#056CB9] active:scale-[0.98] cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{reelsButtonLabel}</span>
            </button>
          </div>
        </div>

        {/* Dynamic Service-Aware Search Panel */}
        <div className="mt-8 sm:mt-10 rounded-[16px] bg-white p-4 sm:p-5 shadow-[0_18px_48px_rgba(0,0,0,0.18)]">
          <div
            role="tablist"
            aria-label="Select Tripistry service type"
            className="flex flex-wrap gap-2 border-b border-[#E8E7E2] pb-3.5"
          >
            {SERVICE_TABS.map((item) => (
              <button
                key={item.id}
                type="button"
                suppressHydrationWarning
                role="tab"
                aria-selected={serviceType === item.id}
                onClick={() => handleTabSelect(item.id)}
                className={`rounded-[8px] px-3.5 py-2 text-[13px] sm:text-[14px] font-medium transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98] cursor-pointer ${
                  serviceType === item.id
                    ? "bg-[#056CB9] text-white shadow-xs"
                    : "bg-[#FAF9F5] text-[#666666] hover:bg-[#EAF4FB] hover:text-[#056CB9]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleSearch}
            className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end"
          >
            {(serviceType === "villas" || serviceType === "hotels") && (
              <>
                <div className="lg:col-span-3">
                  <label
                    htmlFor="hero-stay-style"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    {serviceType === "villas" ? "Villa Style" : "Stay Type"}
                  </label>
                  <div className="relative">
                    {serviceType === "villas" ? (
                      <Home className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#056CB9]" />
                    ) : (
                      <Hotel className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#056CB9]" />
                    )}
                    <select
                      id="hero-stay-style"
                      suppressHydrationWarning
                      value={stayCategory}
                      onChange={(e) => setStayCategory(e.target.value)}
                      className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[15px] text-[#171717] focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
                    >
                      {(serviceType === "villas"
                        ? VILLA_STYLES
                        : HOTEL_STYLES
                      ).map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <label
                    htmlFor="hero-stay-region"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    Goa Neighborhood
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#056CB9]" />
                    <select
                      id="hero-stay-region"
                      suppressHydrationWarning
                      value={stayRegion}
                      onChange={(e) => setStayRegion(e.target.value)}
                      className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[15px] text-[#171717] focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
                    >
                      {STAY_REGIONS.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-2">
                  <DatePicker
                    id="hero-stay-checkin"
                    label="Check-In"
                    labelClassName="text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                    value={checkIn}
                    onChange={setCheckIn}
                    minDate={new Date(2026, 0, 1)}
                    displayFormat="dd MMM yy"
                  />
                </div>

                <div className="lg:col-span-2">
                  <label
                    htmlFor="hero-stay-guests"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    Guests
                  </label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <button
                        id="hero-stay-guests"
                        type="button"
                        suppressHydrationWarning
                        className="flex h-12 w-full items-center gap-2.5 rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-left text-[15px] text-[#171717] transition-colors hover:border-[#056CB9]/50 focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15 cursor-pointer"
                      >
                        <Users className="h-4 w-4 shrink-0 text-[#929292]" />
                        <span className="truncate">{guestButtonLabel}</span>
                      </button>
                    </PopoverTrigger>
                    <PopoverContent
                      align="end"
                      className="w-[min(300px,calc(100vw-2rem))] p-3"
                    >
                      <GuestBreakdownSelector
                        value={guests}
                        onChange={setGuests}
                        maxPayingGuests={16}
                        compact
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </>
            )}

            {serviceType === "experiences" && (
              <>
                <div className="lg:col-span-4">
                  <label
                    htmlFor="hero-exp-category"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    Experience Category
                  </label>
                  <div className="relative">
                    <Compass className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#056CB9]" />
                    <select
                      id="hero-exp-category"
                      suppressHydrationWarning
                      value={expCategory}
                      onChange={(e) => setExpCategory(e.target.value)}
                      className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[15px] text-[#171717] focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
                    >
                      {EXPERIENCE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <label
                    htmlFor="hero-exp-region"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    Goa Region
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#056CB9]" />
                    <select
                      id="hero-exp-region"
                      suppressHydrationWarning
                      value={expRegion}
                      onChange={(e) => setExpRegion(e.target.value)}
                      className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[15px] text-[#171717] focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
                    >
                      {EXPERIENCE_REGIONS.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <label
                    htmlFor="hero-exp-query"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    Activity / Keyword
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#929292]" />
                    <input
                      id="hero-exp-query"
                      type="text"
                      value={expQuery}
                      onChange={(e) => setExpQuery(e.target.value)}
                      placeholder="Scuba, Dudhsagar, club, walk..."
                      className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[15px] text-[#171717] placeholder:text-[#929292] focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
                    />
                  </div>
                </div>
              </>
            )}

            {serviceType === "rentals" && (
              <>
                <div className="lg:col-span-4">
                  <label
                    htmlFor="hero-rental-category"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    Vehicle / Charter Type
                  </label>
                  <div className="relative">
                    <Car className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#056CB9]" />
                    <select
                      id="hero-rental-category"
                      suppressHydrationWarning
                      value={rentalCategory}
                      onChange={(e) => setRentalCategory(e.target.value)}
                      className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[15px] text-[#171717] focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
                    >
                      {RENTAL_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <label
                    htmlFor="hero-rental-region"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    Pickup / Jetty Zone
                  </label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#056CB9]" />
                    <select
                      id="hero-rental-region"
                      suppressHydrationWarning
                      value={rentalRegion}
                      onChange={(e) => setRentalRegion(e.target.value)}
                      className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[15px] text-[#171717] focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
                    >
                      {RENTAL_REGIONS.map((area) => (
                        <option key={area} value={area}>
                          {area}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <DatePicker
                    id="hero-rental-date"
                    label="Pickup / Charter Date"
                    labelClassName="text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                    value={rentalDate}
                    onChange={setRentalDate}
                    minDate={new Date(2026, 0, 1)}
                  />
                </div>
              </>
            )}

            {serviceType === "store" && (
              <>
                <div className="lg:col-span-4">
                  <label
                    htmlFor="hero-store-category"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    Store Category
                  </label>
                  <div className="relative">
                    <ShoppingBag className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#056CB9]" />
                    <select
                      id="hero-store-category"
                      suppressHydrationWarning
                      value={storeCategory}
                      onChange={(e) => setStoreCategory(e.target.value)}
                      className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[15px] text-[#171717] focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
                    >
                      {STORE_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <label
                    htmlFor="hero-store-query"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    Search Goan Goods
                  </label>
                  <div className="relative">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#929292]" />
                    <input
                      id="hero-store-query"
                      type="text"
                      value={storeQuery}
                      onChange={(e) => setStoreQuery(e.target.value)}
                      placeholder="Azulejos tiles, cashews, linen..."
                      className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[15px] text-[#171717] placeholder:text-[#929292] focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
                    />
                  </div>
                </div>

                <div className="lg:col-span-3">
                  <label
                    htmlFor="hero-store-price"
                    className="mb-1.5 block text-[12px] font-semibold uppercase tracking-wide text-[#666666]"
                  >
                    Price Range
                  </label>
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#929292]" />
                    <select
                      id="hero-store-price"
                      value={storePrice}
                      onChange={(e) => setStorePrice(e.target.value)}
                      className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[15px] text-[#171717] focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
                    >
                      <option value="all">All Prices</option>
                      <option value="under-1200">Under ₹1,200</option>
                      <option value="1200-2000">₹1,200 – ₹2,000</option>
                      <option value="above-2000">₹2,000+</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            <div className="lg:col-span-2">
              <Button type="submit" variant="primary" size="lg" fullWidth>
                {ctaLabel}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
