"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import type { NavItem } from "@/data/navigation";
import { useTripistry } from "@/context/TripistryProvider";
import { cn } from "@/lib/utils";
import { buttonStyles } from "@/components/ui/Button";

function getUserRoleMeta(role?: string) {
  const upper = (role || "CUSTOMER").toUpperCase();
  if (upper === "HOST") {
    return {
      roleLabel: "Tripister",
      workspaceHref: "/host-dashboard",
      workspaceLabel: "Tripister Dashboard",
    };
  }
  if (upper === "EARNER") {
    return {
      roleLabel: "Earner",
      workspaceHref: "/earner-dashboard",
      workspaceLabel: "Earner Dashboard",
    };
  }
  if (upper === "ADMIN") {
    return {
      roleLabel: "Admin",
      workspaceHref: "/admin-portal",
      workspaceLabel: "Admin Portal",
    };
  }
  return {
    roleLabel: "Customer",
    workspaceHref: "/account",
    workspaceLabel: "My Account",
  };
}

function subscribeScroll(callback: () => void) {
  window.addEventListener("scroll", callback, { passive: true });
  return () => window.removeEventListener("scroll", callback);
}

function getScrolledSnapshot() {
  return window.scrollY > 12;
}

export function Header({
  navItems,
  logoUrl = "/images/logo.png",
  companyName = "Tripistry Private Limited",
}: {
  navItems: NavItem[];
  logoUrl?: string;
  companyName?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount, favorites, user, hydrated, signOut } = useTripistry();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const isSignedIn = hydrated && user.signedIn;
  const roleMeta = getUserRoleMeta(user.role);
  const firstName = (user.name || user.email?.split("@")[0] || "User").trim().split(/\s+/)[0];

  // Hide Earners Club onboarding link once any user is logged in
  const visibleNavItems = isSignedIn
    ? navItems.filter(
        (item) =>
          !item.href.startsWith("/become-an-earner") &&
          !item.href.startsWith("/become-a-host")
      )
    : navItems;
  const scrolled = useSyncExternalStore(
    subscribeScroll,
    getScrolledSnapshot,
    () => false
  );

  const [dropdownState, setDropdownState] = useState<{
    pathname: string;
    label: string | null;
  }>({ pathname: "", label: null });
  const [mobileState, setMobileState] = useState<{
    pathname: string;
    open: boolean;
  }>({ pathname: "", open: false });
  const [expandedMobileGroup, setExpandedMobileGroup] = useState<string | null>(
    "Stays"
  );
  const headerRef = useRef<HTMLElement | null>(null);

  const openDropdown =
    dropdownState.pathname === pathname ? dropdownState.label : null;
  const mobileOpen =
    mobileState.pathname === pathname ? mobileState.open : false;

  const setOpenDropdown = (label: string | null) =>
    setDropdownState({ pathname, label });
  const setMobileOpen = (open: boolean) =>
    setMobileState({ pathname, open });

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDropdownState({ pathname, label: null });
        setMobileState({ pathname, open: false });
        setAccountMenuOpen(false);
      }
    }
    function onClickOutside(e: MouseEvent) {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setDropdownState({ pathname, label: null });
        setAccountMenuOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, [pathname]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <header
        ref={headerRef}
        className={cn(
          "sticky top-0 z-40 w-full overflow-x-clip border-b border-[#E8E7E2] bg-white/95 backdrop-blur-xs transition-shadow duration-200",
          scrolled
            ? "shadow-[0_6px_20px_rgba(23,23,23,0.07)]"
            : "shadow-[0_2px_12px_rgba(23,23,23,0.03)]"
        )}
      >
      <div className="tripistry-container flex h-[68px] sm:h-[72px] items-center justify-between gap-2 sm:gap-4">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center shrink-0 min-w-0 group"
          aria-label="Tripistry Goa Home"
        >
          <Image
            src={logoUrl}
            alt={companyName}
            width={160}
            height={50}
            priority
            className="h-8 sm:h-10 w-auto max-w-[122px] sm:max-w-none object-contain transition-transform duration-200 group-hover:scale-[1.02]"
          />
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-0.5 xl:gap-1 min-w-0"
        >
          {visibleNavItems.map((item) => {
            const cleanPath =
              pathname !== "/" && pathname.endsWith("/")
                ? pathname.slice(0, -1)
                : pathname;
            const cleanHref =
              item.href !== "/" && item.href.endsWith("/")
                ? item.href.slice(0, -1)
                : item.href;
            const isActive =
              cleanPath === cleanHref ||
              (cleanHref !== "/" && cleanPath.startsWith(cleanHref));
            const hasChildren = Boolean(item.children?.length);
            const isOpen = openDropdown === item.label;

            if (!hasChildren) {
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  className={cn(
                    "whitespace-nowrap shrink-0 rounded-[8px] px-2 xl:px-2.5 py-2 text-[13px] xl:text-[14px] font-medium transition-colors duration-150",
                    isActive
                      ? "bg-[#EAF4FB] text-[#056CB9]"
                      : "text-[#171717] hover:bg-[#FAF9F5] hover:text-[#056CB9]"
                  )}
                >
                  {item.label}
                </Link>
              );
            }

            return (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => setOpenDropdown(item.label)}
                onMouseLeave={() => setOpenDropdown(null)}
              >
                <div className="flex items-center shrink-0">
                  <Link
                    href={item.href}
                    className={cn(
                      "inline-flex items-center gap-1 whitespace-nowrap rounded-[8px] px-2 xl:px-2.5 py-2 text-[13px] xl:text-[14px] font-medium transition-colors duration-150",
                      isActive || isOpen
                        ? "bg-[#EAF4FB] text-[#056CB9]"
                        : "text-[#171717] hover:bg-[#FAF9F5] hover:text-[#056CB9]"
                    )}
                    onClick={() => setOpenDropdown(null)}
                  >
                    <span>{item.label}</span>
                  </Link>
                  <button
                    type="button"
                    aria-label={`Toggle ${item.label} menu`}
                    aria-expanded={isOpen}
                    onClick={() =>
                      setOpenDropdown(isOpen ? null : item.label)
                    }
                    className={cn(
                      "-ml-1.5 inline-flex h-8 w-6 items-center justify-center rounded-[6px] transition-colors duration-150 cursor-pointer",
                      isActive || isOpen
                        ? "text-[#056CB9]"
                        : "text-[#666666] hover:text-[#056CB9]"
                    )}
                  >
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-150",
                        isOpen && "rotate-180"
                      )}
                    />
                  </button>
                </div>

                {item.children && (
                  <div
                    aria-hidden={!isOpen}
                    className={cn(
                      "absolute top-full left-0 pt-2 w-[310px] transition-all duration-180 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      isOpen
                        ? "opacity-100 translate-y-0 pointer-events-auto"
                        : "opacity-0 -translate-y-1 pointer-events-none"
                    )}
                  >
                    <div className="rounded-[14px] border border-[#E8E7E2] bg-white p-2 shadow-[0_14px_36px_rgba(0,0,0,0.09)]">
                      {item.children.map((sub) => (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          tabIndex={isOpen ? 0 : -1}
                          onClick={() => setOpenDropdown(null)}
                          className="block rounded-[10px] px-3.5 py-2.5 transition-colors duration-150 hover:bg-[#EAF4FB]/70 group"
                        >
                          <div className="text-[14px] font-semibold text-[#171717] group-hover:text-[#056CB9]">
                            {sub.label}
                          </div>
                          <div className="mt-0.5 text-[12px] text-[#666666] leading-snug">
                            {sub.description}
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Right Utility Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div className="hidden lg:flex items-center gap-2">
            {isSignedIn ? (
              <Link
                href={roleMeta.workspaceHref}
                className={buttonStyles({
                  variant: "primary",
                  size: "sm",
                  className: "h-10 px-3 xl:px-3.5 whitespace-nowrap",
                })}
              >
                <LayoutDashboard className="h-4 w-4" />
                {roleMeta.workspaceLabel}
              </Link>
            ) : (
              <Link
                href="/become-a-host"
                className={buttonStyles({
                  variant: "primary",
                  size: "sm",
                  className: "h-10 px-3 xl:px-3.5 whitespace-nowrap",
                })}
              >
                Become a Tripister
              </Link>
            )}

            <Link
              href="/account/?tab=favorites"
              aria-label="Saved favorites"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-white text-[#171717] transition-colors duration-150 hover:border-[#056CB9]/40 hover:bg-[#EAF4FB]/50 hover:text-[#056CB9]"
            >
              <Heart className="h-4.5 w-4.5" strokeWidth={1.9} />
              {hydrated && favorites.length > 0 && (
                <span
                  key={favorites.length}
                  className="animate-badge-pop absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#056CB9] px-1 text-[10px] font-semibold text-white"
                >
                  {favorites.length}
                </span>
              )}
            </Link>

            <Link
              href="/cart"
              aria-label="View Tripistry cart"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-white text-[#171717] transition-colors duration-150 hover:border-[#056CB9]/40 hover:bg-[#EAF4FB]/50 hover:text-[#056CB9]"
            >
              <ShoppingBag className="h-4.5 w-4.5" strokeWidth={1.9} />
              {hydrated && cartCount > 0 && (
                <span
                  key={cartCount}
                  className="animate-badge-pop absolute -top-1.5 -right-1.5 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#056CB9] px-1 text-[10px] font-semibold text-white"
                >
                  {cartCount}
                </span>
              )}
            </Link>

            {isSignedIn ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  className="inline-flex h-10 items-center gap-2 rounded-[8px] border border-[#E8E7E2] bg-white px-3 text-[13px] font-semibold text-[#171717] transition-colors hover:border-[#056CB9]/40 hover:bg-[#FAF9F5] cursor-pointer"
                >
                  <User className="h-4 w-4 text-[#056CB9] shrink-0" />
                  <span className="max-w-[90px] truncate">{firstName}</span>
                  <span className="rounded-full bg-[#EAF4FB] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#056CB9]">
                    {roleMeta.roleLabel}
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-[#666666] transition-transform duration-150",
                      accountMenuOpen && "rotate-180"
                    )}
                  />
                </button>

                {accountMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-60 rounded-[14px] border border-[#E8E7E2] bg-white p-2 shadow-[0_14px_36px_rgba(0,0,0,0.1)] z-50">
                    <div className="border-b border-[#E8E7E2] px-3 py-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold text-[#171717] truncate">
                          {user.name || firstName}
                        </span>
                        <span className="rounded-full bg-[#EAF4FB] px-2 py-0.5 text-[10px] font-bold uppercase text-[#056CB9]">
                          {roleMeta.roleLabel}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#666666] truncate">
                        {user.email}
                      </p>
                    </div>
                    <div className="py-1 space-y-0.5">
                      <Link
                        href={roleMeta.workspaceHref}
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center gap-2 rounded-[8px] px-3 py-2 text-[13px] font-medium text-[#171717] hover:bg-[#EAF4FB]/70 hover:text-[#056CB9]"
                      >
                        <LayoutDashboard className="h-4 w-4 text-[#056CB9]" />
                        {roleMeta.workspaceLabel}
                      </Link>
                      {user.role === "CUSTOMER" && (
                        <Link
                          href="/account?tab=bookings"
                          onClick={() => setAccountMenuOpen(false)}
                          className="flex items-center gap-2 rounded-[8px] px-3 py-2 text-[13px] text-[#444444] hover:bg-[#FAF9F5] hover:text-[#171717]"
                        >
                          <ShoppingBag className="h-4 w-4 text-[#666666]" />
                          My Bookings
                        </Link>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          setAccountMenuOpen(false);
                          await signOut();
                          router.push("/");
                          router.refresh();
                        }}
                        className="flex w-full items-center gap-2 rounded-[8px] px-3 py-2 text-left text-[13px] font-medium text-[#D64545] hover:bg-[#D64545]/10 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className={buttonStyles({
                  variant: "secondary",
                  size: "sm",
                  className: "h-10 px-3.5",
                })}
              >
                <User className="h-4 w-4 text-[#056CB9]" />
                <span>Sign In</span>
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            className="inline-flex lg:hidden h-10 w-10 items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-white text-[#171717] hover:bg-[#FAF9F5]"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>
      </header>

      {/* Mobile Slide-In Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="animate-backdrop-in fixed inset-0 bg-[#171717]/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside
            aria-label="Mobile navigation drawer"
            className="animate-drawer-in fixed inset-y-0 right-0 flex h-[100dvh] w-full max-w-[340px] flex-col bg-white shadow-2xl"
          >
            <div className="flex h-[68px] sm:h-[72px] shrink-0 items-center justify-between border-b border-[#E8E7E2] px-5">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex items-center"
                aria-label="Tripistry Goa Home"
              >
                <Image
                  src={logoUrl}
                  alt={companyName}
                  width={144}
                  height={45}
                  className="h-8.5 w-auto object-contain"
                />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E8E7E2] text-[#171717] hover:bg-[#FAF9F5]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 space-y-1">
              {isSignedIn && (
                <div className="mb-3 rounded-[12px] border border-[#056CB9]/20 bg-[#EAF4FB]/60 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-bold text-[#171717] truncate">
                      {user.name || firstName}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#056CB9] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                      {roleMeta.roleLabel}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#555555] truncate">
                    {user.email}
                  </p>
                </div>
              )}

              {visibleNavItems.map((item) => {
                const hasChildren = Boolean(item.children?.length);
                const isExpanded = expandedMobileGroup === item.label;

                if (!hasChildren) {
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-[10px] px-3.5 py-3 text-[15px] font-semibold text-[#171717] hover:bg-[#EAF4FB]/60 hover:text-[#056CB9]"
                    >
                      {item.label}
                    </Link>
                  );
                }

                return (
                  <div
                    key={item.label}
                    className="rounded-[10px] border border-transparent"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMobileGroup(isExpanded ? null : item.label)
                      }
                      aria-expanded={isExpanded}
                      className="flex w-full items-center justify-between rounded-[10px] px-3.5 py-3 text-left text-[15px] font-semibold text-[#171717] hover:bg-[#FAF9F5]"
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 text-[#666666] transition-transform duration-150",
                          isExpanded && "rotate-180 text-[#056CB9]"
                        )}
                      />
                    </button>

                    {item.children && (
                      <div
                        className={cn(
                          "grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
                          isExpanded
                            ? "grid-rows-[1fr] opacity-100"
                            : "grid-rows-[0fr] opacity-0"
                        )}
                      >
                        <div className="overflow-hidden">
                          <div className="ml-3 border-l-2 border-[#EAF4FB] pl-3 pb-2 space-y-1">
                            <Link
                              href={item.href}
                              tabIndex={isExpanded ? 0 : -1}
                              onClick={() => setMobileOpen(false)}
                              className="block rounded-[8px] px-3 py-2 text-[13px] font-semibold text-[#056CB9] hover:bg-[#EAF4FB]/50"
                            >
                              View All {item.label}
                            </Link>
                            {item.children.map((sub) => (
                              <Link
                                key={sub.href}
                                href={sub.href}
                                tabIndex={isExpanded ? 0 : -1}
                                onClick={() => setMobileOpen(false)}
                                className="block rounded-[8px] px-3 py-2 text-[13px] text-[#666666] hover:bg-[#FAF9F5] hover:text-[#171717]"
                              >
                                {sub.label}
                              </Link>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="shrink-0 border-t border-[#E8E7E2] bg-[#FAF9F5] p-4 space-y-2.5">
              <div className="grid grid-cols-3 gap-2">
                <Link
                  href="/account/?tab=favorites"
                  onClick={() => setMobileOpen(false)}
                  className={buttonStyles({ variant: "secondary", size: "sm", className: "px-2 text-[12px]" })}
                >
                  <Heart className="h-3.5 w-3.5 text-[#056CB9]" />
                  <span>Saved ({hydrated ? favorites.length : 0})</span>
                </Link>
                <Link
                  href="/cart"
                  onClick={() => setMobileOpen(false)}
                  className={buttonStyles({ variant: "secondary", size: "sm", className: "px-2 text-[12px]" })}
                >
                  <ShoppingBag className="h-3.5 w-3.5 text-[#056CB9]" />
                  <span>Cart ({hydrated ? cartCount : 0})</span>
                </Link>
                {isSignedIn ? (
                  <button
                    type="button"
                    onClick={async () => {
                      setMobileOpen(false);
                      await signOut();
                      router.push("/");
                      router.refresh();
                    }}
                    className={buttonStyles({
                      variant: "outline",
                      size: "sm",
                      className: "px-2 text-[12px] text-[#D64545] border-[#D64545]/30 hover:bg-[#D64545]/10",
                    })}
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                ) : (
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className={buttonStyles({ variant: "outline", size: "sm", className: "px-2 text-[12px]" })}
                  >
                    <User className="h-3.5 w-3.5" />
                    <span>Sign In</span>
                  </Link>
                )}
              </div>
              {isSignedIn ? (
                <Link
                  href={roleMeta.workspaceHref}
                  onClick={() => setMobileOpen(false)}
                  className={buttonStyles({
                    variant: "primary",
                    size: "md",
                    fullWidth: true,
                  })}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  {roleMeta.workspaceLabel}
                </Link>
              ) : (
                <Link
                  href="/become-a-host"
                  onClick={() => setMobileOpen(false)}
                  className={buttonStyles({
                    variant: "primary",
                    size: "md",
                    fullWidth: true,
                  })}
                >
                  Become a Tripister
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
