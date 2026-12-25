import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Check, MapPin, Star } from "lucide-react";
import { getProductBySlug, getPublishedProducts } from "@/lib/cms";
import { Badge } from "@/components/ui/Badge";
import { StorePurchaseWidget } from "@/components/listings/BookingWidgets";
import { ListingMediaGallery } from "@/components/listings/ListingMediaGallery";
import { EarnerShareBar } from "@/components/listings/EarnerShareBar";
import { ListingReviewsSection } from "@/components/listings/ListingReviewsSection";
import { getListingReviews } from "@/lib/reviews";

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  const products = await getPublishedProducts();
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product Not Found" };
  return {
    title: product.title,
    description: product.description,
  };
}

export default async function StoreDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const reviewData = await getListingReviews(product.slug);
  const displayRating =
    reviewData.reviewCount > 0 ? reviewData.averageRating : product.rating;
  const displayReviewCount =
    reviewData.reviewCount > 0 ? reviewData.reviewCount : product.reviewCount;

  return (
    <section className="py-10 md:py-14">
      <div className="tripistry-container">
        <div className="mb-6 flex flex-wrap items-center gap-2 text-[13px] text-[#666666]">
          <Link href="/" className="hover:text-[#056CB9]">
            Home
          </Link>
          <span>/</span>
          <Link href="/store" className="hover:text-[#056CB9]">
            Tripistry Store
          </Link>
          <span>/</span>
          <span className="text-[#171717] font-medium">{product.title}</span>
        </div>

        <div className="mb-6">
          <EarnerShareBar
            listingType="store"
            listingSlug={product.slug}
            listingTitle={product.title}
          />
        </div>

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <ListingMediaGallery
              media={[product.image]}
              title={product.title}
              aspectClassName="aspect-[4/3]"
            />
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue">{product.category}</Badge>
              {product.badge && <Badge tone="sand">{product.badge}</Badge>}
            </div>

            <div>
              <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight text-[#171717]">
                {product.title}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-4 text-[14px] text-[#666666]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#056CB9]" />
                  {product.origin}
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-[#171717]">
                  <Star className="h-4 w-4 fill-[#056CB9] text-[#056CB9]" />
                  {displayRating > 0 && displayReviewCount > 0
                    ? `${displayRating.toFixed(2)} (${displayReviewCount})`
                    : "No rating"}
                </span>
              </div>
            </div>

            <p className="text-[15px] leading-relaxed text-[#666666]">
              {product.description}
            </p>

            <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 space-y-2">
              <p className="text-[13px] font-semibold text-[#171717]">
                Craft &amp; Pack Details ({product.weightOrSize})
              </p>
              <ul className="space-y-1.5">
                {product.details.map((d) => (
                  <li
                    key={d}
                    className="flex items-start gap-2 text-[14px] text-[#666666]"
                  >
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#23865A]" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
            </div>

            <StorePurchaseWidget product={product} />
          </div>
        </div>

        <div className="mt-10">
          <ListingReviewsSection
            reviews={reviewData.reviews}
            averageRating={reviewData.averageRating}
            reviewCount={reviewData.reviewCount}
          />
        </div>
      </div>
    </section>
  );
}
