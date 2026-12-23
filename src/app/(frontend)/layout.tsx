import type { Metadata, Viewport } from "next";
import { DM_Sans, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { TripistryProvider } from "@/context/TripistryProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ScrollFeedback } from "@/components/layout/ScrollFeedback";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { getHeaderNavigation, getSiteSettings } from "@/lib/cms";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    template: "%s | Tripistry Goa",
    default: "Tripistry — Luxury Villas, Goa Experiences, Yachts & Rentals",
  },
  description:
    "Discover handpicked luxury villas, Grand Island water sports, sunset yacht charters, nightlife, local tours, and curated stays across North & South Goa.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Tripistry",
    title: "Tripistry — Curated Goa Villas, Experiences & Yachts",
    description:
      "Handpicked Goa villas, boutique hotels, water sports, private yachts, bikes, cars, and authentic local hidden gems.",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [navItems, siteSettings] = await Promise.all([
    getHeaderNavigation(),
    getSiteSettings(),
  ]);

  return (
    <html lang="en" className={`${plusJakarta.variable} ${dmSans.variable}`}>
      <body className="min-h-screen flex flex-col bg-white text-[#171717] antialiased">
        <TripistryProvider>
          <Header
            navItems={navItems}
            logoUrl={siteSettings.logoUrl}
            companyName={siteSettings.company}
          />
          <ScrollFeedback />
          <main className="flex-1 min-w-0 overflow-x-clip">{children}</main>
          <Footer settings={siteSettings} />
          <MobileBottomNav />
        </TripistryProvider>
      </body>
    </html>
  );
}
