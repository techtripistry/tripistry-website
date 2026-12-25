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
  fileTitles?: Record<string, string>;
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
  fileTitles?: Record<string, string>;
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
  fileTitles?: Record<string, string>;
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

export interface GuestBreakdown {
  adults: number;
  children: number;
  infants: number;
}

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
  guestBreakdown?: GuestBreakdown;
  metaLabel?: string;
  ownerType?: "internal" | "external";
  category?: string;
  commissionPercent?: number;
  commissionAmount?: number;
  hostPayoutAmount?: number;
  affiliateLinkId?: string;
  attributionClickId?: string;
  earnerUserId?: string;
  earnerReferralCode?: string;
  hostReferralCode?: string;
  attributionSource?: "earner_affiliate_link" | "host_property_referral" | "direct";
  attributionChannel?: string;
  attributionClickedAt?: string;
}

export interface BookingPaymentTransaction {
  id: string;
  provider: string;
  mode: string;
  providerOrderId?: string;
  providerPaymentId?: string;
  amountPaise: number;
  currency: string;
  status: string;
  errorMessage?: string;
  updatedAt: string;
}

export interface BookingRefundInfo {
  id: string;
  providerRefundId?: string;
  amountPaise: number;
  reason?: string;
  status: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  referenceCode: string;
  createdAt: string;
  status: "Pending Payment" | "Confirmed" | "Upcoming" | "Checked In" | "Completed" | "Cancelled";
  paymentStatus?: "pending" | "paid" | "failed" | "refunded" | "partially_refunded";
  paymentProvider?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: CartItem[];
  subtotal: number;
  serviceFee: number;
  taxAmount?: number;
  discountAmount?: number;
  total: number;
  totalCommission?: number;
  totalHostPayout?: number;
  totalEarnerCommission?: number;
  totalHostReferralReward?: number;
  notes?: string;
  cancellationReason?: string;
  cancellationNotes?: string;
  cancelledBy?: string;
  cancelledAt?: string;
  refundEligibleAmount?: number;
  paymentTransaction?: BookingPaymentTransaction | null;
  refunds?: BookingRefundInfo[];
  reviewedSlugs?: string[];
}

export interface ListingReview {
  id: string;
  bookingId: string;
  listingSlug: string;
  listingKind: "stay" | "experience" | "rental" | "store";
  customerName: string;
  rating: number;
  title?: string;
  comment: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
}

export interface UserNotification {
  id: string;
  eventKey: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface AppUser {
  name: string;
  email: string;
  phone: string;
  city: string;
  role?: "CUSTOMER" | "HOST" | "EARNER" | "ADMIN";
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
