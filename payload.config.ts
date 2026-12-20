import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { s3Storage } from "@payloadcms/storage-s3";
import sharp from "sharp";
import {
  BlogPosts,
  CmsUsers,
  Experiences,
  ExploreCategories,
  Hosts,
  Media,
  Pages,
  Redirects,
  ReelVideos,
  Reels,
  Regions,
  Rentals,
  Stays,
  StoreProducts,
} from "./src/payload/collections";
import {
  FooterNavigation,
  HeaderNavigation,
  HomepageConfig,
  SiteSettings,
} from "./src/payload/globals";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const s3Enabled = process.env.S3_ENABLED === "true";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const previewSecret = process.env.PREVIEW_SECRET || "dev-preview-secret";

function buildPreviewUrl(prefix: string, doc: Record<string, unknown>) {
  const slug = typeof doc?.slug === "string" ? doc.slug : "";
  const target = prefix ? `${prefix}/${slug}` : `/${slug}`;
  return `${siteUrl}/api/preview?secret=${encodeURIComponent(previewSecret)}&path=${encodeURIComponent(target)}`;
}

export default buildConfig({
  admin: {
    user: CmsUsers.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    meta: {
      titleSuffix: " | Tripistry CMS",
    },
    livePreview: {
      collections: ["stays", "experiences", "rentals", "blog-posts", "pages"],
      url: ({ collectionConfig, data }) => {
        const doc = (data || {}) as Record<string, unknown>;
        switch (collectionConfig?.slug) {
          case "stays":
            return buildPreviewUrl("/stays", doc);
          case "experiences":
            return buildPreviewUrl("/experiences", doc);
          case "rentals":
            return buildPreviewUrl("/rentals", doc);
          case "blog-posts":
            return buildPreviewUrl("/blog", doc);
          case "pages":
            return buildPreviewUrl("", doc);
          default:
            return siteUrl;
        }
      },
      breakpoints: [
        { label: "Mobile", name: "mobile", width: 390, height: 844 },
        { label: "Tablet", name: "tablet", width: 768, height: 1024 },
        { label: "Desktop", name: "desktop", width: 1440, height: 900 },
      ],
    },
  },
  collections: [
    CmsUsers,
    Media,
    ReelVideos,
    Regions,
    Hosts,
    Stays,
    Experiences,
    Rentals,
    StoreProducts,
    BlogPosts,
    Reels,
    ExploreCategories,
    Pages,
    Redirects,
  ],
  globals: [SiteSettings, HeaderNavigation, FooterNavigation, HomepageConfig],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || "dev-only-secret-change-in-production",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  cors: [siteUrl],
  csrf: [siteUrl],
  graphQL: {
    disable: true,
    disablePlaygroundInProduction: true,
  },
  db: postgresAdapter({
    idType: "uuid",
    push: false,
    migrationDir: path.resolve(dirname, "src/payload/migrations"),
    pool: {
      connectionString: process.env.DATABASE_URL || "",
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
    },
  }),
  sharp,
  plugins: [
    ...(s3Enabled
      ? [
          s3Storage({
            collections: {
              media: {
                prefix: "cms-media",
              },
              "reel-videos": {
                prefix: "cms-reels",
              },
            },
            bucket: process.env.S3_BUCKET || "",
            config: {
              region: process.env.S3_REGION || "auto",
              endpoint: process.env.S3_ENDPOINT || undefined,
              credentials: {
                accessKeyId: process.env.S3_ACCESS_KEY_ID || "",
                secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || "",
              },
              forcePathStyle: Boolean(process.env.S3_ENDPOINT),
            },
          }),
        ]
      : []),
  ],
});
