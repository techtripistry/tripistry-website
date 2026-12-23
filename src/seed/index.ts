import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import nextEnv from "@next/env";
import { getPayload } from "payload";
import {
  BLOG_POSTS,
  CONTACT_INFO,
  CURATED_COLLECTIONS,
  EXPERIENCE_CATEGORIES,
  EXPERIENCES,
  EXPLORE_GOA_EXPERIENCES,
  FOOTER_LINKS,
  HEADER_NAV,
  HOSTS,
  RENTALS,
  STAYS,
  STORE_PRODUCTS,
} from "../data";
import { GOA_REELS } from "../data/reels";
import { slugify } from "../payload/fields";

const GOA_REGIONS = [
  "North Goa",
  "South Goa",
  "Anjuna & Vagator",
  "Assagao & Siolim",
  "Candolim & Calangute",
  "Panjim & Old Goa",
  "Palolem & Agonda",
  "Western Ghats",
];

function mimeFromExt(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".png") return "image/png";
  if (ext === ".webp") return "image/webp";
  if (ext === ".avif") return "image/avif";
  return "image/jpeg";
}

async function seed() {
  const { loadEnvConfig } = nextEnv;
  loadEnvConfig(process.cwd());
  const { default: configPromise } = await import("../../payload.config");
  const payload = await getPayload({ config: configPromise });
  const mediaCache = new Map<string, string>();
  const regionMap = new Map<string, string>();
  const hostMap = new Map<string, string>();

  async function ensureMedia(publicPath: string, alt: string): Promise<string> {
    const existingId = mediaCache.get(publicPath);
    if (existingId) return existingId;

    const absPath = path.join(process.cwd(), "public", publicPath.replace(/^\//, ""));
    const buffer = fs.readFileSync(absPath);
    const checksum = crypto.createHash("sha256").update(buffer).digest("hex");

    const found = await payload.find({
      collection: "media",
      where: { sourceChecksum: { equals: checksum } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) {
      const id = String(found.docs[0].id);
      mediaCache.set(publicPath, id);
      return id;
    }

    const created = await payload.create({
      collection: "media",
      data: { alt, sourceChecksum: checksum },
      file: {
        data: buffer,
        name: path.basename(absPath),
        mimetype: mimeFromExt(absPath),
        size: buffer.byteLength,
      },
      overrideAccess: true,
    });
    const id = String(created.id);
    mediaCache.set(publicPath, id);
    return id;
  }

  // 1. Regions
  for (let i = 0; i < GOA_REGIONS.length; i++) {
    const name = GOA_REGIONS[i];
    const slug = slugify(name);
    const found = await payload.find({
      collection: "regions",
      where: { slug: { equals: slug } },
      limit: 1,
      overrideAccess: true,
    });
    const doc =
      found.docs[0] ??
      (await payload.create({
        collection: "regions",
        data: { name, slug, active: true, sortOrder: i },
        overrideAccess: true,
      }));
    regionMap.set(name, String(doc.id));
  }

  // 2. Hosts
  for (const host of HOSTS) {
    const avatar = await ensureMedia(host.avatar, `${host.name} avatar`);
    const coverImage = await ensureMedia(host.coverImage, `${host.name} cover`);
    const found = await payload.find({
      collection: "hosts",
      where: { slug: { equals: host.slug } },
      limit: 1,
      overrideAccess: true,
    });
    const doc =
      found.docs[0] ??
      (await payload.create({
        collection: "hosts",
        data: {
          slug: host.slug,
          externalRefId: host.id,
          name: host.name,
          role: host.role,
          location: host.location,
          memberSince: host.memberSince,
          responseTime: host.responseTime,
          verified: host.verified,
          avatar,
          coverImage,
          bio: host.bio,
          languages: host.languages.map((value) => ({ value })),
          specialties: host.specialties.map((value) => ({ value })),
          editorialMetrics: {
            ratingDisplay: host.rating,
            reviewCountDisplay: host.reviewCount,
          },
          _status: "published",
        },
        overrideAccess: true,
      }));
    hostMap.set(host.id, String(doc.id));
    hostMap.set(host.slug, String(doc.id));
  }

  const defaultHostId = hostMap.values().next().value!;

  // 3. Stays
  for (const stay of STAYS) {
    const found = await payload.find({
      collection: "stays",
      where: { slug: { equals: stay.slug } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) continue;
    const coverImage = await ensureMedia(stay.image, stay.title);
    const gallery = await Promise.all(
      stay.gallery.map(async (img) => ({
        image: await ensureMedia(img, `${stay.title} photo`),
      }))
    );
    await payload.create({
      collection: "stays",
      data: {
        slug: stay.slug,
        externalRefId: stay.id,
        title: stay.title,
        category: stay.category,
        region: regionMap.get(stay.region)!,
        location: stay.location,
        host: hostMap.get(stay.hostId) || defaultHostId,
        displayPricePerNight: stay.pricePerNight,
        maxGuests: stay.maxGuests,
        bedrooms: stay.bedrooms,
        bathrooms: stay.bathrooms,
        featured: stay.featured,
        instantBookLabel: stay.instantBook,
        coverImage,
        gallery,
        description: stay.description,
        highlights: stay.highlights.map((value) => ({ value })),
        amenities: stay.amenities.map((value) => ({ value })),
        cancellationPolicy: stay.cancellationPolicy,
        geo: { lat: stay.lat, lng: stay.lng },
        editorialMetrics: {
          ratingDisplay: stay.rating,
          reviewCountDisplay: stay.reviewCount,
        },
        _status: "published",
      },
      overrideAccess: true,
    });
  }

  // 4. Experiences
  for (const exp of EXPERIENCES) {
    const found = await payload.find({
      collection: "experiences",
      where: { slug: { equals: exp.slug } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) continue;
    const coverImage = await ensureMedia(exp.image, exp.title);
    const gallery = await Promise.all(
      exp.gallery.map(async (img) => ({
        image: await ensureMedia(img, `${exp.title} photo`),
      }))
    );
    await payload.create({
      collection: "experiences",
      data: {
        slug: exp.slug,
        externalRefId: exp.id,
        title: exp.title,
        category: exp.category,
        region: regionMap.get(exp.region)!,
        location: exp.location,
        host: hostMap.get(exp.hostId) || defaultHostId,
        displayPricePerPerson: exp.pricePerPerson,
        duration: exp.duration,
        groupSize: exp.groupSize,
        badge: exp.badge,
        featured: exp.featured,
        coverImage,
        gallery,
        description: exp.description,
        timeSlots: exp.timeSlots.map((value) => ({ value })),
        inclusions: exp.inclusions.map((value) => ({ value })),
        highlights: exp.highlights.map((value) => ({ value })),
        itinerary: exp.itinerary?.map((s) => ({
          day: s.day,
          title: s.title,
          summary: s.summary,
        })),
        geo: { lat: exp.lat, lng: exp.lng },
        editorialMetrics: {
          ratingDisplay: exp.rating,
          reviewCountDisplay: exp.reviewCount,
        },
        _status: "published",
      },
      overrideAccess: true,
    });
  }

  // 5. Rentals
  for (const rental of RENTALS) {
    const found = await payload.find({
      collection: "rentals",
      where: { slug: { equals: rental.slug } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) continue;
    const coverImage = await ensureMedia(rental.image, rental.title);
    const gallery = await Promise.all(
      rental.gallery.map(async (img) => ({
        image: await ensureMedia(img, `${rental.title} photo`),
      }))
    );
    await payload.create({
      collection: "rentals",
      data: {
        slug: rental.slug,
        externalRefId: rental.id,
        title: rental.title,
        category: rental.category,
        region: regionMap.get(rental.region)!,
        location: rental.location,
        displayPrice: rental.price,
        priceUnit: rental.priceUnit,
        capacity: rental.capacity,
        transmission: rental.transmission,
        fuelIncluded: rental.fuelIncluded,
        driverOption: rental.driverOption,
        badge: rental.badge,
        featured: rental.featured,
        coverImage,
        gallery,
        description: rental.description,
        specs: rental.specs.map((value) => ({ value })),
        inclusions: rental.inclusions.map((value) => ({ value })),
        editorialMetrics: {
          ratingDisplay: rental.rating,
          reviewCountDisplay: rental.reviewCount,
        },
        _status: "published",
      },
      overrideAccess: true,
    });
  }

  // 6. Store Products
  for (const prod of STORE_PRODUCTS) {
    const found = await payload.find({
      collection: "store-products",
      where: { slug: { equals: prod.slug } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) continue;
    const coverImage = await ensureMedia(prod.image, prod.title);
    await payload.create({
      collection: "store-products",
      data: {
        slug: prod.slug,
        externalRefId: prod.id,
        title: prod.title,
        category: prod.category,
        origin: prod.origin,
        displayPrice: prod.price,
        compareAtPrice: prod.compareAtPrice,
        weightOrSize: prod.weightOrSize,
        badge: prod.badge,
        inStockLabel: prod.inStock,
        coverImage,
        description: prod.description,
        details: prod.details.map((value) => ({ value })),
        editorialMetrics: {
          ratingDisplay: prod.rating,
          reviewCountDisplay: prod.reviewCount,
        },
        _status: "published",
      },
      overrideAccess: true,
    });
  }

  // 7. Blog Posts
  for (const post of BLOG_POSTS) {
    const found = await payload.find({
      collection: "blog-posts",
      where: { slug: { equals: post.slug } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) continue;
    const coverImage = await ensureMedia(post.image, post.title);
    await payload.create({
      collection: "blog-posts",
      data: {
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt,
        category: post.category,
        publishedAt: post.publishedAt,
        readTime: post.readTime,
        author: post.author,
        coverImage,
        tags: post.tags.map((value) => ({ value })),
        sections: post.sections,
        _status: "published",
      },
      overrideAccess: true,
    });
  }

  // 8. Reels
  for (let i = 0; i < GOA_REELS.length; i++) {
    const reel = GOA_REELS[i];
    const found = await payload.find({
      collection: "reels",
      where: { title: { equals: reel.title } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) continue;
    const image = await ensureMedia(reel.image, reel.title);
    await payload.create({
      collection: "reels",
      data: {
        title: reel.title,
        location: reel.location,
        category: reel.category,
        duration: reel.duration,
        views: reel.views,
        likes: reel.likes,
        caption: reel.caption,
        image,
        ctaLabel: reel.ctaLabel,
        ctaHref: reel.ctaHref,
        sortOrder: i,
        featured: true,
        _status: "published",
      },
      overrideAccess: true,
    });
  }

  // 9. Explore Goa Experiences (18 cards)
  for (let i = 0; i < EXPLORE_GOA_EXPERIENCES.length; i++) {
    const item = EXPLORE_GOA_EXPERIENCES[i];
    const slug = slugify(item.title);
    const found = await payload.find({
      collection: "explore-categories",
      where: { slug: { equals: slug } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) {
      const existing = found.docs[0] as { id: string; href?: string; external?: boolean };
      if (
        existing.external ||
        (typeof existing.href === "string" && existing.href.includes("tripistry.in"))
      ) {
        await payload.update({
          collection: "explore-categories",
          id: existing.id,
          data: {
            href: item.href,
            external: false,
          },
          overrideAccess: true,
        });
      }
      continue;
    }
    const image = await ensureMedia(item.image, item.title);
    await payload.create({
      collection: "explore-categories",
      data: {
        title: item.title,
        slug,
        description: item.description,
        href: item.href,
        external: false,
        sortOrder: i,
        image,
        _status: "published",
      },
      overrideAccess: true,
    });
  }

  // 10. Globals
  const logoId = await ensureMedia("/images/logo.png", "Tripistry Private Limited");
  const heroId = await ensureMedia("/images/hero-goa.jpg", "Luxury Goa Coastal Retreat");
  const yachtSunsetId = await ensureMedia(
    "/images/yacht-sunset-goa.jpg",
    "Private sunset yacht charter off Goa coastline"
  );

  const existingSiteSettings = (await payload.findGlobal({
    slug: "site-settings",
    depth: 0,
    overrideAccess: true,
  })) as {
    company?: string;
    tagline?: string;
    socialLinks?: Array<{ label: string; href: string }>;
  };

  await payload.updateGlobal({
    slug: "site-settings",
    data: {
      company: existingSiteSettings?.company || CONTACT_INFO.company,
      tagline: existingSiteSettings?.tagline || CONTACT_INFO.tagline,
      logo: logoId,
      address: CONTACT_INFO.address,
      phone: CONTACT_INFO.phone,
      email: CONTACT_INFO.email,
      supportEmail: CONTACT_INFO.supportEmail,
      hours: CONTACT_INFO.hours,
      defaultOgImage: heroId,
      socialLinks:
        existingSiteSettings?.socialLinks && existingSiteSettings.socialLinks.length > 0
          ? existingSiteSettings.socialLinks
          : [
              { label: "Instagram", href: "https://www.instagram.com/" },
              { label: "Facebook", href: "https://www.facebook.com/" },
              { label: "LinkedIn", href: "https://www.linkedin.com/" },
            ],
    },
    overrideAccess: true,
  });

  await payload.updateGlobal({
    slug: "header-navigation",
    data: {
      items: HEADER_NAV.map((item) => ({
        label: item.label,
        href: item.href,
        children: item.children?.map((c) => ({
          label: c.label,
          href: c.href,
          description: c.description,
        })),
      })),
    },
    overrideAccess: true,
  });

  const existingFooter = (await payload.findGlobal({
    slug: "footer-navigation",
    depth: 0,
    overrideAccess: true,
  })) as {
    exploreHeading?: string;
    blogHeading?: string;
    companyHeading?: string;
  };

  await payload.updateGlobal({
    slug: "footer-navigation",
    data: {
      exploreHeading: existingFooter?.exploreHeading || "Explore Goa",
      blogHeading: existingFooter?.blogHeading || "Travel Journal",
      companyHeading: existingFooter?.companyHeading || "Company & Support",
      explore: FOOTER_LINKS.explore,
      blog: FOOTER_LINKS.blog,
      company: FOOTER_LINKS.company,
    },
    overrideAccess: true,
  });

  const experienceCategories = await Promise.all(
    EXPERIENCE_CATEGORIES.map(async (cat) => ({
      title: cat.title,
      subtitle: cat.subtitle,
      href: cat.href,
      countLabel: cat.countLabel,
      image: await ensureMedia(cat.image, cat.title),
    }))
  );

  const curatedCollections = await Promise.all(
    CURATED_COLLECTIONS.map(async (col) => ({
      title: col.title,
      description: col.description,
      cta: col.cta,
      href: col.href,
      tag: col.tag,
      image: await ensureMedia(col.image, col.title),
    }))
  );

  const existingHp = (await payload.findGlobal({
    slug: "homepage-config",
    depth: 0,
    overrideAccess: true,
  })) as {
    heroTitle?: string;
    heroSubtitle?: string;
    howItWorksSteps?: Array<unknown>;
  };

  await payload.updateGlobal({
    slug: "homepage-config",
    data: {
      heroTitle:
        existingHp?.heroTitle || "Curated Goa Stays, Yachts & Local Experiences",
      heroSubtitle:
        existingHp?.heroSubtitle ||
        "Handpicked private-pool villas, Grand Island scuba adventures, cliffside sundowners, self-drive rides, and authentic Goan hospitality—all in one trusted marketplace.",
      heroImage: heroId,
      experienceCategories,
      curatedCollections,
      howItWorksSteps:
        existingHp?.howItWorksSteps && existingHp.howItWorksSteps.length > 0
          ? undefined
          : [
              {
                step: "01",
                iconName: "Compass",
                title: "Discover Verified Goa Listings",
                body: "Filter handpicked North & South Goa villas, yachts, water sports, dining tables, and rentals checked in person by our Anjuna team.",
              },
              {
                step: "02",
                iconName: "KeyRound",
                title: "Bundle Into One Unified Cart",
                body: "Combine your villa dates, airport cab, scuba slots, and artisanal gifts in a single itinerary checkout with clear INR pricing.",
              },
              {
                step: "03",
                iconName: "ShieldCheck",
                title: "Arrive With Local Concierge Support",
                body: "Connect directly with verified Goa hosts and our local helpline (+91 92724-90578) from airport pickup to check-out.",
              },
            ],
      discoveryCta: {
        image: yachtSunsetId,
      },
    },
    overrideAccess: true,
  });

  // 11. Standard, Catalog & Legal Pages
  const defaultPages = [
    {
      slug: "stays",
      title: "Luxury Villas, Heritage Homes & Coastal Retreats",
      heroEyebrow: "Handpicked Goa Stays",
      heroSubtitle:
        "Every property is vetted in person by our Anjuna team for pool maintenance, backup power, Wi-Fi speed, and warm local care.",
      template: "standard" as const,
      lastUpdatedLabel: "Stays Catalog",
      body: "Browse verified villas, boutique hotels, and Portuguese heritage homes across North and South Goa.",
    },
    {
      slug: "experiences",
      title: "Goa Adventures, Nightlife, Tours & Hidden Gems",
      heroEyebrow: "Services & Experiences",
      heroSubtitle:
        "Curated by Goa locals—from reef scuba dives and waterfall safaris to cliffside tasting tables and Panjim Latin Quarter walks.",
      template: "standard" as const,
      lastUpdatedLabel: "Experiences Catalog",
      body: "Book curated Goa water sports, multi-day packages, dining tables, and guided heritage walks.",
    },
    {
      slug: "rentals",
      title: "Goa Bike, Car & Private Yacht Rentals",
      heroEyebrow: "Vehicles, Cabs & Yachts",
      heroSubtitle:
        "Verified yellow-board tourist rentals delivered straight to your villa, flight-tracked GOX/GOI airport cabs, and licensed sunset yacht charters.",
      template: "standard" as const,
      lastUpdatedLabel: "Rentals & Yachts Catalog",
      body: "Explore Goa scooters, self-drive SUVs, airport transfers, and private luxury yacht charters.",
    },
    {
      slug: "store",
      title: "Goan Artisanal Craft, Wellness & Gourmet Keepsakes",
      heroEyebrow: "Tripistry Store",
      heroSubtitle:
        "Curated small-batch products from Ponda spice estates, Fontainhas ceramic studios, and Aldona weavers—delivered to your villa or home.",
      template: "standard" as const,
      lastUpdatedLabel: "Tripistry Store",
      body: "Shop curated Goan souvenirs, spices, wellness oils, and coastal decor.",
    },
    {
      slug: "hosts",
      title: "Meet Our Verified Goa Hosts",
      heroEyebrow: "Tripistry Community",
      heroSubtitle:
        "Every Tripistry host is locally vetted in Goa—bringing trusted hospitality, certified marine safety, and insider neighborhood knowledge.",
      template: "standard" as const,
      lastUpdatedLabel: "Verified Hosts",
      body: "Connect directly with Tripistry's verified Goa villa curators, yacht skippers, and tour leaders.",
    },
    {
      slug: "blog",
      title: "Goa Travel Guides, Itineraries & Yacht Stories",
      heroEyebrow: "Tripistry Journal",
      heroSubtitle:
        "Insider tips across Activities, Itineraries, Yachts, and Stays—written by our Anjuna & Panjim community.",
      template: "standard" as const,
      lastUpdatedLabel: "Goa Journal",
      body: "Read curated travel stories, neighborhood guides, and multi-day Goa itineraries.",
    },
    {
      slug: "about",
      title: "Goa Travel Designed From the Inside Out",
      template: "standard" as const,
      lastUpdatedLabel: "Tripistry Private Limited",
      body: "Born in Anjuna & Vagator, Tripistry connects travelers with personally vetted Goan stays, marine charters, and local cultural hosts.",
    },
    {
      slug: "contact",
      title: "Contact Tripistry Goa",
      template: "standard" as const,
      lastUpdatedLabel: "Daily 8:00 AM - 10:00 PM IST",
      body: "Reach our Anjuna concierge team for villa bookings, yacht routes, Mopa transfers, or Earners Club hosting.",
    },
    {
      slug: "privacy-policy",
      title: "Privacy Policy",
      template: "legal" as const,
      lastUpdatedLabel: "Effective Date: December 2026",
      body: "Tripistry Private Limited complies with the Digital Personal Data Protection Act, 2023 (DPDP Act) and IT Act (SPDI Rules). For Customers: we collect full name, email, phone number with country code, city, and booking/payment transaction IDs (processed via Razorpay; we never store raw card/UPI credentials). For Hosts: we collect business/host contact details, Goa hub/location coordinates, listing media, and verification documents for Admin review, payouts, and tax compliance. Data is stored in encrypted PostgreSQL with role-based access control and bcrypt password hashing. You may request access, correction, or deletion by emailing help@tripistry.in or info@tripistry.in.",
    },
    {
      slug: "terms",
      title: "Terms & Conditions",
      template: "legal" as const,
      lastUpdatedLabel: "Updated: December 2026",
      body: "These Terms govern both Customers and Hosts on Tripistry Goa. For Customers: bookings require accurate guest counts (adults, children, infants) and valid government ID at check-in or boarding; coastal, marine, and forest activities are subject to Goa safety and weather rules. For Hosts: registration assigns the HOST role and requires Admin approval before listings go live; external host listings are subject to configured service-type commissions, while internal platform listings carry zero commission. All uploaded media and documents must be accurate and owned or licensed by the uploader.",
    },
    {
      slug: "refund-policy",
      title: "Refund & Cancellation Policy",
      template: "legal" as const,
      lastUpdatedLabel: "Updated: December 2026",
      body: "Refund and cancellation rules apply separately to Customers and Hosts. For Customers: standard stays and rentals follow the cancellation window shown at checkout; weather-cancelled marine, yacht, or Dudhsagar activities qualify for a full reschedule or 100% refund to the original Razorpay payment method within 5–7 business days. For Hosts: approved refunds on external host bookings are deducted from the host settlement ledger (net of applicable platform commission rules), and repeated unexcused host cancellations may result in listing suspension.",
    },
    {
      slug: "disclaimer",
      title: "Disclaimer",
      template: "legal" as const,
      lastUpdatedLabel: "Updated: December 2026",
      body: "Tripistry curates verified Goa hosts and operators; seasonal availability and monsoon schedules vary by date.",
    },
  ];

  for (const pg of defaultPages) {
    const found = await payload.find({
      collection: "pages",
      where: { slug: { equals: pg.slug } },
      limit: 1,
      overrideAccess: true,
    });
    if (found.docs[0]) continue;
    await payload.create({
      collection: "pages",
      data: {
        slug: pg.slug,
        title: pg.title,
        heroEyebrow: pg.heroEyebrow,
        heroSubtitle: pg.heroSubtitle,
        template: pg.template,
        lastUpdatedLabel: pg.lastUpdatedLabel,
        content: {
          root: {
            type: "root",
            format: "",
            indent: 0,
            version: 1,
            direction: "ltr",
            children: [
              {
                type: "paragraph",
                format: "",
                indent: 0,
                version: 1,
                direction: "ltr",
                textFormat: 0,
                textStyle: "",
                children: [
                  {
                    detail: 0,
                    format: 0,
                    mode: "normal",
                    style: "",
                    text: pg.body,
                    type: "text",
                    version: 1,
                  },
                ],
              },
            ],
          },
        },
        _status: "published",
      },
      overrideAccess: true,
    });
  }

  console.log("Seed completed successfully.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
