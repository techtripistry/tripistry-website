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
  HostApplication,
} from "@/types";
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
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  toggleFavorite: (slug: string, label?: string) => void;
  isFavorite: (slug: string) => boolean;
  createBooking: (payload: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    notes?: string;
  }) => DemoBooking;
  signInDemo: (payload: Partial<DemoUser>) => void;
  signOutDemo: () => void;
  updateUserProfile: (payload: Partial<DemoUser>) => void;
  resetDemoAccount: () => void;
  submitHostApplication: (
    payload: Omit<HostApplication, "id" | "submittedAt">
  ) => HostApplication;
  showToast: (message: string, tone?: ToastTone) => void;
}

const STORAGE_KEYS = {
  cart: "tripistry_goa_cart_v2",
  favorites: "tripistry_goa_favorites_v2",
  bookings: "tripistry_goa_bookings_v2",
  user: "tripistry_goa_user_v2",
  hosts: "tripistry_goa_host_apps_v2",
};

const DEFAULT_USER: DemoUser = {
  name: "Aarav Naik",
  email: "aarav.naik@tripistry.in",
  phone: "+91 98220 41209",
  city: "Panaji, Goa",
  signedIn: true,
};

const SEED_BOOKINGS: DemoBooking[] = [
  {
    id: "bk-seed-1",
    referenceCode: "TRP-GOA-8492",
    createdAt: "2026-12-10T10:30:00.000Z",
    status: "Upcoming",
    customerName: "Aarav Naik",
    customerEmail: "aarav.naik@tripistry.in",
    customerPhone: "+91 98220 41209",
    items: [
      {
        id: "seed-item-1",
        kind: "stay",
        itemId: "stay-1",
        slug: "casa-solis-private-pool-villa-assagao",
        title: "Casa Solis Heritage Pool Villa",
        subtitle: "Assagao, North Goa · 2 Nights",
        image: "/images/luxury-villa-goa.jpg",
        unitPrice: 24500,
        quantity: 2,
        checkIn: "2026-12-26",
        checkOut: "2026-12-28",
        guests: 6,
      },
    ],
    subtotal: 49000,
    serviceFee: 2450,
    total: 51450,
    notes: "Early check-in requested for airport arrival at Mopa.",
  },
];

const TripistryContext = createContext<TripistryContextValue | null>(null);

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const DEFAULT_FAVORITES = [
  "casa-solis-private-pool-villa-assagao",
  "grand-island-scuba-water-sports-combo",
];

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
  const [bookings, setBookings] = useState<DemoBooking[]>(() =>
    readStorage<DemoBooking[]>(STORAGE_KEYS.bookings, SEED_BOOKINGS)
  );
  const [user, setUser] = useState<DemoUser>(() =>
    readStorage<DemoUser>(STORAGE_KEYS.user, DEFAULT_USER)
  );
  const [hostApplications, setHostApplications] = useState<HostApplication[]>(
    () => readStorage<HostApplication[]>(STORAGE_KEYS.hosts, [])
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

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
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + incoming.quantity,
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
      prev.map((item) => (item.id === id ? { ...item, quantity } : item))
    );
  }, []);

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
      setFavorites((prev) => {
        const exists = prev.includes(slug);
        const next = exists ? prev.filter((s) => s !== slug) : [...prev, slug];
        showToast(
          exists
            ? `Removed ${label || "listing"} from saved`
            : `Saved ${label || "listing"} to your Goa wishlist`,
          exists ? "info" : "success"
        );
        return next;
      });
    },
    [showToast]
  );

  const isFavorite = useCallback(
    (slug: string) => favorites.includes(slug),
    [favorites]
  );

  const createBooking = useCallback(
    (payload: {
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
      const referenceCode = `TRP-GOA-${Math.floor(1000 + Math.random() * 9000)}`;
      const booking: DemoBooking = {
        id: `bk-${Date.now()}`,
        referenceCode,
        createdAt: new Date().toISOString(),
        status: "Confirmed",
        customerName: payload.customerName,
        customerEmail: payload.customerEmail,
        customerPhone: payload.customerPhone,
        items: cart,
        subtotal,
        serviceFee,
        total,
        notes: payload.notes,
      };
      setBookings((prev) => [booking, ...prev]);
      setCart([]);
      showToast(`Booking ${referenceCode} confirmed!`, "success");
      return booking;
    },
    [cart, showToast]
  );

  const signInDemo = useCallback(
    (payload: Partial<DemoUser>) => {
      setUser((prev) => ({
        ...prev,
        ...payload,
        signedIn: true,
      }));
      showToast("Signed in to your Tripistry account", "success");
    },
    [showToast]
  );

  const signOutDemo = useCallback(() => {
    setUser((prev) => ({ ...prev, signedIn: false }));
    showToast("Signed out of demo session", "info");
  }, [showToast]);

  const updateUserProfile = useCallback(
    (payload: Partial<DemoUser>) => {
      setUser((prev) => ({ ...prev, ...payload }));
      showToast("Profile preferences saved", "success");
    },
    [showToast]
  );

  const resetDemoAccount = useCallback(() => {
    setCart([]);
    setFavorites([]);
    setBookings([]);
    setHostApplications([]);
    setUser({ ...DEFAULT_USER, signedIn: false });
    Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
    showToast("Local demo account data cleared", "info");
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
      removeFromCart,
      clearCart,
      toggleFavorite,
      isFavorite,
      createBooking,
      signInDemo,
      signOutDemo,
      updateUserProfile,
      resetDemoAccount,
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
      removeFromCart,
      clearCart,
      toggleFavorite,
      isFavorite,
      createBooking,
      signInDemo,
      signOutDemo,
      updateUserProfile,
      resetDemoAccount,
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
