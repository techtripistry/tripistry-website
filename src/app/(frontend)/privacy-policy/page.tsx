import type { Metadata } from "next";
import { getPageBySlug, getSiteSettings } from "@/lib/cms";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Privacy practices for Tripistry Private Limited.",
};

export default async function PrivacyPolicyPage() {
  const [settings, cmsPage] = await Promise.all([
    getSiteSettings(),
    getPageBySlug("privacy-policy"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container max-w-3xl space-y-6">
        <h1 className="text-[32px] font-bold text-[#171717]">
          {cmsPage?.title || "Privacy Policy"}
        </h1>
        <p className="text-[14px] text-[#666666]">
          {cmsPage?.lastUpdatedLabel || "Effective Date: December 2026"} ·{" "}
          {settings.company}
        </p>
        <div className="space-y-4 text-[15px] leading-relaxed text-[#666666]">
          <p>
            Tripistry respects your privacy and collects only the information
            needed to coordinate Goa stays, experiences, vehicle rentals, yacht
            charters, and store orders.
          </p>
          <p>
            In this static frontend build, preferences such as your cart, saved
            wishlist, and demo booking previews are stored strictly in your own
            browser&apos;s local storage and are never transmitted to any server.
          </p>
          <p>
            For data access or account deletion inquiries, contact{" "}
            <span className="font-medium text-[#056CB9]">
              {settings.supportEmail}
            </span>{" "}
            or visit {settings.address}.
          </p>
        </div>
      </div>
    </section>
  );
}
