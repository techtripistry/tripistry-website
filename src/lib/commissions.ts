import crypto from "node:crypto";
import type { Pool, PoolClient } from "pg";
import { ensureHostSchema } from "@/lib/host-db";
import { getReferralSettings } from "@/lib/referrals";
import type { CartItem, CartItemKind } from "@/types";

export type OwnerType = "internal" | "external";
export type RuleKind = "host_platform_fee" | "earner_affiliate";
export type RecipientRole = "HOST" | "EARNER";

export interface CommissionRule {
  id: string;
  ruleKind: RuleKind;
  recipientRole: RecipientRole;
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

export interface EarnerCommissionEventPayload {
  ledgerId: string;
  earnerUserId: string;
  earnerEmail: string;
  earnerName: string;
  bookingReference: string;
  listingTitle: string;
  sourceChannel: string;
  grossItemAmount: number;
  commissionAmount: number;
  ruleLabel: string;
}

export interface RecipientBalanceSummary {
  pending: number;
  eligible: number;
  approved: number;
  paid: number;
  reversedOrVoided: number;
  reservedInRequests: number;
  availableToRequest: number;
  totalEarned: number;
}

function mapRuleRow(r: {
  id: string;
  rule_kind: RuleKind;
  recipient_role: RecipientRole;
  service_type: CartItemKind;
  commission_percent: string;
  description: string | null;
  is_active: boolean;
  updated_by_email: string | null;
  updated_at: Date;
}): CommissionRule {
  return {
    id: r.id,
    ruleKind: r.rule_kind === "earner_affiliate" ? "earner_affiliate" : "host_platform_fee",
    recipientRole: r.recipient_role === "EARNER" ? "EARNER" : "HOST",
    serviceType: r.service_type,
    commissionPercent: Number(r.commission_percent) || 0,
    description: r.description,
    isActive: Boolean(r.is_active),
    updatedByEmail: r.updated_by_email,
    updatedAt: r.updated_at.toISOString(),
  };
}

export async function listCommissionRules(
  ruleKind?: RuleKind
): Promise<CommissionRule[]> {
  const pool = await ensureHostSchema();
  const params: unknown[] = [];
  let where = "";
  if (ruleKind) {
    params.push(ruleKind);
    where = "WHERE rule_kind = $1";
  }
  const res = await pool.query<{
    id: string;
    rule_kind: RuleKind;
    recipient_role: RecipientRole;
    service_type: CartItemKind;
    commission_percent: string;
    description: string | null;
    is_active: boolean;
    updated_by_email: string | null;
    updated_at: Date;
  }>(
    `SELECT id, rule_kind, recipient_role, service_type, commission_percent,
            description, is_active, updated_by_email, updated_at
     FROM commission_rules
     ${where}
     ORDER BY rule_kind ASC, service_type ASC`,
    params
  );

  return res.rows.map(mapRuleRow);
}

/**
 * Backward-compatible rate map for external host platform fees.
 */
export async function getCommissionRateMap(): Promise<Map<CartItemKind, number>> {
  const rules = await listCommissionRules("host_platform_fee");
  const map = new Map<CartItemKind, number>();
  for (const r of rules) {
    if (r.isActive) {
      map.set(r.serviceType, r.commissionPercent);
    }
  }
  return map;
}

/**
 * Computes commission and net host payout for a single booking line item.
 * Internal listings always incur 0% host platform fee; external listings use the configured service_type rate.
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

/**
 * Looks up the percentage commission rule strictly by RuleKind and Service Type.
 */
export function resolveServiceCommissionRule(
  rules: CommissionRule[],
  ruleKind: RuleKind,
  serviceType: CartItemKind
): CommissionRule | null {
  return (
    rules.find((r) => r.ruleKind === ruleKind && r.serviceType === serviceType) ?? null
  );
}

export function computePercentCommission(
  grossAmount: number,
  commissionPercent: number
): number {
  const safe = Math.max(0, Math.round(grossAmount));
  if (safe === 0) return 0;
  return Math.round((safe * Math.max(0, commissionPercent)) / 100);
}

async function fetchRulesWithClient(client: PoolClient): Promise<CommissionRule[]> {
  const res = await client.query<{
    id: string;
    rule_kind: RuleKind;
    recipient_role: RecipientRole;
    service_type: CartItemKind;
    commission_percent: string;
    description: string | null;
    is_active: boolean;
    updated_by_email: string | null;
    updated_at: Date;
  }>(
    `SELECT id, rule_kind, recipient_role, service_type, commission_percent,
            description, is_active, updated_by_email, updated_at
     FROM commission_rules`
  );
  return res.rows.map(mapRuleRow);
}

/**
 * Idempotently writes host_platform_fee and earner_affiliate ledger rows
 * for a confirmed (paid) booking based strictly on Service Type percentages.
 */
export async function recordCommissionsForConfirmedBooking(
  client: PoolClient,
  bookingId: string
): Promise<{
  totalEarnerCommission: number;
  totalHostReferralReward: number;
  earnerNotifications: EarnerCommissionEventPayload[];
}> {
  const bkRes = await client.query<{
    id: string;
    user_id: string | null;
    reference_code: string;
    customer_email: string;
    payment_status: string;
    items: CartItem[];
  }>(
    `SELECT id, user_id, reference_code, customer_email, payment_status, items
     FROM customer_bookings
     WHERE id = $1
     LIMIT 1`,
    [bookingId]
  );

  const booking = bkRes.rows[0];
  if (!booking || booking.payment_status !== "paid") {
    return {
      totalEarnerCommission: 0,
      totalHostReferralReward: 0,
      earnerNotifications: [],
    };
  }

  const items = Array.isArray(booking.items) ? booking.items : [];
  if (items.length === 0) {
    return {
      totalEarnerCommission: 0,
      totalHostReferralReward: 0,
      earnerNotifications: [],
    };
  }

  const rules = await fetchRulesWithClient(client);
  const settings = await getReferralSettings();
  const buyerEmail = booking.customer_email.trim().toLowerCase();

  let totalEarnerCommission = 0;
  const earnerNotifications: EarnerCommissionEventPayload[] = [];

  for (const item of items) {
    const grossLineAmount = Math.max(0, Math.round((item.unitPrice || 0) * (item.quantity || 1)));
    const ownerType: OwnerType = item.ownerType === "internal" ? "internal" : "external";
    const serviceType: CartItemKind = item.kind;

    const listingRes = await client.query<{
      host_user_id: string;
      owner_type: OwnerType;
      category: string;
    }>(
      `SELECT host_user_id, owner_type, category
       FROM host_listings
       WHERE slug = $1
       LIMIT 1`,
      [item.slug]
    );
    const listingRow = listingRes.rows[0];
    const effectiveOwnerType: OwnerType = listingRow?.owner_type || ownerType;
    const effectiveCategory = item.category || listingRow?.category || null;

    // 1. External host platform fee ledger row
    if (listingRow && effectiveOwnerType === "external") {
      const hostFeeRule = resolveServiceCommissionRule(
        rules,
        "host_platform_fee",
        serviceType
      );
      const feePercent = hostFeeRule && hostFeeRule.isActive ? hostFeeRule.commissionPercent : 0;
      const feeAmount =
        typeof item.commissionAmount === "number"
          ? Math.max(0, Math.round(item.commissionAmount))
          : computePercentCommission(grossLineAmount, feePercent);
      const hostNetPayout = Math.max(0, grossLineAmount - feeAmount);

      await client.query(
        `INSERT INTO commission_ledger (
          id, commission_type, commission_source, source_channel, booking_id, booking_reference,
          listing_slug, listing_title, owner_type, service_type, category,
          recipient_role, recipient_user_id, gross_item_amount,
          rule_calculation_type, rule_percent, rule_fixed_amount,
          commission_amount, net_payout_amount, status, notes
        ) VALUES ($1, 'host_platform_fee', 'booking_platform_fee', 'direct', $2, $3, $4, $5, $6, $7, $8,
                  'HOST', $9, $10, 'percentage', $11, 0, $12, $13, 'pending', $14)
        ON CONFLICT DO NOTHING`,
        [
          crypto.randomUUID(),
          booking.id,
          booking.reference_code,
          item.slug,
          item.title,
          effectiveOwnerType,
          serviceType,
          effectiveCategory,
          listingRow.host_user_id,
          grossLineAmount,
          feePercent || item.commissionPercent || 0,
          feeAmount,
          hostNetPayout,
          `Net host payout after ${feePercent}% platform fee`,
        ]
      );
    }

    // 2. Earner Affiliate Commission (strictly by Service Type % regardless of category or ownership)
    if (item.attributionSource === "earner_affiliate_link" && item.earnerUserId) {
      const earnerRes = await client.query<{
        user_id: string;
        full_name: string;
        email: string;
        status: string;
        account_status: string;
      }>(
        `SELECT ep.user_id, ep.full_name, ep.email, ep.status, u.account_status
         FROM earner_profiles ep
         JOIN app_users u ON u.id = ep.user_id
         WHERE ep.user_id = $1
         LIMIT 1`,
        [item.earnerUserId]
      );
      const earner = earnerRes.rows[0];
      const isSelfReferral =
        !earner ||
        earner.user_id === booking.user_id ||
        earner.email.trim().toLowerCase() === buyerEmail;

      const isEligibleEarner =
        earner &&
        earner.status === "approved" &&
        earner.account_status !== "suspended" &&
        (settings.allowSelfReferral || !isSelfReferral);

      if (isEligibleEarner && earner) {
        const earnerRule = resolveServiceCommissionRule(
          rules,
          "earner_affiliate",
          serviceType
        );

        if (earnerRule && earnerRule.isActive) {
          const commissionAmount = computePercentCommission(
            grossLineAmount,
            earnerRule.commissionPercent
          );
          if (commissionAmount > 0) {
            const ledgerId = crypto.randomUUID();
            const insertRes = await client.query<{ id: string }>(
              `INSERT INTO commission_ledger (
                id, commission_type, commission_source, source_channel, booking_id, booking_reference,
                listing_slug, listing_title, owner_type, service_type, category,
                recipient_role, recipient_user_id, affiliate_link_id, host_referral_code,
                gross_item_amount, rule_calculation_type, rule_percent, rule_fixed_amount,
                commission_amount, net_payout_amount, status, notes
              ) VALUES ($1, 'earner_affiliate', 'earner_affiliate_link', $2, $3, $4,
                        $5, $6, $7, $8, $9, 'EARNER', $10, $11, $12,
                        $13, 'percentage', $14, 0, $15, $15, 'pending', $16)
              ON CONFLICT DO NOTHING
              RETURNING id`,
              [
                ledgerId,
                item.attributionChannel || "direct",
                booking.id,
                booking.reference_code,
                item.slug,
                item.title,
                effectiveOwnerType,
                serviceType,
                effectiveCategory,
                earner.user_id,
                item.affiliateLinkId || null,
                item.hostReferralCode || null,
                grossLineAmount,
                earnerRule.commissionPercent,
                commissionAmount,
                `Earner referral commission (${earnerRule.commissionPercent}%) via ${item.attributionChannel || "direct"}`,
              ]
            );

            if (insertRes.rows[0]) {
              totalEarnerCommission += commissionAmount;
              if (item.affiliateLinkId) {
                await client.query(
                  `UPDATE affiliate_links
                   SET conversions_count = conversions_count + 1, updated_at = NOW()
                   WHERE id = $1`,
                  [item.affiliateLinkId]
                );
                if (item.attributionClickId) {
                  await client.query(
                    `UPDATE affiliate_clicks
                     SET converted_booking_id = $1
                     WHERE id = $2 AND converted_booking_id IS NULL`,
                    [booking.id, item.attributionClickId]
                  );
                } else {
                  await client.query(
                    `UPDATE affiliate_clicks
                     SET converted_booking_id = $1
                     WHERE id = (
                       SELECT id FROM affiliate_clicks
                       WHERE affiliate_link_id = $2
                         AND converted_booking_id IS NULL
                       ORDER BY created_at DESC
                       LIMIT 1
                     )`,
                    [booking.id, item.affiliateLinkId]
                  );
                }
              }

              earnerNotifications.push({
                ledgerId: insertRes.rows[0].id,
                earnerUserId: earner.user_id,
                earnerEmail: earner.email,
                earnerName: earner.full_name,
                bookingReference: booking.reference_code,
                listingTitle: item.title,
                sourceChannel: item.attributionChannel || "direct",
                grossItemAmount: grossLineAmount,
                commissionAmount,
                ruleLabel: `${earnerRule.commissionPercent}%`,
              });
            }
          }
        }
      }
    }
  }

  if (totalEarnerCommission > 0) {
    await client.query(
      `UPDATE customer_bookings
       SET total_earner_commission = total_earner_commission + $1
       WHERE id = $2`,
      [totalEarnerCommission, booking.id]
    );
  }

  return {
    totalEarnerCommission,
    totalHostReferralReward: 0,
    earnerNotifications,
  };
}

/**
 * Sets eligible_at = completed_at + validation_period_days on pending commissions when a booking completes.
 */
export async function scheduleCommissionEligibilityOnCompletion(
  client: PoolClient,
  bookingId: string,
  completedAt = new Date()
): Promise<void> {
  const settings = await getReferralSettings();
  const eligibleAt = new Date(
    completedAt.getTime() + settings.validationPeriodDays * 24 * 60 * 60 * 1000
  );
  await client.query(
    `UPDATE commission_ledger
     SET eligible_at = $1,
         status = CASE WHEN $2 = 0 AND status = 'pending' THEN 'eligible' ELSE status END,
         updated_at = NOW()
     WHERE booking_id = $3 AND status = 'pending'`,
    [eligibleAt.toISOString(), settings.validationPeriodDays, bookingId]
  );
}

/**
 * Promotes pending ledger rows whose post-completion validation window has elapsed to 'eligible'.
 */
export async function promoteEligibleCommissions(pool: Pool): Promise<number> {
  const res = await pool.query(
    `UPDATE commission_ledger
     SET status = 'eligible', updated_at = NOW()
     WHERE status = 'pending'
       AND eligible_at IS NOT NULL
       AND eligible_at <= NOW()`
  );
  return res.rowCount ?? 0;
}

/**
 * Voids unpaid commissions or flags paid commissions as reversed on refund/cancellation.
 */
export async function adjustCommissionsForRefundOrCancellation(
  client: PoolClient,
  bookingId: string,
  retainRatio: number,
  isFull: boolean,
  reason: string
): Promise<void> {
  const safeRatio = Math.max(0, Math.min(1, retainRatio));
  if (isFull || safeRatio <= 0) {
    await client.query(
      `UPDATE commission_ledger
       SET status = CASE WHEN status = 'paid' THEN 'reversed' ELSE 'voided' END,
           reversal_reason = $1,
           updated_at = NOW()
       WHERE booking_id = $2
         AND status IN ('pending', 'eligible', 'approved', 'paid')`,
      [reason, bookingId]
    );
    return;
  }

  await client.query(
    `UPDATE commission_ledger
     SET commission_amount = ROUND(commission_amount * $1),
         net_payout_amount = ROUND(net_payout_amount * $1),
         notes = COALESCE(notes, '') || ' [Adjusted after partial refund: ' || $2 || ']',
         updated_at = NOW()
     WHERE booking_id = $3
       AND status IN ('pending', 'eligible', 'approved')`,
    [safeRatio, reason, bookingId]
  );
}

export async function getRecipientBalanceSummary(
  pool: Pool,
  recipientRole: RecipientRole,
  recipientUserId: string,
  commissionTypes?: string[]
): Promise<RecipientBalanceSummary> {
  await promoteEligibleCommissions(pool);

  const params: unknown[] = [recipientRole, recipientUserId];
  let typeFilter = "";
  if (commissionTypes && commissionTypes.length > 0) {
    params.push(commissionTypes);
    typeFilter = "AND commission_type = ANY($3::text[])";
  }

  const res = await pool.query<{
    status: string;
    total: string;
  }>(
    `SELECT cl.status, COALESCE(SUM(cl.net_payout_amount), 0)::text AS total
     FROM commission_ledger cl
     LEFT JOIN customer_bookings cb ON cb.id = cl.booking_id
     WHERE cl.recipient_role = $1
       AND cl.recipient_user_id = $2
       AND (cl.booking_id IS NULL OR cb.payment_status = 'paid')
       ${typeFilter}
     GROUP BY cl.status`,
    params
  );

  const reqRes = await pool.query<{ reserved: string }>(
    `SELECT COALESCE(SUM(gross_requested_amount), 0)::text AS reserved
     FROM payout_requests
     WHERE recipient_role = $1
       AND recipient_user_id = $2
       AND status IN ('pending', 'approved')`,
    [recipientRole, recipientUserId]
  );

  const buckets = new Map<string, number>();
  for (const row of res.rows) {
    buckets.set(row.status, Math.max(0, Math.round(Number(row.total) || 0)));
  }

  const pending = buckets.get("pending") || 0;
  const eligible = buckets.get("eligible") || 0;
  const approved = buckets.get("approved") || 0;
  const paid = buckets.get("paid") || 0;
  const reversedOrVoided =
    (buckets.get("reversed") || 0) +
    (buckets.get("voided") || 0) +
    (buckets.get("rejected") || 0);
  const reservedInRequests = Math.max(0, Math.round(Number(reqRes.rows[0]?.reserved) || 0));
  const availableToRequest = Math.max(0, eligible + approved - reservedInRequests);

  return {
    pending,
    eligible,
    approved,
    paid,
    reversedOrVoided,
    reservedInRequests,
    availableToRequest,
    totalEarned: pending + eligible + approved + paid,
  };
}
