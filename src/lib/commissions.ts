import { ensureHostSchema } from "@/lib/host-db";
import type { CartItemKind } from "@/types";

export type OwnerType = "internal" | "external";

export interface CommissionRule {
  id: string;
  serviceType: CartItemKind;
  commissionPercent: number;
  description: string | null;
  isActive: boolean;
  updatedByEmail: string | null;
  updatedAt: string;
}

export interface LineCommissionBreakdown {
  ownerType: OwnerType;
  commissionPercent: number;
  commissionAmount: number;
  hostPayoutAmount: number;
}

export async function getCommissionRateMap(): Promise<Map<CartItemKind, number>> {
  const pool = await ensureHostSchema();
  const res = await pool.query<{
    service_type: CartItemKind;
    commission_percent: string;
    is_active: boolean;
  }>("SELECT service_type, commission_percent, is_active FROM commission_rules");

  const map = new Map<CartItemKind, number>();
  for (const row of res.rows) {
    if (row.is_active) {
      map.set(row.service_type, Number(row.commission_percent) || 0);
    }
  }
  return map;
}

export async function listCommissionRules(): Promise<CommissionRule[]> {
  const pool = await ensureHostSchema();
  const res = await pool.query<{
    id: string;
    service_type: CartItemKind;
    commission_percent: string;
    description: string | null;
    is_active: boolean;
    updated_by_email: string | null;
    updated_at: Date;
  }>(
    `SELECT id, service_type, commission_percent, description, is_active, updated_by_email, updated_at
     FROM commission_rules
     ORDER BY service_type ASC`
  );

  return res.rows.map((r) => ({
    id: r.id,
    serviceType: r.service_type,
    commissionPercent: Number(r.commission_percent) || 0,
    description: r.description,
    isActive: r.is_active,
    updatedByEmail: r.updated_by_email,
    updatedAt: r.updated_at.toISOString(),
  }));
}

/**
 * Computes commission and net host payout for a single booking line item.
 * Internal listings always incur 0% commission; external listings use the configured service_type rate.
 */
export function calculateLineCommission(params: {
  amount: number;
  ownerType: OwnerType;
  serviceType: CartItemKind;
  rateMap: Map<CartItemKind, number>;
}): LineCommissionBreakdown {
  const safeAmount = Math.max(0, Math.round(params.amount));
  if (params.ownerType === "internal") {
    return {
      ownerType: "internal",
      commissionPercent: 0,
      commissionAmount: 0,
      hostPayoutAmount: 0,
    };
  }

  const rate = params.rateMap.get(params.serviceType) ?? 0;
  const commissionAmount = Math.round((safeAmount * rate) / 100);
  const hostPayoutAmount = Math.max(0, safeAmount - commissionAmount);

  return {
    ownerType: "external",
    commissionPercent: rate,
    commissionAmount,
    hostPayoutAmount,
  };
}
