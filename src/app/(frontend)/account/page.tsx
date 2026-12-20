import { Suspense } from "react";
import type { Metadata } from "next";
import { getPublishedExperiences, getPublishedStays } from "@/lib/cms";
import { AccountDashboardClient } from "@/components/pages/AccountDashboardClient";

export const metadata: Metadata = {
  title: "My Goa Account",
  description: "View your saved Goa stays, experiences, and local demo bookings.",
};

export default async function AccountPage() {
  const [stays, experiences] = await Promise.all([
    getPublishedStays(),
    getPublishedExperiences(),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <Suspense
          fallback={
            <div className="h-64 animate-pulse rounded-[16px] bg-[#FAF9F5]" />
          }
        >
          <AccountDashboardClient stays={stays} experiences={experiences} />
        </Suspense>
      </div>
    </section>
  );
}
