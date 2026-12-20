import Image from "next/image";
import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";

export interface FooterSettings {
  company: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  supportEmail?: string;
  hours?: string;
  footerLinks: {
    explore: Array<{ label: string; href: string }>;
    blog: Array<{ label: string; href: string }>;
    company: Array<{ label: string; href: string }>;
  };
}

export function Footer({ settings }: { settings: FooterSettings }) {
  const { footerLinks } = settings;

  return (
    <footer className="border-t border-[#E8E7E2] bg-[#FAF9F5] text-[#171717]">
      <div className="tripistry-container py-14 md:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Goa HQ */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center">
              <Image
                src="/images/logo.png"
                alt={settings.company}
                width={170}
                height={53}
                className="h-10 sm:h-11 w-auto object-contain"
              />
            </Link>

            <p className="max-w-sm text-[14px] leading-relaxed text-[#666666]">
              {settings.tagline} Curating luxury villas, coastal adventures,
              private yachts, and authentic Goan hospitality across North &amp;
              South Goa.
            </p>

            <div className="space-y-2.5 pt-1 text-[13px] text-[#666666]">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#056CB9]" />
                <span>{settings.address}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#056CB9]" />
                <a
                  href={`tel:${settings.phone.replace(/[^+\d]/g, "")}`}
                  className="hover:text-[#056CB9] transition-colors"
                >
                  {settings.phone}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-[#056CB9]" />
                <a
                  href={`mailto:${settings.email}`}
                  className="hover:text-[#056CB9] transition-colors"
                >
                  {settings.email}
                </a>
              </div>
            </div>
          </div>

          {/* Explore */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="text-[14px] font-semibold uppercase tracking-wider text-[#171717]">
              Explore Goa
            </h3>
            <ul className="space-y-2.5">
              {footerLinks.explore.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[14px] text-[#666666] transition-colors duration-150 hover:text-[#056CB9]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Blog */}
          <div className="lg:col-span-2 space-y-3.5">
            <h3 className="text-[14px] font-semibold uppercase tracking-wider text-[#171717]">
              Travel Journal
            </h3>
            <ul className="space-y-2.5">
              {footerLinks.blog.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[14px] text-[#666666] transition-colors duration-150 hover:text-[#056CB9]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Company & Legal */}
          <div className="lg:col-span-3 space-y-3.5">
            <h3 className="text-[14px] font-semibold uppercase tracking-wider text-[#171717]">
              Company &amp; Support
            </h3>
            <ul className="space-y-2.5">
              {footerLinks.company.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-[14px] text-[#666666] transition-colors duration-150 hover:text-[#056CB9]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col gap-4 border-t border-[#E8E7E2] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-[#666666]">
            © {new Date().getFullYear()} {settings.company}. All rights
            reserved.
          </p>

          <div className="flex items-center gap-3">
            <a
              href="https://www.instagram.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Tripistry on Instagram"
              className="rounded-[8px] border border-[#E8E7E2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#666666] transition-colors hover:border-[#056CB9] hover:text-[#056CB9]"
            >
              Instagram
            </a>
            <a
              href="https://www.facebook.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Tripistry on Facebook"
              className="rounded-[8px] border border-[#E8E7E2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#666666] transition-colors hover:border-[#056CB9] hover:text-[#056CB9]"
            >
              Facebook
            </a>
            <a
              href="https://www.linkedin.com/"
              target="_blank"
              rel="noreferrer"
              aria-label="Tripistry on LinkedIn"
              className="rounded-[8px] border border-[#E8E7E2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#666666] transition-colors hover:border-[#056CB9] hover:text-[#056CB9]"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
