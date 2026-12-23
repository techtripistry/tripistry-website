import type { Metadata } from "next";
import { getPageBySlug, getSiteSettings } from "@/lib/cms";
import { hasLexicalContent, LexicalRichText } from "@/components/cms/LexicalRichText";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description:
    "Platform Terms & Conditions governing Customers and Hosts on Tripistry Goa.",
};

export default async function TermsPage() {
  const [settings, cmsPage] = await Promise.all([
    getSiteSettings(),
    getPageBySlug("terms"),
  ]);

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container max-w-3xl space-y-6">
        <h1 className="text-[32px] font-bold text-[#171717]">
          {cmsPage?.title || "Terms & Conditions"}
        </h1>
        <p className="text-[14px] text-[#666666]">
          {settings.company} · {settings.address}
        </p>

        {hasLexicalContent(cmsPage?.content) ? (
          <LexicalRichText content={cmsPage?.content} />
        ) : (
          <div className="space-y-6 text-[15px] leading-relaxed text-[#444444]">
            <p>
              By registering, browsing, booking, or listing on Tripistry, you
              agree to comply with these Terms &amp; Conditions and our Privacy and
              Refund Policies.
            </p>

            <div className="space-y-2">
              <h2 className="text-[20px] font-bold text-[#171717]">
                1. Terms for Customers
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  Customers must provide accurate contact details (name, email,
                  mobile number) and valid government ID at check-in or activity
                  reporting.
                </li>
                <li>
                  Self-drive vehicle renters must hold a valid driving license at
                  handover. Marine activities and yacht charters are subject to
                  Captain of Ports and Goa coastal weather clearances.
                </li>
                <li>
                  Bookings are confirmed only upon verified payment through our
                  authorized payment gateway. Infants under 2 are included free of
                  charge wherever supported by the listing.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="text-[20px] font-bold text-[#171717]">
                2. Terms for Hosts
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Host Approval &amp; Role:</strong> All host
                  registrations undergo verification by Tripistry Administration.
                  Only approved hosts may publish or manage external listings.
                </li>
                <li>
                  <strong>Listing Accuracy &amp; Rights:</strong> Hosts warrant
                  that all uploaded property details, pricing, availability
                  blackouts, images, videos, and trade/ownership documents are
                  accurate and legally authorized.
                </li>
                <li>
                  <strong>Commission &amp; Settlements:</strong> External host
                  listings are subject to the applicable service-type platform
                  commission configured by Tripistry Admin. Net host payouts are
                  settled to the host&apos;s verified payout account after booking
                  confirmation and applicable deductions.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="text-[20px] font-bold text-[#171717]">
                3. Account Security &amp; Prohibited Conduct
              </h2>
              <p>
                Users must keep account credentials confidential and may not
                attempt to bypass platform authorization, manipulate ownership or
                commission parameters, or upload unlawful content. Violations may
                result in account suspension. Support:{" "}
                <span className="font-semibold text-[#056CB9]">
                  {settings.supportEmail}
                </span>{" "}
                | <span className="font-semibold text-[#056CB9]">info@tripistry.in</span>.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
