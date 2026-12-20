import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Bath, BedDouble, Check, MapPin, Star, Users } from "lucide-react";
import {
  getHostByIdOrSlug,
  getPublishedStays,
  getStayBySlug,
} from "@/lib/cms";
import { Badge } from "@/components/ui/Badge";
import { StayBookingWidget } from "@/components/listings/BookingWidgets";
import { GoaListingsMap } from "@/components/map/GoaListingsMap";

export async function generateStaticParams() {
  const stays = await getPublishedStays();
  return stays.map((stay) => ({ slug: stay.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const stay = await getStayBySlug(slug);
  if (!stay) return { title: "Stay Not Found" };
  return {
    title: stay.title,
    description: stay.description,
  };
}

export default async function StayDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const stay = await getStayBySlug(slug);
  if (!stay) notFound();

  const host = await getHostByIdOrSlug(stay.hostId);

  return (
    <section className="py-10 md:py-14">
      <div className="tripistry-container">
        <div className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-[#666666]">
          <Link href="/" className="hover:text-[#056CB9]">
            Home
          </Link>
          <span>/</span>
          <Link href="/stays" className="hover:text-[#056CB9]">
            Stays
          </Link>
          <span>/</span>
          <span className="text-[#171717] font-medium">{stay.title}</span>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{stay.category}</Badge>
              <Badge tone="neutral">{stay.region}</Badge>
            </div>
            <h1 className="mt-3 text-[28px] sm:text-[38px] font-bold tracking-tight text-[#171717]">
              {stay.title}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-[14px] text-[#666666]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#056CB9]" />
                {stay.location}
              </span>
              <span className="inline-flex items-center gap-1 font-medium text-[#171717]">
                <Star className="h-4 w-4 fill-[#056CB9] text-[#056CB9]" />
                {stay.rating.toFixed(2)} ({stay.reviewCount} reviews)
              </span>
            </div>
          </div>
        </div>

        {/* Gallery */}
        <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="relative aspect-[16/10] overflow-hidden rounded-[16px] md:col-span-8 bg-[#FAF9F5]">
            <Image
              src={stay.gallery[0] || stay.image}
              alt={stay.title}
              fill
              priority
              sizes="(max-width: 768px) 100vw, 66vw"
              className="object-cover"
            />
          </div>
          <div className="grid grid-cols-2 gap-4 md:col-span-4 md:grid-cols-1">
            {stay.gallery.slice(1, 3).map((img, idx) => (
              <div
                key={`${img}-${idx}`}
                className="relative aspect-[16/10] overflow-hidden rounded-[16px] bg-[#FAF9F5]"
              >
                <Image
                  src={img}
                  alt={`${stay.title} view ${idx + 2}`}
                  fill
                  sizes="(max-width: 768px) 50vw, 33vw"
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </div>

        {/* Details & Booking Widget */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-8">
            <div className="flex flex-wrap gap-6 border-b border-[#E8E7E2] pb-6 text-[14px] font-medium text-[#171717]">
              <span className="inline-flex items-center gap-2">
                <Users className="h-4.5 w-4.5 text-[#056CB9]" />
                Up to {stay.maxGuests} Guests
              </span>
              <span className="inline-flex items-center gap-2">
                <BedDouble className="h-4.5 w-4.5 text-[#056CB9]" />
                {stay.bedrooms} Bedrooms
              </span>
              <span className="inline-flex items-center gap-2">
                <Bath className="h-4.5 w-4.5 text-[#056CB9]" />
                {stay.bathrooms} Bathrooms
              </span>
            </div>

            <div>
              <h2 className="text-[22px] font-semibold text-[#171717]">
                About This Goa Property
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-[#666666]">
                {stay.description}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {stay.highlights.map((h) => (
                  <Badge key={h} tone="blue">
                    {h}
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-[22px] font-semibold text-[#171717]">
                Included Amenities
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {stay.amenities.map((amenity) => (
                  <div
                    key={amenity}
                    className="flex items-center gap-2.5 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] px-4 py-3 text-[14px] text-[#171717]"
                  >
                    <Check className="h-4 w-4 shrink-0 text-[#23865A]" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-[22px] font-semibold text-[#171717]">
                Location
              </h2>
              <p className="mt-1 mb-4 text-[14px] text-[#666666]">
                {stay.location} ({stay.region})
              </p>
              <GoaListingsMap
                singleMode
                heightClass="h-[340px]"
                items={[
                  {
                    id: stay.id,
                    slug: stay.slug,
                    title: stay.title,
                    location: stay.location,
                    category: stay.category,
                    price: stay.pricePerNight,
                    priceUnit: "night",
                    rating: stay.rating,
                    reviewCount: stay.reviewCount,
                    image: stay.image,
                    href: `/stays/${stay.slug}/`,
                    lat: stay.lat,
                    lng: stay.lng,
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
                      Hosted by
                    </p>
                    <h3 className="text-[17px] font-semibold text-[#171717]">
                      {host.name}
                    </h3>
                    <p className="text-[13px] text-[#666666]">
                      {host.role} · Responds {host.responseTime}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/hosts/${host.slug}`}
                  className="text-[14px] font-semibold text-[#056CB9] hover:underline shrink-0"
                >
                  View Host Profile →
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-24">
              <StayBookingWidget stay={stay} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
