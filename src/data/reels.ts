export interface GoaReel {
  id: string;
  title: string;
  location: string;
  category: string;
  duration: string;
  views: string;
  likes: number;
  caption: string;
  image: string;
  videoUrl?: string;
  ctaLabel: string;
  ctaHref: string;
}

export const GOA_REELS: GoaReel[] = [
  {
    id: "reel-1",
    title: "Golden Hour on a 48ft Mandovi Yacht",
    location: "Britona → Aguada Bay",
    category: "Private Yacht",
    duration: "0:28",
    views: "18.4K",
    likes: 1240,
    caption:
      "Cruising past Reis Magos Fort into golden hour with aerial drone shots and sunset deck vibes.",
    image: "/images/yacht-sunset-goa.jpg",
    ctaLabel: "Book Yacht Charter",
    ctaHref: "/rentals/sea-breeze-48ft-private-luxury-yacht-mandovi/",
  },
  {
    id: "reel-2",
    title: "Inside Casa Solis Infinity Pool Villa",
    location: "Assagao, North Goa",
    category: "Luxury Villa",
    duration: "0:34",
    views: "24.1K",
    likes: 1890,
    caption:
      "Whitewashed Portuguese arches, 40ft saltwater pool, and quiet banyan lanes 10 mins from Vagator.",
    image: "/images/luxury-villa-goa.jpg",
    ctaLabel: "Explore Villa",
    ctaHref: "/stays/casa-solis-private-pool-villa-assagao/",
  },
  {
    id: "reel-3",
    title: "Scuba & Reef Dives at Grand Island",
    location: "Sinquerim → Ilha Grande",
    category: "Water Sports",
    duration: "0:24",
    views: "31.2K",
    likes: 2310,
    caption:
      "Crystal-clear turquoise coral shelves, dolphin spotting on the ride out, and 5 Arabian Sea sports.",
    image: "/images/watersports-goa.jpg",
    ctaLabel: "Book Scuba Combo",
    ctaHref: "/experiences/grand-island-scuba-water-sports-combo/",
  },
  {
    id: "reel-4",
    title: "4x4 Jeep Crossing to Dudhsagar Falls",
    location: "Mollem Wildlife Sanctuary",
    category: "Adventure",
    duration: "0:31",
    views: "21.7K",
    likes: 1560,
    caption:
      "Splash through jungle streams into the Western Ghats for a swim beneath Goa's 310m waterfall.",
    image: "/images/dudhsagar-goa.jpg",
    ctaLabel: "Reserve Jeep Safari",
    ctaHref: "/experiences/dudhsagar-waterfall-jeep-safari-spice-plantation/",
  },
  {
    id: "reel-5",
    title: "Cliffside Sundowners at Small Vagator",
    location: "Vagator Cliffs, Goa",
    category: "Dining & Nightlife",
    duration: "0:22",
    views: "15.9K",
    likes: 1120,
    caption:
      "Front-row ocean deck seating, charred coastal seafood, and live sunset sets over Chapora.",
    image: "/images/dining-goa.jpg",
    ctaLabel: "Reserve Tasting Table",
    ctaHref: "/experiences/vagator-cliffside-sundowner-coastal-dining/",
  },
  {
    id: "reel-6",
    title: "Morning Bakery Walk in Fontainhas",
    location: "Panjim Latin Quarter",
    category: "Hidden Gems",
    duration: "0:26",
    views: "12.8K",
    likes: 980,
    caption:
      "Pastel 19th-century lanes, Azulejos tile studios, and fresh wood-fired poee & bebinca.",
    image: "/images/fontainhas-goa.jpg",
    ctaLabel: "Join Heritage Walk",
    ctaHref: "/experiences/fontainhas-latin-quarter-heritage-food-walk/",
  },
];
