import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Clock, Globe, MapPin, ShieldCheck, Star } from "lucide-react";
import {
  getHostBySlug,
  getPublishedExperiences,
  getPublishedHosts,
  getPublishedRentals,
  getPublishedStays,
} from "@/lib/cms";
import { getReviewsForListingSlugs } from "@/lib/reviews";
import { Badge } from "@/components/ui/Badge";
import { ExperienceCard, StayCard } from "@/components/listings/Cards";
import { ListingReviewsSection } from "@/components/listings/ListingReviewsSection";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const hosts = await getPublishedHosts();
  return hosts.map((h) => ({ slug: h.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const host = await getHostBySlug(slug);
  if (!host) return { title: "Host Not Found" };
  return {
    title: `${host.name} — ${host.role}`,
    description: host.bio,
  };
}

export default async function HostProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [host, stays, experiences, rentals] = await Promise.all([
    getHostBySlug(slug),
    getPublishedStays(),
    getPublishedExperiences(),
    getPublishedRentals(),
  ]);
  if (!host) notFound();

  const hostStays = stays.filter(
    (s) => s.hostId === host.id || s.hostId === host.slug
  );
  const hostExperiences = experiences.filter(
    (e) => e.hostId === host.id || e.hostId === host.slug
  );
  const hostRentals = rentals.filter((r) =>
    r.slug && hostStays.every((s) => s.slug !== r.slug) ? false : false
  );
  const hostReviewData = await getReviewsForListingSlugs([
    ...hostStays.map((s) => s.slug),
    ...hostExperiences.map((e) => e.slug),
    ...hostRentals.map((r) => r.slug),
  ]);
  const displayRating =
    hostReviewData.reviewCount > 0 ? hostReviewData.averageRating : host.rating;
  const displayReviewCount =
    hostReviewData.reviewCount > 0 ? hostReviewData.reviewCount : host.reviewCount;

  return (
    <section className="py-10 md:py-16">
      <div className="tripistry-container">
        <div className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-[#666666]">
          <Link href="/" className="hover:text-[#056CB9]">
            Home
          </Link>
          <span>/</span>
          <Link href="/hosts" className="hover:text-[#056CB9]">
            Hosts
          </Link>
          <span>/</span>
          <span className="text-[#171717] font-medium">{host.name}</span>
        </div>

        <div className="overflow-hidden rounded-[18px] border border-[#E8E7E2] bg-white shadow-[0_4px_16px_rgba(0,0,0,0.05)]">
          <div className="relative h-44 sm:h-56 w-full bg-[#FAF9F5]">
            <Image
              src={host.coverImage}
              alt={`${host.name} Goa cover`}
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
          </div>

          <div className="p-6 sm:p-8 flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="relative -mt-14 sm:-mt-16 h-24 w-24 shrink-0 overflow-hidden rounded-full border-4 border-white shadow-md">
                <Image
                  src={host.avatar}
                  alt={host.name}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-[26px] sm:text-[32px] font-bold text-[#171717]">
                    {host.name}
                  </h1>
                  {host.verified && (
                    <Badge tone="blue">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified Goa Host
                    </Badge>
                  )}
                </div>
                <p className="text-[15px] font-medium text-[#056CB9]">
                  {host.role}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-4 text-[13px] text-[#666666]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-[#056CB9]" />
                    {host.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#056CB9]" />
                    Responds {host.responseTime}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5 text-[#056CB9]" />
                    {host.languages.join(", ")}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] px-5 py-3.5 text-center shrink-0">
              <div className="inline-flex items-center gap-1.5 text-[22px] font-bold text-[#171717]">
                <Star className="h-5 w-5 fill-[#056CB9] text-[#056CB9]" />
                {displayRating > 0 && displayReviewCount > 0
                  ? displayRating.toFixed(2)
                  : "No rating"}
              </div>
              <p className="text-[12px] text-[#666666]">
                {displayReviewCount > 0
                  ? `${displayReviewCount} verified review${displayReviewCount === 1 ? "" : "s"} · `
                  : "No reviews yet · "}
                Since {host.memberSince}
              </p>
            </div>
          </div>

          <div className="border-t border-[#E8E7E2] px-6 py-6 sm:px-8 space-y-4">
            <p className="max-w-3xl text-[15px] leading-relaxed text-[#666666]">
              {host.bio}
            </p>
            <div className="flex flex-wrap gap-2">
              {host.specialties.map((s) => (
                <Badge key={s} tone="neutral">
                  {s}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        {hostStays.length > 0 && (
          <div className="mt-12">
            <h2 className="text-[24px] font-semibold text-[#171717] mb-6">
              Stays by Tripister {host.name}
            </h2>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {hostStays.map((stay) => (
                <StayCard key={stay.id} stay={stay} />
              ))}
            </div>
          </div>
        )}

        {hostExperiences.length > 0 && (
          <div className="mt-12">
            <h2 className="text-[24px] font-semibold text-[#171717] mb-6">
              Experiences Curated by {host.name}
            </h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {hostExperiences.map((exp) => (
                <ExperienceCard key={exp.id} experience={exp} />
              ))}
            </div>
          </div>
        )}

        <div className="mt-12">
          <ListingReviewsSection
            reviews={hostReviewData.reviews}
            averageRating={displayRating}
            reviewCount={displayReviewCount}
          />
        </div>
      </div>
    </section>
  );
}
