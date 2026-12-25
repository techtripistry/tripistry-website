export interface NavSubItem {
  label: string;
  href: string;
  description: string;
}

export interface NavItem {
  label: string;
  href: string;
  children?: NavSubItem[];
}

export const HEADER_NAV: NavItem[] = [
  {
    label: "Stays",
    href: "/stays/",
    children: [
      {
        label: "Luxury Pool Villas",
        href: "/stays/?category=Luxury+Villa",
        description: "Private-pool estates in Assagao, Anjuna & Vagator",
      },
      {
        label: "Portuguese Heritage Homes",
        href: "/stays/?category=Heritage+Portuguese+Home",
        description: "Restored Indo-Portuguese manses with lush courtyards",
      },
      {
        label: "Boutique Hotels & Cottages",
        href: "/stays/?category=Boutique+Hotel",
        description: "Design stays near Candolim, Morjim & Palolem",
      },
      {
        label: "South Goa Beachfront",
        href: "/stays/?region=Palolem+%26+Agonda",
        description: "Quiet cove retreats along Agonda & Palolem",
      },
    ],
  },
  {
    label: "Services & Experiences",
    href: "/experiences/",
    children: [
      {
        label: "Beaches & Water Sports",
        href: "/experiences/?category=Beaches+%26+Water+Sports",
        description: "Grand Island scuba, kayaking & parasailing",
      },
      {
        label: "Restaurants & Nightlife",
        href: "/experiences/?category=Dining+%26+Nightlife",
        description: "Cliffside sundowners, club passes & coastal dining",
      },
      {
        label: "Sightseeing & Packages",
        href: "/experiences/?category=Sightseeing+%26+Tours",
        description: "North/South Goa trails & 3N/4D curated escapes",
      },
      {
        label: "Adventure & Treks",
        href: "/experiences/?category=Adventure+%26+Treks",
        description: "Dudhsagar jeep safaris, bungee & ATV trails",
      },
      {
        label: "Culture & Hidden Gems",
        href: "/experiences/?category=Culture+%26+Hidden+Gems",
        description: "Fontainhas walks, Divar Island & spice farms",
      },
    ],
  },
  {
    label: "Vehicles & Cabs",
    href: "/rentals/",
    children: [
      {
        label: "Private Yacht Charters",
        href: "/rentals/?category=Private+Yacht+Charter",
        description: "Sunset cruises on Mandovi & Chapora with drone shoots",
      },
      {
        label: "Bikes & Scooters",
        href: "/rentals/?category=Bike+%26+Scooter",
        description: "Royal Enfields & Activa 6G delivered to your villa",
      },
      {
        label: "Self-Drive Cars",
        href: "/rentals/?category=Self-Drive+Car",
        description: "Thar 4x4, Jimny & coastal SUVs with unlimited km options",
      },
      {
        label: "Airport & Sightseeing Cabs",
        href: "/rentals/?category=Chauffeur+Cab+%26+Transfer",
        description: "24/7 Mopa (GOX) & Dabolim (GOI) chauffeur pickups",
      },
    ],
  },
  {
    label: "Tripistry Store",
    href: "/store/",
  },
  {
    label: "Blog",
    href: "/blog/",
  },
  {
    label: "Earners Club",
    href: "/become-an-earner/",
  },
];

export interface ExploreGoaExperienceItem {
  title: string;
  description: string;
  href: string;
  image: string;
  external?: boolean;
}

export const EXPLORE_GOA_EXPERIENCES: ExploreGoaExperienceItem[] = [
  {
    title: "Casino Booking",
    description: "Experience elite gaming and entertainment.",
    href: "/experiences?category=Dining+%26+Nightlife",
    image: "/images/dining-goa.jpg",
    external: false,
  },
  {
    title: "Dinner Cruise",
    description: "Enjoy scenic river cruises with dining and music.",
    href: "/rentals?category=Private+Yacht+Charter",
    image: "/images/yacht-sunset-goa.jpg",
    external: false,
  },
  {
    title: "Private Yacht",
    description: "Experience luxury yacht charters with drone shoots.",
    href: "/rentals/sea-breeze-48ft-private-luxury-yacht-mandovi",
    image: "/images/yacht-goa.jpg",
    external: false,
  },
  {
    title: "Spa",
    description: "Relax with premium wellness and rejuvenation experiences.",
    href: "/stays?category=Boutique+Hotel",
    image: "/images/villa-assagao.jpg",
    external: false,
  },
  {
    title: "ATV Ride",
    description: "Explore thrilling off-road trails and adventures.",
    href: "/experiences/bicholim-bungee-jumping-atv-adrenaline-pass",
    image: "/images/dudhsagar-goa.jpg",
    external: false,
  },
  {
    title: "Dolphin Trip",
    description: "Enjoy exciting dolphin-watching and wildlife sightseeing tours.",
    href: "/experiences?category=Beaches+%26+Water+Sports",
    image: "/images/watersports-goa.jpg",
    external: false,
  },
  {
    title: "Dudhsagar Trip",
    description:
      "Discover the majestic Dudhsagar Waterfall with exciting adventure trips.",
    href: "/experiences/dudhsagar-waterfall-jeep-safari-spice-plantation",
    image: "/images/dudhsagar-goa.jpg",
    external: false,
  },
  {
    title: "Water Sports",
    description:
      "Experience scuba diving and exciting water sports combo packages.",
    href: "/experiences/grand-island-scuba-water-sports-combo",
    image: "/images/watersports-goa.jpg",
    external: false,
  },
  {
    title: "Kayaking",
    description: "Enjoy peaceful backwater kayaking and paddling experiences.",
    href: "/experiences/chapora-backwaters-sunrise-mangrove-kayaking",
    image: "/images/watersports-goa.jpg",
    external: false,
  },
  {
    title: "Bungee Jumping",
    description: "Experience thrilling adrenaline-pumping jumps in Goa.",
    href: "/experiences/bicholim-bungee-jumping-atv-adrenaline-pass",
    image: "/images/dudhsagar-goa.jpg",
    external: false,
  },
  {
    title: "Horse Riding",
    description: "Explore scenic beaches and nature trails on horseback.",
    href: "/experiences?category=Adventure+%26+Treks",
    image: "/images/hero-goa.jpg",
    external: false,
  },
  {
    title: "Decoration",
    description:
      "Make your celebrations special with customized event decorations and setups.",
    href: "/experiences?category=Culture+%26+Hidden+Gems",
    image: "/images/beach-dining-goa.jpg",
    external: false,
  },
  {
    title: "Club Party",
    description: "Enjoy VIP nightlife experiences and exclusive club access.",
    href: "/experiences/anjuna-vip-club-nightlife-crawl-pass",
    image: "/images/dining-goa.jpg",
    external: false,
  },
  {
    title: "Villa Booking",
    description: "Discover luxury private villas and premium stays in Goa.",
    href: "/stays?group=villas",
    image: "/images/luxury-villa-goa.jpg",
    external: false,
  },
  {
    title: "Car Rental",
    description: "Choose reliable self-drive cars and cab services.",
    href: "/rentals?category=Self-Drive+Car",
    image: "/images/hero-goa.jpg",
    external: false,
  },
  {
    title: "Bike Rental",
    description: "Rent two-wheelers and explore Goa at your own pace.",
    href: "/rentals?category=Bike+%26+Scooter",
    image: "/images/fontainhas-goa.jpg",
    external: false,
  },
  {
    title: "Photoshoot",
    description: "Capture your best Goa memories with professional photoshoots.",
    href: "/experiences?category=Sightseeing+%26+Tours",
    image: "/images/beach-dining-goa.jpg",
    external: false,
  },
  {
    title: "SIC Sightseeing",
    description: "Explore Goa through guided group sightseeing tours.",
    href: "/experiences?category=Sightseeing+%26+Tours",
    image: "/images/fontainhas-goa.jpg",
    external: false,
  },
];

export const EXPERIENCE_CATEGORIES = [
  {
    title: "Luxury Villas & Stays",
    subtitle: "Assagao, Anjuna & Palolem",
    href: "/stays",
    image: "/images/luxury-villa-goa.jpg",
    countLabel: "18+ Handpicked Stays",
  },
  {
    title: "Water Sports & Islands",
    subtitle: "Grand Island & Backwaters",
    href: "/experiences?category=Beaches+%26+Water+Sports",
    image: "/images/watersports-goa.jpg",
    countLabel: "Scuba, Kayak & Parasail",
  },
  {
    title: "Dining & Nightlife",
    subtitle: "Vagator Cliffs & Beach Clubs",
    href: "/experiences?category=Dining+%26+Nightlife",
    image: "/images/dining-goa.jpg",
    countLabel: "VIP Tables & Sundowners",
  },
  {
    title: "Private Yachts",
    subtitle: "Mandovi & Chapora Cruises",
    href: "/rentals?category=Private+Yacht+Charter",
    image: "/images/yacht-goa.jpg",
    countLabel: "Sunset & Drone Packages",
  },
  {
    title: "Sightseeing & Treks",
    subtitle: "Dudhsagar & North-South Tours",
    href: "/experiences?category=Adventure+%26+Treks",
    image: "/images/dudhsagar-goa.jpg",
    countLabel: "Guided Day Escapes",
  },
  {
    title: "Culture & Hidden Gems",
    subtitle: "Fontainhas & Divar Island",
    href: "/experiences?category=Culture+%26+Hidden+Gems",
    image: "/images/fontainhas-goa.jpg",
    countLabel: "Local Walks & Estates",
  },
];

export const CURATED_COLLECTIONS = [
  {
    title: "Services & Experiences",
    description:
      "Scuba diving at Grand Island, Dudhsagar jeep safaris, cliffside sundowners, and Fontainhas heritage trails.",
    cta: "Explore Experiences",
    href: "/experiences",
    image: "/images/watersports-goa.jpg",
    tag: "Curated Goa",
  },
  {
    title: "Tripistry Store",
    description:
      "Small-batch Goan cashew hampers, hand-painted Azulejos ceramics, botanical wellness oils, and coastal resort wear.",
    cta: "Browse Store",
    href: "/store",
    image: "/images/fontainhas-goa.jpg",
    tag: "Local Craft",
  },
  {
    title: "Vehicles & Cabs",
    description:
      "Private luxury yachts, self-drive Thars, Royal Enfields, and reliable Mopa & Dabolim airport transfers.",
    cta: "View Fleet & Yachts",
    href: "/rentals",
    image: "/images/yacht-goa.jpg",
    tag: "Move Freely",
  },
];

export const CONTACT_INFO = {
  company: "Tripistry Private Limited",
  tagline: "Handpicked houses, apartments and rooms for short-term rent.",
  address: "Office No. 4, Roque’s Corner, 1806/1, Anjuna, Goa – 403509, India",
  phone: "+91 92724-90578",
  email: "info@tripistry.in",
  supportEmail: "help@tripistry.in",
  hours: "Daily · 8:00 AM – 10:00 PM IST",
};

export const FOOTER_LINKS = {
  explore: [
    { label: "Luxury Villas & Stays", href: "/stays" },
    { label: "Services & Experiences", href: "/experiences" },
    { label: "Vehicles, Cabs & Yachts", href: "/rentals" },
    { label: "Tripistry Store", href: "/store" },
    { label: "Meet Our Hosts", href: "/hosts" },
    { label: "Become a Host (Earners Club)", href: "/become-a-host" },
  ],
  blog: [
    { label: "All Goa Stories", href: "/blog/" },
    { label: "Activities", href: "/blog/?category=Activities" },
    { label: "Itinerary", href: "/blog/?category=Itinerary" },
    { label: "Yacht", href: "/blog/?category=Yacht" },
    { label: "Stays", href: "/blog/?category=Stays" },
  ],
  company: [
    { label: "About Us", href: "/about/" },
    { label: "Contact Us", href: "/contact/" },
    { label: "Privacy Policy", href: "/privacy-policy/" },
    { label: "Terms & Conditions", href: "/terms/" },
    { label: "Refund & Returns Policy", href: "/refund-policy/" },
    { label: "Disclaimer", href: "/disclaimer/" },
    { label: "Delete Account", href: "/account/?tab=settings" },
  ],
};
