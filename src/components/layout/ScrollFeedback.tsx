"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowUp, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export function ScrollFeedback() {
  const pathname = usePathname();
  const router = useRouter();
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let rafId = 0;

    function updateScroll() {
      rafId = 0;
      const scrollY = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const nextProgress =
        docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
      setProgress(nextProgress);
      setShowTop(scrollY > 480);
    }

    function onScroll() {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateScroll);
      }
    }

    rafId = window.requestAnimationFrame(updateScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  function scrollToTop() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({
      top: 0,
      behavior: reduced ? "auto" : "smooth",
    });
  }

  function goToReels() {
    const isHome = pathname === "/" || pathname === "";
    if (isHome) {
      window.dispatchEvent(
        new CustomEvent("tripistry:open-reels", { detail: { index: 0 } })
      );
      return;
    }
    router.push("/?reels=1");
  }

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[68px] sm:top-[72px] left-0 right-0 z-40 h-[2px] bg-transparent"
      >
        <div
          style={{ transform: `scaleX(${progress})` }}
          className="h-full origin-left bg-[#056CB9]/80 transition-transform duration-75 ease-out"
        />
      </div>

      {/* Back to Top Button (sits cleanly above mobile bottom nav & desktop Reels CTA) */}
      <button
        type="button"
        suppressHydrationWarning
        onClick={scrollToTop}
        aria-label="Back to top"
        className={cn(
          "fixed right-4 bottom-[92px] lg:right-5 lg:bottom-[72px] z-40 flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E7E2] bg-white/95 text-[#056CB9] shadow-[0_8px_24px_rgba(0,0,0,0.09)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[#056CB9] hover:bg-[#EAF4FB] active:scale-95 cursor-pointer",
          showTop
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 translate-y-3 pointer-events-none"
        )}
      >
        <ArrowUp className="h-4.5 w-4.5" strokeWidth={2.2} />
      </button>

      {/* Bottom-Right Floating Reels Button (desktop; mobile uses center bottom-nav Reels button) */}
      <button
        type="button"
        suppressHydrationWarning
        onClick={goToReels}
        aria-label="Jump to Goa Reels section"
        className="fixed right-5 bottom-5 z-40 hidden lg:inline-flex h-11 items-center gap-2 rounded-full bg-[#056CB9] px-4 text-[13px] font-semibold text-white shadow-[0_10px_28px_rgba(5,108,185,0.32)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:bg-[#034F88] active:scale-95 cursor-pointer"
      >
        <Play className="h-3.5 w-3.5 fill-current" />
        <span>Reels</span>
      </button>
    </>
  );
}
