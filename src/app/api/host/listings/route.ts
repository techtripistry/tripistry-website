import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCommissionRateMap } from "@/lib/commissions";
import { ensureHostSchema } from "@/lib/host-db";
import { requireApprovedHostSession, requireHostSession } from "@/lib/host-auth";
import {
  sendHostListingSubmittedEmail,
  sendSuperAdminPendingListingEmail,
} from "@/lib/host-emails";
import { slugify } from "@/payload/fields";

const createListingSchema = z.object({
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
    .min(1, "Upload at least one property or service image."),
  videos: z.array(z.string().trim().min(1)).default([]),
  documents: z.array(z.string().trim().min(1)).default([]),
  fileTitles: z.record(z.string(), z.string()).default({}),
  lat: z.number().min(-90).max(90).default(15.5819),
  lng: z.number().min(-180).max(180).default(73.7449),
});

export async function GET() {
  const session = await requireHostSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [pool, rateMap] = await Promise.all([
    ensureHostSchema(),
    getCommissionRateMap(),
  ]);
  const res = await pool.query(
    `SELECT id, listing_type, owner_type, category, title, slug, location, region,
            price, price_unit, max_guests, duration, description,
            highlights, inclusions, images, videos, documents, file_titles, lat, lng,
            status, rejection_reason, reviewed_at, created_at, updated_at
     FROM host_listings
     WHERE host_user_id = $1
     ORDER BY created_at DESC`,
    [session.userId]
  );

  return NextResponse.json({
    listings: res.rows.map((r) => {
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
      reviewedAt: r.reviewed_at,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      };
    }),
  });
}

export async function POST(request: Request) {
  const gate = await requireApprovedHostSession();
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { session } = gate;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createListingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid listing data." },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const pool = await ensureHostSchema();

  const profileRes = await pool.query<{
    id: string;
    full_name: string;
    email: string;
  }>(
    "SELECT id, full_name, email FROM host_profiles WHERE user_id = $1 LIMIT 1",
    [session.userId]
  );
  const profile = profileRes.rows[0];
  if (!profile) {
    return NextResponse.json(
      { error: "Host profile not found." },
      { status: 404 }
    );
  }

  const listingId = crypto.randomUUID();
  const baseSlug = slugify(data.title) || "goa-listing";
  const slug = `${baseSlug}-${listingId.slice(0, 6)}`;

  const inserted = await pool.query<{
    id: string;
    created_at: Date;
  }>(
    `INSERT INTO host_listings (
      id, host_user_id, host_profile_id, owner_type, listing_type, category, title, slug,
      location, region, price, price_unit, max_guests, duration, description,
      highlights, inclusions, images, videos, documents, file_titles, lat, lng, status
    ) VALUES (
      $1, $2, $3, 'external', $4, $5, $6, $7,
      $8, $9, $10, $11, $12, $13, $14,
      $15::jsonb, $16::jsonb, $17::jsonb, $18::jsonb, $19::jsonb, $20::jsonb, $21, $22, 'pending_approval'
    )
    RETURNING id, created_at`,
    [
      listingId,
      session.userId,
      profile.id,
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
      JSON.stringify(data.documents),
      JSON.stringify(data.fileTitles),
      data.lat,
      data.lng,
    ]
  );

  const createdAtIso = new Date(inserted.rows[0].created_at).toISOString();
  const versionStamp = String(Date.now());

  await Promise.all([
    sendHostListingSubmittedEmail({
      listingId,
      hostEmail: profile.email,
      hostName: profile.full_name,
      listingTitle: data.title,
      category: data.category,
      versionStamp,
    }),
    sendSuperAdminPendingListingEmail({
      listingId,
      hostName: profile.full_name,
      hostEmail: profile.email,
      listingTitle: data.title,
      listingType: data.listingType,
      category: data.category,
      location: `${data.location} (${data.region})`,
      priceLabel: `₹${data.price.toLocaleString("en-IN")} / ${data.priceUnit}`,
      summary: data.description.slice(0, 220),
      submittedAtIso: createdAtIso,
      versionStamp,
    }),
  ]);

  return NextResponse.json(
    {
      ok: true,
      listing: {
        id: listingId,
        slug,
        ownerType: "external",
        status: "pending_approval",
        title: data.title,
      },
    },
    { status: 201 }
  );
}
