import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { EXPLORE_GOA_EXPERIENCES, type ExploreGoaExperienceItem } from "@/data/navigation";
import { Reveal } from "@/components/ui/Reveal";
import type { SectionHeaderConfig } from "@/lib/cms";

export function ExploreGoaExperiences({
  items = EXPLORE_GOA_EXPERIENCES,
  section,
}: {
  items?: ExploreGoaExperienceItem[];
  section?: SectionHeaderConfig;
}) {
  if (section?.enabled === false) return null;

  const title = section?.title || "Explore Goa Experiences";
  const description =
    section?.description ||
    "Jump straight into Goa's most popular bookings—from river cruises, private yachts, and water sports to luxury villas, rentals, and guided tours.";
  const actionLabel = section?.actionLabel || "Browse All Experiences";
  const actionHref = section?.actionHref || "/experiences";

  return (
    <section
      aria-labelledby="explore-goa-experiences-heading"
      className="py-12 md:py-16 lg:py-20 bg-[#FAF9F5] border-b border-[#E8E7E2]"
    >
      <div className="tripistry-container">
        <Reveal variant="subtle">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              {section?.eyebrow && (
                <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
                  {section.eyebrow}
                </span>
              )}
              <h2
                id="explore-goa-experiences-heading"
                className="text-[28px] sm:text-[34px] font-bold leading-tight text-[#171717]"
              >
                {title}
              </h2>
              <p className="mt-2 text-[15px] text-[#666666] leading-relaxed">
                {description}
              </p>
            </div>
            {actionLabel && actionHref && (
              <Link
                href={actionHref}
                className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#056CB9] hover:text-[#034F88] shrink-0 group"
              >
                <span>{actionLabel}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
            )}
          </div>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {items.map((item, idx) => {
            const cardClasses =
              "group relative block h-[142px] sm:h-[154px] overflow-hidden rounded-[14px] border border-[#E8E7E2] bg-[#171717] shadow-[0_4px_16px_rgba(0,0,0,0.06)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#056CB9] hover:shadow-[0_10px_28px_rgba(5,108,185,0.16)] focus-visible:border-[#056CB9]";

            const content = (
              <>
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-r from-[#171717]/80 via-[#171717]/55 to-[#171717]/25 transition-colors duration-200 group-hover:from-[#171717]/85 group-hover:via-[#171717]/60"
                />
                <div className="relative z-10 flex h-full flex-col justify-end p-5 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5">
                  <h3 className="text-[18px] sm:text-[19px] font-bold leading-snug text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[13px] leading-snug text-white/90 line-clamp-2">
                    {item.description}
                  </p>
                </div>
              </>
            );

            if (item.external) {
              return (
                <Reveal key={item.title} delayMs={(idx % 3) * 35}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cardClasses}
                  >
                    {content}
                  </a>
                </Reveal>
              );
            }

            return (
              <Reveal key={item.title} delayMs={(idx % 3) * 35}>
                <Link href={item.href} className={cardClasses}>
                  {content}
                </Link>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
