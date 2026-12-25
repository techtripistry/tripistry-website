import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { listCommissionRules, type RuleKind } from "@/lib/commissions";
import { requireAdminSession } from "@/lib/host-auth";
import { ensureHostSchema } from "@/lib/host-db";

const updateCommissionSchema = z.object({
  ruleKind: z
    .enum(["host_platform_fee", "earner_affiliate"])
    .default("host_platform_fee"),
  serviceType: z.enum(["stay", "experience", "rental", "store"]),
  commissionPercent: z.coerce
    .number()
    .min(0, "Commission must be at least 0%.")
    .max(100, "Commission cannot exceed 100%."),
  description: z.string().trim().max(240).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin authorization required." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const kind = searchParams.get("ruleKind") as RuleKind | null;
  const validKind =
    kind === "host_platform_fee" || kind === "earner_affiliate"
      ? kind
      : undefined;

  const rules = await listCommissionRules(validKind);
  return NextResponse.json({ rules });
}

export async function PUT(request: Request) {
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

  const parsed = updateCommissionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid commission rule." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const recipientRole = d.ruleKind === "earner_affiliate" ? "EARNER" : "HOST";
  const pool = await ensureHostSchema();

  await pool.query(
    `INSERT INTO commission_rules (
      id, rule_kind, recipient_role, service_type, commission_percent,
      description, is_active, updated_by_email, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
    ON CONFLICT (rule_kind, service_type) DO UPDATE SET
      recipient_role = EXCLUDED.recipient_role,
      commission_percent = EXCLUDED.commission_percent,
      description = COALESCE(EXCLUDED.description, commission_rules.description),
      is_active = COALESCE(EXCLUDED.is_active, commission_rules.is_active),
      updated_by_email = EXCLUDED.updated_by_email,
      updated_at = NOW()`,
    [
      crypto.randomUUID(),
      d.ruleKind,
      recipientRole,
      d.serviceType,
      d.commissionPercent,
      d.description ?? null,
      d.isActive ?? true,
      session.email,
    ]
  );

  const rules = await listCommissionRules();
  return NextResponse.json({ ok: true, rules });
}

export const PATCH = PUT;
