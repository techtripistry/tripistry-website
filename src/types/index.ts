export type GoaRegion =
  | "North Goa"
  | "South Goa"
  | "Anjuna & Vagator"
  | "Assagao & Siolim"
  | "Candolim & Calangute"
  | "Panjim & Old Goa"
  | "Palolem & Agonda"
  | "Western Ghats";

export type StayCategory =
  | "Luxury Villa"
  | "Heritage Portuguese Home"
  | "Boutique Hotel"
  | "Beachfront Cottage"
  | "Private Pool Estate";

export type ExperienceCategory =
  | "Beaches & Water Sports"
  | "Adventure & Treks"
  | "Dining & Nightlife"
  | "Sightseeing & Tours"
  | "Culture & Hidden Gems";

export type RentalCategory =
  | "Bike & Scooter"
  | "Self-Drive Car"
  | "Chauffeur Cab & Transfer"
  | "Private Yacht Charter";

export type StoreCategory =
  | "Artisanal & Souvenirs"
  | "Wellness & Organics"
  | "Gourmet & Spices"
  | "Resort Fashion & Decor";

export type BlogCategory = "Activities" | "Itinerary" | "Yacht" | "Stays";

export interface Stay {
  id: string;
  slug: string;
  title: string;
  location: string;
  region: GoaRegion;
  category: StayCategory;
  pricePerNight: number;
  maxGuests: number;
  bedrooms: number;
  bathrooms: number;
  rating: number;
  reviewCount: number;
  image: string;
  gallery: string[];
  featured: boolean;
  instantBook: boolean;
  hostId: string;
  highlights: string[];
  amenities: string[];
  description: string;
  cancellationPolicy: string;
  lat: number;
  lng: number;
}

export interface Experience {
  id: string;
  slug: string;
  title: string;
  location: string;
  region: GoaRegion;
  category: ExperienceCategory;
  pricePerPerson: number;
  duration: string;
  groupSize: string;
  rating: number;
  reviewCount: number;
  image: string;
  gallery: string[];
  featured: boolean;
  badge?: string;
  hostId: string;
  timeSlots: string[];
  inclusions: string[];
  highlights: string[];
  description: string;
  itinerary?: Array<{
    day: string;
    title: string;
    summary: string;
  }>;
  lat: number;
  lng: number;
}

export interface Rental {
  id: string;
  slug: string;
  title: string;
  location: string;
  region: GoaRegion;
  category: RentalCategory;
  price: number;
  priceUnit: "day" | "hour" | "trip";
  capacity: string;
  transmission?: string;
  fuelIncluded?: boolean;
  driverOption: boolean;
  rating: number;
  reviewCount: number;
  image: string;
  gallery: string[];
  featured: boolean;
  badge?: string;
  specs: string[];
  inclusions: string[];
  description: string;
}

export interface StoreProduct {
  id: string;
  slug: string;
  title: string;
  origin: string;
  category: StoreCategory;
  price: number;
  compareAtPrice?: number;
  rating: number;
  reviewCount: number;
  image: string;
  badge?: string;
  inStock: boolean;
  weightOrSize: string;
  details: string[];
  description: string;
}

export interface Host {
  id: string;
  slug: string;
  name: string;
  role: string;
  location: string;
  memberSince: string;
  languages: string[];
  responseTime: string;
  rating: number;
  reviewCount: number;
  verified: boolean;
  avatar: string;
  coverImage: string;
  bio: string;
  specialties: string[];
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  category: BlogCategory;
  publishedAt: string;
  readTime: string;
  author: string;
  image: string;
  tags: string[];
  sections: Array<{
    heading: string;
    body: string;
  }>;
}

export type CartItemKind = "stay" | "experience" | "rental" | "store";

export interface CartItem {
  id: string;
  kind: CartItemKind;
  itemId: string;
  slug: string;
  title: string;
  subtitle: string;
  image: string;
  unitPrice: number;
  quantity: number;
  checkIn?: string;
  checkOut?: string;
  date?: string;
  timeSlot?: string;
  guests?: number;
  metaLabel?: string;
}

export interface DemoBooking {
  id: string;
  referenceCode: string;
  createdAt: string;
  status: "Confirmed" | "Upcoming" | "Completed";
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: CartItem[];
  subtotal: number;
  serviceFee: number;
  total: number;
  notes?: string;
}

export interface DemoUser {
  name: string;
  email: string;
  phone: string;
  city: string;
  signedIn: boolean;
}

export interface HostApplication {
  id: string;
  submittedAt: string;
  fullName: string;
  email: string;
  phone: string;
  profileImage?: string;
  acceptedPolicies?: boolean;
  offeringCategories: string[];
  location: string;
  lat?: number;
  lng?: number;
  listingTitle: string;
  description: string;
}
