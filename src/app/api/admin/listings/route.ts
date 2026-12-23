import crypto from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CMS_TAGS } from "@/lib/cms/tags";
import { getCommissionRateMap } from "@/lib/commissions";
import { ensureHostSchema } from "@/lib/host-db";
import { requireAdminSession } from "@/lib/host-auth";
import { slugify } from "@/payload/fields";

const createInternalListingSchema = z.object({
  listingType: z.enum(["stay", "experience", "rental"]),
  category: z.string().trim().min(2, "Category is required."),
  title: z.string().trim().min(3, "Listing title must be at least 3 characters."),
  location: z.string().trim().min(2, "Location is required."),
  region: z.string().trim().min(2, "Goa region is required."),
  price: z.coerce.number().int().min(100, "Price must be at least ₹100."),
  priceUnit: z.enum(["night", "person", "day", "hour", "trip"]).default("night"),
  maxGuests: z.coerce.number().int().min(1).max(50).default(4),
  duration: z.string().trim().optional(),
  description: z
    .string()
    .trim()
    .min(15, "Please provide a description (at least 15 characters)."),
  highlights: z.array(z.string().trim().min(1)).default([]),
  inclusions: z.array(z.string().trim().min(1)).default([]),
  images: z
    .array(z.string().trim().min(1))
    .min(1, "Provide at least one property or service image."),
  videos: z.array(z.string().trim().min(1)).default([]),
  fileTitles: z.record(z.string(), z.string()).default({}),
  lat: z.number().min(-90).max(90).default(15.5819),
  lng: z.number().min(-180).max(180).default(73.7449),
});

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin authorization required." },
      { status: 403 }
    );
  }

  const [pool, rateMap] = await Promise.all([
    ensureHostSchema(),
    getCommissionRateMap(),
  ]);

  const [listingsRes, hostsRes] = await Promise.all([
    pool.query(`
      SELECT l.id, l.listing_type, l.owner_type, l.category, l.title, l.slug,
             l.location, l.region, l.price, l.price_unit, l.max_guests,
             l.duration, l.description, l.highlights, l.inclusions,
             l.images, l.videos, l.documents, l.file_titles, l.lat, l.lng, l.status,
             l.rejection_reason, l.reviewed_by_email, l.reviewed_at,
             l.created_at, l.updated_at,
             p.id AS host_profile_id, p.user_id AS host_user_id,
             p.full_name AS host_name, p.email AS host_email,
             p.phone AS host_phone, p.profile_image AS host_avatar,
             p.status AS host_status
      FROM host_listings l
      LEFT JOIN host_profiles p ON p.id = l.host_profile_id
      ORDER BY
        CASE l.status
          WHEN 'pending_approval' THEN 0
          WHEN 'rejected' THEN 1
          ELSE 2
        END,
        l.created_at DESC
    `),
    pool.query(`
      SELECT p.id, p.user_id, p.full_name, p.email, p.phone,
             p.profile_image, p.offering_categories, p.location,
             p.listing_title, p.description, p.documents, p.status,
             p.rejection_reason, p.reviewed_by_email, p.reviewed_at,
             p.created_at, u.email_verified, u.account_status
      FROM host_profiles p
      JOIN app_users u ON u.id = p.user_id
      ORDER BY
        CASE p.status
          WHEN 'pending_review' THEN 0
          WHEN 'rejected' THEN 1
          ELSE 2
        END,
        p.created_at DESC
    `),
  ]);

  return NextResponse.json({
    listings: listingsRes.rows.map((r) => {
      const ownerType = r.owner_type === "internal" ? "internal" : "external";
      const serviceType = r.listing_type as "stay" | "experience" | "rental";
      return {
        id: r.id,
        listingType: r.listing_type,
        ownerType,
        commissionPercent:
          ownerType === "internal" ? 0 : rateMap.get(serviceType) ?? 0,
        category: r.category,
        title: r.title,
        slug: r.slug,
        location: r.location,
        region: r.region,
        price: r.price,
        priceUnit: r.price_unit,
        maxGuests: r.max_guests,
        duration: r.duration,
        description: r.description,
        highlights: r.highlights || [],
        inclusions: r.inclusions || [],
        images: r.images || [],
        videos: r.videos || [],
        documents: r.documents || [],
        fileTitles: r.file_titles || {},
        lat: r.lat,
        lng: r.lng,
        status: r.status,
        rejectionReason: r.rejection_reason,
        reviewedByEmail: r.reviewed_by_email,
        reviewedAt: r.reviewed_at,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
        host: r.host_profile_id
          ? {
              profileId: r.host_profile_id,
              userId: r.host_user_id,
              fullName: r.host_name,
              email: r.host_email,
              phone: r.host_phone,
              avatar: r.host_avatar,
              status: r.host_status,
            }
          : {
              profileId: "tripistry-internal",
              userId: session.userId,
              fullName: "Tripistry Internal",
              email: "admin@tripistry.in",
              phone: "",
              avatar: "/images/logo.png",
              status: "approved",
            },
      };
    }),
    hosts: hostsRes.rows.map((h) => ({
      id: h.id,
      userId: h.user_id,
      fullName: h.full_name,
      email: h.email,
      phone: h.phone,
      profileImage: h.profile_image,
      offeringCategories: h.offering_categories || [],
      location: h.location,
      listingTitle: h.listing_title,
      description: h.description,
      documents: h.documents || [],
      status: h.status,
      rejectionReason: h.rejection_reason,
      reviewedByEmail: h.reviewed_by_email,
      reviewedAt: h.reviewed_at,
      emailVerified: h.email_verified,
      accountStatus: h.account_status,
      createdAt: h.created_at,
    })),
  });
}

export async function POST(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin authorization required." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createInternalListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid listing data." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const pool = await ensureHostSchema();
  const listingId = crypto.randomUUID();
  const baseSlug = slugify(data.title) || "tripistry-property";
  const slug = `${baseSlug}-${listingId.slice(0, 6)}`;

  // Ensure admin userId exists in app_users (in case admin logged in via CMS fallback)
  const adminRow = await pool.query<{ id: string }>(
    "SELECT id FROM app_users WHERE email = $1 LIMIT 1",
    [session.email]
  );
  const ownerUserId = adminRow.rows[0]?.id || session.userId;

  await pool.query(
    `INSERT INTO host_listings (
      id, host_user_id, host_profile_id, owner_type, listing_type, category, title, slug,
      location, region, price, price_unit, max_guests, duration, description,
      highlights, inclusions, images, videos, documents, file_titles, lat, lng, status, reviewed_by_email, reviewed_at
    ) VALUES (
      $1, $2, NULL, 'internal', $3, $4, $5, $6,
      $7, $8, $9, $10, $11, $12, $13,
      $14::jsonb, $15::jsonb, $16::jsonb, $17::jsonb, '[]'::jsonb, $18::jsonb, $19, $20, 'approved', $21, NOW()
    )`,
    [
      listingId,
      ownerUserId,
      data.listingType,
      data.category,
      data.title,
      slug,
      data.location,
      data.region,
      data.price,
      data.priceUnit,
      data.maxGuests,
      data.duration || null,
      data.description,
      JSON.stringify(data.highlights),
      JSON.stringify(data.inclusions),
      JSON.stringify(data.images),
      JSON.stringify(data.videos),
      JSON.stringify(data.fileTitles),
      data.lat,
      data.lng,
      session.email,
    ]
  );

  const tag =
    data.listingType === "stay"
      ? CMS_TAGS.stays
      : data.listingType === "rental"
      ? CMS_TAGS.rentals
      : CMS_TAGS.experiences;
  revalidateTag(tag, "max");
  revalidatePath("/");
  revalidatePath(
    data.listingType === "stay"
      ? "/stays"
      : data.listingType === "rental"
      ? "/rentals"
      : "/experiences"
  );

  return NextResponse.json(
    {
      ok: true,
      listing: {
        id: listingId,
        slug,
        title: data.title,
        ownerType: "internal",
        commissionPercent: 0,
        status: "approved",
      },
    },
    { status: 201 }
  );
}
