import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check, Clock, MapPin, Star, Users } from "lucide-react";
import {
  getExperienceBySlug,
  getHostByIdOrSlug,
  getPublishedExperiences,
} from "@/lib/cms";
import { Badge } from "@/components/ui/Badge";
import { ExperienceBookingWidget } from "@/components/listings/BookingWidgets";
import { ListingMediaGallery } from "@/components/listings/ListingMediaGallery";
import { EarnerShareBar } from "@/components/listings/EarnerShareBar";
import { ListingReviewsSection } from "@/components/listings/ListingReviewsSection";
import { GoaListingsMap } from "@/components/map/GoaListingsMap";
import { getListingReviews } from "@/lib/reviews";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const experiences = await getPublishedExperiences();
  return experiences.map((exp) => ({ slug: exp.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const exp = await getExperienceBySlug(slug);
  if (!exp) return { title: "Experience Not Found" };
  return {
    title: exp.title,
    description: exp.description,
  };
}

export default async function ExperienceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const experience = await getExperienceBySlug(slug);
  if (!experience) notFound();

  const [host, reviewData] = await Promise.all([
    getHostByIdOrSlug(experience.hostId),
    getListingReviews(experience.slug),
  ]);
  const displayRating =
    reviewData.reviewCount > 0 ? reviewData.averageRating : experience.rating;
  const displayReviewCount =
    reviewData.reviewCount > 0 ? reviewData.reviewCount : experience.reviewCount;

  return (
    <section className="py-10 md:py-14">
      <div className="tripistry-container">
        <div className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-[#666666]">
          <Link href="/" className="hover:text-[#056CB9]">
            Home
          </Link>
          <span>/</span>
          <Link href="/experiences" className="hover:text-[#056CB9]">
            Experiences
          </Link>
          <span>/</span>
          <span className="text-[#171717] font-medium">{experience.title}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="blue">{experience.category}</Badge>
          {experience.badge && <Badge tone="sand">{experience.badge}</Badge>}
        </div>

        <h1 className="mt-3 text-[28px] sm:text-[38px] font-bold tracking-tight text-[#171717]">
          {experience.title}
        </h1>

        <EarnerShareBar
          listingType="experience"
          listingSlug={experience.slug}
          listingTitle={experience.title}
        />

        <div className="mt-2 flex flex-wrap items-center gap-4 text-[14px] text-[#666666]">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-[#056CB9]" />
            {experience.location}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-[#056CB9]" />
            {experience.duration}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-4 w-4 text-[#056CB9]" />
            {experience.groupSize}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#171717]">
            <Star className="h-4 w-4 fill-[#056CB9] text-[#056CB9]" />
            {displayRating > 0 && displayReviewCount > 0
              ? `${displayRating.toFixed(2)} (${displayReviewCount})`
              : "No rating"}
          </span>
        </div>

        <ListingMediaGallery
          media={[experience.image, ...(experience.gallery || [])].map((url) => ({
            url,
            title: experience.fileTitles?.[url],
          }))}
          title={experience.title}
        />

        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-8">
            <div>
              <h2 className="text-[22px] font-semibold text-[#171717]">
                Experience Overview
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#666666]">
                {experience.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {experience.highlights.map((item) => (
                  <Badge key={item} tone="blue">
                    {item}
                  </Badge>
                ))}
              </div>
            </div>

            {experience.itinerary && experience.itinerary.length > 0 && (
              <div>
                <h2 className="text-[22px] font-semibold text-[#171717]">
                  Day-by-Day Itinerary
                </h2>
                <div className="mt-4 space-y-3">
                  {experience.itinerary.map((step) => (
                    <div
                      key={step.day}
                      className="rounded-[12px] border border-[#E8E7E2] bg-white p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center gap-2.5">
                        <Badge tone="blue">{step.day}</Badge>
                        <h3 className="text-[16px] font-semibold text-[#171717]">
                          {step.title}
                        </h3>
                      </div>
                      <p className="mt-2 text-[14px] leading-relaxed text-[#666666]">
                        {step.summary}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h2 className="text-[22px] font-semibold text-[#171717]">
                What&apos;s Included
              </h2>
              <ul className="mt-4 space-y-2.5">
                {experience.inclusions.map((inc) => (
                  <li
                    key={inc}
                    className="flex items-start gap-2.5 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] px-4 py-3 text-[14px] text-[#171717]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#23865A]" />
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="text-[22px] font-semibold text-[#171717]">
                Meeting Point &amp; Location
              </h2>
              <p className="mt-1 mb-4 text-[14px] text-[#666666]">
                {experience.location}
              </p>
              <GoaListingsMap
                singleMode
                heightClass="h-[340px]"
                items={[
                  {
                    id: experience.id,
                    slug: experience.slug,
                    title: experience.title,
                    location: experience.location,
                    category: experience.category,
                    price: experience.pricePerPerson,
                    priceUnit: "person",
                    rating: experience.rating,
                    reviewCount: experience.reviewCount,
                    image: experience.image,
                    href: `/experiences/${experience.slug}/`,
                    lat: experience.lat,
                    lng: experience.lng,
                  },
                ]}
              />
            </div>

            {host && (
              <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-[#E8E7E2]">
                    <Image
                      src={host.avatar}
                      alt={host.name}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-[#056CB9]">
                      Experience Tripister
                    </p>
                    <h3 className="text-[17px] font-semibold text-[#171717]">
                      {host.name}
                    </h3>
                    <p className="text-[13px] text-[#666666]">{host.role}</p>
                  </div>
                </div>
                <Link
                  href={`/hosts/${host.slug}`}
                  className="text-[14px] font-semibold text-[#056CB9] hover:underline shrink-0"
                >
                  View Tripister Profile →
                </Link>
              </div>
            )}

            <ListingReviewsSection
              reviews={reviewData.reviews}
              averageRating={reviewData.averageRating}
              reviewCount={reviewData.reviewCount}
            />
          </div>

          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <ExperienceBookingWidget experience={experience} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
