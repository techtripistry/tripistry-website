import { NextResponse } from "next/server";
import { ensureHostSchema } from "@/lib/host-db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const listingType = searchParams.get("listingType");

  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    listing_type: "stay" | "experience" | "rental";
    option_kind: "highlight" | "inclusion";
    label: string;
    sort_order: number;
  }>(
    `SELECT id, listing_type, option_kind, label, sort_order
     FROM listing_option_presets
     WHERE is_active = TRUE
       AND ($1::text IS NULL OR listing_type = $1)
     ORDER BY listing_type ASC, option_kind ASC, sort_order ASC, label ASC`,
    [
      listingType === "stay" ||
      listingType === "experience" ||
      listingType === "rental"
        ? listingType
        : null,
    ]
  );

  const highlights = res.rows
    .filter((r) => r.option_kind === "highlight")
    .map((r) => r.label);
  const inclusions = res.rows
    .filter((r) => r.option_kind === "inclusion")
    .map((r) => r.label);

  return NextResponse.json({
    highlights,
    inclusions,
    items: res.rows.map((r) => ({
      id: r.id,
      listingType: r.listing_type,
      optionKind: r.option_kind,
      label: r.label,
      sortOrder: r.sort_order,
    })),
  });
}
