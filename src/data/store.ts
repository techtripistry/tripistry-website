import type { StoreProduct } from "@/types";

export const STORE_PRODUCTS: StoreProduct[] = [
  {
    id: "store-1",
    slug: "goan-azulejos-handpainted-ceramic-coaster-set",
    title: "Hand-Painted Goan Azulejos Coaster Set (4 Pcs)",
    origin: "Crafted in Fontainhas, Panjim",
    category: "Artisanal & Souvenirs",
    price: 1290,
    compareAtPrice: 1590,
    rating: 4.93,
    reviewCount: 68,
    image: "/images/fontainhas-goa.jpg",
    badge: "Artisan Made",
    inStock: true,
    weightOrSize: "10cm × 10cm · Cork-backed glazed ceramic",
    details: [
      "Kiln-fired cobalt blue & white Portuguese motifs",
      "Water-resistant matte glaze with natural cork base",
      "Packed in gift-ready recycled cotton box",
    ],
    description:
      "Inspired by the iconic street nameplates and heritage balconies of Panjim's Fontainhas quarter, each ceramic tile is hand-glazed by local Goan studio artists.",
  },
  {
    id: "store-2",
    slug: "ponda-estate-roasted-cashew-kokum-gourmet-hamper",
    title: "Ponda Estate Spiced Cashew & Kokum Gourmet Box",
    origin: "Ponda Spice Farms, Goa",
    category: "Gourmet & Spices",
    price: 1450,
    compareAtPrice: 1750,
    rating: 4.95,
    reviewCount: 112,
    image: "/images/dudhsagar-goa.jpg",
    badge: "Bestseller",
    inStock: true,
    weightOrSize: "650g Assorted Tasting Box",
    details: [
      "Whole W180 Goa cashews roasted with black pepper & sea salt",
      "Sun-dried Ratamba kokum syrup & Goan peri-peri spice rub",
      "Small-batch harvest with zero artificial preservatives",
    ],
    description:
      "Bring the unmistakable flavors of a Goan spice plantation home with jumbo estate cashews, tangy kokum cordial, and stone-ground coastal masala.",
  },
  {
    id: "store-3",
    slug: "virgin-coconut-frangipani-after-sun-body-elixir",
    title: "Cold-Pressed Virgin Coconut & Frangipani Elixir",
    origin: "Assagao Botanical Apothecary, Goa",
    category: "Wellness & Organics",
    price: 980,
    rating: 4.9,
    reviewCount: 54,
    image: "/images/luxury-villa-goa.jpg",
    inStock: true,
    weightOrSize: "150ml Amber Glass Dropper",
    details: [
      "100% cold-pressed Goan coastal coconut & sweet almond oil",
      "Infused with wild white frangipani & vetiver root",
      "Soothing after-sun hydration; paraben and silicone free",
    ],
    description:
      "Formulated in Assagao for sun-drenched coastal days—calms salt-kissed skin with lightweight cold-pressed coconut and delicate temple-flower botanicals.",
  },
  {
    id: "store-4",
    slug: "kunbi-weave-linen-resort-shirt-ocean-blue",
    title: "Kunbi-Inspired Handloom Linen Resort Shirt",
    origin: "Aldona Weaver Collective, Goa",
    category: "Resort Fashion & Decor",
    price: 2650,
    compareAtPrice: 3100,
    rating: 4.89,
    reviewCount: 41,
    image: "/images/hero-goa.jpg",
    badge: "Limited Batch",
    inStock: true,
    weightOrSize: "Sizes S, M, L, XL · 100% Breathable Linen",
    details: [
      "Relaxed camp-collar silhouette tailored for humid coastal weather",
      "Subtle woven check trim honoring traditional Goan Kunbi textiles",
      "Coconut-shell buttons & pre-washed soft drape",
    ],
    description:
      "Breezy handloom coastal linen cut in a relaxed camp-collar fit—perfect from Assagao brunch tables to sunset yacht decks.",
  },
  {
    id: "store-5",
    slug: "arabian-sea-salt-lemongrass-soy-candle-duo",
    title: "Sea Salt & Wild Lemongrass Soy Candle Duo",
    origin: "Siolim Craft Studio, Goa",
    category: "Wellness & Organics",
    price: 1150,
    rating: 4.92,
    reviewCount: 49,
    image: "/images/dining-goa.jpg",
    inStock: true,
    weightOrSize: "2 × 160g Hand-Poured Terracotta Vessels",
    details: [
      "40+ hours clean soy-wax burn time per vessel",
      "Notes of crushed coastal lemongrass, sea breeze & cedarwood",
      "Reusable hand-thrown Goan red-clay laterite cups",
    ],
    description:
      "Hand-poured into red-clay vessels reminiscent of Goa's laterite earth, blending fresh garden lemongrass with crisp Arabian Sea air.",
  },
  {
    id: "store-6",
    slug: "panjim-sunset-yacht-canvas-weekender-tote",
    title: "Goa Coastal Canvas Weekender Tote",
    origin: "Anjuna Design House, Goa",
    category: "Resort Fashion & Decor",
    price: 1790,
    rating: 4.87,
    reviewCount: 36,
    image: "/images/yacht-goa.jpg",
    inStock: true,
    weightOrSize: "48cm × 36cm · Heavyweight 16oz Cotton Canvas",
    details: [
      "Water-resistant inner lining for beach towels & swimwear",
      "Interior zip pocket for phone, sunglasses & room key",
      "Reinforced marine-grade cotton webbing handles",
    ],
    description:
      "Built for effortless beach-to-ferry days across Goa, with generous space for linen towels, sunscreen, and market finds.",
  },
];

export function getStoreProductBySlug(slug: string): StoreProduct | undefined {
  return STORE_PRODUCTS.find((item) => item.slug === slug);
}
