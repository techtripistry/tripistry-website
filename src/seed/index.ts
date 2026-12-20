import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getPayload } from "payload";
import configPromise from "../../payload.config";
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
    if (found.docs[0]) continue;
    const image = await ensureMedia(item.image, item.title);
    await payload.create({
      collection: "explore-categories",
      data: {
        title: item.title,
        slug,
        description: item.description,
        href: item.href,
        external: Boolean(item.external),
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

  await payload.updateGlobal({
    slug: "site-settings",
    data: {
      company: CONTACT_INFO.company,
      tagline: CONTACT_INFO.tagline,
      logo: logoId,
      address: CONTACT_INFO.address,
      phone: CONTACT_INFO.phone,
      email: CONTACT_INFO.email,
      supportEmail: CONTACT_INFO.supportEmail,
      hours: CONTACT_INFO.hours,
      defaultOgImage: heroId,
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

  await payload.updateGlobal({
    slug: "footer-navigation",
    data: {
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

  await payload.updateGlobal({
    slug: "homepage-config",
    data: {
      heroTitle: "Curated Goa Villas, Experiences & Yachts",
      heroSubtitle:
        "Handpicked private-pool villas, Grand Island scuba adventures, cliffside sundowners, self-drive rides, and authentic Goan hospitality.",
      heroImage: heroId,
      experienceCategories,
      curatedCollections,
    },
    overrideAccess: true,
  });

  // 11. Standard & Legal Pages
  const defaultPages = [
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
      body: "Tripistry collects only the information required to coordinate Goa stays, experiences, rentals, and store orders.",
    },
    {
      slug: "terms",
      title: "Terms & Conditions",
      template: "legal" as const,
      lastUpdatedLabel: "Updated: December 2026",
      body: "All stays, water sports, yacht charters, sightseeing tours, and vehicle rentals follow Goa coastal safety and ID rules.",
    },
    {
      slug: "refund-policy",
      title: "Refund & Returns Policy",
      template: "legal" as const,
      lastUpdatedLabel: "Updated: December 2026",
      body: "Cancellation windows vary by property; weather-cancelled marine or forest activities qualify for full reschedule or credit.",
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
