"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  Film,
  Grid2x2,
  Play,
  X,
} from "lucide-react";

export interface MediaGalleryInput {
  url: string;
  title?: string;
  kind?: "image" | "video" | "pdf";
}

function inferMediaKind(
  url: string,
  explicit?: "image" | "video" | "pdf"
): "image" | "video" | "pdf" {
  if (explicit) return explicit;
  const clean = url.split("?")[0].split("#")[0].toLowerCase();
  if (/\.(mp4|webm|mov|m4v|ogg)$/.test(clean)) return "video";
  if (/\.(pdf|doc|docx)$/.test(clean)) return "pdf";
  return "image";
}

function videoPreviewSrc(url: string): string {
  return url.includes("#") ? url : `${url}#t=0.5`;
}

export function ListingMediaGallery({
  media,
  title,
  aspectClassName = "aspect-[16/9]",
}: {
  media: Array<string | MediaGalleryInput>;
  title: string;
  aspectClassName?: string;
}) {
  const items = useMemo(() => {
    const seen = new Set<string>();
    const list: Required<MediaGalleryInput>[] = [];
    for (const entry of media) {
      const url = (typeof entry === "string" ? entry : entry?.url || "").trim();
      if (!url || seen.has(url)) continue;
      seen.add(url);
      const itemTitle =
        typeof entry === "string" ? "" : (entry.title || "").trim();
      const kind = inferMediaKind(
        url,
        typeof entry === "string" ? undefined : entry.kind
      );
      list.push({ url, title: itemTitle, kind });
    }
    return list;
  }, [media]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeIndex = activeIndex < items.length ? activeIndex : 0;
  const hasMultiple = items.length > 1;
  const current = items[safeIndex];
  const firstVideoIndex = items.findIndex((i) => i.kind === "video");

  useEffect(() => {
    if (!lightboxOpen) return;
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxOpen(false);
      if (e.key === "ArrowRight" && hasMultiple) {
        setActiveIndex((prev) => (prev + 1) % items.length);
      }
      if (e.key === "ArrowLeft" && hasMultiple) {
        setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxOpen, hasMultiple, items.length]);

  if (items.length === 0) return null;

  function openAt(idx: number) {
    setActiveIndex(idx);
    setLightboxOpen(true);
  }

  function renderTile(
    item: Required<MediaGalleryInput>,
    idx: number,
    className: string,
    priority = false
  ) {
    return (
      <button
        key={`${item.url}-${idx}`}
        type="button"
        onClick={() => openAt(idx)}
        aria-label={`View ${item.title || `${title} media ${idx + 1}`}`}
        className={`group relative overflow-hidden bg-[#171717]/5 text-left cursor-pointer ${className}`}
      >
        {item.kind === "video" ? (
          <>
            <video
              src={videoPreviewSrc(item.url)}
              muted
              playsInline
              preload="metadata"
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20 transition-colors group-hover:bg-black/30">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#056CB9] shadow-lg transition-transform group-hover:scale-110">
                <Play className="h-5 w-5 translate-x-0.5 fill-current" />
              </span>
            </div>
            <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
              <Film className="h-3 w-3" />
              Video
            </span>
          </>
        ) : item.kind === "pdf" ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#FAF9F5] p-4 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF4FB] text-[#056CB9]">
              <FileText className="h-5 w-5" />
            </div>
            <span className="text-[13px] font-semibold text-[#171717] line-clamp-2">
              {item.title || "Document"}
            </span>
          </div>
        ) : (
          <Image
            src={item.url}
            alt={item.title || `${title} photo ${idx + 1}`}
            fill
            priority={priority}
            sizes={idx === 0 ? "(max-width: 768px) 100vw, 55vw" : "(max-width: 768px) 50vw, 25vw"}
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        )}
        {item.title && item.kind !== "pdf" && (
          <span className="pointer-events-none absolute bottom-2.5 left-2.5 max-w-[46%] sm:max-w-[70%] truncate rounded-[6px] bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
            {item.title}
          </span>
        )}
      </button>
    );
  }

  function renderLightboxContent(item: Required<MediaGalleryInput>) {
    if (item.kind === "video") {
      return (
        <video
          key={item.url}
          src={item.url}
          controls
          autoPlay
          playsInline
          preload="metadata"
          className="max-h-full max-w-full w-auto h-auto rounded-[12px] bg-black object-contain"
        />
      );
    }

    if (item.kind === "pdf") {
      return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-[16px] bg-white p-8 text-center shadow-xl">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF4FB] text-[#056CB9]">
            <FileText className="h-7 w-7" />
          </div>
          <p className="text-[16px] font-semibold text-[#171717]">
            {item.title || `${title} Document`}
          </p>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-[8px] bg-[#056CB9] px-4 py-2 text-[14px] font-medium text-white hover:bg-[#04589A]"
          >
            <ExternalLink className="h-4 w-4" />
            Open Document
          </a>
        </div>
      );
    }

    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={item.url}
        alt={item.title || `${title} photo ${safeIndex + 1}`}
        className="max-h-full max-w-full w-auto h-auto rounded-[8px] object-contain"
      />
    );
  }

  return (
    <div className="mt-7">
      {/* Full-width Bento Collage (zero side whitespace) */}
      {items.length === 1 ? (
        <div className={`relative w-full ${aspectClassName} max-h-[500px] overflow-hidden rounded-[16px] border border-[#E8E7E2]`}>
          {renderTile(items[0], 0, "h-full w-full block", true)}
        </div>
      ) : items.length === 2 ? (
        <div className="relative grid grid-cols-1 gap-2 sm:grid-cols-2 h-[250px] sm:h-[380px] md:h-[440px] overflow-hidden rounded-[16px] border border-[#E8E7E2]">
          {renderTile(items[0], 0, "h-full w-full", true)}
          {renderTile(items[1], 1, "h-full w-full")}
          <div className="absolute right-2.5 bottom-2.5 sm:right-3.5 sm:bottom-3.5 z-10 flex flex-wrap items-center gap-1.5 sm:gap-2">
            {firstVideoIndex !== -1 && (
              <button
                type="button"
                onClick={() => openAt(firstVideoIndex)}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[12px] sm:text-[13px] font-semibold text-[#171717] shadow-md backdrop-blur-xs transition hover:bg-white cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-[#056CB9] text-[#056CB9]" />
                Watch Video
              </button>
            )}
            <button
              type="button"
              onClick={() => openAt(0)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[12px] sm:text-[13px] font-semibold text-[#171717] shadow-md backdrop-blur-xs transition hover:bg-white cursor-pointer"
            >
              <Grid2x2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#171717]" />
              Show all ({items.length})
            </button>
          </div>
        </div>
      ) : items.length === 3 ? (
        <div className="relative grid grid-cols-1 gap-2 md:grid-cols-12 h-[250px] sm:h-[360px] md:h-[450px] overflow-hidden rounded-[16px] border border-[#E8E7E2]">
          {renderTile(items[0], 0, "h-full w-full md:col-span-7", true)}
          <div className="hidden md:grid md:col-span-5 grid-rows-2 gap-2 h-full">
            {renderTile(items[1], 1, "h-full w-full")}
            {renderTile(items[2], 2, "h-full w-full")}
          </div>
          <div className="absolute right-2.5 bottom-2.5 sm:right-3.5 sm:bottom-3.5 z-10 flex flex-wrap items-center gap-1.5 sm:gap-2">
            {firstVideoIndex !== -1 && (
              <button
                type="button"
                onClick={() => openAt(firstVideoIndex)}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[12px] sm:text-[13px] font-semibold text-[#171717] shadow-md backdrop-blur-xs transition hover:bg-white cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-[#056CB9] text-[#056CB9]" />
                Watch Video
              </button>
            )}
            <button
              type="button"
              onClick={() => openAt(0)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[12px] sm:text-[13px] font-semibold text-[#171717] shadow-md backdrop-blur-xs transition hover:bg-white cursor-pointer"
            >
              <Grid2x2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#171717]" />
              Show all ({items.length})
            </button>
          </div>
        </div>
      ) : (
        <div className="relative grid grid-cols-1 gap-2 md:grid-cols-12 h-[250px] sm:h-[360px] md:h-[460px] overflow-hidden rounded-[16px] border border-[#E8E7E2]">
          {renderTile(items[0], 0, "h-full w-full md:col-span-6", true)}
          <div className="hidden md:grid md:col-span-6 grid-cols-2 grid-rows-2 gap-2 h-full">
            {items.slice(1, 5).map((item, i) =>
              renderTile(item, i + 1, "h-full w-full")
            )}
          </div>
          <div className="absolute right-2.5 bottom-2.5 sm:right-3.5 sm:bottom-3.5 z-10 flex flex-wrap items-center gap-1.5 sm:gap-2">
            {firstVideoIndex !== -1 && (
              <button
                type="button"
                onClick={() => openAt(firstVideoIndex)}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[12px] sm:text-[13px] font-semibold text-[#171717] shadow-md backdrop-blur-xs transition hover:bg-white cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-[#056CB9] text-[#056CB9]" />
                Watch Video
              </button>
            )}
            <button
              type="button"
              onClick={() => openAt(0)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white/95 px-2.5 py-1.5 sm:px-3.5 sm:py-2 text-[12px] sm:text-[13px] font-semibold text-[#171717] shadow-md backdrop-blur-xs transition hover:bg-white cursor-pointer"
            >
              <Grid2x2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#171717]" />
              Show all ({items.length})
            </button>
          </div>
        </div>
      )}

      {/* Original-Aspect-Ratio Lightbox Viewer + Thumbnail Strip */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between bg-black/92 p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} gallery viewer`}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between text-white">
            <span className="text-[14px] font-medium text-white/85">
              {safeIndex + 1} / {items.length}
              {current.title ? ` · ${current.title}` : ` · ${title}`}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close gallery"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Center Original-Dimensions Stage */}
          <div className="relative flex flex-1 items-center justify-center overflow-hidden py-4">
            {renderLightboxContent(current)}

            {hasMultiple && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev - 1 + items.length) % items.length)
                  }
                  aria-label="Previous"
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveIndex((prev) => (prev + 1) % items.length)
                  }
                  aria-label="Next"
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>

          {/* Bottom Thumbnail Strip with Video Frame Previews */}
          {hasMultiple && (
            <div className="mx-auto flex max-w-full gap-2 overflow-x-auto pb-1">
              {items.map((item, idx) => {
                const active = idx === safeIndex;
                return (
                  <button
                    key={`${item.url}-thumb-${idx}`}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Select ${item.title || `media ${idx + 1}`}`}
                    className={`relative h-14 w-20 shrink-0 overflow-hidden rounded-[8px] border-2 transition cursor-pointer ${
                      active
                        ? "border-[#056CB9] ring-2 ring-[#056CB9]/40"
                        : "border-white/20 opacity-70 hover:opacity-100"
                    }`}
                  >
                    {item.kind === "image" ? (
                      <Image
                        src={item.url}
                        alt={item.title || `${title} thumbnail ${idx + 1}`}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : item.kind === "video" ? (
                      <>
                        <video
                          src={videoPreviewSrc(item.url)}
                          muted
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/30 text-white">
                          <Play className="h-4 w-4 fill-current" />
                        </span>
                      </>
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-white/10 text-white">
                        <FileText className="h-4 w-4" />
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
