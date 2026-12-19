import type { Host } from "@/types";

export const HOSTS: Host[] = [
  {
    id: "host-1",
    slug: "rohan-deshmukh",
    name: "Rohan Deshmukh",
    role: "Luxury Villa Curator",
    location: "Assagao & Anjuna, North Goa",
    memberSince: "2021",
    languages: ["English", "Hindi", "Konkani"],
    responseTime: "Within 15 mins",
    rating: 4.95,
    reviewCount: 148,
    verified: true,
    avatar: "/images/luxury-villa-goa.jpg",
    coverImage: "/images/hero-goa.jpg",
    bio: "Architectural restorer and villa host managing five private-pool Indo-Portuguese estates across Assagao and Vagator, with dedicated estate managers and in-villa private chefs.",
    specialties: ["Private Pool Villas", "In-Villa Dining", "Concierge Transfers"],
  },
  {
    id: "host-2",
    slug: "captain-mervyn-silva",
    name: "Capt. Mervyn Silva",
    role: "Marine & Yacht Specialist",
    location: "Britona & Panjim Jetty, Goa",
    memberSince: "2020",
    languages: ["English", "Konkani", "Portuguese"],
    responseTime: "Within 20 mins",
    rating: 4.92,
    reviewCount: 112,
    verified: true,
    avatar: "/images/yacht-goa.jpg",
    coverImage: "/images/watersports-goa.jpg",
    bio: "Licensed coastal skipper with 14 years on the Mandovi and Chapora rivers. Hosts private sunset yacht charters, Grand Island dive excursions, and aerial drone shoots.",
    specialties: ["Private Yachts", "Grand Island Scuba", "Sunset Cruises"],
  },
  {
    id: "host-3",
    slug: "nisha-fernandes",
    name: "Nisha Fernandes",
    role: "Heritage & Culinary Storyteller",
    location: "Fontainhas & Divar Island, Goa",
    memberSince: "2022",
    languages: ["English", "Konkani", "Marathi"],
    responseTime: "Within 30 mins",
    rating: 4.97,
    reviewCount: 94,
    verified: true,
    avatar: "/images/fontainhas-goa.jpg",
    coverImage: "/images/dining-goa.jpg",
    bio: "Born and raised in Fontainhas, Panjim. Curates intimate heritage walks, family-run tavern tastings, e-bike trails on Divar Island, and spice plantation lunches.",
    specialties: ["Fontainhas Heritage", "Saraswat & Goan Cuisine", "Hidden Gems"],
  },
  {
    id: "host-4",
    slug: "kabir-naik",
    name: "Kabir Naik",
    role: "Adventure & Mobility Partner",
    location: "Vagator & Bicholim, Goa",
    memberSince: "2021",
    languages: ["English", "Hindi", "Konkani"],
    responseTime: "Within 10 mins",
    rating: 4.89,
    reviewCount: 205,
    verified: true,
    avatar: "/images/dudhsagar-goa.jpg",
    coverImage: "/images/dudhsagar-goa.jpg",
    bio: "Operates Tripistry's verified adventure and self-drive fleet across North Goa—from Dudhsagar forest jeep permits and bungee jumps to doorstep Royal Enfield deliveries.",
    specialties: ["Dudhsagar Safaris", "Self-Drive 4x4 & Bikes", "Adventure Sports"],
  },
];

export function getHostById(id: string): Host | undefined {
  return HOSTS.find((host) => host.id === id);
}

export function getHostBySlug(slug: string): Host | undefined {
  return HOSTS.find((host) => host.slug === slug);
}
