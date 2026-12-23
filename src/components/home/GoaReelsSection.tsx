"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clapperboard,
  Copy,
  Eye,
  MapPin,
  Pause,
  Play,
  Share2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { GoaReel } from "@/data/reels";
import type { SectionHeaderConfig } from "@/lib/cms";
import { useTripistry } from "@/context/TripistryProvider";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export function GoaReelsSection({
  reels,
  section,
}: {
  reels: GoaReel[];
  section?: SectionHeaderConfig;
}) {
  const { showToast } = useTripistry();
  const stripRef = useRef<HTMLDivElement | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);

  const videoReels = useMemo(
    () => reels.filter((r) => Boolean(r.videoUrl && r.videoUrl.trim())),
    [reels]
  );

  const [viewerOpen, setViewerOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [shareReel, setShareReel] = useState<GoaReel | null>(null);

  function scrollStrip(direction: "left" | "right") {
    const el = stripRef.current;
    if (!el) return;
    const step = el.clientWidth > 640 ? 480 : 250;
    el.scrollBy({
      left: direction === "left" ? -step : step,
      behavior: "smooth",
    });
  }

  function openViewerAt(index: number) {
    if (videoReels.length === 0) return;
    setActiveIndex(index);
    setPaused(false);
    setShareReel(null);
    setViewerOpen(true);
  }

  const scrollToReelIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(videoReels.length - 1, index));
      const feed = feedRef.current;
      if (!feed) return;
      const target = feed.children.item(clamped) as HTMLElement | null;
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [videoReels.length]
  );

  function getReelShareUrl(reel: GoaReel) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://tripistry.in";
    return reel.ctaHref ? `${origin}${reel.ctaHref}` : `${origin}/#goa-reels`;
  }

  async function handleNativeOrInstagramShare(reel: GoaReel) {
    const url = getReelShareUrl(reel);
    try {
      if (navigator.share) {
        await navigator.share({
          title: reel.title,
          text: `${reel.title} — ${reel.location} on Tripistry Goa`,
          url,
        });
        setShareReel(null);
        return;
      }
      await navigator.clipboard.writeText(url);
      showToast("Link copied — paste in Instagram or any app to share!", "success");
      setShareReel(null);
    } catch {
      showToast("Link ready to share", "info");
    }
  }

  useEffect(() => {
    if (!viewerOpen) return;
    document.body.style.overflow = "hidden";

    // Scroll viewer cleanly to the selected initial reel
    const feed = feedRef.current;
    if (feed) {
      const target = feed.children.item(activeIndex) as HTMLElement | null;
      if (target) {
        target.scrollIntoView({ behavior: "auto", block: "start" });
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setViewerOpen(false);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        scrollToReelIndex(activeIndex + 1);
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        scrollToReelIndex(activeIndex - 1);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [viewerOpen, activeIndex, scrollToReelIndex]);

  useEffect(() => {
    function handleGlobalOpenReels(event: Event) {
      if (videoReels.length === 0) return;
      const custom = event as CustomEvent<{ index?: number }>;
      const idx = typeof custom.detail?.index === "number" ? custom.detail.index : 0;
      setActiveIndex(Math.max(0, Math.min(videoReels.length - 1, idx)));
      setPaused(false);
      setViewerOpen(true);
    }

    window.addEventListener("tripistry:open-reels", handleGlobalOpenReels);

    // Support direct navigation from other pages via /?reels=1
    let rafId = 0;
    const params = new URLSearchParams(window.location.search);
    if (params.get("reels") === "1" && videoReels.length > 0) {
      params.delete("reels");
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
      window.history.replaceState(null, "", nextUrl);
      rafId = window.requestAnimationFrame(() => {
        setActiveIndex(0);
        setPaused(false);
        setViewerOpen(true);
      });
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("tripistry:open-reels", handleGlobalOpenReels);
    };
  }, [videoReels.length]);

  useEffect(() => {
    videoRefs.current.forEach((videoEl, idx) => {
      if (!videoEl) return;
      videoEl.muted = muted;
      if (viewerOpen && idx === activeIndex && !paused) {
        videoEl.play().catch(() => {
          // Autoplay with audio may be blocked before user interaction; fallback muted
          videoEl.muted = true;
          videoEl.play().catch(() => undefined);
        });
      } else {
        videoEl.pause();
      }
    });
  }, [viewerOpen, activeIndex, paused, muted]);

  useEffect(() => {
    if (!viewerOpen) return;
    const feed = feedRef.current;
    if (!feed) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.6) {
            const idx = Number((entry.target as HTMLElement).dataset.index);
            if (!Number.isNaN(idx)) {
              setActiveIndex(idx);
              setPaused(false);
            }
          }
        }
      },
      { root: feed, threshold: 0.6 }
    );

    Array.from(feed.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [viewerOpen]);

  if (section?.enabled === false) return null;

  const eyebrow = section?.eyebrow || "Tripistry Goa Shorts";
  const title = section?.title || "Watch Goa in Motion";
  const description =
    section?.description ||
    "Swipe through vertical Goa reels—from Mandovi yacht sunsets and Assagao pool villas to Grand Island reefs and Dudhsagar trails.";
  const actionLabel = section?.actionLabel || "Open Shorts Feed";

  return (
    <section
      id="goa-reels"
      aria-labelledby="goa-reels-heading"
      className="scroll-mt-[80px] py-12 md:py-16 lg:py-20 bg-white border-b border-[#E8E7E2]"
    >
      <div className="tripistry-container">
        <Reveal variant="subtle">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
                <Clapperboard className="h-3.5 w-3.5" />
                <span>{eyebrow}</span>
              </div>
              <h2
                id="goa-reels-heading"
                className="mt-1.5 text-[28px] sm:text-[34px] font-bold leading-tight text-[#171717]"
              >
                {title}
              </h2>
              <p className="mt-2 text-[15px] text-[#666666] leading-relaxed">
                {description}
              </p>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => scrollStrip("left")}
                  aria-label="Scroll reels left"
                  className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-white text-[#171717] transition-colors hover:border-[#056CB9]/40 hover:bg-[#EAF4FB] hover:text-[#056CB9] cursor-pointer"
                >
                  <ChevronLeft className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() => scrollStrip("right")}
                  aria-label="Scroll reels right"
                  className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-white text-[#171717] transition-colors hover:border-[#056CB9]/40 hover:bg-[#EAF4FB] hover:text-[#056CB9] cursor-pointer"
                >
                  <ChevronRight className="h-4.5 w-4.5" />
                </button>
              </div>
              <Button
                variant="primary"
                size="md"
                disabled={videoReels.length === 0}
                onClick={() => openViewerAt(0)}
              >
                <Play className="h-4 w-4 fill-current" />
                {actionLabel}
              </Button>
            </div>
          </div>
        </Reveal>

        {/* Horizontal Snap Strip of 9:16 Video Reels */}
        {videoReels.length === 0 ? (
          <div className="mt-8 rounded-[16px] border border-[#E8E7E2] bg-[#FAF9F5] p-8 text-center text-[14px] text-[#666666]">
            No uploaded video reels yet. Approved MP4 and WebM videos from Tripistiers and listings appear here automatically.
          </div>
        ) : (
        <div
          ref={stripRef}
          className="mt-8 flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory no-scrollbar sm:gap-5"
        >
          {videoReels.map((reel, idx) => (
            <Reveal
              key={reel.id}
              delayMs={(idx % 4) * 35}
              className="shrink-0 snap-start"
            >
              <button
                type="button"
                suppressHydrationWarning
                onClick={() => openViewerAt(idx)}
                className="group relative block w-[210px] sm:w-[232px] aspect-[9/16] overflow-hidden rounded-[16px] border border-[#E8E7E2] bg-[#171717] text-left shadow-[0_4px_16px_rgba(0,0,0,0.06)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#056CB9] hover:shadow-[0_12px_30px_rgba(5,108,185,0.16)] cursor-pointer"
              >
                <video
                  src={
                    reel.videoUrl?.includes("#")
                      ? reel.videoUrl
                      : `${reel.videoUrl}#t=0.5`
                  }
                  muted
                  playsInline
                  loop
                  preload="metadata"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-[#171717]/85 via-[#171717]/20 to-[#171717]/35"
                />

                {/* Top Meta */}
                <div className="absolute top-3 right-3 left-3 flex items-center justify-between gap-2">
                  <Badge tone="sand">{reel.category}</Badge>
                  <span className="rounded-full bg-[#171717]/70 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {reel.duration}
                  </span>
                </div>

                {/* Center Play Pill */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-[#056CB9] shadow-lg transition-transform duration-200 group-hover:scale-110">
                    <Play className="h-5 w-5 translate-x-0.5 fill-current" />
                  </span>
                </div>

                {/* Bottom Caption */}
                <div className="absolute right-0 bottom-0 left-0 p-4">
                  <p className="inline-flex items-center gap-1 text-[11px] font-medium text-white/85">
                    <MapPin className="h-3 w-3 text-[#EAF4FB]" />
                    {reel.location}
                  </p>
                  <h3 className="mt-1 text-[15px] font-bold leading-snug text-white line-clamp-2">
                    {reel.title}
                  </h3>
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] font-medium text-white/80">
                    <Eye className="h-3.5 w-3.5" />
                    <span>{reel.views} views</span>
                  </div>
                </div>
              </button>
            </Reveal>
          ))}
        </div>
        )}
      </div>

      {/* Vertical Instagram Reels / YouTube Shorts Modal Player */}
      {viewerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Goa Reels vertical player"
          className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#171717]/95 sm:p-4 overscroll-none"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={() => setViewerOpen(false)}
            aria-label="Close Reels viewer"
            className="fixed top-[max(1rem,env(safe-area-inset-top))] right-4 z-50 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-[#171717]/80 text-white transition-colors hover:bg-[#056CB9] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Desktop & Tablet Prev / Next Vertical Controls */}
          <div className="hidden md:flex flex-col gap-2.5 mr-4">
            <button
              type="button"
              disabled={activeIndex === 0}
              onClick={() => scrollToReelIndex(activeIndex - 1)}
              aria-label="Previous reel"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-[#056CB9] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronUp className="h-5 w-5" />
            </button>
            <button
              type="button"
              disabled={activeIndex === videoReels.length - 1}
              onClick={() => scrollToReelIndex(activeIndex + 1)}
              aria-label="Next reel"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-[#056CB9] disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronDown className="h-5 w-5" />
            </button>
          </div>

          {/* Full-screen Vertical Snap-Y Shorts Feed */}
          <div
            ref={feedRef}
            className="h-[100dvh] w-full sm:w-[min(460px,100vw)] overflow-y-auto overscroll-contain touch-pan-y snap-y snap-mandatory no-scrollbar bg-[#171717] shadow-2xl"
          >
            {videoReels.map((reel, idx) => {
              const isCurrent = idx === activeIndex;

              return (
                <div
                  key={reel.id}
                  data-index={idx}
                  className="relative h-[100dvh] w-full shrink-0 snap-start snap-always overflow-hidden bg-[#171717]"
                >
                  <video
                    ref={(el) => {
                      videoRefs.current[idx] = el;
                    }}
                    src={reel.videoUrl}
                    playsInline
                    loop
                    muted={muted}
                    preload="metadata"
                    onClick={() => setPaused((p) => !p)}
                    className="h-full w-full object-cover cursor-pointer"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#171717]/90 via-transparent to-[#171717]/50"
                  />

                  {isCurrent && paused && (
                    <button
                      type="button"
                      onClick={() => setPaused(false)}
                      aria-label="Resume reel"
                      className="absolute inset-0 z-10 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#171717]/65 text-white backdrop-blur-xs transition-transform active:scale-95 cursor-pointer"
                    >
                      <Play className="h-7 w-7 translate-x-0.5 fill-current" />
                    </button>
                  )}

                  {/* Top Progress Segmented Bar */}
                  <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 left-3 z-20 space-y-2.5">
                    <div className="flex gap-1">
                      {videoReels.map((r, barIdx) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => scrollToReelIndex(barIdx)}
                          aria-label={`Jump to reel ${barIdx + 1}`}
                          className={cn(
                            "h-1.5 flex-1 rounded-full transition-colors duration-200 cursor-pointer",
                            barIdx === activeIndex
                              ? "bg-[#056CB9]"
                              : barIdx < activeIndex
                              ? "bg-white/80"
                              : "bg-white/30 hover:bg-white/50"
                          )}
                        />
                      ))}
                    </div>

                    <div className="flex items-center justify-between pr-11 sm:pr-0">
                      <Badge tone="sand">{reel.category}</Badge>
                      <div className="flex items-center gap-1.5">
                        {reel.videoUrl && (
                          <button
                            type="button"
                            onClick={() => setMuted((m) => !m)}
                            aria-label={muted ? "Unmute video" : "Mute video"}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#171717]/60 text-white hover:bg-[#056CB9] cursor-pointer"
                          >
                            {muted ? (
                              <VolumeX className="h-3.5 w-3.5" />
                            ) : (
                              <Volume2 className="h-3.5 w-3.5" />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPaused((p) => !p)}
                          aria-label={paused ? "Play reel" : "Pause reel"}
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#171717]/60 text-white hover:bg-[#056CB9] cursor-pointer"
                        >
                          {paused ? (
                            <Play className="h-3.5 w-3.5 fill-current" />
                          ) : (
                            <Pause className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right Vertical Action Rail (Share Only) */}
                  <div className="absolute right-3 bottom-[max(6rem,calc(env(safe-area-inset-bottom)+5.5rem))] z-20 flex flex-col items-center gap-4">
                    <button
                      type="button"
                      onClick={() => setShareReel(reel)}
                      aria-label="Share reel"
                      className="flex flex-col items-center gap-1 text-white cursor-pointer"
                    >
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#171717]/60 backdrop-blur-xs transition-transform active:scale-90 hover:bg-[#056CB9]">
                        <Share2 className="h-5 w-5" />
                      </span>
                      <span className="text-[11px] font-semibold">Share</span>
                    </button>
                  </div>

                  {/* Bottom Details + Direct Booking CTA */}
                  <div className="absolute right-16 bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-4 z-20 space-y-2.5">
                    <p className="inline-flex items-center gap-1 text-[12px] font-medium text-[#EAF4FB]">
                      <MapPin className="h-3.5 w-3.5" />
                      {reel.location}
                    </p>
                    <h3 className="text-[19px] font-bold leading-snug text-white">
                      {reel.title}
                    </h3>
                    <p className="text-[13px] leading-snug text-white/90 line-clamp-2">
                      {reel.caption}
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-2">
                      <Link
                        href={reel.ctaHref}
                        onClick={() => setViewerOpen(false)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-[8px] bg-[#056CB9] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#034F88]"
                      >
                        <span>{reel.ctaLabel}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <span className="text-[11px] text-white/75">
                        Swipe or ↑↓ for next
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {shareReel && (
            <div className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-md rounded-t-[20px] border border-[#E8E7E2] bg-white p-5 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-[#E8E7E2]">
                <h4 className="text-[15px] font-semibold text-[#171717]">
                  Share Reel
                </h4>
                <button
                  type="button"
                  onClick={() => setShareReel(null)}
                  aria-label="Close share menu"
                  className="text-[#666666] hover:text-[#171717] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2.5 text-[13px] font-medium">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${shareReel.title} — ${getReelShareUrl(shareReel)}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] px-3 py-2.5 text-[#171717] hover:border-[#056CB9] hover:text-[#056CB9]"
                >
                  WhatsApp
                </a>
                <a
                  href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(getReelShareUrl(shareReel))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] px-3 py-2.5 text-[#171717] hover:border-[#056CB9] hover:text-[#056CB9]"
                >
                  Facebook
                </a>
                <button
                  type="button"
                  onClick={() => handleNativeOrInstagramShare(shareReel)}
                  className="flex items-center justify-center gap-2 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] px-3 py-2.5 text-[#171717] hover:border-[#056CB9] hover:text-[#056CB9] cursor-pointer"
                >
                  Instagram / Apps
                </button>
                <a
                  href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareReel.title)}&url=${encodeURIComponent(getReelShareUrl(shareReel))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] px-3 py-2.5 text-[#171717] hover:border-[#056CB9] hover:text-[#056CB9]"
                >
                  X (Twitter)
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(getReelShareUrl(shareReel));
                    showToast("Reel link copied to clipboard", "success");
                    setShareReel(null);
                  }}
                  className="col-span-2 flex items-center justify-center gap-2 rounded-[10px] bg-[#056CB9] px-3 py-2.5 text-white hover:bg-[#04589A] cursor-pointer"
                >
                  <Copy className="h-4 w-4" />
                  Copy Link
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
