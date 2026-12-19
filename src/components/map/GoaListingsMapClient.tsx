"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import L from "leaflet";
import {
  ArrowRight,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Star,
  X,
} from "lucide-react";
import { formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

export interface MapListingItem {
  id: string;
  slug: string;
  title: string;
  location: string;
  category: string;
  price: number;
  priceUnit: string;
  rating: number;
  reviewCount: number;
  image: string;
  href: string;
  lat: number;
  lng: number;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildTeardropPinHtml(active: boolean): string {
  const fill = active ? "#034F88" : "#056CB9";
  return `<div style="position:relative;width:32px;height:42px;filter:drop-shadow(0 3px 6px rgba(0,0,0,0.28));transform:${
    active ? "scale(1.1)" : "scale(1)"
  };transition:transform 150ms ease;">
    <svg width="32" height="42" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 0C7.163 0 0 7.163 0 16C0 27.25 16 42 16 42C16 42 32 27.25 32 16C32 7.163 24.837 0 16 0Z" fill="${fill}" stroke="#FFFFFF" stroke-width="2"/>
      <circle cx="16" cy="15.5" r="5.5" fill="#FFFFFF"/>
    </svg>
  </div>`;
}

function buildPopupHtml(item: MapListingItem, showLink: boolean): string {
  const safeTitle = escapeHtml(item.title);
  const safeLoc = escapeHtml(item.location);
  const priceText = `${formatINR(item.price)} / ${escapeHtml(item.priceUnit)}`;

  return `<div style="min-width:210px;max-width:270px;font-family:inherit;padding:2px 4px;">
    <div style="display:flex;align-items:flex-start;gap:6px;">
      <span style="font-size:15px;font-weight:700;line-height:1.3;color:#171717;">${safeTitle}</span>
      <svg style="flex-shrink:0;margin-top:2px;" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#23865A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    </div>
    <div style="margin-top:4px;font-size:12px;color:#666666;">${safeLoc} · <strong style="color:#171717;">${priceText}</strong></div>
    ${
      showLink
        ? `<a href="${escapeHtml(
            item.href
          )}" style="display:inline-block;margin-top:7px;font-size:12px;font-weight:600;color:#056CB9;text-decoration:none;">View Details →</a>`
        : ""
    }
  </div>`;
}

export default function GoaListingsMapClient({
  items,
  heightClass = "h-[540px] sm:h-[600px]",
  singleMode = false,
}: {
  items: MapListingItem[];
  heightClass?: string;
  singleMode?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(
    items[0]?.id || null
  );
  const [expanded, setExpanded] = useState(false);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) || null,
    [items, selectedId]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [15.4909, 73.8278],
      zoom: 11,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    L.control.scale({ imperial: false, position: "bottomright" }).addTo(map);

    map.on("click", () => {
      setSelectedId(null);
    });

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const id = window.setTimeout(() => {
      map.invalidateSize();
    }, 120);
    return () => window.clearTimeout(id);
  }, [expanded]);

  useEffect(() => {
    const map = mapRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();

    if (items.length === 0) {
      map.setView([15.4909, 73.8278], 10);
      return;
    }

    items.forEach((item, idx) => {
      const isActive = selectedId === item.id;
      const icon = L.divIcon({
        className: "tripistry-pin-marker",
        html: buildTeardropPinHtml(isActive),
        iconSize: [32, 42],
        iconAnchor: [16, 42],
        popupAnchor: [0, -38],
      });

      const marker = L.marker([item.lat, item.lng], {
        icon,
        zIndexOffset: isActive ? 500 : 100,
      });

      marker.bindPopup(buildPopupHtml(item, !singleMode), {
        closeButton: true,
        offset: [0, -4],
      });

      marker.on("click", () => {
        setSelectedId(item.id);
      });

      marker.addTo(layerGroup);

      if (isActive || (singleMode && idx === 0)) {
        marker.openPopup();
      }
    });
  }, [items, selectedId, singleMode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || items.length === 0) return;

    if (items.length === 1) {
      map.setView([items[0].lat, items[0].lng], 13);
      return;
    }
    const bounds = L.latLngBounds(items.map((i) => [i.lat, i.lng]));
    map.fitBounds(bounds, { padding: [52, 52], maxZoom: 13 });
  }, [items]);

  return (
    <div
      className={cn(
        "tripistry-map-tiles overflow-hidden border border-[#E8E7E2] bg-[#FAF9F5] shadow-[0_6px_24px_rgba(0,0,0,0.08)]",
        expanded
          ? "fixed inset-3 sm:inset-6 z-50 rounded-[18px]"
          : `relative ${heightClass} w-full rounded-[16px]`
      )}
    >
      <div ref={containerRef} className="h-full w-full z-0" />

      {/* Top-Right Circular Map Controls */}
      <div className="absolute top-4 right-4 z-[400] flex flex-col items-center gap-2.5">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-label={expanded ? "Exit fullscreen map" : "Expand map"}
          title={expanded ? "Exit fullscreen" : "Expand map"}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E7E2] bg-white text-[#171717] shadow-[0_2px_10px_rgba(0,0,0,0.14)] transition-colors hover:bg-[#EAF4FB] hover:text-[#056CB9] cursor-pointer"
        >
          {expanded ? (
            <Minimize2 className="h-4 w-4" />
          ) : (
            <Maximize2 className="h-4 w-4" />
          )}
        </button>

        <div className="flex flex-col overflow-hidden rounded-full border border-[#E8E7E2] bg-white shadow-[0_2px_10px_rgba(0,0,0,0.14)]">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Zoom in"
            className="flex h-10 w-10 items-center justify-center border-b border-[#E8E7E2] text-[#171717] transition-colors hover:bg-[#EAF4FB] hover:text-[#056CB9] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Zoom out"
            className="flex h-10 w-10 items-center justify-center text-[#171717] transition-colors hover:bg-[#EAF4FB] hover:text-[#056CB9] cursor-pointer"
          >
            <Minus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Selected Listing Preview Card (Catalog Map View) */}
      {!singleMode && selectedItem && (
        <div className="hidden sm:block absolute bottom-6 left-4 w-[350px] z-[400] rounded-[14px] border border-[#E8E7E2] bg-white p-3.5 shadow-[0_14px_36px_rgba(0,0,0,0.18)]">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            aria-label="Close listing preview"
            className="absolute top-2.5 right-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-[#FAF9F5] text-[#666666] hover:bg-[#EAF4FB] hover:text-[#171717] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <div className="flex gap-3.5">
            <div className="relative h-22 w-22 shrink-0 overflow-hidden rounded-[10px] bg-[#FAF9F5]">
              <Image
                src={selectedItem.image}
                alt={selectedItem.title}
                fill
                sizes="88px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1 pr-6">
              <Badge tone="blue" className="text-[11px]">
                {selectedItem.category}
              </Badge>
              <h3 className="mt-1.5 text-[15px] font-semibold leading-snug text-[#171717] line-clamp-1">
                {selectedItem.title}
              </h3>
              <p className="text-[12px] text-[#666666] truncate">
                {selectedItem.location}
              </p>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="text-[14px] font-bold text-[#171717]">
                  {formatINR(selectedItem.price)}{" "}
                  <span className="text-[11px] font-normal text-[#666666]">
                    / {selectedItem.priceUnit}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#171717]">
                  <Star className="h-3 w-3 fill-[#056CB9] text-[#056CB9]" />
                  {selectedItem.rating.toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          <Link
            href={selectedItem.href}
            className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-[8px] bg-[#056CB9] text-[13px] font-semibold text-white transition-colors hover:bg-[#034F88]"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}
