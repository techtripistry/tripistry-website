"use client";

import { useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { List, Map as MapIcon, Search, SlidersHorizontal, X } from "lucide-react";
import type { Experience, Rental, Stay, StoreProduct } from "@/types";
import {
  ExperienceCard,
  RentalCard,
  StayCard,
  StoreCard,
} from "@/components/listings/Cards";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";
import {
  GoaListingsMap,
  type MapListingItem,
} from "@/components/map/GoaListingsMap";

const VILLA_GROUP_CATEGORIES = new Set([
  "Luxury Villa",
  "Private Pool Estate",
  "Heritage Portuguese Home",
]);

const HOTEL_GROUP_CATEGORIES = new Set([
  "Boutique Hotel",
  "Beachfront Cottage",
]);

function FilterChip({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-all duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] cursor-pointer ${
        active
          ? "border-[#056CB9] bg-[#056CB9] text-white shadow-xs"
          : "border-[#E8E7E2] bg-white text-[#666666] hover:border-[#056CB9]/40 hover:bg-[#EAF4FB]/50 hover:text-[#171717]"
      }`}
    >
      {label}
    </button>
  );
}

function useCatalogParams() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  function updateParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (!value || value === "All" || value === "featured" || value === "all") {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function resetParams() {
    router.replace(pathname, { scroll: false });
  }

  return { searchParams, updateParams, resetParams };
}

export function StaysCatalog({ items }: { items: Stay[] }) {
  const { searchParams, updateParams, resetParams } = useCatalogParams();
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const urlQuery = searchParams.get("q") || "";
  const category = searchParams.get("category") || "All";
  const group = searchParams.get("group") || "";
  const region = searchParams.get("region") || "All";
  const guests = searchParams.get("guests") || "All";
  const sortBy =
    (searchParams.get("sort") as "featured" | "price-asc" | "price-desc") ||
    "featured";

  const [query, setQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  if (prevUrlQuery !== urlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const categories = [
    "All",
    "Luxury Villa",
    "Private Pool Estate",
    "Heritage Portuguese Home",
    "Beachfront Cottage",
    "Boutique Hotel",
  ];
  const regions = [
    "All",
    "Anjuna & Vagator",
    "Assagao & Siolim",
    "Candolim & Calangute",
    "Palolem & Agonda",
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minGuests = guests !== "All" ? Number(guests) : 0;
    const list = items.filter((item) => {
      if (category !== "All") {
        if (item.category !== category) return false;
      } else if (group === "villas" && !VILLA_GROUP_CATEGORIES.has(item.category)) {
        return false;
      } else if (group === "hotels" && !HOTEL_GROUP_CATEGORIES.has(item.category)) {
        return false;
      }
      if (region !== "All" && item.region !== region) return false;
      if (minGuests > 0 && item.maxGuests < minGuests) return false;
      if (
        q &&
        !`${item.title} ${item.location} ${item.category} ${item.description}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.pricePerNight - b.pricePerNight);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.pricePerNight - a.pricePerNight);
    }
    return list;
  }, [category, group, guests, items, query, region, sortBy]);

  function resetAll() {
    setQuery("");
    resetParams();
  }

  const hasFilters =
    Boolean(query) ||
    category !== "All" ||
    Boolean(group) ||
    region !== "All" ||
    guests !== "All";

  const mapItems: MapListingItem[] = useMemo(
    () =>
      filtered.map((s) => ({
        id: s.id,
        slug: s.slug,
        title: s.title,
        location: s.location,
        category: s.category,
        price: s.pricePerNight,
        priceUnit: "night",
        rating: s.rating,
        reviewCount: s.reviewCount,
        image: s.image,
        href: `/stays/${s.slug}/`,
        lat: s.lat,
        lng: s.lng,
      })),
    [filtered]
  );

  return (
    <div className="space-y-8">
      <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#929292]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                const nextQ = e.target.value;
                setQuery(nextQ);
                updateParams({ q: nextQ.trim() ? nextQ : null });
              }}
              placeholder="Search Assagao, infinity pool, sea view..."
              aria-label="Search Goa stays"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[14px] text-[#171717] placeholder:text-[#929292] focus:border-[#056CB9] focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <select
              value={region}
              onChange={(e) => updateParams({ region: e.target.value })}
              aria-label="Filter by Goa neighborhood"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[14px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
            >
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r === "All" ? "All Goa Regions" : r}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={guests}
              onChange={(e) => updateParams({ guests: e.target.value })}
              aria-label="Minimum guests"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[14px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
            >
              <option value="All">Any Guests</option>
              <option value="1">1+ Guest</option>
              <option value="2">2+ Guests</option>
              <option value="3">3+ Guests</option>
              <option value="4">4+ Guests</option>
              <option value="6">6+ Guests</option>
              <option value="8">8+ Guests</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => updateParams({ sort: e.target.value })}
              aria-label="Sort stays"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[14px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
            >
              <option value="featured">Recommended</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[#666666] mr-1">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#056CB9]" />
            Style:
          </span>
          {categories.map((cat) => (
            <FilterChip
              key={cat}
              label={cat}
              active={category === cat && !group}
              onClick={() => updateParams({ category: cat, group: null })}
            />
          ))}
          {group && (
            <span className="rounded-full bg-[#EAF4FB] px-3 py-1 text-[12px] font-semibold text-[#056CB9]">
              {group === "villas" ? "Villas & Estates" : "Hotels & Cottages"}
            </span>
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={resetAll}
              className="ml-auto inline-flex items-center gap-1 text-[13px] font-medium text-[#056CB9] hover:underline cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[#666666]">
          Showing <span className="font-semibold text-[#171717]">{filtered.length}</span>{" "}
          Goa {filtered.length === 1 ? "stay" : "stays"}
        </p>
        <div
          role="group"
          aria-label="Switch stays view"
          className="inline-flex rounded-[10px] border border-[#E8E7E2] bg-white p-1 shadow-xs"
        >
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
              viewMode === "list"
                ? "bg-[#056CB9] text-white"
                : "text-[#666666] hover:text-[#171717]"
            }`}
          >
            <List className="h-4 w-4" />
            <span>Show List</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
              viewMode === "map"
                ? "bg-[#056CB9] text-white"
                : "text-[#666666] hover:text-[#171717]"
            }`}
          >
            <MapIcon className="h-4 w-4" />
            <span>Show Map</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-10 text-center space-y-3">
          <p className="text-[17px] font-semibold text-[#171717]">
            No Goa stays matched your filters
          </p>
          <p className="text-[14px] text-[#666666]">
            Try widening your neighborhood, guest count, or resetting the stay
            category.
          </p>
          <Button variant="outline" size="sm" onClick={resetAll}>
            Show All Stays
          </Button>
        </div>
      ) : viewMode === "map" ? (
        <GoaListingsMap items={mapItems} />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((stay, idx) => (
            <Reveal key={stay.id} delayMs={(idx % 3) * 40}>
              <StayCard stay={stay} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}

export function ExperiencesCatalog({ items }: { items: Experience[] }) {
  const { searchParams, updateParams, resetParams } = useCatalogParams();
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const urlQuery = searchParams.get("q") || "";
  const category = searchParams.get("category") || "All";
  const region = searchParams.get("region") || "All";
  const sortBy =
    (searchParams.get("sort") as "featured" | "price-asc" | "price-desc") ||
    "featured";

  const [query, setQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  if (prevUrlQuery !== urlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const categories = [
    "All",
    "Beaches & Water Sports",
    "Adventure & Treks",
    "Dining & Nightlife",
    "Sightseeing & Tours",
    "Culture & Hidden Gems",
  ];
  const regions = [
    "All",
    "Anjuna & Vagator",
    "Assagao & Siolim",
    "Candolim & Calangute",
    "Panjim & Old Goa",
    "Western Ghats",
    "North Goa",
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (region !== "All" && item.region !== region) return false;
      if (
        q &&
        !`${item.title} ${item.location} ${item.category} ${item.description}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.pricePerPerson - b.pricePerPerson);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.pricePerPerson - a.pricePerPerson);
    }
    return list;
  }, [category, items, query, region, sortBy]);

  const mapItems: MapListingItem[] = useMemo(
    () =>
      filtered.map((e) => ({
        id: e.id,
        slug: e.slug,
        title: e.title,
        location: e.location,
        category: e.category,
        price: e.pricePerPerson,
        priceUnit: "person",
        rating: e.rating,
        reviewCount: e.reviewCount,
        image: e.image,
        href: `/experiences/${e.slug}/`,
        lat: e.lat,
        lng: e.lng,
      })),
    [filtered]
  );

  return (
    <div className="space-y-8">
      <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#929292]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                const nextQ = e.target.value;
                setQuery(nextQ);
                updateParams({ q: nextQ.trim() ? nextQ : null });
              }}
              placeholder="Search scuba, Dudhsagar, sunset dining, Fontainhas..."
              aria-label="Search Goa experiences"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[14px] text-[#171717] placeholder:text-[#929292] focus:border-[#056CB9] focus:outline-none"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={region}
              onChange={(e) => updateParams({ region: e.target.value })}
              aria-label="Filter experiences by region"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[14px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
            >
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r === "All" ? "All Goa Regions" : r}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-3">
            <select
              value={sortBy}
              onChange={(e) => updateParams({ sort: e.target.value })}
              aria-label="Sort experiences"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[14px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
            >
              <option value="featured">Recommended</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <FilterChip
              key={cat}
              label={cat}
              active={category === cat}
              onClick={() => updateParams({ category: cat })}
            />
          ))}
          {(query || category !== "All" || region !== "All") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                resetParams();
              }}
              className="ml-auto inline-flex items-center gap-1 text-[13px] font-medium text-[#056CB9] hover:underline cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[#666666]">
          Showing <span className="font-semibold text-[#171717]">{filtered.length}</span>{" "}
          Goa {filtered.length === 1 ? "experience" : "experiences"}
        </p>
        <div
          role="group"
          aria-label="Switch experiences view"
          className="inline-flex rounded-[10px] border border-[#E8E7E2] bg-white p-1 shadow-xs"
        >
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
              viewMode === "list"
                ? "bg-[#056CB9] text-white"
                : "text-[#666666] hover:text-[#171717]"
            }`}
          >
            <List className="h-4 w-4" />
            <span>Show List</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("map")}
            className={`inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer ${
              viewMode === "map"
                ? "bg-[#056CB9] text-white"
                : "text-[#666666] hover:text-[#171717]"
            }`}
          >
            <MapIcon className="h-4 w-4" />
            <span>Show Map</span>
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-10 text-center space-y-3">
          <p className="text-[17px] font-semibold text-[#171717]">
            No experiences found for that filter
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery("");
              resetParams();
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : viewMode === "map" ? (
        <GoaListingsMap items={mapItems} />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((exp, idx) => (
            <Reveal key={exp.id} delayMs={(idx % 3) * 40}>
              <ExperienceCard experience={exp} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}

export function RentalsCatalog({ items }: { items: Rental[] }) {
  const { searchParams, updateParams, resetParams } = useCatalogParams();
  const urlQuery = searchParams.get("q") || "";
  const category = searchParams.get("category") || "All";
  const region = searchParams.get("region") || "All";

  const [query, setQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  if (prevUrlQuery !== urlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const categories = [
    "All",
    "Private Yacht Charter",
    "Bike & Scooter",
    "Self-Drive Car",
    "Chauffeur Cab & Transfer",
  ];
  const regions = [
    "All",
    "Anjuna & Vagator",
    "Assagao & Siolim",
    "Candolim & Calangute",
    "Panjim & Old Goa",
    "North Goa",
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (region !== "All" && item.region !== region) return false;
      if (
        q &&
        !`${item.title} ${item.location} ${item.category} ${item.description}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [category, items, query, region]);

  return (
    <div className="space-y-8">
      <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-7">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#929292]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                const nextQ = e.target.value;
                setQuery(nextQ);
                updateParams({ q: nextQ.trim() ? nextQ : null });
              }}
              placeholder="Search private yacht, Thar 4x4, Royal Enfield, Mopa transfer..."
              aria-label="Search vehicles and yachts"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[14px] text-[#171717] placeholder:text-[#929292] focus:border-[#056CB9] focus:outline-none"
            />
          </div>
          <div className="md:col-span-5">
            <select
              value={region}
              onChange={(e) => updateParams({ region: e.target.value })}
              aria-label="Filter by pickup or jetty hub"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[14px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
            >
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r === "All" ? "All Goa Pickup & Jetty Hubs" : r}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <FilterChip
              key={cat}
              label={cat}
              active={category === cat}
              onClick={() => updateParams({ category: cat })}
            />
          ))}
          {(query || category !== "All" || region !== "All") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                resetParams();
              }}
              className="ml-auto inline-flex items-center gap-1 text-[13px] font-medium text-[#056CB9] hover:underline cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-10 text-center space-y-3">
          <p className="text-[17px] font-semibold text-[#171717]">
            No fleet or yachts matched your filters
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery("");
              resetParams();
            }}
          >
            Show All Rentals
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((rental, idx) => (
            <Reveal key={rental.id} delayMs={(idx % 3) * 40}>
              <RentalCard rental={rental} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}

export function StoreCatalog({ items }: { items: StoreProduct[] }) {
  const { searchParams, updateParams, resetParams } = useCatalogParams();
  const urlQuery = searchParams.get("q") || "";
  const category = searchParams.get("category") || "All";
  const priceRange = searchParams.get("price") || "all";

  const [query, setQuery] = useState(urlQuery);
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  if (prevUrlQuery !== urlQuery) {
    setPrevUrlQuery(urlQuery);
    setQuery(urlQuery);
  }

  const categories = [
    "All",
    "Artisanal & Souvenirs",
    "Gourmet & Spices",
    "Wellness & Organics",
    "Resort Fashion & Decor",
  ];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== "All" && item.category !== category) return false;
      if (priceRange === "under-1200" && item.price >= 1200) return false;
      if (
        priceRange === "1200-2000" &&
        (item.price < 1200 || item.price > 2000)
      ) {
        return false;
      }
      if (priceRange === "above-2000" && item.price <= 2000) return false;
      if (
        q &&
        !`${item.title} ${item.origin} ${item.category} ${item.description}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [category, items, priceRange, query]);

  return (
    <div className="space-y-8">
      <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-8">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#929292]" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                const nextQ = e.target.value;
                setQuery(nextQ);
                updateParams({ q: nextQ.trim() ? nextQ : null });
              }}
              placeholder="Search Azulejos tiles, cashews, botanical oils, linen..."
              aria-label="Search Tripistry Store"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-10 text-[14px] text-[#171717] placeholder:text-[#929292] focus:border-[#056CB9] focus:outline-none"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={priceRange}
              onChange={(e) => updateParams({ price: e.target.value })}
              aria-label="Filter by price range"
              className="h-11 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[14px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
            >
              <option value="all">All Prices</option>
              <option value="under-1200">Under ₹1,200</option>
              <option value="1200-2000">₹1,200 – ₹2,000</option>
              <option value="above-2000">₹2,000+</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <FilterChip
              key={cat}
              label={cat}
              active={category === cat}
              onClick={() => updateParams({ category: cat })}
            />
          ))}
          {(query || category !== "All" || priceRange !== "all") && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                resetParams();
              }}
              className="ml-auto inline-flex items-center gap-1 text-[13px] font-medium text-[#056CB9] hover:underline cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-10 text-center space-y-3">
          <p className="text-[17px] font-semibold text-[#171717]">
            No products matched your filters
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setQuery("");
              resetParams();
            }}
          >
            Show All Store Products
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((product, idx) => (
            <Reveal key={product.id} delayMs={(idx % 3) * 40}>
              <StoreCard product={product} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
