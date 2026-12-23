import type {
  BlogCategory,
  BlogPost,
  Experience,
  ExperienceCategory,
  GoaRegion,
  Host,
  Rental,
  RentalCategory,
  Stay,
  StayCategory,
  StoreCategory,
  StoreProduct,
} from "@/types";
import type { GoaReel } from "@/data/reels";
import type {
  ExploreGoaExperienceItem,
  NavItem,
} from "@/data/navigation";

type MediaLike =
  | string
  | {
      url?: string | null;
      sizes?: {
        card?: { url?: string | null } | null;
        hero?: { url?: string | null } | null;
        thumb?: { url?: string | null } | null;
      } | null;
    }
  | null
  | undefined;

type RelationLike =
  | string
  | {
      id?: string | null;
      slug?: string | null;
      name?: string | null;
    }
  | null
  | undefined;

type StringRow = { value?: string | null } | string;

export function resolveMediaUrl(
  media: MediaLike,
  size: "card" | "hero" | "thumb" | "original" = "original",
  fallback = "/images/hero-goa.jpg"
): string {
  if (!media) return fallback;
  if (typeof media === "string") {
    return media.startsWith("/") || media.startsWith("http") ? media : fallback;
  }
  if (size !== "original") {
    const sized = media.sizes?.[size]?.url;
    if (sized) return sized;
  }
  return media.url || fallback;
}

function resolveRegionName(region: RelationLike): GoaRegion {
  if (region && typeof region === "object" && region.name) {
    return region.name as GoaRegion;
  }
  return "North Goa";
}

function resolveHostId(host: RelationLike): string {
  if (!host) return "";
  if (typeof host === "string") return host;
  return host.slug || host.id || "";
}

function mapStringList(rows: StringRow[] | null | undefined): string[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row) => (typeof row === "string" ? row : row?.value || ""))
    .filter(Boolean);
}

function mapGallery(
  rows: Array<{ image?: MediaLike }> | null | undefined,
  fallback: string
): string[] {
  if (!Array.isArray(rows) || rows.length === 0) return [fallback];
  return rows
    .map((row) => resolveMediaUrl(row?.image, "card", fallback))
    .filter(Boolean);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapStayDoc(doc: any): Stay {
  const image = resolveMediaUrl(doc.coverImage, "card", "/images/luxury-villa-goa.jpg");
  return {
    id: String(doc.externalRefId || doc.id),
    slug: String(doc.slug),
    title: String(doc.title),
    location: String(doc.location || ""),
    region: resolveRegionName(doc.region),
    category: (doc.category || "Luxury Villa") as StayCategory,
    pricePerNight: Number(doc.displayPricePerNight ?? doc.pricePerNight ?? 0),
    maxGuests: Number(doc.maxGuests ?? 2),
    bedrooms: Number(doc.bedrooms ?? 1),
    bathrooms: Number(doc.bathrooms ?? 1),
    rating: Number(doc.editorialMetrics?.ratingDisplay ?? doc.rating ?? 4.8),
    reviewCount: Number(doc.editorialMetrics?.reviewCountDisplay ?? doc.reviewCount ?? 0),
    image,
    gallery: mapGallery(doc.gallery, image),
    featured: Boolean(doc.featured),
    instantBook: Boolean(doc.instantBookLabel ?? doc.instantBook ?? true),
    hostId: resolveHostId(doc.host),
    highlights: mapStringList(doc.highlights),
    amenities: mapStringList(doc.amenities),
    description: String(doc.description || ""),
    cancellationPolicy: String(doc.cancellationPolicy || "Flexible cancellation up to 7 days prior."),
    lat: Number(doc.geo?.lat ?? 15.5985),
    lng: Number(doc.geo?.lng ?? 73.7676),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapExperienceDoc(doc: any): Experience {
  const image = resolveMediaUrl(doc.coverImage, "card", "/images/watersports-goa.jpg");
  return {
    id: String(doc.externalRefId || doc.id),
    slug: String(doc.slug),
    title: String(doc.title),
    location: String(doc.location || ""),
    region: resolveRegionName(doc.region),
    category: (doc.category || "Beaches & Water Sports") as ExperienceCategory,
    pricePerPerson: Number(doc.displayPricePerPerson ?? doc.pricePerPerson ?? 0),
    duration: String(doc.duration || ""),
    groupSize: String(doc.groupSize || ""),
    rating: Number(doc.editorialMetrics?.ratingDisplay ?? doc.rating ?? 4.8),
    reviewCount: Number(doc.editorialMetrics?.reviewCountDisplay ?? doc.reviewCount ?? 0),
    image,
    gallery: mapGallery(doc.gallery, image),
    featured: Boolean(doc.featured),
    badge: doc.badge || undefined,
    hostId: resolveHostId(doc.host),
    timeSlots: mapStringList(doc.timeSlots),
    inclusions: mapStringList(doc.inclusions),
    highlights: mapStringList(doc.highlights),
    description: String(doc.description || ""),
    itinerary: Array.isArray(doc.itinerary)
      ? doc.itinerary.map((step: { day?: string; title?: string; summary?: string }) => ({
          day: String(step.day || ""),
          title: String(step.title || ""),
          summary: String(step.summary || ""),
        }))
      : undefined,
    lat: Number(doc.geo?.lat ?? 15.5181),
    lng: Number(doc.geo?.lng ?? 73.7626),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapRentalDoc(doc: any): Rental {
  const image = resolveMediaUrl(doc.coverImage, "card", "/images/yacht-goa.jpg");
  return {
    id: String(doc.externalRefId || doc.id),
    slug: String(doc.slug),
    title: String(doc.title),
    location: String(doc.location || ""),
    region: resolveRegionName(doc.region),
    category: (doc.category || "Self-Drive Car") as RentalCategory,
    price: Number(doc.displayPrice ?? doc.price ?? 0),
    priceUnit: (doc.priceUnit || "day") as "day" | "hour" | "trip",
    capacity: String(doc.capacity || ""),
    transmission: doc.transmission || undefined,
    fuelIncluded: doc.fuelIncluded ?? undefined,
    driverOption: Boolean(doc.driverOption),
    rating: Number(doc.editorialMetrics?.ratingDisplay ?? doc.rating ?? 4.8),
    reviewCount: Number(doc.editorialMetrics?.reviewCountDisplay ?? doc.reviewCount ?? 0),
    image,
    gallery: mapGallery(doc.gallery, image),
    featured: Boolean(doc.featured),
    badge: doc.badge || undefined,
    specs: mapStringList(doc.specs),
    inclusions: mapStringList(doc.inclusions),
    description: String(doc.description || ""),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapProductDoc(doc: any): StoreProduct {
  return {
    id: String(doc.externalRefId || doc.id),
    slug: String(doc.slug),
    title: String(doc.title),
    origin: String(doc.origin || "Goa, India"),
    category: (doc.category || "Artisanal & Souvenirs") as StoreCategory,
    price: Number(doc.displayPrice ?? doc.price ?? 0),
    compareAtPrice: doc.compareAtPrice ? Number(doc.compareAtPrice) : undefined,
    rating: Number(doc.editorialMetrics?.ratingDisplay ?? doc.rating ?? 4.8),
    reviewCount: Number(doc.editorialMetrics?.reviewCountDisplay ?? doc.reviewCount ?? 0),
    image: resolveMediaUrl(doc.coverImage, "card", "/images/fontainhas-goa.jpg"),
    badge: doc.badge || undefined,
    inStock: Boolean(doc.inStockLabel ?? doc.inStock ?? true),
    weightOrSize: String(doc.weightOrSize || ""),
    details: mapStringList(doc.details),
    description: String(doc.description || ""),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapHostDoc(doc: any): Host {
  return {
    id: String(doc.slug || doc.id),
    slug: String(doc.slug),
    name: String(doc.name),
    role: String(doc.role || ""),
    location: String(doc.location || ""),
    memberSince: String(doc.memberSince || "2024"),
    languages: mapStringList(doc.languages),
    responseTime: String(doc.responseTime || "Within 15 mins"),
    rating: Number(doc.editorialMetrics?.ratingDisplay ?? doc.rating ?? 4.9),
    reviewCount: Number(doc.editorialMetrics?.reviewCountDisplay ?? doc.reviewCount ?? 0),
    verified: Boolean(doc.verified),
    avatar: resolveMediaUrl(doc.avatar, "thumb", "/images/villa-assagao.jpg"),
    coverImage: resolveMediaUrl(doc.coverImage, "hero", "/images/luxury-villa-goa.jpg"),
    bio: String(doc.bio || ""),
    specialties: mapStringList(doc.specialties),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapBlogDoc(doc: any): BlogPost {
  return {
    id: String(doc.id),
    slug: String(doc.slug),
    title: String(doc.title),
    excerpt: String(doc.excerpt || ""),
    category: (doc.category || "Itinerary") as BlogCategory,
    publishedAt: String(doc.publishedAt || ""),
    readTime: String(doc.readTime || "5 min read"),
    author: String(doc.author || "Tripistry Editorial"),
    image: resolveMediaUrl(doc.coverImage, "card", "/images/hero-goa.jpg"),
    tags: mapStringList(doc.tags),
    sections: Array.isArray(doc.sections)
      ? doc.sections.map((s: { heading?: string; body?: string }) => ({
          heading: String(s.heading || ""),
          body: String(s.body || ""),
        }))
      : [],
  };
}

export function sanitizeInternalHref(
  rawHref: unknown,
  fallback = "/experiences"
): string {
  const value = typeof rawHref === "string" ? rawHref.trim() : "";
  if (!value) return fallback;
  if (value.startsWith("/") || value.startsWith("#")) return value;
  try {
    const parsed = new URL(value);
    if (
      parsed.hostname === "tripistry.in" ||
      parsed.hostname.endsWith(".tripistry.in")
    ) {
      return fallback;
    }
    return value;
  } catch {
    return fallback;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapReelDoc(doc: any): GoaReel {
  const uploadedVideo = resolveMediaUrl(doc.video, "original", "");
  const externalVideo =
    typeof doc.videoUrl === "string" ? doc.videoUrl.trim() : "";
  const videoUrl = uploadedVideo || externalVideo || undefined;
  const image = resolveMediaUrl(
    doc.image,
    "card",
    videoUrl ? "" : "/images/yacht-sunset-goa.jpg"
  );

  return {
    id: String(doc.id),
    title: String(doc.title),
    location: String(doc.location || ""),
    category: String(doc.category || ""),
    duration: String(doc.duration || "0:30"),
    views: String(doc.views || "0"),
    likes: Number(doc.likes ?? 0),
    caption: String(doc.caption || ""),
    image,
    videoUrl,
    ctaLabel: String(doc.ctaLabel || "Explore"),
    ctaHref: sanitizeInternalHref(doc.ctaHref, "/experiences"),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapExploreDoc(doc: any): ExploreGoaExperienceItem {
  return {
    title: String(doc.title),
    description: String(doc.description || ""),
    href: sanitizeInternalHref(doc.href, "/experiences"),
    image: resolveMediaUrl(doc.image, "card", "/images/hero-goa.jpg"),
    external: false,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function mapNavItems(items: any[] | null | undefined): NavItem[] {
  if (!Array.isArray(items)) return [];
  return items.map((item) => ({
    label: String(item.label || ""),
    href: sanitizeInternalHref(item.href, "/"),
    children: Array.isArray(item.children) && item.children.length > 0
      ? item.children.map((sub: { label?: string; href?: string; description?: string }) => ({
          label: String(sub.label || ""),
          href: sanitizeInternalHref(sub.href, "/"),
          description: String(sub.description || ""),
        }))
      : undefined,
  }));
}
