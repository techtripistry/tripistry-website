"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BedDouble, Compass, Home, Play, User } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { cn } from "@/lib/utils";

export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { hydrated, user } = useTripistry();

  const cleanPath =
    pathname !== "/" && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname || "/";

  function isActivePath(prefix: string) {
    if (prefix === "/") return cleanPath === "/";
    return cleanPath === prefix || cleanPath.startsWith(`${prefix}/`);
  }

  function handleReelsClick() {
    if (cleanPath === "/") {
      window.dispatchEvent(
        new CustomEvent("tripistry:open-reels", { detail: { index: 0 } })
      );
      return;
    }
    router.push("/?reels=1");
  }

  const accountHref = !hydrated || !user.signedIn
    ? "/login"
    : user.role === "HOST"
      ? "/host-dashboard"
      : user.role === "EARNER"
        ? "/earner-dashboard"
        : user.role === "ADMIN"
          ? "/admin-portal"
          : "/account";
  const accountLabel = !hydrated || !user.signedIn
    ? "Sign In"
    : user.role === "HOST"
      ? "Tripister"
      : user.role === "EARNER"
        ? "Earner"
        : user.role === "ADMIN"
          ? "Admin"
          : "Account";
  const accountActive =
    isActivePath("/account") ||
    isActivePath("/host-dashboard") ||
    isActivePath("/earner-dashboard") ||
    isActivePath("/admin-portal") ||
    isActivePath("/login") ||
    isActivePath("/register");

  const homeActive = isActivePath("/");
  const staysActive = isActivePath("/stays");
  const exploreActive =
    isActivePath("/experiences") || isActivePath("/rentals");

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-40 lg:hidden pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto max-w-lg px-3 pb-2.5">
        <div className="relative grid grid-cols-5 items-center rounded-[22px] border border-[#E8E7E2] bg-white/95 px-1.5 py-2 shadow-[0_8px_30px_rgba(23,23,23,0.12)] backdrop-blur-md">
          {/* Home */}
          <Link
            href="/"
            aria-current={homeActive ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors",
              homeActive ? "text-[#056CB9]" : "text-[#666666] hover:text-[#171717]"
            )}
          >
            <Home
              className="h-5 w-5"
              strokeWidth={homeActive ? 2.3 : 1.8}
              fill={homeActive ? "currentColor" : "none"}
            />
            <span>Home</span>
            <span
              aria-hidden="true"
              className={cn(
                "h-1 w-1 rounded-full transition-opacity",
                homeActive ? "bg-[#056CB9] opacity-100" : "opacity-0"
              )}
            />
          </Link>

          {/* Stays */}
          <Link
            href="/stays"
            aria-current={staysActive ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors",
              staysActive
                ? "text-[#056CB9]"
                : "text-[#666666] hover:text-[#171717]"
            )}
          >
            <BedDouble
              className="h-5 w-5"
              strokeWidth={staysActive ? 2.3 : 1.8}
            />
            <span>Stays</span>
            <span
              aria-hidden="true"
              className={cn(
                "h-1 w-1 rounded-full transition-opacity",
                staysActive ? "bg-[#056CB9] opacity-100" : "opacity-0"
              )}
            />
          </Link>

          {/* Highlighted Center Reels Button */}
          <div className="flex flex-col items-center justify-center">
            <button
              type="button"
              onClick={handleReelsClick}
              aria-label="Open Goa Reels"
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#056CB9] text-white shadow-[0_10px_24px_rgba(5,108,185,0.42)] ring-4 ring-white transition-all duration-200 hover:bg-[#034F88] active:scale-95 cursor-pointer"
            >
              <Play className="h-6 w-6 translate-x-0.5 fill-current" />
            </button>
            <span className="mt-0.5 text-[10px] font-semibold text-[#056CB9]">
              Reels
            </span>
          </div>

          {/* Explore */}
          <Link
            href="/experiences"
            aria-current={exploreActive ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors",
              exploreActive
                ? "text-[#056CB9]"
                : "text-[#666666] hover:text-[#171717]"
            )}
          >
            <Compass
              className="h-5 w-5"
              strokeWidth={exploreActive ? 2.3 : 1.8}
            />
            <span>Explore</span>
            <span
              aria-hidden="true"
              className={cn(
                "h-1 w-1 rounded-full transition-opacity",
                exploreActive ? "bg-[#056CB9] opacity-100" : "opacity-0"
              )}
            />
          </Link>

          {/* Account */}
          <Link
            href={accountHref}
            aria-current={accountActive ? "page" : undefined}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors",
              accountActive
                ? "text-[#056CB9]"
                : "text-[#666666] hover:text-[#171717]"
            )}
          >
            <User
              className="h-5 w-5"
              strokeWidth={accountActive ? 2.3 : 1.8}
            />
            <span>{accountLabel}</span>
            <span
              aria-hidden="true"
              className={cn(
                "h-1 w-1 rounded-full transition-opacity",
                accountActive ? "bg-[#056CB9] opacity-100" : "opacity-0"
              )}
            />
          </Link>
        </div>
      </div>
    </nav>
  );
}
