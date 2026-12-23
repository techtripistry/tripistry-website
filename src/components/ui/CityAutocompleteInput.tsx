"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapPin, Search } from "lucide-react";

const CURATED_CITIES = [
  "Panaji, Goa",
  "Anjuna, Goa",
  "Assagao, Goa",
  "Calangute, Goa",
  "Candolim, Goa",
  "Mapusa, Goa",
  "Margao, Goa",
  "Vasco da Gama, Goa",
  "Siolim, Goa",
  "Palolem, Goa",
  "Mumbai, Maharashtra",
  "Pune, Maharashtra",
  "Nagpur, Maharashtra",
  "Bengaluru, Karnataka",
  "Mysuru, Karnataka",
  "New Delhi, Delhi",
  "Gurugram, Haryana",
  "Noida, Uttar Pradesh",
  "Hyderabad, Telangana",
  "Chennai, Tamil Nadu",
  "Kolkata, West Bengal",
  "Jaipur, Rajasthan",
  "Udaipur, Rajasthan",
  "Ahmedabad, Gujarat",
  "Surat, Gujarat",
  "Kochi, Kerala",
  "Thiruvananthapuram, Kerala",
  "Chandigarh, India",
  "Indore, Madhya Pradesh",
  "Bhopal, Madhya Pradesh",
  "Lucknow, Uttar Pradesh",
  "Dubai, UAE",
  "Abu Dhabi, UAE",
  "London, UK",
  "Singapore",
  "New York, USA",
  "Sydney, Australia",
];

export function CityAutocompleteInput({
  label = "City",
  value,
  onChange,
  placeholder = "Search your city...",
  required = false,
}: {
  label?: string;
  value: string;
  onChange: (city: string) => void;
  placeholder?: string;
  required?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [remoteCities, setRemoteCities] = useState<string[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const localMatches = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return CURATED_CITIES.slice(0, 8);
    return CURATED_CITIES.filter((c) => c.toLowerCase().includes(q)).slice(0, 8);
  }, [value]);

  useEffect(() => {
    const q = value.trim();
    if (!open || q.length < 3 || localMatches.length >= 4) {
      return;
    }
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&featuretype=city&limit=5&q=${encodeURIComponent(
            q
          )}`,
          { headers: { Accept: "application/json" } }
        );
        if (!res.ok || !active) return;
        const data = (await res.json()) as Array<{ display_name?: string }>;
        if (!active) return;
        const names = data
          .map((d) =>
            (d.display_name || "")
              .split(",")
              .slice(0, 2)
              .map((p) => p.trim())
              .filter(Boolean)
              .join(", ")
          )
          .filter(Boolean);
        setRemoteCities(Array.from(new Set(names)));
      } catch {
        // Silently keep local suggestions
      }
    }, 280);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [value, open, localMatches.length]);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const suggestions = useMemo(() => {
    const merged = new Set([...localMatches, ...remoteCities]);
    return Array.from(merged).slice(0, 8);
  }, [localMatches, remoteCities]);

  return (
    <div ref={containerRef} className="relative w-full space-y-1.5">
      {label && (
        <label className="block text-[13px] font-medium text-[#171717]">
          {label}
        </label>
      )}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#929292]" />
        <input
          type="text"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          className="h-12 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3.5 pl-9 text-[15px] text-[#171717] placeholder:text-[#929292] transition-colors duration-150 focus:border-[#056CB9] focus:outline-none focus:ring-2 focus:ring-[#056CB9]/15"
        />
      </div>

      {open && suggestions.length > 0 && (
        <div className="absolute z-40 mt-1 max-h-56 w-full overflow-y-auto rounded-[10px] border border-[#E8E7E2] bg-white p-1.5 shadow-lg">
          {suggestions.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => {
                onChange(city);
                setOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[#171717] transition-colors hover:bg-[#EAF4FB] hover:text-[#056CB9] cursor-pointer"
            >
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#056CB9]" />
              <span className="truncate">{city}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
