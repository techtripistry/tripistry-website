import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

const createSchema = z.object({
  listingType: z.enum(["stay", "experience", "rental"]),
  optionKind: z.enum(["highlight", "inclusion"]),
  label: z.string().trim().min(2, "Option label must be at least 2 characters."),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

const patchSchema = z.object({
  id: z.string().uuid("Valid option ID is required."),
  label: z.string().trim().min(2).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin authorization required." },
      { status: 403 }
    );
  }

  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    listing_type: "stay" | "experience" | "rental";
    option_kind: "highlight" | "inclusion";
    label: string;
    is_active: boolean;
    sort_order: number;
  }>(
    `SELECT id, listing_type, option_kind, label, is_active, sort_order
     FROM listing_option_presets
     ORDER BY listing_type ASC, option_kind ASC, sort_order ASC, label ASC`
  );

  return NextResponse.json({
    options: res.rows.map((r) => ({
      id: r.id,
      listingType: r.listing_type,
      optionKind: r.option_kind,
      label: r.label,
      isActive: r.is_active,
      sortOrder: r.sort_order,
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

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid option data." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const pool = await ensureHostSchema();
  try {
    const id = crypto.randomUUID();
    await pool.query(
      `INSERT INTO listing_option_presets (id, listing_type, option_kind, label, sort_order)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, d.listingType, d.optionKind, d.label, d.sortOrder]
    );
    return NextResponse.json(
      {
        ok: true,
        option: {
          id,
          listingType: d.listingType,
          optionKind: d.optionKind,
          label: d.label,
          isActive: true,
          sortOrder: d.sortOrder,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("unique") || msg.includes("duplicate")) {
      return NextResponse.json(
        { error: "This option already exists for the selected service type." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Unable to create option." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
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

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update payload." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const pool = await ensureHostSchema();
  const res = await pool.query(
    `UPDATE listing_option_presets
     SET label = COALESCE($1, label),
         is_active = COALESCE($2, is_active),
         sort_order = COALESCE($3, sort_order),
         updated_at = NOW()
     WHERE id = $4
     RETURNING id`,
    [d.label ?? null, d.isActive ?? null, d.sortOrder ?? null, d.id]
  );

  if (!res.rows[0]) {
    return NextResponse.json({ error: "Option not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin authorization required." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id")?.trim();
  if (!id) {
    return NextResponse.json({ error: "Option ID is required." }, { status: 400 });
  }

  const pool = await ensureHostSchema();
  const res = await pool.query(
    "DELETE FROM listing_option_presets WHERE id = $1 RETURNING id",
    [id]
  );
  if (!res.rows[0]) {
    return NextResponse.json({ error: "Option not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
