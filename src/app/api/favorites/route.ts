import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

const addSchema = z.object({
  slug: z.string().trim().min(1).optional(),
  slugs: z.array(z.string().trim().min(1)).optional(),
});

export async function GET() {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{ slug: string }>(
    `SELECT slug FROM user_favorites WHERE user_id = $1 ORDER BY created_at DESC`,
    [session.userId]
  );

  return NextResponse.json({
    favorites: res.rows.map((r) => r.slug),
  });
}

export async function POST(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = addSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid favorite slug." }, { status: 400 });
  }

  const slugs = new Set<string>();
  if (parsed.data.slug) slugs.add(parsed.data.slug);
  for (const s of parsed.data.slugs || []) slugs.add(s);

  if (slugs.size === 0) {
    return NextResponse.json({ error: "At least one slug is required." }, { status: 400 });
  }

  const pool = await ensureHostSchema();
  for (const slug of slugs) {
    await pool.query(
      `INSERT INTO user_favorites (id, user_id, slug)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, slug) DO NOTHING`,
      [crypto.randomUUID(), session.userId, slug]
    );
  }

  const res = await pool.query<{ slug: string }>(
    `SELECT slug FROM user_favorites WHERE user_id = $1 ORDER BY created_at DESC`,
    [session.userId]
  );

  return NextResponse.json({
    ok: true,
    favorites: res.rows.map((r) => r.slug),
  });
}

export async function DELETE(request: Request) {
  const session = await getSessionUser();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  let slug = url.searchParams.get("slug")?.trim() || "";

  if (!slug) {
    try {
      const body = (await request.json()) as { slug?: string };
      slug = (body.slug || "").trim();
    } catch {
      // ignore
    }
  }

  if (!slug) {
    return NextResponse.json({ error: "Slug is required." }, { status: 400 });
  }

  const pool = await ensureHostSchema();
  await pool.query(
    `DELETE FROM user_favorites WHERE user_id = $1 AND slug = $2`,
    [session.userId, slug]
  );

  const res = await pool.query<{ slug: string }>(
    `SELECT slug FROM user_favorites WHERE user_id = $1 ORDER BY created_at DESC`,
    [session.userId]
  );

  return NextResponse.json({
    ok: true,
    favorites: res.rows.map((r) => r.slug),
  });
}
