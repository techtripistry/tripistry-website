import { unstable_cache } from "next/cache";
import { cache } from "react";
import { draftMode } from "next/headers";
import { isCmsDatabaseConfigured } from "@/lib/env";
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
} from "@/data";
import { GOA_REELS, type GoaReel } from "@/data/reels";
import type {
  BlogPost,
  Experience,
  Host,
  Rental,
  Stay,
  StoreProduct,
} from "@/types";
import type { ExploreGoaExperienceItem, NavItem } from "@/data/navigation";
import { getPayloadClient } from "./client";
import {
  mapBlogDoc,
  mapExperienceDoc,
  mapExploreDoc,
  mapHostDoc,
  mapNavItems,
  mapProductDoc,
  mapReelDoc,
  mapRentalDoc,
  mapStayDoc,
  resolveMediaUrl,
} from "./mappers";
import { CMS_TAGS } from "./tags";

async function isDraftEnabled(): Promise<boolean> {
  try {
    return (await draftMode()).isEnabled;
  } catch {
    return false;
  }
}

async function fetchPublishedList<T>(
  collection:
    | "stays"
    | "experiences"
    | "rentals"
    | "store-products"
    | "hosts"
    | "blog-posts"
    | "reels"
    | "explore-categories",
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  mapper: (doc: any) => T,
  sort: string,
  depth = 1,
  limit = 100
): Promise<T[]> {
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection,
    depth,
    limit,
    sort,
    overrideAccess: false,
    where: {
      _status: {
        equals: "published",
      },
    },
  });
  return res.docs.map(mapper);
}

const getCachedStays = unstable_cache(
  () => fetchPublishedList("stays", mapStayDoc, "-featured,title", 2, 100),
  ["cms:stays"],
  { tags: [CMS_TAGS.stays], revalidate: 3600 }
);

const getCachedExperiences = unstable_cache(
  () => fetchPublishedList("experiences", mapExperienceDoc, "-featured,title", 2, 100),
  ["cms:experiences"],
  { tags: [CMS_TAGS.experiences], revalidate: 3600 }
);

const getCachedRentals = unstable_cache(
  () => fetchPublishedList("rentals", mapRentalDoc, "-featured,title", 1, 100),
  ["cms:rentals"],
  { tags: [CMS_TAGS.rentals], revalidate: 3600 }
);

const getCachedProducts = unstable_cache(
  () => fetchPublishedList("store-products", mapProductDoc, "title", 1, 100),
  ["cms:store"],
  { tags: [CMS_TAGS.store], revalidate: 3600 }
);

const getCachedHosts = unstable_cache(
  () => fetchPublishedList("hosts", mapHostDoc, "name", 1, 50),
  ["cms:hosts"],
  { tags: [CMS_TAGS.hosts], revalidate: 3600 }
);

const getCachedPosts = unstable_cache(
  () => fetchPublishedList("blog-posts", mapBlogDoc, "-publishedAt", 1, 100),
  ["cms:blog"],
  { tags: [CMS_TAGS.blog], revalidate: 3600 }
);

const getCachedReels = unstable_cache(
  () => fetchPublishedList("reels", mapReelDoc, "sortOrder", 1, 50),
  ["cms:reels"],
  { tags: [CMS_TAGS.reels], revalidate: 3600 }
);

const getCachedExploreCategories = unstable_cache(
  () => fetchPublishedList("explore-categories", mapExploreDoc, "sortOrder", 1, 50),
  ["cms:explore"],
  { tags: [CMS_TAGS.explore], revalidate: 3600 }
);

export const getPublishedStays = cache(async (): Promise<Stay[]> => {
  if (!isCmsDatabaseConfigured()) return STAYS;
  if (await isDraftEnabled()) {
    const payload = await getPayloadClient();
    const res = await payload.find({ collection: "stays", draft: true, depth: 2, limit: 100, overrideAccess: true });
    return res.docs.map(mapStayDoc);
  }
  return getCachedStays();
});

export const getStayBySlug = cache(async (slug: string): Promise<Stay | null> => {
  if (!isCmsDatabaseConfigured()) {
    return STAYS.find((s) => s.slug === slug) ?? null;
  }
  const draft = await isDraftEnabled();
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "stays",
    depth: 2,
    limit: 1,
    draft,
    overrideAccess: draft,
    where: draft
      ? { slug: { equals: slug } }
      : { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
  });
  return res.docs[0] ? mapStayDoc(res.docs[0]) : null;
});

export const getPublishedExperiences = cache(async (): Promise<Experience[]> => {
  if (!isCmsDatabaseConfigured()) return EXPERIENCES;
  if (await isDraftEnabled()) {
    const payload = await getPayloadClient();
    const res = await payload.find({ collection: "experiences", draft: true, depth: 2, limit: 100, overrideAccess: true });
    return res.docs.map(mapExperienceDoc);
  }
  return getCachedExperiences();
});

export const getExperienceBySlug = cache(async (slug: string): Promise<Experience | null> => {
  if (!isCmsDatabaseConfigured()) {
    return EXPERIENCES.find((e) => e.slug === slug) ?? null;
  }
  const draft = await isDraftEnabled();
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "experiences",
    depth: 2,
    limit: 1,
    draft,
    overrideAccess: draft,
    where: draft
      ? { slug: { equals: slug } }
      : { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
  });
  return res.docs[0] ? mapExperienceDoc(res.docs[0]) : null;
});

export const getPublishedRentals = cache(async (): Promise<Rental[]> => {
  if (!isCmsDatabaseConfigured()) return RENTALS;
  return getCachedRentals();
});

export const getRentalBySlug = cache(async (slug: string): Promise<Rental | null> => {
  if (!isCmsDatabaseConfigured()) {
    return RENTALS.find((r) => r.slug === slug) ?? null;
  }
  const draft = await isDraftEnabled();
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "rentals",
    depth: 1,
    limit: 1,
    draft,
    overrideAccess: draft,
    where: draft
      ? { slug: { equals: slug } }
      : { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
  });
  return res.docs[0] ? mapRentalDoc(res.docs[0]) : null;
});

export const getPublishedProducts = cache(async (): Promise<StoreProduct[]> => {
  if (!isCmsDatabaseConfigured()) return STORE_PRODUCTS;
  return getCachedProducts();
});

export const getProductBySlug = cache(async (slug: string): Promise<StoreProduct | null> => {
  if (!isCmsDatabaseConfigured()) {
    return STORE_PRODUCTS.find((p) => p.slug === slug) ?? null;
  }
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "store-products",
    depth: 1,
    limit: 1,
    overrideAccess: false,
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
  });
  return res.docs[0] ? mapProductDoc(res.docs[0]) : null;
});

export const getPublishedHosts = cache(async (): Promise<Host[]> => {
  if (!isCmsDatabaseConfigured()) return HOSTS;
  return getCachedHosts();
});

export const getHostBySlug = cache(async (slug: string): Promise<Host | null> => {
  if (!isCmsDatabaseConfigured()) {
    return HOSTS.find((h) => h.slug === slug) ?? null;
  }
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "hosts",
    depth: 1,
    limit: 1,
    overrideAccess: false,
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
  });
  return res.docs[0] ? mapHostDoc(res.docs[0]) : null;
});

export const getPublishedPosts = cache(async (): Promise<BlogPost[]> => {
  if (!isCmsDatabaseConfigured()) return BLOG_POSTS;
  return getCachedPosts();
});

export const getPostBySlug = cache(async (slug: string): Promise<BlogPost | null> => {
  if (!isCmsDatabaseConfigured()) {
    return BLOG_POSTS.find((p) => p.slug === slug) ?? null;
  }
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "blog-posts",
    depth: 1,
    limit: 1,
    overrideAccess: false,
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }] },
  });
  return res.docs[0] ? mapBlogDoc(res.docs[0]) : null;
});

export const getPublishedReels = cache(async (): Promise<GoaReel[]> => {
  if (!isCmsDatabaseConfigured()) return GOA_REELS;
  return getCachedReels();
});

export const getExploreCategories = cache(async (): Promise<ExploreGoaExperienceItem[]> => {
  if (!isCmsDatabaseConfigured()) return EXPLORE_GOA_EXPERIENCES;
  return getCachedExploreCategories();
});

export const getHeaderNavigation = cache(async (): Promise<NavItem[]> => {
  if (!isCmsDatabaseConfigured()) return HEADER_NAV;
  const cached = unstable_cache(
    async () => {
      const payload = await getPayloadClient();
      const global = await payload.findGlobal({
        slug: "header-navigation",
        depth: 0,
        overrideAccess: false,
      });
      const mapped = mapNavItems((global as { items?: unknown[] }).items);
      return mapped.length > 0 ? mapped : HEADER_NAV;
    },
    ["cms:header-navigation"],
    { tags: [CMS_TAGS.headerNav], revalidate: 3600 }
  );
  return cached();
});

export const getSiteSettings = cache(async () => {
  if (!isCmsDatabaseConfigured()) {
    return { ...CONTACT_INFO, footerLinks: FOOTER_LINKS };
  }
  const cached = unstable_cache(
    async () => {
      const payload = await getPayloadClient();
      const [rawSettings, rawFooter] = await Promise.all([
        payload.findGlobal({ slug: "site-settings", depth: 1, overrideAccess: false }),
        payload.findGlobal({ slug: "footer-navigation", depth: 0, overrideAccess: false }),
      ]);
      const settings = rawSettings as {
        company?: string;
        tagline?: string;
        address?: string;
        phone?: string;
        email?: string;
        supportEmail?: string;
        hours?: string;
      } | null;
      const footer = rawFooter as {
        explore?: Array<{ label: string; href: string }>;
        blog?: Array<{ label: string; href: string }>;
        company?: Array<{ label: string; href: string }>;
      } | null;
      return {
        company: settings?.company || CONTACT_INFO.company,
        tagline: settings?.tagline || CONTACT_INFO.tagline,
        address: settings?.address || CONTACT_INFO.address,
        phone: settings?.phone || CONTACT_INFO.phone,
        email: settings?.email || CONTACT_INFO.email,
        supportEmail: settings?.supportEmail || CONTACT_INFO.supportEmail,
        hours: settings?.hours || CONTACT_INFO.hours,
        footerLinks: {
          explore:
            Array.isArray(footer?.explore) && footer.explore.length > 0
              ? footer.explore.map((l: { label: string; href: string }) => ({ label: l.label, href: l.href }))
              : FOOTER_LINKS.explore,
          blog:
            Array.isArray(footer?.blog) && footer.blog.length > 0
              ? footer.blog.map((l: { label: string; href: string }) => ({ label: l.label, href: l.href }))
              : FOOTER_LINKS.blog,
          company:
            Array.isArray(footer?.company) && footer.company.length > 0
              ? footer.company.map((l: { label: string; href: string }) => ({ label: l.label, href: l.href }))
              : FOOTER_LINKS.company,
        },
      };
    },
    ["cms:site-settings"],
    { tags: [CMS_TAGS.siteSettings, CMS_TAGS.footerNav], revalidate: 3600 }
  );
  return cached();
});

export const getHomepageHighlights = cache(async () => {
  if (!isCmsDatabaseConfigured()) {
    return {
      experienceCategories: EXPERIENCE_CATEGORIES,
      curatedCollections: CURATED_COLLECTIONS,
    };
  }
  const cached = unstable_cache(
    async () => {
      const payload = await getPayloadClient();
      const rawHp = await payload.findGlobal({
        slug: "homepage-config",
        depth: 1,
        overrideAccess: false,
      });
      const hp = rawHp as {
        experienceCategories?: Array<{
          title: string;
          subtitle?: string;
          href: string;
          countLabel?: string;
          image?: string | { url?: string | null };
        }>;
        curatedCollections?: Array<{
          title: string;
          description?: string;
          cta?: string;
          href: string;
          tag?: string;
          image?: string | { url?: string | null };
        }>;
      } | null;
      return {
        experienceCategories:
          Array.isArray(hp?.experienceCategories) && hp.experienceCategories.length > 0
            ? hp.experienceCategories.map(
                (item: {
                  title: string;
                  subtitle?: string;
                  href: string;
                  countLabel?: string;
                  image?: string | { url?: string | null };
                }) => ({
                  title: item.title,
                  subtitle: item.subtitle || "",
                  href: item.href,
                  countLabel: item.countLabel || "",
                  image: resolveMediaUrl(item.image, "card", "/images/hero-goa.jpg"),
                })
              )
            : EXPERIENCE_CATEGORIES,
        curatedCollections:
          Array.isArray(hp?.curatedCollections) && hp.curatedCollections.length > 0
            ? hp.curatedCollections.map(
                (item: {
                  title: string;
                  description?: string;
                  cta?: string;
                  href: string;
                  tag?: string;
                  image?: string | { url?: string | null };
                }) => ({
                  title: item.title,
                  description: item.description || "",
                  cta: item.cta || "Explore",
                  href: item.href,
                  tag: item.tag || "",
                  image: resolveMediaUrl(item.image, "card", "/images/hero-goa.jpg"),
                })
              )
            : CURATED_COLLECTIONS,
      };
    },
    ["cms:homepage-config"],
    { tags: [CMS_TAGS.homepage], revalidate: 3600 }
  );
  return cached();
});

export const getHostByIdOrSlug = cache(async (idOrSlug: string): Promise<Host | null> => {
  const hosts = await getPublishedHosts();
  return hosts.find((h) => h.id === idOrSlug || h.slug === idOrSlug) ?? null;
});

export interface CmsPageDoc {
  slug: string;
  title: string;
  template: "standard" | "legal";
  heroSubtitle?: string;
  lastUpdatedLabel?: string;
}

export const getPageBySlug = cache(async (slug: string): Promise<CmsPageDoc | null> => {
  if (!isCmsDatabaseConfigured()) return null;
  const payload = await getPayloadClient();
  const res = await payload.find({
    collection: "pages",
    depth: 0,
    limit: 1,
    overrideAccess: false,
    where: {
      and: [{ slug: { equals: slug } }, { _status: { equals: "published" } }],
    },
  });
  const doc = res.docs[0] as
    | {
        slug?: string;
        title?: string;
        template?: "standard" | "legal";
        heroSubtitle?: string;
        lastUpdatedLabel?: string;
      }
    | undefined;
  if (!doc?.slug || !doc?.title) return null;
  return {
    slug: doc.slug,
    title: doc.title,
    template: doc.template === "legal" ? "legal" : "standard",
    heroSubtitle: doc.heroSubtitle,
    lastUpdatedLabel: doc.lastUpdatedLabel,
  };
});

export async function getRedirectForPath(
  pathname: string
): Promise<{ toPath: string; statusCode: 301 | 302 } | null> {
  if (!isCmsDatabaseConfigured()) return null;
  try {
    const payload = await getPayloadClient();
    const clean = pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;
    const res = await payload.find({
      collection: "redirects",
      depth: 0,
      limit: 1,
      overrideAccess: false,
      where: {
        or: [{ fromPath: { equals: pathname } }, { fromPath: { equals: clean } }],
      },
    });
    const doc = res.docs[0] as
      | { toPath?: string; statusCode?: string }
      | undefined;
    if (!doc?.toPath) return null;
    return {
      toPath: doc.toPath,
      statusCode: doc.statusCode === "302" ? 302 : 301,
    };
  } catch {
    return null;
  }
}
