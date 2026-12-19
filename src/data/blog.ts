import type { BlogPost } from "@/types";

export const BLOG_POSTS: BlogPost[] = [
  {
    id: "blog-1",
    slug: "unforgettable-goa-4-day-north-and-south-escape",
    title: "Unforgettable Goa: A 4-Day North & South Coastal Escape",
    excerpt:
      "How to pair North Goa's cliffside forts and Assagao cafes with South Goa's quiet heritage churches and crescent beaches—without rushing.",
    category: "Itinerary",
    publishedAt: "2026-12-04",
    readTime: "6 min read",
    author: "Nisha Fernandes",
    image: "/images/hero-goa.jpg",
    tags: ["North Goa", "South Goa", "4-Day Itinerary"],
    sections: [
      {
        heading: "Day 1–2: Assagao Cafes, Chapora Cliffs & Anjuna Sunsets",
        body: "Start slow in Assagao under banyan canopies before riding out to Chapora Fort and Small Vagator for golden hour. Dedicate your second morning to Grand Island reef scuba diving or calm mangrove kayaking before an evening tasting table overlooking the sea.",
      },
      {
        heading: "Day 3: Fontainhas Latin Quarter & Mandovi Golden Hour",
        body: "Cross the Mandovi into Panjim early to walk Fontainhas' pastel heritage lanes while bakeries pull fresh poee from wood-fired ovens. End the afternoon aboard a private Mandovi sunset yacht cruise past Reis Magos Fort.",
      },
      {
        heading: "Day 4: Old Goa Basilicas & South Goa's Crescent Bays",
        body: "Head south through Old Goa's UNESCO churches and Ponda's spice estates before unwinding at Palolem or Agonda—where the coastline slows down to fishing boats and starry beach dinners.",
      },
    ],
  },
  {
    id: "blog-2",
    slug: "private-yacht-charters-goa-mandovi-vs-chapora",
    title: "Private Yacht Charters in Goa: Mandovi vs. Chapora Routes",
    excerpt:
      "Choosing the right cruise, timing, and vessel size for sunset celebrations, dolphin spotting, and aerial drone shoots in Goa.",
    category: "Yacht",
    publishedAt: "2026-11-26",
    readTime: "5 min read",
    author: "Capt. Mervyn Silva",
    image: "/images/yacht-goa.jpg",
    tags: ["Yacht Charter", "Mandovi River", "Sunset Cruise"],
    sections: [
      {
        heading: "Mandovi River & Aguada Bay (Best for Sunset & Skylines)",
        body: "Departing from Britona or Panjim Jetty, the Mandovi route glides past historic Adil Shah facades, Reis Magos Fort, and opens into Aguada Bay right as the sun dips below the Arabian Sea.",
      },
      {
        heading: "Chapora & Morjim Coastline (Best for Daytime Swimming)",
        body: "If your group wants paddleboards, anchor-and-swim coves, and quieter northern beaches, a daytime catamaran from Chapora Jetty along Morjim and Ashwem offers calm waters and wide sun decks.",
      },
    ],
  },
  {
    id: "blog-3",
    slug: "grand-island-scuba-dudhsagar-and-backwater-kayaking-guide",
    title: "Water Sports & Hinterland Trails: Beyond the Usual Beach",
    excerpt:
      "From beginner-friendly reef dives off Grand Island to 4x4 Dudhsagar permits and sunrise mangrove kayaking in Siolim.",
    category: "Activities",
    publishedAt: "2026-11-18",
    readTime: "5 min read",
    author: "Kabir Naik",
    image: "/images/watersports-goa.jpg",
    tags: ["Scuba Diving", "Dudhsagar", "Water Sports"],
    sections: [
      {
        heading: "What Makes Grand Island Ideal for First-Time Divers",
        body: "Shallow coral shelves between 6 and 12 meters mean even non-swimmers can comfortably breathe underwater alongside PADI instructors, spotting parrotfish, sergeant majors, and sea urchins.",
      },
      {
        heading: "Timing Dudhsagar Falls & Backwater Kayaking",
        body: "Book the 6:00 AM forest jeep slot for Dudhsagar to reach the plunge pool before midday crowds, and save sunrise or 4:15 PM for glassy mangrove kayaking in Chapora's quieter tributaries.",
      },
    ],
  },
  {
    id: "blog-4",
    slug: "assagao-vs-palolem-choosing-your-ideal-goa-villa",
    title: "Assagao vs. Vagator vs. Palolem: Where to Stay in Goa",
    excerpt:
      "A practical neighborhood guide to matching your group's travel rhythm with North Goa's villa belt or South Goa's serene coves.",
    category: "Stays",
    publishedAt: "2026-11-09",
    readTime: "4 min read",
    author: "Rohan Deshmukh",
    image: "/images/luxury-villa-goa.jpg",
    tags: ["Luxury Villas", "Assagao", "Palolem"],
    sections: [
      {
        heading: "Assagao & Vagator: Design Villas, Dining & Nightlife",
        body: "Choose Assagao for leafy heritage lanes, boutique dining, and 4-bedroom private pool estates—or Vagator if cliffside sunset views and beach clubs are top of your list.",
      },
      {
        heading: "Palolem & Agonda: Barefoot Calm & Seafront Cottages",
        body: "Travelling as a couple or looking for quiet mornings with kayaks right outside your door? South Goa's crescent bays deliver unhurried coastal peace.",
      },
    ],
  },
];

export function getBlogPostBySlug(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
