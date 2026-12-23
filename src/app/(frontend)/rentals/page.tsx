import { Suspense } from "react";
import type { Metadata } from "next";
import { getPageBySlug, getPublishedRentals } from "@/lib/cms";
import { RentalsCatalog } from "@/components/listings/ListingCatalogs";
import { Skeleton } from "@/components/ui/Card";

export const metadata: Metadata = {
  title: "Bikes, Self-Drive Cars, Cabs & Private Yachts in Goa",
  description:
    "Rent Royal Enfields, Honda Activa scooters, Mahindra Thar 4x4s, Mopa/Dabolim airport cabs, and private luxury yachts across Goa.",
};

export default async function RentalsPage() {
  const [rentals, page] = await Promise.all([
    getPublishedRentals(),
    getPageBySlug("rentals"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <div className="max-w-2xl mb-8">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
            {page?.heroEyebrow || "Vehicles, Cabs & Yachts"}
          </span>
          <h1 className="mt-1.5 text-[32px] sm:text-[40px] font-bold tracking-tight text-[#171717]">
            {page?.title || "Goa Bike, Car & Private Yacht Rentals"}
          </h1>
          <p className="mt-2.5 text-[15px] text-[#666666] leading-relaxed">
            {page?.heroSubtitle ||
              "Verified yellow-board tourist rentals delivered straight to your villa, flight-tracked GOX/GOI airport cabs, and licensed sunset yacht charters."}
          </p>
        </div>

        <Suspense
          fallback={
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <Skeleton className="h-[340px]" />
              <Skeleton className="h-[340px]" />
              <Skeleton className="h-[340px]" />
            </div>
          }
        >
          <RentalsCatalog items={rentals} />
        </Suspense>
      </div>
    </section>
  );
}
