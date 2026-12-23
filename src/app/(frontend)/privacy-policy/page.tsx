import type { Metadata } from "next";
import { getPageBySlug, getSiteSettings } from "@/lib/cms";
import { hasLexicalContent, LexicalRichText } from "@/components/cms/LexicalRichText";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "DPDP Act 2023 and IT Act SPDI compliant Privacy Policy for Customers and Hosts on Tripistry Private Limited.",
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

        {hasLexicalContent(cmsPage?.content) ? (
          <LexicalRichText content={cmsPage?.content} />
        ) : (
          <div className="space-y-6 text-[15px] leading-relaxed text-[#444444]">
            <p>
              Tripistry Private Limited (&ldquo;Tripistry&rdquo;, &ldquo;we&rdquo;, &ldquo;our&rdquo;) processes
              personal data in accordance with the <strong>Digital Personal Data
              Protection Act, 2023 (DPDP Act)</strong> and the{" "}
              <strong>Information Technology Act, 2000 (SPDI Rules, 2011)</strong>.
              This policy explains how personal information is collected, used,
              stored, protected, and shared for both <strong>Customers</strong> and{" "}
              <strong>Hosts</strong>.
            </p>

            <div className="space-y-2">
              <h2 className="text-[20px] font-bold text-[#171717]">
                1. Information Collected from Customers
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Identity &amp; Contact Data:</strong> Full name, email
                  address, mobile number (with country code), and city provided
                  during registration or checkout.
                </li>
                <li>
                  <strong>Booking &amp; Itinerary Data:</strong> Selected stays,
                  experiences, rentals, travel dates, guest breakdown (adults,
                  children, infants), special notes, and wishlist favorites.
                </li>
                <li>
                  <strong>Payment References (Zero Card/UPI Storage):</strong>{" "}
                  Online payments are processed directly inside Razorpay&apos;s
                  PCI-DSS compliant Checkout modal. Tripistry never collects or
                  stores card numbers, CVVs, or UPI PINs; we store only safe
                  transaction references (Order ID, Payment ID, and status).
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="text-[20px] font-bold text-[#171717]">
                2. Information Collected from Hosts
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Host Onboarding &amp; Profile Data:</strong> Full name,
                  verified email, mobile/WhatsApp number, city/Goa location,
                  offering categories, profile photo, and property media/documents
                  (with file titles).
                </li>
                <li>
                  <strong>Payout &amp; KYC Data:</strong> Bank account holder
                  name, bank name, account number, IFSC code, optional UPI ID, PAN,
                  optional GSTIN, and KYC verification documents collected with
                  explicit consent for identity verification, tax/TDS compliance,
                  and booking settlements.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="text-[20px] font-bold text-[#171717]">
                3. How Data Is Stored, Protected &amp; Shared
              </h2>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong>Encryption &amp; Access Control:</strong> Passwords are
                  hashed using cryptographic <code>scrypt</code>; sensitive host
                  bank account numbers, PANs, and UPI IDs are encrypted at rest
                  using <strong>AES-256-GCM</strong> and displayed only in masked
                  form (e.g., <code>••••1234</code>).
                </li>
                <li>
                  <strong>Private KYC Document Storage:</strong> Verification
                  documents are stored outside public web directories and served
                  only to the owning Host and authorized Tripistry Administrators.
                </li>
                <li>
                  <strong>Data Sharing:</strong> Customer contact details for a
                  confirmed booking are shared strictly with the respective Host
                  for trip coordination. Payment data is shared only with our
                  configured payment gateway (Razorpay) and statutory tax
                  authorities when legally required. We never sell personal data.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <h2 className="text-[20px] font-bold text-[#171717]">
                4. Your Rights &amp; Data Requests
              </h2>
              <p>
                Under the DPDP Act, Customers and Hosts may request access,
                correction, or deletion of personal data (subject to statutory tax
                and booking-record retention obligations) by emailing{" "}
                <span className="font-semibold text-[#056CB9]">
                  {settings.supportEmail}
                </span>{" "}
                or <span className="font-semibold text-[#056CB9]">info@tripistry.in</span>.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
