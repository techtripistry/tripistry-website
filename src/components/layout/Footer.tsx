"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronDown, Mail, MapPin, Phone } from "lucide-react";

export interface FooterSettings {
  company: string;
  tagline: string;
  logoUrl?: string;
  address: string;
  phone: string;
  email: string;
  supportEmail?: string;
  hours?: string;
  footerHeadings?: {
    exploreHeading: string;
    blogHeading: string;
    companyHeading: string;
  };
  socialLinks?: Array<{ label: string; href: string }>;
  footerLinks: {
    explore: Array<{ label: string; href: string }>;
    blog: Array<{ label: string; href: string }>;
    company: Array<{ label: string; href: string }>;
  };
}

export function Footer({ settings }: { settings: FooterSettings }) {
  const { footerLinks } = settings;
  const headings = settings.footerHeadings ?? {
    exploreHeading: "Explore Goa",
    blogHeading: "Travel Journal",
    companyHeading: "Company & Support",
  };
  const socialLinks = settings.socialLinks ?? [
    { label: "Instagram", href: "https://www.instagram.com/" },
    { label: "Facebook", href: "https://www.facebook.com/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/" },
  ];
  const [openSection, setOpenSection] = useState<string | null>("explore");

  const menuSections = [
    {
      id: "explore",
      heading: headings.exploreHeading,
      links: footerLinks.explore,
      colSpan: "lg:col-span-3",
    },
    {
      id: "blog",
      heading: headings.blogHeading,
      links: footerLinks.blog,
      colSpan: "lg:col-span-2",
    },
    {
      id: "company",
      heading: headings.companyHeading,
      links: [
        ...footerLinks.company,
        ...(footerLinks.company.some((l) => l.href === "/become-an-earner")
          ? []
          : [{ label: "Become an Earner", href: "/become-an-earner" }]),
        ...(footerLinks.company.some((l) => l.href === "/earner-login")
          ? []
          : [{ label: "Earner Login", href: "/earner-login" }]),
      ],
      colSpan: "lg:col-span-3",
    },
  ];

  return (
    <footer className="border-t border-[#E8E7E2] bg-[#FAF9F5] text-[#171717]">
      <div className="tripistry-container pt-14 pb-28 md:pt-16 lg:pb-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand & Goa HQ */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center">
              <Image
                src={settings.logoUrl || "/images/logo.png"}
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

          {/* Expandable on mobile, open grid on desktop */}
          {menuSections.map((sec) => {
            const isOpen = openSection === sec.id;
            return (
              <div
                key={sec.id}
                className={`${sec.colSpan} border-b border-[#E8E7E2] pb-3 md:border-b-0 md:pb-0`}
              >
                <button
                  type="button"
                  suppressHydrationWarning
                  onClick={() =>
                    setOpenSection((prev) => (prev === sec.id ? null : sec.id))
                  }
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between py-2 text-left text-[14px] font-semibold uppercase tracking-wider text-[#171717] md:hidden cursor-pointer"
                >
                  <span>{sec.heading}</span>
                  <ChevronDown
                    className={`h-4 w-4 text-[#666666] transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                <h3 className="hidden text-[14px] font-semibold uppercase tracking-wider text-[#171717] md:block md:mb-3.5">
                  {sec.heading}
                </h3>
                <ul
                  className={`space-y-2.5 overflow-hidden transition-all duration-200 md:block ${
                    isOpen ? "mt-2 max-h-96 opacity-100" : "max-h-0 opacity-0 md:max-h-none md:opacity-100"
                  }`}
                >
                  {sec.links.map((item) => (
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
            );
          })}
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col gap-4 border-t border-[#E8E7E2] pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px] text-[#666666]">
            © {new Date().getFullYear()} {settings.company}. All rights
            reserved.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {socialLinks.map((social) => (
              <a
                key={`${social.label}-${social.href}`}
                href={social.href}
                target="_blank"
                rel="noreferrer"
                aria-label={`Tripistry on ${social.label}`}
                className="rounded-[8px] border border-[#E8E7E2] bg-white px-3 py-1.5 text-[12px] font-medium text-[#666666] transition-colors hover:border-[#056CB9] hover:text-[#056CB9]"
              >
                {social.label}
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
