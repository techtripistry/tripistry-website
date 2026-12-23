import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { CMS_TAGS } from "@/lib/cms/tags";
import { ensureHostSchema } from "@/lib/host-db";
import { getSessionUser, requireHostSession } from "@/lib/host-auth";

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ user: null, profile: null });
  }

  if (session.role === "ADMIN") {
    return NextResponse.json({
      user: {
        id: session.userId,
        email: session.email,
        role: "ADMIN",
      },
      profile: null,
    });
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    full_name: string;
    email: string;
    phone: string;
    profile_image: string | null;
    offering_categories: string[];
    location: string;
    listing_title: string;
    description: string;
    status: string;
    rejection_reason: string | null;
    documents: string[];
  }>(
    `SELECT id, full_name, email, phone, profile_image, offering_categories,
            location, listing_title, description, status, rejection_reason, documents
     FROM host_profiles
     WHERE user_id = $1
     LIMIT 1`,
    [session.userId]
  );

  const profile = res.rows[0]
    ? {
        id: res.rows[0].id,
        fullName: res.rows[0].full_name,
        email: res.rows[0].email,
        phone: res.rows[0].phone,
        profileImage: res.rows[0].profile_image,
        offeringCategories: res.rows[0].offering_categories,
        location: res.rows[0].location,
        listingTitle: res.rows[0].listing_title,
        description: res.rows[0].description,
        status: res.rows[0].status,
        rejectionReason: res.rows[0].rejection_reason,
        documents: res.rows[0].documents || [],
      }
    : null;

  return NextResponse.json({
    user: {
      id: session.userId,
      email: session.email,
      role: session.role,
    },
    profile,
  });
}

const patchHostSchema = z.object({
  fullName: z.string().trim().min(2).optional(),
  phone: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, "").length >= 10, {
      message: "Valid 10+ digit mobile number required.",
    })
    .optional(),
  location: z.string().trim().min(2).optional(),
  description: z.string().trim().min(10).optional(),
  profileImage: z.string().optional(),
});

export async function PATCH(request: Request) {
  const session = await requireHostSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = patchHostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile update." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const pool = await ensureHostSchema();
  await pool.query(
    `UPDATE host_profiles
     SET full_name = COALESCE($1, full_name),
         phone = COALESCE($2, phone),
         location = COALESCE($3, location),
         description = COALESCE($4, description),
         profile_image = COALESCE($5, profile_image),
         updated_at = NOW()
     WHERE user_id = $6`,
    [
      d.fullName ?? null,
      d.phone ?? null,
      d.location ?? null,
      d.description ?? null,
      d.profileImage !== undefined ? d.profileImage || null : null,
      session.userId,
    ]
  );

  revalidateTag(CMS_TAGS.hosts, "max");
  revalidatePath("/hosts");

  return NextResponse.json({ ok: true });
}
