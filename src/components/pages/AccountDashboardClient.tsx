"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Bell,
  CalendarCheck,
  Download,
  Heart,
  LogOut,
  Settings,
  Trash2,
  User,
} from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import type { DemoBooking, Experience, Stay, UserNotification } from "@/types";
import { formatDateShort, formatINR } from "@/lib/utils";
import { ExperienceCard, StayCard } from "@/components/listings/Cards";
import { BookingDetailModal } from "@/components/account/BookingDetailModal";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";

type AccountTab = "bookings" | "favorites" | "notifications" | "settings";

export function AccountDashboardClient({
  stays,
  experiences,
}: {
  stays: Stay[];
  experiences: Experience[];
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const rawTab = searchParams.get("tab") as AccountTab | null;
  const tab: AccountTab =
    rawTab &&
    ["bookings", "favorites", "notifications", "settings"].includes(rawTab)
      ? rawTab
      : "bookings";

  function setTab(nextTab: AccountTab) {
    const next = new URLSearchParams(searchParams.toString());
    if (nextTab === "bookings") {
      next.delete("tab");
    } else {
      next.set("tab", nextTab);
    }
    const qs = next.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const {
    hydrated,
    user,
    bookings,
    favorites,
    refreshSession,
    updateUserProfile,
    signOut,
    clearLocalData,
  } = useTripistry();

  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    () => searchParams.get("booking")
  );
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  async function loadNotifications() {
    try {
      const res = await fetch("/api/notifications", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      setNotifications(Array.isArray(data.notifications) ? data.notifications : []);
      setUnreadCount(Number(data.unreadCount || 0));
    } catch {
      // Ignore transient network errors
    }
  }

  useEffect(() => {
    if (user.signedIn) {
      void loadNotifications();
    }
  }, [user.signedIn]);

  const selectedBooking: DemoBooking | null =
    bookings.find((b) => b.id === selectedBookingId) || null;

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [city, setCity] = useState(user.city);
  const [prevUserEmail, setPrevUserEmail] = useState(user.email);
  if (prevUserEmail !== user.email) {
    setPrevUserEmail(user.email);
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone);
    setCity(user.city);
  }
  const [confirmReset, setConfirmReset] = useState(false);

  const savedStays = stays.filter((s) => favorites.includes(s.slug));
  const savedExperiences = experiences.filter((e) =>
    favorites.includes(e.slug)
  );

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    updateUserProfile({ name, email, phone, city });
  }

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-[16px] bg-[#FAF9F5]" />;
  }

  if (!user.signedIn) {
    return (
      <div className="rounded-[18px] border border-[#E8E7E2] bg-[#FAF9F5] p-10 text-center space-y-4 max-w-xl mx-auto">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF4FB] text-[#056CB9]">
          <User className="h-6 w-6" />
        </div>
        <h2 className="text-[24px] font-bold text-[#171717]">
          Sign In to View Your Goa Account
        </h2>
        <p className="text-[15px] text-[#666666]">
          Sign in to view your bookings, saved stays, and profile details.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/login"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            Sign In
          </Link>
          <Link
            href="/signup"
            className={buttonStyles({ variant: "outline", size: "md" })}
          >
            Sign Up as a Customer
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-[16px] border border-[#E8E7E2] bg-[#FAF9F5] p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#056CB9] text-[20px] font-bold text-white">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <h1 className="text-[24px] font-bold text-[#171717]">{user.name}</h1>
            <p className="text-[14px] text-[#666666]">
              {user.email} · {user.city}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {user.role === "HOST" ? (
            <Link
              href="/host-dashboard"
              className={buttonStyles({ variant: "primary", size: "sm" })}
            >
              Tripistier Dashboard
            </Link>
          ) : user.role === "ADMIN" ? (
            <Link
              href="/admin-portal"
              className={buttonStyles({ variant: "primary", size: "sm" })}
            >
              Admin Portal
            </Link>
          ) : (
            <Link
              href="/become-a-host"
              className={buttonStyles({ variant: "outline", size: "sm" })}
            >
              Become a Tripistier
            </Link>
          )}
          <Button variant="secondary" size="sm" onClick={signOut}>
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E8E7E2] pb-3">
        {(
          [
            {
              id: "bookings",
              label: `My Bookings (${bookings.length})`,
              icon: CalendarCheck,
            },
            {
              id: "favorites",
              label: `Saved Wishlist (${favorites.length})`,
              icon: Heart,
            },
            {
              id: "notifications",
              label:
                unreadCount > 0
                  ? `Notifications (${unreadCount})`
                  : "Notifications",
              icon: Bell,
            },
            {
              id: "settings",
              label: "Profile & Account",
              icon: Settings,
            },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-[8px] px-4 py-2 text-[14px] font-medium cursor-pointer transition-colors ${
                tab === item.id
                  ? "bg-[#056CB9] text-white"
                  : "bg-[#FAF9F5] text-[#666666] hover:bg-[#EAF4FB] hover:text-[#056CB9]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {tab === "bookings" && (
        <div className="space-y-4">
          {bookings.length === 0 ? (
            <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-8 text-center space-y-3">
              <p className="text-[16px] font-semibold text-[#171717]">
                No bookings yet
              </p>
              <Link
                href="/stays"
                className={buttonStyles({ variant: "primary", size: "sm" })}
              >
                Explore Goa Stays
              </Link>
            </div>
          ) : (
            bookings.map((bk) => (
              <div
                key={bk.id}
                className="rounded-[15px] border border-[#E8E7E2] bg-white p-5 sm:p-6 shadow-[0_4px_16px_rgba(0,0,0,0.04)] space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E7E2] pb-3">
                  <div>
                    <span className="text-[12px] font-semibold uppercase tracking-wider text-[#056CB9]">
                      Ref: {bk.referenceCode}
                    </span>
                    <p className="text-[13px] text-[#666666]">
                      Booked on {formatDateShort(bk.createdAt)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Badge
                      tone={
                        bk.paymentStatus === "paid"
                          ? "success"
                          : bk.paymentStatus === "failed"
                          ? "danger"
                          : bk.paymentStatus === "pending"
                          ? "sand"
                          : "blue"
                      }
                    >
                      {(bk.paymentStatus || "paid").toUpperCase()}
                    </Badge>
                    <Badge tone={bk.status === "Cancelled" ? "danger" : "success"}>
                      {bk.status}
                    </Badge>
                    <span className="text-[18px] font-bold text-[#171717]">
                      {formatINR(bk.total)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  {bk.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 text-[14px]"
                    >
                      <Link
                        href={`/${
                          item.kind === "stay"
                            ? "stays"
                            : item.kind === "experience"
                            ? "experiences"
                            : item.kind === "rental"
                            ? "rentals"
                            : "store"
                        }/${item.slug}`}
                        className="font-medium text-[#171717] hover:text-[#056CB9]"
                      >
                        {item.title}
                      </Link>
                      <span className="text-[#666666]">
                        {item.subtitle} · {formatINR(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E7E2] pt-3">
                  <div className="text-[12px] text-[#666666]">
                    {bk.paymentTransaction?.providerPaymentId
                      ? `Razorpay ID: ${bk.paymentTransaction.providerPaymentId}`
                      : `Gateway: ${(bk.paymentProvider || "Razorpay").toUpperCase()}`}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={`/api/bookings/${bk.id}/invoice`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={buttonStyles({ variant: "outline", size: "sm" })}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Invoice PDF
                    </a>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={() => setSelectedBookingId(bk.id)}
                    >
                      View Details
                      {bk.status === "Completed" &&
                      (bk.paymentStatus || "paid") === "paid" &&
                      bk.items.some(
                        (i) => !(bk.reviewedSlugs || []).includes(i.slug)
                      )
                        ? " & Review"
                        : ""}
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "notifications" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-semibold text-[#171717]">
              Account Notifications
            </h2>
            {unreadCount > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  await fetch("/api/notifications", {
                    method: "PATCH",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ markAll: true }),
                  });
                  await loadNotifications();
                }}
              >
                Mark all as read
              </Button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-8 text-center">
              <p className="text-[15px] text-[#666666]">
                No notifications yet. Booking, payment, and review alerts will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-wrap items-start justify-between gap-3 rounded-[14px] border p-4 ${
                    n.isRead
                      ? "border-[#E8E7E2] bg-white"
                      : "border-[#056CB9]/30 bg-[#EAF4FB]/40"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="text-[15px] font-semibold text-[#171717]">
                        {n.title}
                      </p>
                      {!n.isRead && <Badge tone="blue">New</Badge>}
                    </div>
                    <p className="text-[14px] text-[#555555]">{n.message}</p>
                    <p className="text-[12px] text-[#888888]">
                      {formatDateShort(n.createdAt)}
                    </p>
                  </div>
                  {n.link && (
                    <Link
                      href={n.link}
                      onClick={async () => {
                        if (!n.isRead) {
                          await fetch("/api/notifications", {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ id: n.id }),
                          });
                          void loadNotifications();
                        }
                      }}
                      className={buttonStyles({ variant: "outline", size: "sm" })}
                    >
                      Open
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "favorites" && (
        <div className="space-y-8">
          {savedStays.length === 0 && savedExperiences.length === 0 ? (
            <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-8 text-center space-y-3">
              <p className="text-[16px] font-semibold text-[#171717]">
                Your Goa wishlist is empty
              </p>
              <Link
                href="/stays"
                className={buttonStyles({ variant: "primary", size: "sm" })}
              >
                Browse Villas &amp; Stays
              </Link>
            </div>
          ) : (
            <>
              {savedStays.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-[20px] font-semibold text-[#171717]">
                    Saved Stays
                  </h2>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {savedStays.map((stay) => (
                      <StayCard key={stay.id} stay={stay} />
                    ))}
                  </div>
                </div>
              )}

              {savedExperiences.length > 0 && (
                <div className="space-y-4">
                  <h2 className="text-[20px] font-semibold text-[#171717]">
                    Saved Experiences
                  </h2>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {savedExperiences.map((exp) => (
                      <ExperienceCard key={exp.id} experience={exp} />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {tab === "settings" && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveProfile}
            className="lg:col-span-7 rounded-[16px] border border-[#E8E7E2] bg-white p-6 space-y-4"
          >
            <h2 className="text-[20px] font-semibold text-[#171717]">
              Traveler Profile
            </h2>
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
              <Input
                label="Home City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
            <Button type="submit" variant="primary" size="md">
              Save Preferences
            </Button>
          </form>

          <div className="lg:col-span-5 rounded-[16px] border border-[#D64545]/25 bg-[#FAF9F5] p-6 space-y-4 h-fit">
            <h2 className="text-[18px] font-semibold text-[#171717]">
              Clear Local Browser Cache
            </h2>
            <p className="text-[14px] text-[#666666] leading-relaxed">
              Clear your local cart and saved wishlist stored in this browser.
            </p>
            {!confirmReset ? (
              <Button
                variant="outline"
                size="sm"
                className="border-[#D64545] text-[#D64545] hover:bg-[#D64545]/10"
                onClick={() => setConfirmReset(true)}
              >
                <Trash2 className="h-4 w-4" />
                Clear Browser Data
              </Button>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    clearLocalData();
                    setConfirmReset(false);
                  }}
                >
                  Confirm Clear
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {selectedBooking && (
        <BookingDetailModal
          booking={selectedBooking}
          onCloseAction={() => setSelectedBookingId(null)}
          onBookingUpdatedAction={async () => {
            await refreshSession();
            await loadNotifications();
          }}
        />
      )}
    </div>
  );
}
