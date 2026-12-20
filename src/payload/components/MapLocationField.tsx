"use client";

import { useEffect, useRef, useState } from "react";
import { useField } from "@payloadcms/ui";
import type L from "leaflet";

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

export function MapLocationField({ path }: { path: string }) {
  const latField = useField<number>({ path: `${path}.lat` });
  const lngField = useField<number>({ path: `${path}.lng` });

  const currentLat =
    typeof latField.value === "number" && !Number.isNaN(latField.value)
      ? latField.value
      : 15.5985;
  const currentLng =
    typeof lngField.value === "number" && !Number.isNaN(lngField.value)
      ? lngField.value
      : 73.7676;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const latInputRef = useRef<HTMLInputElement | null>(null);
  const lngInputRef = useRef<HTMLInputElement | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const setCoords = (lat: number, lng: number) => {
    const cleanLat = Number(lat.toFixed(4));
    const cleanLng = Number(lng.toFixed(4));
    latField.setValue(cleanLat);
    lngField.setValue(cleanLng);
  };

  const setCoordsRef = useRef(setCoords);
  useEffect(() => {
    setCoordsRef.current = setCoords;
  });

  useEffect(() => {
    let mounted = true;
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    import("leaflet").then((leafletMod) => {
      if (!mounted || !containerRef.current || mapRef.current) return;
      const Leaflet = leafletMod.default ?? leafletMod;

      const map = Leaflet.map(containerRef.current, {
        center: [currentLat, currentLng],
        zoom: 12,
        zoomControl: true,
        attributionControl: true,
      });

      Leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      const pinIcon = Leaflet.divIcon({
        className: "tripistry-admin-pin",
        html: `<div style="width:30px;height:40px;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.28));">
          <svg width="30" height="40" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M16 0C7.163 0 0 7.163 0 16C0 27.25 16 42 16 42C16 42 32 27.25 32 16C32 7.163 24.837 0 16 0Z" fill="#056CB9" stroke="#FFFFFF" stroke-width="2"/>
            <circle cx="16" cy="15.5" r="5.5" fill="#FFFFFF"/>
          </svg>
        </div>`,
        iconSize: [30, 40],
        iconAnchor: [15, 40],
      });

      const marker = Leaflet.marker([currentLat, currentLng], {
        icon: pinIcon,
        draggable: true,
      }).addTo(map);

      marker.on("dragend", () => {
        const pos = marker.getLatLng();
        setCoordsRef.current(pos.lat, pos.lng);
      });

      map.on("click", (e: L.LeafletMouseEvent) => {
        marker.setLatLng(e.latlng);
        setCoordsRef.current(e.latlng.lat, e.latlng.lng);
      });

      mapRef.current = map;
      markerRef.current = marker;
    });

    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markerRef.current = null;
      }
    };
    // Init map once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current) {
      markerRef.current.setLatLng([currentLat, currentLng]);
      mapRef.current.panTo([currentLat, currentLng], { animate: true });
    }
  }, [currentLat, currentLng]);

  async function handleSearch() {
    const q = searchQuery.trim();
    if (!q) {
      setResults([]);
      return;
    }

    const hubMatches: SearchResult[] = GOA_HUBS.filter((h) =>
      h.label.toLowerCase().includes(q.toLowerCase())
    ).map((h, i) => ({
      place_id: `hub-${i}`,
      display_name: `${h.label}, Goa, India (Preset Hub)`,
      lat: String(h.lat),
      lon: String(h.lng),
    }));

    setSearching(true);
    setStatusMsg(null);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=in&viewbox=73.6,15.85,74.4,14.8&q=${encodeURIComponent(
        q.toLowerCase().includes("goa") ? q : `${q}, Goa, India`
      )}`;
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
      });
      if (!res.ok) throw new Error("Search unavailable");
      const data = (await res.json()) as SearchResult[];
      const combined = [...hubMatches, ...data];
      setResults(combined);
      if (combined.length === 0) {
        setStatusMsg("No matching Goa places found. Try clicking directly on the map.");
      }
    } catch {
      setResults(hubMatches);
      if (hubMatches.length === 0) {
        setStatusMsg("Location lookup unavailable. Click map or apply coordinates manually.");
      }
    } finally {
      setSearching(false);
    }
  }

  function handleSelectResult(item: SearchResult) {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      setCoords(lat, lng);
      mapRef.current?.setView([lat, lng], 14, { animate: true });
      setResults([]);
      setStatusMsg(`Selected: ${item.display_name}`);
    }
  }

  function handleApplyManual() {
    const parsedLat = Number(latInputRef.current?.value);
    const parsedLng = Number(lngInputRef.current?.value);
    if (
      Number.isNaN(parsedLat) ||
      Number.isNaN(parsedLng) ||
      parsedLat < 14.5 ||
      parsedLat > 16.0 ||
      parsedLng < 73.4 ||
      parsedLng > 74.6
    ) {
      setStatusMsg("Coordinates must be within Goa bounds (Lat 14.5–16.0, Lng 73.4–74.6).");
      return;
    }
    setCoords(parsedLat, parsedLng);
    mapRef.current?.setView([parsedLat, parsedLng], 14, { animate: true });
    setStatusMsg("Coordinates updated on map.");
  }

  return (
    <div
      style={{
        border: "1px solid var(--theme-elevation-150)",
        borderRadius: "8px",
        padding: "16px",
        marginBottom: "18px",
        background: "var(--theme-elevation-50)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "10px",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <strong style={{ fontSize: "14px" }}>
          Map Location (Click on Map, Search Place, or Add Coordinates)
        </strong>
        <span style={{ fontSize: "12px", opacity: 0.75 }}>
          Pinned: {currentLat.toFixed(4)}, {currentLng.toFixed(4)}
        </span>
      </div>

      {/* Search Bar */}
      <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void handleSearch();
            }
          }}
          placeholder="Search Goa beach, village, or landmark (e.g. Morjim, Assagao)..."
          style={{
            flex: 1,
            padding: "8px 10px",
            borderRadius: "6px",
            border: "1px solid var(--theme-elevation-200)",
            background: "var(--theme-input-bg)",
            color: "var(--theme-text)",
            fontSize: "13px",
          }}
        />
        <button
          type="button"
          onClick={() => void handleSearch()}
          disabled={searching}
          style={{
            padding: "8px 14px",
            borderRadius: "6px",
            border: "none",
            background: "#056CB9",
            color: "#FFFFFF",
            fontWeight: 600,
            fontSize: "13px",
            cursor: "pointer",
          }}
        >
          {searching ? "Searching..." : "Search"}
        </button>
      </div>

      {results.length > 0 && (
        <div
          style={{
            marginBottom: "10px",
            border: "1px solid var(--theme-elevation-200)",
            borderRadius: "6px",
            background: "var(--theme-bg)",
            maxHeight: "180px",
            overflowY: "auto",
          }}
        >
          {results.map((item) => (
            <button
              key={item.place_id}
              type="button"
              onClick={() => handleSelectResult(item)}
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                padding: "8px 10px",
                border: "none",
                borderBottom: "1px solid var(--theme-elevation-100)",
                background: "transparent",
                color: "var(--theme-text)",
                fontSize: "12px",
                cursor: "pointer",
              }}
            >
              {item.display_name}
            </button>
          ))}
        </div>
      )}

      {/* Quick Goa Hub Presets */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "6px",
          marginBottom: "10px",
        }}
      >
        {GOA_HUBS.map((hub) => {
          const active =
            Math.abs(hub.lat - currentLat) < 0.005 &&
            Math.abs(hub.lng - currentLng) < 0.005;
          return (
            <button
              key={hub.label}
              type="button"
              onClick={() => {
                setCoords(hub.lat, hub.lng);
                mapRef.current?.setView([hub.lat, hub.lng], 13, { animate: true });
                setStatusMsg(`Selected hub: ${hub.label}`);
              }}
              style={{
                padding: "4px 10px",
                borderRadius: "999px",
                fontSize: "11px",
                fontWeight: 600,
                cursor: "pointer",
                border: active
                  ? "1px solid #056CB9"
                  : "1px solid var(--theme-elevation-200)",
                background: active ? "#056CB9" : "var(--theme-bg)",
                color: active ? "#FFFFFF" : "var(--theme-text)",
              }}
            >
              {hub.label}
            </button>
          );
        })}
      </div>

      {/* Interactive Leaflet Map */}
      <div
        ref={containerRef}
        style={{
          height: "280px",
          width: "100%",
          borderRadius: "8px",
          overflow: "hidden",
          border: "1px solid var(--theme-elevation-200)",
          marginBottom: "10px",
          zIndex: 1,
        }}
      />

      {/* Manual Coordinate Inputs + Add/Apply */}
      <div
        key={`${currentLat}-${currentLng}`}
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "8px",
          alignItems: "flex-end",
        }}
      >
        <div style={{ flex: "1 1 140px" }}>
          <label
            style={{ display: "block", fontSize: "11px", marginBottom: "4px" }}
          >
            Latitude
          </label>
          <input
            ref={latInputRef}
            type="number"
            step="0.0001"
            defaultValue={currentLat}
            style={{
              width: "100%",
              padding: "6px 8px",
              borderRadius: "6px",
              border: "1px solid var(--theme-elevation-200)",
              background: "var(--theme-input-bg)",
              color: "var(--theme-text)",
              fontSize: "13px",
            }}
          />
        </div>
        <div style={{ flex: "1 1 140px" }}>
          <label
            style={{ display: "block", fontSize: "11px", marginBottom: "4px" }}
          >
            Longitude
          </label>
          <input
            ref={lngInputRef}
            type="number"
            step="0.0001"
            defaultValue={currentLng}
            style={{
              width: "100%",
              padding: "6px 8px",
              borderRadius: "6px",
              border: "1px solid var(--theme-elevation-200)",
              background: "var(--theme-input-bg)",
              color: "var(--theme-text)",
              fontSize: "13px",
            }}
          />
        </div>
        <button
          type="button"
          onClick={handleApplyManual}
          style={{
            padding: "7px 14px",
            borderRadius: "6px",
            border: "1px solid #056CB9",
            background: "transparent",
            color: "#056CB9",
            fontWeight: 600,
            fontSize: "12px",
            cursor: "pointer",
          }}
        >
          Add / Apply Coordinates
        </button>
      </div>

      {statusMsg && (
        <p style={{ marginTop: "8px", fontSize: "12px", color: "#056CB9" }}>
          {statusMsg}
        </p>
      )}
    </div>
  );
}
