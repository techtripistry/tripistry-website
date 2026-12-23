import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { Compass, MapPin, ShieldCheck, Users } from "lucide-react";
import { getPageBySlug, getSiteSettings } from "@/lib/cms";
import { buttonStyles } from "@/components/ui/Button";
import { hasLexicalContent, LexicalRichText } from "@/components/cms/LexicalRichText";

export const metadata: Metadata = {
  title: "About Us — Tripistry Goa",
  description:
    "Learn about Tripistry Private Limited, our Anjuna Goa experience hub, and our mission to connect travelers with vetted stays, yachts, and local culture.",
};

export default async function AboutPage() {
  const [settings, cmsPage] = await Promise.all([
    getSiteSettings(),
    getPageBySlug("about"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container space-y-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
              Our Story · Anjuna, Goa
            </span>
            <h1 className="text-[32px] sm:text-[42px] font-bold leading-tight tracking-tight text-[#171717]">
              {cmsPage?.title || "Goa Travel Designed From the Inside Out"}
            </h1>
            {hasLexicalContent(cmsPage?.content) ? (
              <LexicalRichText content={cmsPage?.content} />
            ) : (
              <p className="text-[15px] leading-relaxed text-[#666666]">
                Born in Anjuna &amp; Vagator, <strong>{settings.company}</strong>{" "}
                bridges the gap between fragmented local bookings and luxury
                hospitality. Instead of juggling dozens of unverified contacts
                for villas, scooters, water sports, and yachts, Tripistry brings
                personally vetted Goan hosts onto one transparent platform.
              </p>
            )}
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/stays"
                className={buttonStyles({ variant: "primary", size: "md" })}
              >
                Explore Goa Stays
              </Link>
              <Link
                href="/contact"
                className={buttonStyles({ variant: "outline", size: "md" })}
              >
                Visit Anjuna Office
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative aspect-[16/10] overflow-hidden rounded-[18px] border border-[#E8E7E2] bg-[#FAF9F5]">
              <Image
                src="/images/villa-assagao.jpg"
                alt="Assagao heritage villa curated by Tripistry"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: "In-Person Goa Vetting",
              body: "Every pool villa, yacht charter, and dive operator is inspected on the ground by our North Goa concierge team.",
            },
            {
              icon: Compass,
              title: "Beyond Tourist Clichés",
              body: "Alongside Grand Island scuba and Dudhsagar safaris, we spotlight Fontainhas bakers, Divar backwaters, and local artisans.",
            },
            {
              icon: Users,
              title: "Empowering Local Hosts",
              body: "Our Earners Club gives independent Goan villa owners, skippers, and guides direct digital reach.",
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.title}
                className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-6 space-y-3"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#EAF4FB] text-[#056CB9]">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="text-[19px] font-semibold text-[#171717]">
                  {card.title}
                </h2>
                <p className="text-[14px] leading-relaxed text-[#666666]">
                  {card.body}
                </p>
              </div>
            );
          })}
        </div>

        <div className="rounded-[16px] border border-[#E8E7E2] bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <MapPin className="mt-1 h-5 w-5 shrink-0 text-[#056CB9]" />
            <div>
              <h3 className="text-[17px] font-semibold text-[#171717]">
                Tripistry Goa Experience Hub
              </h3>
              <p className="text-[14px] text-[#666666]">{settings.address}</p>
            </div>
          </div>
          <Link
            href="/contact"
            className={buttonStyles({ variant: "secondary", size: "md" })}
          >
            Contact Concierge
          </Link>
        </div>
      </div>
    </section>
  );
}
