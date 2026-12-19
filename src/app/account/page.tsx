"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CalendarCheck, Heart, LogOut, Settings, Trash2, User } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { EXPERIENCES, STAYS } from "@/data";
import { formatDateShort, formatINR } from "@/lib/utils";
import { ExperienceCard, StayCard } from "@/components/listings/Cards";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";

type AccountTab = "bookings" | "favorites" | "settings";

function AccountDashboardContent() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const rawTab = searchParams.get("tab") as AccountTab | null;
  const tab: AccountTab =
    rawTab && ["bookings", "favorites", "settings"].includes(rawTab)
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
    updateUserProfile,
    signOutDemo,
    resetDemoAccount,
  } = useTripistry();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [city, setCity] = useState(user.city);
  const [confirmReset, setConfirmReset] = useState(false);

  const savedStays = STAYS.filter((s) => favorites.includes(s.slug));
  const savedExperiences = EXPERIENCES.filter((e) => favorites.includes(e.slug));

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
          Access your local demo bookings, saved villas, and profile preferences.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link
            href="/login"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            Demo Sign In
          </Link>
          <Link
            href="/register"
            className={buttonStyles({ variant: "outline", size: "md" })}
          >
            Create Demo Account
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
        <Button variant="secondary" size="sm" onClick={signOutDemo}>
          <LogOut className="h-4 w-4" />
          Sign Out
        </Button>
      </div>

      {/* Tabs */}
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
                  <div className="flex items-center gap-3">
                    <Badge tone="success">{bk.status}</Badge>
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
              </div>
            ))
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
              Delete Account / Reset Local Data
            </h2>
            <p className="text-[14px] text-[#666666] leading-relaxed">
              Clear your local browser cart, saved favorites, bookings, and demo
              profile data stored on this device.
            </p>
            {!confirmReset ? (
              <Button
                variant="outline"
                size="sm"
                className="border-[#D64545] text-[#D64545] hover:bg-[#D64545]/10"
                onClick={() => setConfirmReset(true)}
              >
                <Trash2 className="h-4 w-4" />
                Delete Local Account Data
              </Button>
            ) : (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    resetDemoAccount();
                    setConfirmReset(false);
                  }}
                >
                  Confirm Delete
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
    </div>
  );
}

export default function AccountPage() {
  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-[16px] bg-[#FAF9F5]" />
          }
        >
          <AccountDashboardContent />
        </Suspense>
      </div>
    </section>
  );
}
