import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CMS_TAGS } from "@/lib/cms/tags";
import { ensureHostSchema } from "@/lib/host-db";
import { requireApprovedHostSession } from "@/lib/host-auth";
import {
  sendHostListingUpdatedEmail,
  sendSuperAdminPendingListingEmail,
} from "@/lib/host-emails";

const updateSchema = z.object({
  category: z.string().trim().min(2).optional(),
  title: z.string().trim().min(3).optional(),
  location: z.string().trim().min(2).optional(),
  region: z.string().trim().min(2).optional(),
  price: z.coerce.number().int().min(100).optional(),
  priceUnit: z.enum(["night", "person", "day", "hour", "trip"]).optional(),
  maxGuests: z.coerce.number().int().min(1).max(50).optional(),
  duration: z.string().trim().optional(),
  description: z.string().trim().min(15).optional(),
  highlights: z.array(z.string().trim().min(1)).optional(),
  inclusions: z.array(z.string().trim().min(1)).optional(),
  images: z.array(z.string().trim().min(1)).min(1).optional(),
  videos: z.array(z.string().trim().min(1)).optional(),
  documents: z.array(z.string().trim().min(1)).optional(),
  fileTitles: z.record(z.string(), z.string()).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireApprovedHostSession();
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { session } = gate;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update data." },
      { status: 400 }
    );
  }

  const pool = await ensureHostSchema();
  const existingRes = await pool.query<{
    id: string;
    host_user_id: string;
    listing_type: "stay" | "experience" | "rental";
    category: string;
    title: string;
    slug: string;
    location: string;
    region: string;
    price: number;
    price_unit: string;
    max_guests: number;
    duration: string | null;
    description: string;
    highlights: string[];
    inclusions: string[];
    images: string[];
    videos?: string[];
    documents: string[];
    file_titles?: Record<string, string>;
    lat: number;
    lng: number;
    status: string;
  }>(
    `SELECT * FROM host_listings WHERE id = $1 AND host_user_id = $2 LIMIT 1`,
    [id, session.userId]
  );

  const existing = existingRes.rows[0];
  if (!existing) {
    return NextResponse.json(
      { error: "Listing not found or access denied." },
      { status: 404 }
    );
  }

  const d = parsed.data;
  const nextTitle = d.title ?? existing.title;
  const nextCategory = d.category ?? existing.category;
  const nextLocation = d.location ?? existing.location;
  const nextRegion = d.region ?? existing.region;
  const nextPrice = d.price ?? existing.price;
  const nextPriceUnit = d.priceUnit ?? existing.price_unit;
  const nextMaxGuests = d.maxGuests ?? existing.max_guests;
  const nextDuration = d.duration !== undefined ? d.duration : existing.duration;
  const nextDescription = d.description ?? existing.description;
  const nextHighlights = d.highlights ?? existing.highlights ?? [];
  const nextInclusions = d.inclusions ?? existing.inclusions ?? [];
  const nextImages = d.images ?? existing.images ?? [];
  const nextVideos = d.videos ?? existing.videos ?? [];
  const nextDocuments = d.documents ?? existing.documents ?? [];
  const nextFileTitles = d.fileTitles ?? existing.file_titles ?? {};
  const nextLat = d.lat ?? existing.lat;
  const nextLng = d.lng ?? existing.lng;

  await pool.query(
    `UPDATE host_listings
     SET category = $1,
         title = $2,
         location = $3,
         region = $4,
         price = $5,
         price_unit = $6,
         max_guests = $7,
         duration = $8,
         description = $9,
         highlights = $10::jsonb,
         inclusions = $11::jsonb,
         images = $12::jsonb,
         videos = $13::jsonb,
         documents = $14::jsonb,
         file_titles = $15::jsonb,
         lat = $16,
         lng = $17,
         status = 'pending_approval',
         rejection_reason = NULL,
         updated_at = NOW()
     WHERE id = $18 AND host_user_id = $19`,
    [
      nextCategory,
      nextTitle,
      nextLocation,
      nextRegion,
      nextPrice,
      nextPriceUnit,
      nextMaxGuests,
      nextDuration,
      nextDescription,
      JSON.stringify(nextHighlights),
      JSON.stringify(nextInclusions),
      JSON.stringify(nextImages),
      JSON.stringify(nextVideos),
      JSON.stringify(nextDocuments),
      JSON.stringify(nextFileTitles),
      nextLat,
      nextLng,
      id,
      session.userId,
    ]
  );

  // Revalidate public listing caches if an approved listing was moved back to pending_approval
  if (existing.status === "approved") {
    const tag =
      existing.listing_type === "stay"
        ? CMS_TAGS.stays
        : existing.listing_type === "rental"
        ? CMS_TAGS.rentals
        : CMS_TAGS.experiences;
    revalidateTag(tag, "max");
    revalidatePath("/");
    revalidatePath("/stays");
    revalidatePath("/experiences");
    revalidatePath("/rentals");
  }

  const profileRes = await pool.query<{ full_name: string; email: string }>(
    "SELECT full_name, email FROM host_profiles WHERE user_id = $1 LIMIT 1",
    [session.userId]
  );
  const profile = profileRes.rows[0];
  if (profile) {
    const versionStamp = String(Date.now());
    await Promise.all([
      sendHostListingUpdatedEmail({
        listingId: id,
        hostEmail: profile.email,
        hostName: profile.full_name,
        listingTitle: nextTitle,
        versionStamp,
      }),
      sendSuperAdminPendingListingEmail({
        listingId: id,
        hostName: profile.full_name,
        hostEmail: profile.email,
        listingTitle: nextTitle,
        listingType: existing.listing_type,
        category: nextCategory,
        location: `${nextLocation} (${nextRegion})`,
        priceLabel: `₹${nextPrice.toLocaleString("en-IN")} / ${nextPriceUnit}`,
        summary: nextDescription.slice(0, 220),
        submittedAtIso: new Date().toISOString(),
        versionStamp,
      }),
    ]);
  }

  return NextResponse.json({
    ok: true,
    status: "pending_approval",
    message: "Listing updated and submitted for Super Admin review.",
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const gate = await requireApprovedHostSession();
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }
  const { session } = gate;

  const { id } = await context.params;
  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    listing_type: "stay" | "experience" | "rental";
    status: string;
  }>(
    `DELETE FROM host_listings
     WHERE id = $1 AND host_user_id = $2
     RETURNING id, listing_type, status`,
    [id, session.userId]
  );

  const deleted = res.rows[0];
  if (!deleted) {
    return NextResponse.json(
      { error: "Listing not found or access denied." },
      { status: 404 }
    );
  }

  if (deleted.status === "approved") {
    const tag =
      deleted.listing_type === "stay"
        ? CMS_TAGS.stays
        : deleted.listing_type === "rental"
        ? CMS_TAGS.rentals
        : CMS_TAGS.experiences;
    revalidateTag(tag, "max");
    revalidatePath("/");
    revalidatePath("/stays");
    revalidatePath("/experiences");
    revalidatePath("/rentals");
  }

  return NextResponse.json({ ok: true, id: deleted.id });
}
