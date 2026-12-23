import Link from "next/link";
import type { Metadata } from "next";
import { getPageBySlug, getPublishedHosts } from "@/lib/cms";
import { HostCard } from "@/components/listings/Cards";
import { buttonStyles } from "@/components/ui/Button";
import { Reveal } from "@/components/ui/Reveal";

export const metadata: Metadata = {
  title: "Meet Our Goa Tripistiers — Verified Local Curators",
  description:
    "Connect with Tripistry's verified Goa villa curators, licensed yacht skippers, adventure partners, and Panjim heritage storytellers.",
};

export default async function HostsPage() {
  const [hosts, page] = await Promise.all([
    getPublishedHosts(),
    getPageBySlug("hosts"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
          <div className="max-w-2xl">
            <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
              {page?.heroEyebrow || "Tripistry Community"}
            </span>
            <h1 className="mt-1.5 text-[32px] sm:text-[40px] font-bold tracking-tight text-[#171717]">
              {(page?.title || "Meet Our Verified Goa Tripistiers").replace(/\bHosts\b/g, "Tripistiers").replace(/\bHost\b/g, "Tripistier")}
            </h1>
            <p className="mt-2.5 text-[15px] text-[#666666] leading-relaxed">
              {(page?.heroSubtitle ||
                "Every Tripistry tripistier is locally vetted in Goa—bringing trusted hospitality, certified marine safety, and insider neighborhood knowledge.").replace(/\bhosts\b/g, "tripistiers").replace(/\bhost\b/g, "tripistier")}
            </p>
          </div>

          <Link
            href="/become-a-host"
            className={buttonStyles({ variant: "primary", size: "md" })}
          >
            Join Earners Club
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {hosts.map((host, idx) => (
            <Reveal key={host.id} delayMs={(idx % 4) * 35}>
              <HostCard host={host} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
