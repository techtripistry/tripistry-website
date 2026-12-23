"use client";

import Image from "next/image";
import Link from "next/link";
import {
  BadgeCheck,
  BedDouble,
  Calendar,
  Clock,
  Heart,
  MapPin,
  ShoppingBag,
  Star,
  Users,
} from "lucide-react";
import type { BlogPost, Experience, Host, Rental, Stay, StoreProduct } from "@/types";
import { useTripistry } from "@/context/TripistryProvider";
import { cn, formatDateShort, formatINR } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";

export function StayCard({ stay }: { stay: Stay }) {
  const { isFavorite, toggleFavorite, hydrated } = useTripistry();
  const saved = hydrated && isFavorite(stay.slug);

  return (
    <Card className="group flex h-full flex-col">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FAF9F5]">
        <Link href={`/stays/${stay.slug}`} className="block h-full w-full">
          <Image
            src={stay.image}
            alt={stay.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        </Link>
        <div className="absolute top-3 left-3">
          <Badge tone="sand">{stay.category}</Badge>
        </div>
        <button
          type="button"
          onClick={() => toggleFavorite(stay.slug, stay.title)}
          aria-label={saved ? `Remove ${stay.title} from saved` : `Save ${stay.title}`}
          className={cn(
            "absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E7E2] bg-white/95 transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer",
            saved ? "text-[#056CB9] border-[#056CB9]/30" : "text-[#666666] hover:text-[#171717]"
          )}
        >
          <Heart
            key={saved ? "saved" : "unsaved"}
            className={cn("h-4 w-4", saved && "fill-current animate-heart-pop")}
          />
        </button>
      </div>

      <Link href={`/stays/${stay.slug}`} className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#666666]">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#056CB9]" />
            {stay.location}
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 text-[#171717]">
            <Star className="h-3.5 w-3.5 fill-[#056CB9] text-[#056CB9]" />
            {stay.rating > 0 && stay.reviewCount > 0 ? (
              <>
                {stay.rating.toFixed(2)}
                <span className="text-[#929292]">({stay.reviewCount})</span>
              </>
            ) : (
              <span className="text-[#929292]">No rating</span>
            )}
          </span>
        </div>

        <h3 className="mt-2 text-[18px] font-semibold leading-snug text-[#171717] transition-colors group-hover:text-[#056CB9]">
          {stay.title}
        </h3>

        <div className="mt-3 mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[#666666]">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3.5 w-3.5 text-[#929292]" />
            Up to {stay.maxGuests} guests
          </span>
          <span className="inline-flex items-center gap-1">
            <BedDouble className="h-3.5 w-3.5 text-[#929292]" />
            {stay.bedrooms} {stay.bedrooms === 1 ? "Bedroom" : "Bedrooms"}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[#E8E7E2] pt-3.5">
          <div>
            <span className="text-[18px] font-bold text-[#171717]">
              {formatINR(stay.pricePerNight)}
            </span>
            <span className="text-[13px] text-[#666666]"> / night</span>
          </div>
          <span className="inline-block text-[13px] font-semibold text-[#056CB9] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:underline">
            View details
          </span>
        </div>
      </Link>
    </Card>
  );
}

export function ExperienceCard({ experience }: { experience: Experience }) {
  const { isFavorite, toggleFavorite, hydrated } = useTripistry();
  const saved = hydrated && isFavorite(experience.slug);

  return (
    <Card className="group flex h-full flex-col">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FAF9F5]">
        <Link href={`/experiences/${experience.slug}`} className="block h-full w-full">
          <Image
            src={experience.image}
            alt={experience.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            className="object-cover transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        </Link>
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <Badge tone="sand">{experience.category}</Badge>
          {experience.badge && <Badge tone="blue">{experience.badge}</Badge>}
        </div>
        <button
          type="button"
          onClick={() => toggleFavorite(experience.slug, experience.title)}
          aria-label={
            saved ? `Remove ${experience.title} from saved` : `Save ${experience.title}`
          }
          className={cn(
            "absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full border border-[#E8E7E2] bg-white/95 transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer",
            saved ? "text-[#056CB9] border-[#056CB9]/30" : "text-[#666666] hover:text-[#171717]"
          )}
        >
          <Heart
            key={saved ? "saved" : "unsaved"}
            className={cn("h-4 w-4", saved && "fill-current animate-heart-pop")}
          />
        </button>
      </div>

      <Link
        href={`/experiences/${experience.slug}`}
        className="flex flex-1 flex-col p-4 sm:p-5"
      >
        <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#666666]">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#056CB9]" />
            {experience.location}
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 text-[#171717]">
            <Star className="h-3.5 w-3.5 fill-[#056CB9] text-[#056CB9]" />
            {experience.rating > 0 && experience.reviewCount > 0 ? (
              experience.rating.toFixed(2)
            ) : (
              <span className="text-[#929292]">No rating</span>
            )}
          </span>
        </div>

        <h3 className="mt-2 text-[17px] font-semibold leading-snug text-[#171717] transition-colors group-hover:text-[#056CB9]">
          {experience.title}
        </h3>

        <div className="mt-2.5 mb-4 flex items-center gap-3 text-[13px] text-[#666666]">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-[#929292]" />
            {experience.duration}
          </span>
          <span>·</span>
          <span>{experience.groupSize}</span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[#E8E7E2] pt-3.5">
          <div>
            <span className="text-[18px] font-bold text-[#171717]">
              {formatINR(experience.pricePerPerson)}
            </span>
            <span className="text-[13px] text-[#666666]"> / person</span>
          </div>
          <span className="inline-block text-[13px] font-semibold text-[#056CB9] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:underline">
            View details
          </span>
        </div>
      </Link>
    </Card>
  );
}

export function RentalCard({ rental }: { rental: Rental }) {
  return (
    <Card className="group flex h-full flex-col">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FAF9F5]">
        <Link href={`/rentals/${rental.slug}`} className="block h-full w-full">
          <Image
            src={rental.image}
            alt={rental.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        </Link>
        <div className="absolute top-3 left-3 flex gap-1.5">
          <Badge tone="sand">{rental.category}</Badge>
          {rental.badge && <Badge tone="blue">{rental.badge}</Badge>}
        </div>
      </div>

      <Link href={`/rentals/${rental.slug}`} className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-[12px] font-medium text-[#666666]">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#056CB9]" />
            {rental.location}
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 text-[#171717]">
            <Star className="h-3.5 w-3.5 fill-[#056CB9] text-[#056CB9]" />
            {rental.rating > 0 && rental.reviewCount > 0 ? (
              rental.rating.toFixed(2)
            ) : (
              <span className="text-[#929292]">No rating</span>
            )}
          </span>
        </div>

        <h3 className="mt-2 text-[18px] font-semibold leading-snug text-[#171717] transition-colors group-hover:text-[#056CB9]">
          {rental.title}
        </h3>

        <p className="mt-2 mb-4 text-[13px] text-[#666666] line-clamp-2">
          {rental.specs.join(" · ")}
        </p>

        <div className="mt-auto flex items-center justify-between border-t border-[#E8E7E2] pt-3.5">
          <div>
            <span className="text-[18px] font-bold text-[#171717]">
              {formatINR(rental.price)}
            </span>
            <span className="text-[13px] text-[#666666]"> / {rental.priceUnit}</span>
          </div>
          <span className="text-[13px] font-semibold text-[#056CB9]">
            {rental.capacity}
          </span>
        </div>
      </Link>
    </Card>
  );
}

export function StoreCard({ product }: { product: StoreProduct }) {
  const { addToCart } = useTripistry();

  return (
    <Card className="group flex h-full flex-col">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#FAF9F5]">
        <Link href={`/store/${product.slug}`} className="block h-full w-full">
          <Image
            src={product.image}
            alt={product.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
        </Link>
        <div className="absolute top-3 left-3 flex gap-1.5">
          <Badge tone="sand">{product.category}</Badge>
          {product.badge && <Badge tone="blue">{product.badge}</Badge>}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-[12px] text-[#666666]">
          <span className="truncate">{product.origin}</span>
          <span className="inline-flex items-center gap-1 shrink-0 font-medium text-[#171717]">
            <Star className="h-3.5 w-3.5 fill-[#056CB9] text-[#056CB9]" />
            {product.rating > 0 && product.reviewCount > 0 ? (
              product.rating.toFixed(2)
            ) : (
              <span className="text-[#929292]">No rating</span>
            )}
          </span>
        </div>

        <Link href={`/store/${product.slug}`}>
          <h3 className="mt-2 text-[17px] font-semibold leading-snug text-[#171717] transition-colors group-hover:text-[#056CB9]">
            {product.title}
          </h3>
        </Link>

        <p className="mt-1.5 mb-4 text-[13px] text-[#666666]">{product.weightOrSize}</p>

        <div className="mt-auto flex items-center justify-between border-t border-[#E8E7E2] pt-3.5">
          <div className="flex items-baseline gap-2">
            <span className="text-[18px] font-bold text-[#171717]">
              {formatINR(product.price)}
            </span>
            {product.compareAtPrice && (
              <span className="text-[13px] text-[#929292] line-through">
                {formatINR(product.compareAtPrice)}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              addToCart({
                kind: "store",
                itemId: product.id,
                slug: product.slug,
                title: product.title,
                subtitle: product.origin,
                image: product.image,
                unitPrice: product.price,
                quantity: 1,
                metaLabel: product.weightOrSize,
              })
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-[#EAF4FB] px-3 text-[13px] font-semibold text-[#056CB9] transition-all duration-150 hover:bg-[#056CB9] hover:text-white active:scale-[0.96] cursor-pointer"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
      </div>
    </Card>
  );
}

export function HostCard({ host }: { host: Host }) {
  return (
    <Card className="group flex h-full flex-col p-5">
      <div className="flex items-start gap-3.5">
        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border-2 border-[#EAF4FB]">
          <Image
            src={host.avatar}
            alt={host.name}
            fill
            sizes="56px"
            className="object-cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="text-[16px] font-semibold leading-snug text-[#171717]">
              {host.name}
            </h3>
            {host.verified && (
              <BadgeCheck
                className="h-4 w-4 shrink-0 text-[#056CB9]"
                aria-label="Verified Goa Tripistier"
              />
            )}
          </div>
          <p className="mt-0.5 text-[13px] font-medium leading-snug text-[#056CB9]">
            {host.role}
          </p>
          <p className="mt-0.5 truncate text-[12px] text-[#666666]">
            {host.location}
          </p>
        </div>
      </div>

      <p className="mt-4 min-h-[66px] text-[14px] leading-relaxed text-[#666666] line-clamp-3">
        {host.bio}
      </p>

      <div className="mt-4 mb-5 flex flex-wrap gap-1.5 min-h-[54px] content-start">
        {host.specialties.slice(0, 4).map((spec) => (
          <Badge key={spec} tone="neutral">
            {spec}
          </Badge>
        ))}
      </div>

      <div className="mt-auto flex items-center justify-between border-t border-[#E8E7E2] pt-3.5 text-[13px]">
        <span className="inline-flex items-center gap-1 font-medium text-[#171717]">
          <Star className="h-3.5 w-3.5 fill-[#056CB9] text-[#056CB9]" />
          {host.rating > 0 && host.reviewCount > 0 ? (
            `${host.rating.toFixed(2)} (${host.reviewCount})`
          ) : (
            <span className="text-[#929292]">No rating</span>
          )}
        </span>
        <Link
          href={`/hosts/${host.slug}`}
          className="inline-block font-semibold text-[#056CB9] transition-transform duration-200 group-hover:translate-x-0.5 hover:underline"
        >
          View Profile →
        </Link>
      </div>
    </Card>
  );
}

export function BlogCard({ post }: { post: BlogPost }) {
  return (
    <Card className="group flex h-full flex-col">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#FAF9F5]">
        <Link href={`/blog/${post.slug}`} className="block h-full w-full">
          <Image
            src={post.image}
            alt={post.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
            className="object-cover transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
          />
        </Link>
        <div className="absolute top-3 left-3">
          <Badge tone="blue">{post.category}</Badge>
        </div>
      </div>

      <Link href={`/blog/${post.slug}`} className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[12px] font-medium text-[#929292]">
          <Calendar className="h-3.5 w-3.5 text-[#056CB9]" />
          <span>{formatDateShort(post.publishedAt)}</span>
          <span>·</span>
          <span>{post.readTime}</span>
        </div>

        <h3 className="mt-2 text-[17px] font-semibold leading-snug text-[#171717] transition-colors group-hover:text-[#056CB9]">
          {post.title}
        </h3>

        <p className="mt-2 mb-4 text-[14px] leading-relaxed text-[#666666] line-clamp-2">
          {post.excerpt}
        </p>

        <span className="mt-auto inline-block border-t border-[#E8E7E2] pt-3.5 text-[13px] font-semibold text-[#056CB9] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:underline">
          Read Goa Guide →
        </span>
      </Link>
    </Card>
  );
}
