"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import L from "leaflet";
import { MapPin, Minus, Plus, Search } from "lucide-react";

const GOA_HUBS = [
  { label: "Assagao", lat: 15.5985, lng: 73.7676 },
  { label: "Anjuna", lat: 15.5736, lng: 73.7407 },
  { label: "Vagator", lat: 15.603, lng: 73.7336 },
  { label: "Candolim", lat: 15.5181, lng: 73.7626 },
  { label: "Panjim", lat: 15.4982, lng: 73.8315 },
  { label: "Palolem", lat: 15.01, lng: 74.0232 },
  { label: "Mollem", lat: 15.3144, lng: 74.3143 },
];

interface SearchResult {
  place_id: number | string;
  display_name: string;
  lat: string;
  lon: string;
}

interface GoaLocationPickerClientProps {
  lat: number;
  lng: number;
  onChange: (coords: { lat: number; lng: number }) => void;
}

export default function GoaLocationPickerClient({
  lat,
  lng,
  onChange,
}: GoaLocationPickerClientProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  const initialCoordsRef = useRef({ lat, lng });

  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const latInputRef = useRef<HTMLInputElement | null>(null);
  const lngInputRef = useRef<HTMLInputElement | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const { lat: initLat, lng: initLng } = initialCoordsRef.current;
    const map = L.map(el, {
      center: [initLat, initLng],
      zoom: 12,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: "tripistry-pin-marker",
      html: `<div style="width:32px;height:42px;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.28));">
        <svg width="32" height="42" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 0C7.163 0 0 7.163 0 16C0 27.25 16 42 16 42C16 42 32 27.25 32 16C32 7.163 24.837 0 16 0Z" fill="#056CB9" stroke="#FFFFFF" stroke-width="2"/>
          <circle cx="16" cy="15.5" r="5.5" fill="#FFFFFF"/>
        </svg>
      </div>`,
      iconSize: [32, 42],
      iconAnchor: [16, 42],
    });

    const marker = L.marker([initLat, initLng], {
      icon: pinIcon,
      draggable: true,
    }).addTo(map);

    marker.on("dragend", () => {
      const pos = marker.getLatLng();
      onChangeRef.current({
        lat: Number(pos.lat.toFixed(4)),
        lng: Number(pos.lng.toFixed(4)),
      });
    });

    map.on("click", (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      onChangeRef.current({
        lat: Number(e.latlng.lat.toFixed(4)),
        lng: Number(e.latlng.lng.toFixed(4)),
      });
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker) return;
    marker.setLatLng([lat, lng]);
    map.panTo([lat, lng], { animate: true });
  }, [lat, lng]);

  const performSearch = useCallback(async (rawQuery: string) => {
    const trimmed = rawQuery.trim();
    if (!trimmed) {
      setResults([]);
      setSearchError(null);
      return;
    }

    const hubMatches: SearchResult[] = GOA_HUBS.filter((h) =>
      h.label.toLowerCase().includes(trimmed.toLowerCase())
    ).map((h, i) => ({
      place_id: `hub-${i}`,
      display_name: `${h.label}, Goa (Quick Hub)`,
      lat: String(h.lat),
      lon: String(h.lng),
    }));

    setSearching(true);
    setSearchError(null);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=6&q=${encodeURIComponent(
        trimmed
      )}`;
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error("Lookup failed");
      const data = (await res.json()) as SearchResult[];
      const combined = [...hubMatches, ...data];
      setResults(combined);
      if (combined.length === 0) {
        setSearchError(
          "No matching place found. Click directly on the map or enter coordinates manually."
        );
      }
    } catch {
      setResults(hubMatches);
      if (hubMatches.length === 0) {
        setSearchError("Search unavailable. Click directly on the map to set pin.");
      }
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }
    const timerId = window.setTimeout(() => {
      void performSearch(trimmed);
    }, 350);
    return () => window.clearTimeout(timerId);
  }, [query, performSearch]);

  function handleSearch() {
    void performSearch(query);
  }

  function handleSelect(item: SearchResult) {
    const nextLat = Number(item.lat);
    const nextLng = Number(item.lon);
    if (!Number.isNaN(nextLat) && !Number.isNaN(nextLng)) {
      onChange({
        lat: Number(nextLat.toFixed(4)),
        lng: Number(nextLng.toFixed(4)),
      });
      mapRef.current?.setView([nextLat, nextLng], 13, { animate: true });
      setQuery(item.display_name);
      setResults([]);
      setSearchError(null);
    }
  }

  function handleApplyManual() {
    const nextLat = Number(latInputRef.current?.value);
    const nextLng = Number(lngInputRef.current?.value);
    if (
      Number.isNaN(nextLat) ||
      Number.isNaN(nextLng) ||
      nextLat < -90 ||
      nextLat > 90 ||
      nextLng < -180 ||
      nextLng > 180
    ) {
      setSearchError(
        "Enter valid coordinates (Latitude -90 to 90, Longitude -180 to 180)."
      );
      return;
    }
    setSearchError(null);
    onChange({
      lat: Number(nextLat.toFixed(4)),
      lng: Number(nextLng.toFixed(4)),
    });
    mapRef.current?.setView([nextLat, nextLng], 13, { animate: true });
  }

  return (
    <div className="space-y-2.5">
      {/* Search any location */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#929292]" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              const val = e.target.value;
              setQuery(val);
              if (val.trim().length < 2) {
                setResults([]);
                setSearchError(null);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSearch();
              }
            }}
            placeholder="Search any city, village, beach, or landmark..."
            className="h-10 w-full rounded-[8px] border border-[#E8E7E2] bg-white pr-3 pl-9 text-[13px] text-[#171717] placeholder:text-[#929292] focus:border-[#056CB9] focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => void handleSearch()}
          disabled={searching}
          className="h-10 rounded-[8px] bg-[#056CB9] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#034F88] disabled:opacity-60 cursor-pointer"
        >
          {searching ? "Searching..." : "Search"}
        </button>
      </div>

      {results.length > 0 && (
        <div className="max-h-40 overflow-y-auto rounded-[10px] border border-[#E8E7E2] bg-white shadow-sm divide-y divide-[#E8E7E2]">
          {results.map((item) => (
            <button
              key={item.place_id}
              type="button"
              onClick={() => handleSelect(item)}
              className="block w-full px-3 py-2 text-left text-[12px] text-[#171717] hover:bg-[#EAF4FB] hover:text-[#056CB9] cursor-pointer"
            >
              {item.display_name}
            </button>
          ))}
        </div>
      )}

      {searchError && (
        <p className="text-[12px] text-[#D64545]">{searchError}</p>
      )}

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-[12px] font-medium text-[#666666] mr-1">
          Quick Goa Hubs:
        </span>
        {GOA_HUBS.map((hub) => {
          const isNear =
            Math.abs(hub.lat - lat) < 0.005 && Math.abs(hub.lng - lng) < 0.005;
          return (
            <button
              key={hub.label}
              type="button"
              onClick={() => onChange({ lat: hub.lat, lng: hub.lng })}
              className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                isNear
                  ? "border-[#056CB9] bg-[#056CB9] text-white"
                  : "border-[#E8E7E2] bg-white text-[#666666] hover:border-[#056CB9]/40 hover:text-[#056CB9]"
              }`}
            >
              {hub.label}
            </button>
          );
        })}
      </div>

      <div className="tripistry-map-tiles relative h-[240px] w-full overflow-hidden rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5]">
        <div ref={containerRef} className="h-full w-full z-0" />
        <div className="absolute top-2.5 right-2.5 z-[400] flex flex-col overflow-hidden rounded-[8px] border border-[#E8E7E2] bg-white shadow-sm">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Zoom in map"
            className="flex h-8 w-8 items-center justify-center border-b border-[#E8E7E2] text-[#171717] hover:bg-[#EAF4FB] hover:text-[#056CB9] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Zoom out map"
            className="flex h-8 w-8 items-center justify-center text-[#171717] hover:bg-[#EAF4FB] hover:text-[#056CB9] cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 z-[400] inline-flex items-center gap-1.5 rounded-full border border-[#E8E7E2] bg-white/95 px-3 py-1 text-[11px] font-medium text-[#171717] shadow-xs">
          <MapPin className="h-3 w-3 text-[#056CB9]" />
          <span>
            Click or drag pin · {lat.toFixed(4)}, {lng.toFixed(4)}
          </span>
        </div>
      </div>

      {/* Add / Set Coordinates Manually */}
      <div
        key={`${lat}-${lng}`}
        className="grid grid-cols-2 gap-2 sm:grid-cols-5 items-end"
      >
        <label className="sm:col-span-2 block">
          <span className="block text-[11px] text-[#666666] mb-1">Latitude</span>
          <input
            ref={latInputRef}
            type="number"
            step="0.0001"
            defaultValue={lat}
            className="h-9 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-2.5 text-[12px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
          />
        </label>
        <label className="sm:col-span-2 block">
          <span className="block text-[11px] text-[#666666] mb-1">Longitude</span>
          <input
            ref={lngInputRef}
            type="number"
            step="0.0001"
            defaultValue={lng}
            className="h-9 w-full rounded-[8px] border border-[#E8E7E2] bg-white px-2.5 text-[12px] text-[#171717] focus:border-[#056CB9] focus:outline-none"
          />
        </label>
        <button
          type="button"
          onClick={handleApplyManual}
          className="col-span-2 sm:col-span-1 h-9 rounded-[8px] border border-[#056CB9] px-3 text-[12px] font-semibold text-[#056CB9] hover:bg-[#EAF4FB] cursor-pointer"
        >
          Apply
        </button>
      </div>
    </div>
  );
}
