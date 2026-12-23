"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import type {
  CartItem,
  DemoBooking,
  DemoUser,
  GuestBreakdown,
  HostApplication,
} from "@/types";
import {
  formatGuestSummary,
  getPayingGuestCount,
  normalizeGuestBreakdown,
} from "@/lib/pricing";
import { cn } from "@/lib/utils";

export type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
  closing?: boolean;
}

interface TripistryContextValue {
  hydrated: boolean;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  favorites: string[];
  bookings: DemoBooking[];
  user: DemoUser;
  hostApplications: HostApplication[];
  addToCart: (item: Omit<CartItem, "id">) => void;
  updateCartQuantity: (id: string, quantity: number) => void;
  updateCartGuests: (id: string, guestBreakdown: GuestBreakdown) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  toggleFavorite: (slug: string, label?: string) => void;
  isFavorite: (slug: string) => boolean;
  createBooking: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    notes?: string;
  }) => Promise<DemoBooking>;
  refreshSession: () => Promise<void>;
  signOut: () => Promise<void>;
  updateUserProfile: (payload: Partial<DemoUser>) => Promise<void>;
  clearLocalData: () => void;
  submitHostApplication: (
    payload: Omit<HostApplication, "id" | "submittedAt">
  ) => HostApplication;
  showToast: (message: string, tone?: ToastTone) => void;
}

const STORAGE_KEYS = {
  cart: "tripistry_goa_cart_v2",
  favorites: "tripistry_goa_favorites_v3",
  bookings: "tripistry_goa_bookings_v2",
  user: "tripistry_goa_user_v3",
  hosts: "tripistry_goa_host_apps_v2",
};

const DEFAULT_USER: DemoUser = {
  name: "",
  email: "",
  phone: "",
  city: "",
  signedIn: false,
};

const SEED_BOOKINGS: DemoBooking[] = [];

const TripistryContext = createContext<TripistryContextValue | null>(null);

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const DEFAULT_FAVORITES: string[] = [];

function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  return safeParse<T>(localStorage.getItem(key), fallback);
}

const emptySubscribe = () => () => {};

export function TripistryProvider({ children }: { children: ReactNode }) {
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [cart, setCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(STORAGE_KEYS.cart, [])
  );
  const [favorites, setFavorites] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.favorites, DEFAULT_FAVORITES)
  );
  const [bookings, setBookings] = useState<DemoBooking[]>(SEED_BOOKINGS);
  const [user, setUser] = useState<DemoUser>(DEFAULT_USER);
  const [hostApplications, setHostApplications] = useState<HostApplication[]>(
    () => readStorage<HostApplication[]>(STORAGE_KEYS.hosts, [])
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const syncFavoritesForUser = useCallback(async () => {
    try {
      const localFavs = readStorage<string[]>(STORAGE_KEYS.favorites, []);
      if (localFavs.length > 0) {
        const postRes = await fetch("/api/favorites", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slugs: localFavs }),
        });
        if (postRes.ok) {
          const postData = await postRes.json();
          if (Array.isArray(postData.favorites)) {
            setFavorites(postData.favorites);
            return;
          }
        }
      }
      const favRes = await fetch("/api/favorites", { cache: "no-store" });
      if (favRes.ok) {
        const favData = await favRes.json();
        if (Array.isArray(favData.favorites)) {
          setFavorites(favData.favorites);
        }
      }
    } catch {
      // Fall back to local state if offline
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.user?.signedIn) {
        setUser({
          name: String(data.user.name || ""),
          email: String(data.user.email || ""),
          phone: String(data.user.phone || ""),
          city: String(data.user.city || "Goa"),
          role: data.user.role,
          signedIn: true,
        });
        setBookings(Array.isArray(data.bookings) ? data.bookings : []);
        await syncFavoritesForUser();
      } else {
        setUser(DEFAULT_USER);
        setBookings([]);
      }
    } catch {
      // Keep unauthenticated state if network unavailable
    }
  }, [syncFavoritesForUser]);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.user?.signedIn) {
          setUser({
            name: String(data.user.name || ""),
            email: String(data.user.email || ""),
            phone: String(data.user.phone || ""),
            city: String(data.user.city || "Goa"),
            role: data.user.role,
            signedIn: true,
          });
          setBookings(Array.isArray(data.bookings) ? data.bookings : []);
          void syncFavoritesForUser();
        } else {
          setUser(DEFAULT_USER);
          setBookings([]);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [syncFavoritesForUser]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favorites));
  }, [favorites, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings));
  }, [bookings, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  }, [user, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(STORAGE_KEYS.hosts, JSON.stringify(hostApplications));
  }, [hostApplications, hydrated]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, closing: true } : item))
    );
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 160);
  }, []);

  const showToast = useCallback(
    (message: string, tone: ToastTone = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3400);
    },
    [dismissToast]
  );

  const addToCart = useCallback(
    (incoming: Omit<CartItem, "id">) => {
      setCart((prev) => {
        const existingIndex = prev.findIndex(
          (item) =>
            item.slug === incoming.slug &&
            item.kind === incoming.kind &&
            item.checkIn === incoming.checkIn &&
            item.checkOut === incoming.checkOut &&
            item.date === incoming.date &&
            item.timeSlot === incoming.timeSlot
        );
        if (existingIndex >= 0) {
          const updated = [...prev];
          const current = updated[existingIndex];
          const mergedBreakdown =
            current.guestBreakdown && incoming.guestBreakdown
              ? normalizeGuestBreakdown({
                  adults: current.guestBreakdown.adults + incoming.guestBreakdown.adults,
                  children:
                    current.guestBreakdown.children + incoming.guestBreakdown.children,
                  infants:
                    current.guestBreakdown.infants + incoming.guestBreakdown.infants,
                })
              : incoming.guestBreakdown || current.guestBreakdown;

          const nextQuantity =
            incoming.kind === "experience" && mergedBreakdown
              ? getPayingGuestCount(mergedBreakdown)
              : current.quantity + incoming.quantity;

          updated[existingIndex] = {
            ...current,
            quantity: nextQuantity,
            ...(mergedBreakdown
              ? {
                  guests: getPayingGuestCount(mergedBreakdown),
                  guestBreakdown: mergedBreakdown,
                  metaLabel:
                    incoming.kind === "rental"
                      ? `${nextQuantity} unit(s) · ${formatGuestSummary(mergedBreakdown)}`
                      : formatGuestSummary(mergedBreakdown),
                }
              : {}),
          };
          return updated;
        }
        const id = `${incoming.kind}-${Date.now()}-${Math.random()
          .toString(36)
          .slice(2, 6)}`;
        return [...prev, { ...incoming, id }];
      });
      showToast(`Added "${incoming.title}" to your Tripistry cart`, "success");
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((id: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.id !== id));
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        if (item.kind === "stay" && item.checkIn) {
          const [y, m, d] = item.checkIn.split("-").map(Number);
          const nextOutDate = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + quantity));
          const nextCheckOut = nextOutDate.toISOString().slice(0, 10);
          const locationPart = item.subtitle.split(" · ")[0] || item.subtitle;
          return {
            ...item,
            quantity,
            checkOut: nextCheckOut,
            subtitle: `${locationPart} · ${quantity} ${quantity === 1 ? "Night" : "Nights"}`,
          };
        }
        if (item.kind === "rental") {
          return {
            ...item,
            quantity,
            ...(item.guestBreakdown
              ? {
                  metaLabel: `${quantity} unit(s) · ${formatGuestSummary(item.guestBreakdown)}`,
                }
              : {}),
          };
        }
        return { ...item, quantity };
      })
    );
  }, []);

  const updateCartGuests = useCallback(
    (id: string, rawGuests: GuestBreakdown) => {
      const normalized = normalizeGuestBreakdown(rawGuests);
      const payingGuests = getPayingGuestCount(normalized);
      setCart((prev) =>
        prev.map((item) => {
          if (item.id !== id) return item;
          // Experiences charge per paying guest (adults + children); infants are always free.
          // Stays and rentals charge per night / unit regardless of infant count.
          const nextQuantity =
            item.kind === "experience" ? payingGuests : item.quantity;
          return {
            ...item,
            quantity: nextQuantity,
            guests: payingGuests,
            guestBreakdown: normalized,
            metaLabel:
              item.kind === "rental"
                ? `${item.quantity} unit(s) · ${formatGuestSummary(normalized)}`
                : formatGuestSummary(normalized),
          };
        })
      );
    },
    []
  );

  const removeFromCart = useCallback(
    (id: string) => {
      setCart((prev) => prev.filter((item) => item.id !== id));
      showToast("Removed item from cart", "info");
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleFavorite = useCallback(
    (slug: string, label?: string) => {
      const exists = favorites.includes(slug);
      setFavorites((prev) =>
        exists ? prev.filter((s) => s !== slug) : [...prev, slug]
      );
      showToast(
        exists
          ? `Removed ${label || "listing"} from saved`
          : `Saved ${label || "listing"} to your Goa wishlist`,
        exists ? "info" : "success"
      );

      if (user.signedIn) {
        void fetch("/api/favorites", {
          method: exists ? "DELETE" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug }),
        }).catch(() => undefined);
      }
    },
    [favorites, showToast, user.signedIn]
  );

  const isFavorite = useCallback(
    (slug: string) => favorites.includes(slug),
    [favorites]
  );

  const createBooking = useCallback(
    async (payload: {
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      notes?: string;
    }) => {
      const subtotal = cart.reduce(
        (sum, item) => sum + item.unitPrice * item.quantity,
        0
      );
      const serviceFee = Math.round(subtotal * 0.05);
      const total = subtotal + serviceFee;

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: payload.customerName,
          customerEmail: payload.customerEmail,
          customerPhone: payload.customerPhone,
          items: cart,
          subtotal,
          serviceFee,
          total,
          notes: payload.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.booking) {
        throw new Error(data?.error || "Unable to complete booking.");
      }

      const booking = data.booking as DemoBooking;
      setBookings((prev) => [booking, ...prev]);
      setCart([]);
      showToast(`Booking ${booking.referenceCode} confirmed!`, "success");
      return booking;
    },
    [cart, showToast]
  );

  const signOut = useCallback(async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Clear local session state regardless
    }
    setUser(DEFAULT_USER);
    setBookings([]);
    setFavorites([]);
    localStorage.removeItem(STORAGE_KEYS.user);
    localStorage.removeItem(STORAGE_KEYS.bookings);
    localStorage.removeItem(STORAGE_KEYS.favorites);
    showToast("Signed out successfully", "info");
  }, [showToast]);

  const updateUserProfile = useCallback(
    async (payload: Partial<DemoUser>) => {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: payload.name,
          phone: payload.phone,
          city: payload.city,
        }),
      });
      if (!res.ok) {
        showToast("Please sign in to save profile changes", "info");
        return;
      }
      setUser((prev) => ({ ...prev, ...payload }));
      showToast("Profile updated", "success");
    },
    [showToast]
  );

  const clearLocalData = useCallback(() => {
    setCart([]);
    setFavorites([]);
    setHostApplications([]);
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    showToast("Local browser data cleared", "info");
  }, [showToast]);

  const submitHostApplication = useCallback(
    (payload: Omit<HostApplication, "id" | "submittedAt">) => {
      const application: HostApplication = {
        ...payload,
        id: `host-${Date.now()}`,
        submittedAt: new Date().toISOString(),
      };
      setHostApplications((prev) => [application, ...prev]);
      showToast("Host application saved in your browser preview", "success");
      return application;
    },
    [showToast]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const cartSubtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0),
    [cart]
  );

  const value = useMemo<TripistryContextValue>(
    () => ({
      hydrated,
      cart,
      cartCount,
      cartSubtotal,
      favorites,
      bookings,
      user,
      hostApplications,
      addToCart,
      updateCartQuantity,
      updateCartGuests,
      removeFromCart,
      clearCart,
      toggleFavorite,
      isFavorite,
      createBooking,
      refreshSession,
      signOut,
      updateUserProfile,
      clearLocalData,
      submitHostApplication,
      showToast,
    }),
    [
      hydrated,
      cart,
      cartCount,
      cartSubtotal,
      favorites,
      bookings,
      user,
      hostApplications,
      addToCart,
      updateCartQuantity,
      updateCartGuests,
      removeFromCart,
      clearCart,
      toggleFavorite,
      isFavorite,
      createBooking,
      refreshSession,
      signOut,
      updateUserProfile,
      clearLocalData,
      submitHostApplication,
      showToast,
    ]
  );

  return (
    <TripistryContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed right-5 bottom-32 z-50 flex max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className={cn(
              "pointer-events-auto flex items-center gap-3 rounded-[10px] border bg-white px-4 py-3 text-[14px] font-medium text-[#171717] shadow-[0_10px_28px_rgba(0,0,0,0.12)]",
              toast.closing ? "animate-toast-out" : "animate-toast-in",
              toast.tone === "success" && "border-[#23865A]/30",
              toast.tone === "error" && "border-[#D64545]/30",
              toast.tone === "info" && "border-[#056CB9]/25"
            )}
          >
            {toast.tone === "success" && (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#23865A]" />
            )}
            {toast.tone === "error" && (
              <AlertCircle className="h-4 w-4 shrink-0 text-[#D64545]" />
            )}
            {toast.tone === "info" && (
              <Info className="h-4 w-4 shrink-0 text-[#056CB9]" />
            )}
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-[#929292] transition-colors hover:bg-[#FAF9F5] hover:text-[#171717]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </TripistryContext.Provider>
  );
}

export function useTripistry() {
  const ctx = useContext(TripistryContext);
  if (!ctx) {
    throw new Error("useTripistry must be used within TripistryProvider");
  }
  return ctx;
}
