import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Compass, KeyRound, ShieldCheck } from "lucide-react";
import type { BlogPost, Experience, Host, Stay } from "@/types";
import type {
  DiscoveryCtaConfig,
  HowItWorksStepConfig,
  SectionHeaderConfig,
} from "@/lib/cms";
import {
  BlogCard,
  ExperienceCard,
  HostCard,
  StayCard,
} from "@/components/listings/Cards";
import { buttonStyles } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Reveal } from "@/components/ui/Reveal";

function SectionHeader({
  eyebrow,
  title,
  description,
  actionLabel,
  actionHref,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <Reveal variant="subtle">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          {eyebrow && (
            <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
              {eyebrow}
            </span>
          )}
          <h2 className="mt-1 text-[28px] sm:text-[34px] font-bold leading-tight text-[#171717]">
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
  );
}

const STEP_ICONS = {
  Compass,
  KeyRound,
  ShieldCheck,
} as const;

export interface HomeSectionsProps {
  stays: Stay[];
  experiences: Experience[];
  hosts: Host[];
  posts: BlogPost[];
  experienceCategories: Array<{
    title: string;
    subtitle: string;
    href: string;
    image: string;
    countLabel: string;
  }>;
  curatedCollections: Array<{
    title: string;
    description: string;
    cta: string;
    href: string;
    image: string;
    tag: string;
  }>;
  categoriesSection: SectionHeaderConfig;
  collectionsSection: SectionHeaderConfig;
  staysSection: SectionHeaderConfig;
  experiencesSection: SectionHeaderConfig;
  packagesSection: SectionHeaderConfig;
  howItWorksSection: SectionHeaderConfig;
  howItWorksSteps: HowItWorksStepConfig[];
  hostsSection: SectionHeaderConfig;
  blogSection: SectionHeaderConfig;
  discoveryCta: DiscoveryCtaConfig;
  hostCta: SectionHeaderConfig;
}

export function HomeSections({
  stays,
  experiences,
  hosts,
  posts,
  experienceCategories,
  curatedCollections,
  categoriesSection,
  collectionsSection,
  staysSection,
  experiencesSection,
  packagesSection,
  howItWorksSection,
  howItWorksSteps,
  hostsSection,
  blogSection,
  discoveryCta,
  hostCta,
}: HomeSectionsProps) {
  const featuredStays = stays.filter((s) => s.featured).slice(0, 3);
  const featuredExperiences = experiences.filter((e) => e.featured).slice(0, 4);
  const goaPackages = experiences.filter(
    (e) => e.category === "Sightseeing & Tours"
  );

  return (
    <>
      {/* 7.2 Experience Categories */}
      {categoriesSection.enabled && (
        <section className="py-12 md:py-16 lg:py-20 bg-white">
          <div className="tripistry-container">
            <SectionHeader
              eyebrow={categoriesSection.eyebrow}
              title={categoriesSection.title}
              description={categoriesSection.description}
              actionLabel={categoriesSection.actionLabel}
              actionHref={categoriesSection.actionHref}
            />

            <div className="mt-8 flex gap-5 overflow-x-auto pb-2 snap-x no-scrollbar md:grid md:grid-cols-2 lg:grid-cols-3 md:gap-6 md:overflow-visible md:pb-0">
              {experienceCategories.map((cat, idx) => (
                <Reveal
                  key={cat.title}
                  delayMs={(idx % 3) * 40}
                  className="min-w-[270px] snap-start md:min-w-0"
                >
                  <Link
                    href={cat.href}
                    className="group flex h-full flex-col rounded-[15px] border border-[#E8E7E2] bg-white p-5 shadow-[0_4px_16px_rgba(0,0,0,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#056CB9]/30 hover:shadow-[0_10px_28px_rgba(5,108,185,0.08),0_4px_12px_rgba(0,0,0,0.05)]"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[12px] bg-[#FAF9F5]">
                      <Image
                        src={cat.image}
                        alt={cat.title}
                        fill
                        sizes="(max-width: 768px) 270px, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="mt-4 flex flex-1 flex-col">
                      <h3 className="text-[18px] font-semibold text-[#171717] transition-colors group-hover:text-[#056CB9] leading-snug">
                        {cat.title}
                      </h3>
                      <p className="mt-1 mb-4 text-[14px] text-[#666666]">
                        {cat.subtitle}
                      </p>
                      <div className="mt-auto flex items-center justify-between border-t border-[#E8E7E2] pt-3.5 text-[13px]">
                        <span className="font-medium text-[#171717]">
                          {cat.countLabel}
                        </span>
                        <span className="inline-block font-semibold text-[#056CB9] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:underline">
                          Explore →
                        </span>
                      </div>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7.3 Curated Collections */}
      {collectionsSection.enabled && (
        <section className="py-12 md:py-16 lg:py-20 bg-[#FAF9F5] border-y border-[#E8E7E2]">
          <div className="tripistry-container">
            <SectionHeader
              eyebrow={collectionsSection.eyebrow}
              title={collectionsSection.title}
              description={collectionsSection.description}
            />

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {curatedCollections.map((col, idx) => (
                <Reveal key={col.title} delayMs={idx * 45}>
                  <Link
                    href={col.href}
                    className="group relative flex h-full flex-col overflow-hidden rounded-[16px] border border-[#E8E7E2] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.05)] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#056CB9]/40 hover:shadow-[0_10px_28px_rgba(5,108,185,0.08)]"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden">
                      <Image
                        src={col.image}
                        alt={col.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                      />
                      <div className="absolute top-3 left-3">
                        <Badge tone="sand">{col.tag}</Badge>
                      </div>
                    </div>
                    <div className="flex flex-1 flex-col p-5 sm:p-6">
                      <h3 className="text-[20px] font-semibold text-[#171717] group-hover:text-[#056CB9]">
                        {col.title}
                      </h3>
                      <p className="mt-2 mb-5 text-[14px] leading-relaxed text-[#666666]">
                        {col.description}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#056CB9]">
                        {col.cta}
                        <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7.4 Exclusive Luxury Villas */}
      {staysSection.enabled && (
        <section className="py-12 md:py-16 lg:py-20 bg-white">
          <div className="tripistry-container">
            <SectionHeader
              eyebrow={staysSection.eyebrow}
              title={staysSection.title}
              description={staysSection.description}
              actionLabel={staysSection.actionLabel}
              actionHref={staysSection.actionHref}
            />

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredStays.map((stay, idx) => (
                <Reveal key={stay.id} delayMs={idx * 40}>
                  <StayCard stay={stay} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7.5 Curated Experiences */}
      {experiencesSection.enabled && (
        <section className="py-12 md:py-16 lg:py-20 bg-[#FAF9F5] border-y border-[#E8E7E2]">
          <div className="tripistry-container">
            <SectionHeader
              eyebrow={experiencesSection.eyebrow}
              title={experiencesSection.title}
              description={experiencesSection.description}
              actionLabel={experiencesSection.actionLabel}
              actionHref={experiencesSection.actionHref}
            />

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredExperiences.map((exp, idx) => (
                <Reveal key={exp.id} delayMs={idx * 35}>
                  <ExperienceCard experience={exp} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Multi-Day Goa Tour Packages (3D/2N – 7D/6N) */}
      {packagesSection.enabled && (
        <section className="py-12 md:py-16 lg:py-20 bg-white">
          <div className="tripistry-container">
            <SectionHeader
              eyebrow={packagesSection.eyebrow}
              title={packagesSection.title}
              description={packagesSection.description}
              actionLabel={packagesSection.actionLabel}
              actionHref={packagesSection.actionHref}
            />

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {goaPackages.map((pkg, idx) => (
                <Reveal key={pkg.id} delayMs={(idx % 3) * 40}>
                  <ExperienceCard experience={pkg} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7.6 How It Works */}
      {howItWorksSection.enabled && (
        <section className="py-12 md:py-16 lg:py-20 bg-white border-t border-[#E8E7E2]">
          <div className="tripistry-container">
            <SectionHeader
              eyebrow={howItWorksSection.eyebrow}
              title={howItWorksSection.title}
              description={howItWorksSection.description}
            />

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {howItWorksSteps.map((item, idx) => {
                const Icon = STEP_ICONS[item.iconName] ?? Compass;
                return (
                  <Reveal key={item.step} delayMs={idx * 45}>
                    <div className="h-full rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-6 sm:p-7">
                      <div className="flex items-center justify-between">
                        <span className="text-[34px] font-bold tracking-tight text-[#056CB9]">
                          {item.step}
                        </span>
                        <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-[#EAF4FB] text-[#056CB9]">
                          <Icon className="h-5 w-5" />
                        </span>
                      </div>
                      <h3 className="mt-5 text-[19px] font-semibold text-[#171717]">
                        {item.title}
                      </h3>
                      <p className="mt-2.5 text-[14px] leading-relaxed text-[#666666]">
                        {item.body}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* 7.7 Meet Our Tripistiers */}
      {hostsSection.enabled && (
        <section className="py-12 md:py-16 lg:py-20 bg-[#FAF9F5] border-y border-[#E8E7E2]">
          <div className="tripistry-container">
            <SectionHeader
              eyebrow={hostsSection.eyebrow?.replace(/\bHosts\b/g, "Tripistiers").replace(/\bHost\b/g, "Tripistier")}
              title={hostsSection.title.replace(/\bHosts\b/g, "Tripistiers").replace(/\bHost\b/g, "Tripistier")}
              description={hostsSection.description?.replace(/\bhosts\b/g, "tripistiers").replace(/\bhost\b/g, "tripistier")}
              actionLabel={hostsSection.actionLabel?.replace(/\bHosts\b/g, "Tripistiers").replace(/\bHost\b/g, "Tripistier")}
              actionHref={hostsSection.actionHref}
            />

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {hosts.slice(0, 4).map((host, idx) => (
                <Reveal key={host.id} delayMs={idx * 35} className="h-full">
                  <HostCard host={host} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7.8 Blog Section */}
      {blogSection.enabled && (
        <section className="py-12 md:py-16 lg:py-20 bg-white">
          <div className="tripistry-container">
            <SectionHeader
              eyebrow={blogSection.eyebrow}
              title={blogSection.title}
              description={blogSection.description}
              actionLabel={blogSection.actionLabel}
              actionHref={blogSection.actionHref}
            />

            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {posts.map((post, idx) => (
                <Reveal key={post.id} delayMs={idx * 35}>
                  <BlogCard post={post} />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 7.9 Discovery CTA */}
      {discoveryCta.enabled && (
        <section className="py-12 md:py-16 lg:py-20 bg-white">
          <div className="tripistry-container">
            <Reveal>
              <div className="overflow-hidden rounded-[18px] border border-[#E8E7E2] bg-[#FAF9F5] grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
                  <Badge tone="blue" className="w-fit">
                    {discoveryCta.badge}
                  </Badge>
                  <h2 className="mt-4 text-[28px] sm:text-[34px] font-bold leading-tight text-[#171717]">
                    {discoveryCta.title}
                  </h2>
                  <p className="mt-3 text-[15px] leading-relaxed text-[#666666]">
                    {discoveryCta.description}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href={discoveryCta.primaryHref}
                      className={buttonStyles({ variant: "primary", size: "lg" })}
                    >
                      {discoveryCta.primaryLabel}
                    </Link>
                    <Link
                      href={discoveryCta.secondaryHref}
                      className={buttonStyles({ variant: "outline", size: "lg" })}
                    >
                      {discoveryCta.secondaryLabel}
                    </Link>
                  </div>
                </div>
                <div className="relative min-h-[260px] lg:col-span-6 lg:min-h-[360px]">
                  <Image
                    src={discoveryCta.image}
                    alt={discoveryCta.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      )}

      {/* 7.10 Tripistier Recruitment CTA */}
      {hostCta.enabled && (
        <section className="pb-14 md:pb-20 bg-white">
          <div className="tripistry-container">
            <Reveal>
              <div className="rounded-[18px] bg-[#EAF4FB] border border-[#056CB9]/15 p-7 sm:p-10 lg:p-12 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-2xl">
                  {hostCta.eyebrow && (
                    <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
                      {hostCta.eyebrow.replace(/\bHosts\b/g, "Tripistiers").replace(/\bHost\b/g, "Tripistier")}
                    </span>
                  )}
                  <h2 className="mt-2 text-[26px] sm:text-[32px] font-bold leading-tight text-[#171717]">
                    {hostCta.title.replace(/\bHosts\b/g, "Tripistiers").replace(/\bHost\b/g, "Tripistier")}
                  </h2>
                  <p className="mt-2.5 text-[15px] leading-relaxed text-[#666666]">
                    {hostCta.description.replace(/\bhosts\b/g, "tripistiers").replace(/\bhost\b/g, "tripistier")}
                  </p>
                </div>
                <Link
                  href={hostCta.actionHref || "/become-a-host"}
                  className={buttonStyles({
                    variant: "primary",
                    size: "lg",
                    className: "shrink-0",
                  })}
                >
                  {(hostCta.actionLabel || "Become a Tripistier").replace(/\bHosts\b/g, "Tripistiers").replace(/\bHost\b/g, "Tripistier")}
                </Link>
              </div>
            </Reveal>
          </div>
        </section>
      )}
    </>
  );
}
