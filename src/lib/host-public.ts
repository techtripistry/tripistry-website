import { ensureHostSchema } from "@/lib/host-db";
import type { GoaReel } from "@/data/reels";
import type {
  Experience,
  ExperienceCategory,
  GoaRegion,
  Host,
  Rental,
  RentalCategory,
  Stay,
  StayCategory,
} from "@/types";

interface ApprovedListingRow {
  id: string;
  listing_type: "stay" | "experience" | "rental";
  category: string;
  title: string;
  slug: string;
  location: string;
  region: string;
  price: number;
  price_unit: string;
  max_guests: number;
  duration: string | null;
  description: string;
  highlights: string[];
  inclusions: string[];
  images: string[];
  videos?: string[];
  file_titles?: Record<string, string>;
  lat: number;
  lng: number;
  host_profile_id: string | null;
}

function mergeImagesAndVideos(images?: string[], videos?: string[]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];
  for (const url of [...(Array.isArray(images) ? images : []), ...(Array.isArray(videos) ? videos : [])]) {
    const clean = (url || "").trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    merged.push(clean);
  }
  return merged;
}

const VALID_STAY_CATEGORIES: StayCategory[] = [
  "Luxury Villa",
  "Private Pool Estate",
  "Heritage Portuguese Home",
  "Beachfront Cottage",
  "Boutique Hotel",
];

const VALID_EXP_CATEGORIES: ExperienceCategory[] = [
  "Beaches & Water Sports",
  "Adventure & Treks",
  "Dining & Nightlife",
  "Sightseeing & Tours",
  "Culture & Hidden Gems",
];

const VALID_RENTAL_CATEGORIES: RentalCategory[] = [
  "Private Yacht Charter",
  "Bike & Scooter",
  "Self-Drive Car",
  "Chauffeur Cab & Transfer",
];

function mapStayRow(r: ApprovedListingRow): Stay {
  const images =
    Array.isArray(r.images) && r.images.length > 0
      ? r.images
      : ["/images/luxury-villa-goa.jpg"];
  const gallery = mergeImagesAndVideos(images, r.videos);
  const category = VALID_STAY_CATEGORIES.includes(r.category as StayCategory)
    ? (r.category as StayCategory)
    : "Luxury Villa";
  const bedrooms = Math.max(1, Math.ceil((r.max_guests || 4) / 2));

  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    location: r.location,
    region: (r.region || "North Goa") as GoaRegion,
    category,
    pricePerNight: r.price,
    rating: 0,
    reviewCount: 0,
    bedrooms,
    bathrooms: bedrooms,
    maxGuests: r.max_guests || 4,
    image: images[0],
    gallery,
    fileTitles: r.file_titles || {},
    featured: true,
    instantBook: true,
    hostId: r.host_profile_id || "tripistry-internal",
    amenities:
      Array.isArray(r.inclusions) && r.inclusions.length > 0
        ? r.inclusions
        : ["Verified Host Property", "Goa Concierge Support"],
    highlights:
      Array.isArray(r.highlights) && r.highlights.length > 0
        ? r.highlights
        : ["Curated Goa stay", "Direct host coordination"],
    description: r.description,
    cancellationPolicy:
      "Free cancellation up to 7 days before check-in.",
    lat: r.lat ?? 15.5819,
    lng: r.lng ?? 73.7449,
  };
}

function mapExperienceRow(r: ApprovedListingRow): Experience {
  const images =
    Array.isArray(r.images) && r.images.length > 0
      ? r.images
      : ["/images/watersports-goa.jpg"];
  const gallery = mergeImagesAndVideos(images, r.videos);
  const category = VALID_EXP_CATEGORIES.includes(
    r.category as ExperienceCategory
  )
    ? (r.category as ExperienceCategory)
    : "Beaches & Water Sports";

  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    location: r.location,
    region: (r.region || "North Goa") as GoaRegion,
    category,
    pricePerPerson: r.price,
    duration: r.duration || "3 hours",
    groupSize: `Up to ${r.max_guests || 8} guests`,
    rating: 0,
    reviewCount: 0,
    image: images[0],
    gallery,
    fileTitles: r.file_titles || {},
    featured: true,
    badge: "Verified Host",
    hostId: r.host_profile_id || "tripistry-internal",
    timeSlots: ["09:00 AM", "03:30 PM"],
    inclusions:
      Array.isArray(r.inclusions) && r.inclusions.length > 0
        ? r.inclusions
        : ["Local guide & safety briefing"],
    highlights:
      Array.isArray(r.highlights) && r.highlights.length > 0
        ? r.highlights
        : ["Curated local Goa experience"],
    description: r.description,
    lat: r.lat ?? 15.5819,
    lng: r.lng ?? 73.7449,
  };
}

function mapRentalRow(r: ApprovedListingRow): Rental {
  const images =
    Array.isArray(r.images) && r.images.length > 0
      ? r.images
      : ["/images/yacht-goa.jpg"];
  const gallery = mergeImagesAndVideos(images, r.videos);
  const category = VALID_RENTAL_CATEGORIES.includes(
    r.category as RentalCategory
  )
    ? (r.category as RentalCategory)
    : "Private Yacht Charter";
  const priceUnit =
    r.price_unit === "hour" || r.price_unit === "trip" ? r.price_unit : "day";

  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    location: r.location,
    region: (r.region || "North Goa") as GoaRegion,
    category,
    price: r.price,
    priceUnit,
    capacity: `Up to ${r.max_guests || 6} guests`,
    driverOption: category === "Private Yacht Charter" || category === "Chauffeur Cab & Transfer",
    rating: 0,
    reviewCount: 0,
    image: images[0],
    gallery,
    fileTitles: r.file_titles || {},
    featured: true,
    badge: "Verified Host",
    specs:
      Array.isArray(r.highlights) && r.highlights.length > 0
        ? r.highlights
        : ["Verified Goa fleet"],
    inclusions:
      Array.isArray(r.inclusions) && r.inclusions.length > 0
        ? r.inclusions
        : ["Verified host support"],
    description: r.description,
  };
}

export async function getApprovedHostStays(): Promise<Stay[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const pool = await ensureHostSchema();
    const res = await pool.query<ApprovedListingRow>(
      `SELECT * FROM host_listings
       WHERE listing_type = 'stay' AND status = 'approved'
       ORDER BY created_at DESC`
    );
    return res.rows.map(mapStayRow);
  } catch {
    return [];
  }
}

export async function getApprovedHostVideoReels(): Promise<GoaReel[]> {
  if (!process.env.DATABASE_URL && !process.env.DATABASE_URL) return [];
  try {
    const pool = await ensureHostSchema();
    const res = await pool.query<ApprovedListingRow>(
      `SELECT id, listing_type, category, title, slug, location, description, videos
       FROM host_listings
       WHERE status = 'approved'
         AND jsonb_array_length(COALESCE(videos, '[]'::jsonb)) > 0
       ORDER BY created_at DESC
       LIMIT 30`
    );

    const reels: GoaReel[] = [];
    for (const row of res.rows) {
      const vids = Array.isArray(row.videos) ? row.videos : [];
      vids.forEach((videoUrl, idx) => {
        const clean = (videoUrl || "").trim();
        if (!clean) return;
        const hrefPrefix =
          row.listing_type === "stay"
            ? "stays"
            : row.listing_type === "experience"
            ? "experiences"
            : "rentals";
        reels.push({
          id: `host-reel-${row.id}-${idx}`,
          title: row.title,
          location: row.location || "Goa",
          category: row.category || "Goa Reel",
          duration: "Video",
          views: "New",
          likes: 0,
          image: "",
          videoUrl: clean,
          caption: row.description?.slice(0, 140) || row.title,
          ctaLabel: "View Listing",
          ctaHref: `/${hrefPrefix}/${row.slug}`,
        });
      });
    }
    return reels;
  } catch {
    return [];
  }
}

export async function getApprovedHostStayBySlug(
  slug: string
): Promise<Stay | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const pool = await ensureHostSchema();
    const res = await pool.query<ApprovedListingRow>(
      `SELECT * FROM host_listings
       WHERE slug = $1 AND listing_type = 'stay' AND status = 'approved'
       LIMIT 1`,
      [slug]
    );
    return res.rows[0] ? mapStayRow(res.rows[0]) : null;
  } catch {
    return null;
  }
}

export async function getApprovedHostExperiences(): Promise<Experience[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const pool = await ensureHostSchema();
    const res = await pool.query<ApprovedListingRow>(
      `SELECT * FROM host_listings
       WHERE listing_type = 'experience' AND status = 'approved'
       ORDER BY created_at DESC`
    );
    return res.rows.map(mapExperienceRow);
  } catch {
    return [];
  }
}

export async function getApprovedHostExperienceBySlug(
  slug: string
): Promise<Experience | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const pool = await ensureHostSchema();
    const res = await pool.query<ApprovedListingRow>(
      `SELECT * FROM host_listings
       WHERE slug = $1 AND listing_type = 'experience' AND status = 'approved'
       LIMIT 1`,
      [slug]
    );
    return res.rows[0] ? mapExperienceRow(res.rows[0]) : null;
  } catch {
    return null;
  }
}

export async function getApprovedHostRentals(): Promise<Rental[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const pool = await ensureHostSchema();
    const res = await pool.query<ApprovedListingRow>(
      `SELECT * FROM host_listings
       WHERE listing_type = 'rental' AND status = 'approved'
       ORDER BY created_at DESC`
    );
    return res.rows.map(mapRentalRow);
  } catch {
    return [];
  }
}

export async function getApprovedHostRentalBySlug(
  slug: string
): Promise<Rental | null> {
  if (!process.env.DATABASE_URL) return null;
  try {
    const pool = await ensureHostSchema();
    const res = await pool.query<ApprovedListingRow>(
      `SELECT * FROM host_listings
       WHERE slug = $1 AND listing_type = 'rental' AND status = 'approved'
       LIMIT 1`,
      [slug]
    );
    return res.rows[0] ? mapRentalRow(res.rows[0]) : null;
  } catch {
    return null;
  }
}

interface ApprovedHostProfileRow {
  id: string;
  full_name: string;
  profile_image: string | null;
  offering_categories: string[];
  location: string;
  description: string;
  created_at: Date;
}

function mapHostProfileRow(r: ApprovedHostProfileRow): Host {
  const categories = Array.isArray(r.offering_categories)
    ? r.offering_categories
    : [];
  const year = new Date(r.created_at).getFullYear() || 2026;
  return {
    id: r.id,
    slug: r.id,
    name: r.full_name,
    role: categories[0] || "Verified Goa Host",
    location: r.location || "Goa",
    memberSince: String(year),
    languages: ["English", "Hindi", "Konkani"],
    responseTime: "Within 1 hour",
    rating: 0,
    reviewCount: 0,
    verified: true,
    avatar: r.profile_image || "/images/logo.png",
    coverImage: "/images/villa-assagao.jpg",
    bio: r.description,
    specialties: categories.length > 0 ? categories : ["Curated Goa Hospitality"],
  };
}

export async function getApprovedHostProfiles(): Promise<Host[]> {
  if (!process.env.DATABASE_URL) return [];
  try {
    const pool = await ensureHostSchema();
    const res = await pool.query<ApprovedHostProfileRow>(
      `SELECT id, full_name, profile_image, offering_categories, location, description, created_at
       FROM host_profiles
       WHERE status = 'approved'
       ORDER BY created_at DESC`
    );
    return res.rows.map(mapHostProfileRow);
  } catch {
    return [];
  }
}

export async function getApprovedHostProfileByIdOrSlug(
  idOrSlug: string
): Promise<Host | null> {
  if (!process.env.DATABASE_URL || !idOrSlug) return null;
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(idOrSlug)) return null;
  try {
    const pool = await ensureHostSchema();
    const res = await pool.query<ApprovedHostProfileRow>(
      `SELECT id, full_name, profile_image, offering_categories, location, description, created_at
       FROM host_profiles
       WHERE id = $1 AND status = 'approved'
       LIMIT 1`,
      [idOrSlug]
    );
    return res.rows[0] ? mapHostProfileRow(res.rows[0]) : null;
  } catch {
    return null;
  }
}
