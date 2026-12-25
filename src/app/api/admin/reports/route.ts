import { NextResponse } from "next/server";
import { ensureHostSchema } from "@/lib/host-db";
import { requireAdminSession } from "@/lib/host-auth";
import type { CartItem } from "@/types";

export type ReportRange = "today" | "week" | "month" | "all_time";

function getRangeStartDate(range: ReportRange): Date | null {
  const now = new Date();
  if (range === "today") {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  }
  if (range === "week") {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6, 0, 0, 0, 0);
    return start;
  }
  if (range === "month") {
    return new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  }
  return null;
}

export async function GET(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Admin authorization required." },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawRange = (searchParams.get("range") || "all_time").toLowerCase();
  const range: ReportRange =
    rawRange === "today" || rawRange === "week" || rawRange === "month"
      ? rawRange
      : "all_time";
  const rangeStart = getRangeStartDate(range);

  const pool = await ensureHostSchema();

  const [bookingsRes, hostsRes, listingsRes, earnersRes] = await Promise.all([
    pool.query<{
      id: string;
      reference_code: string;
      status: string;
      payment_status: string;
      payment_provider: string | null;
      transaction_id: string | null;
      customer_name: string;
      customer_email: string;
      items: CartItem[];
      subtotal: number;
      service_fee: number;
      total: number;
      total_commission: number;
      total_host_payout: number;
      created_at: Date;
    }>(
      `SELECT b.id, b.reference_code, b.status, b.payment_status, b.payment_provider,
              t.id AS transaction_id, b.customer_name, b.customer_email, b.items,
              b.subtotal, b.service_fee, b.total, b.total_commission, b.total_host_payout,
              b.created_at
       FROM customer_bookings b
       LEFT JOIN LATERAL (
         SELECT id FROM payment_transactions
         WHERE booking_id = b.id
         ORDER BY created_at DESC
         LIMIT 1
       ) t ON TRUE
       WHERE ($1::timestamptz IS NULL OR b.created_at >= $1::timestamptz)
       ORDER BY b.created_at DESC`,
      [rangeStart ? rangeStart.toISOString() : null]
    ),
    pool.query<{
      id: string;
      user_id: string;
      full_name: string;
      email: string;
      phone: string;
      location: string;
      status: string;
      payout_status: string | null;
      account_number_last4: string | null;
      ifsc_code: string | null;
      pan_masked: string | null;
    }>(
      `SELECT p.id, p.user_id, p.full_name, p.email, p.phone, p.location, p.status,
              pa.verification_status AS payout_status,
              pa.account_number_last4, pa.ifsc_code, pa.pan_masked
       FROM host_profiles p
       LEFT JOIN host_payout_accounts pa ON pa.host_user_id = p.user_id
       ORDER BY p.created_at DESC`
    ),
    pool.query<{
      id: string;
      slug: string;
      host_profile_id: string | null;
      status: string;
    }>("SELECT id, slug, host_profile_id, status FROM host_listings"),
    pool.query<{
      user_id: string;
      full_name: string;
      referral_code: string;
    }>("SELECT user_id, full_name, referral_code FROM earner_profiles"),
  ]);

  const earnerByUserId = new Map<string, { fullName: string; referralCode: string }>();
  for (const e of earnersRes.rows) {
    earnerByUserId.set(e.user_id, { fullName: e.full_name, referralCode: e.referral_code });
  }

  let grossRevenue = 0;
  let totalServiceFees = 0;
  let totalCommission = 0;
  let totalHostPayout = 0;
  let internalRevenue = 0;
  let externalRevenue = 0;
  let paidCount = 0;
  let refundedCount = 0;

  // Map slug -> hostProfileId
  const slugToHostId = new Map<string, string>();
  const hostListingCounts = new Map<
    string,
    { total: number; approved: number; pending: number }
  >();
  let pendingListingsCount = 0;

  for (const l of listingsRes.rows) {
    if (l.status === "pending_approval") pendingListingsCount += 1;
    if (l.host_profile_id) {
      slugToHostId.set(l.slug, l.host_profile_id);
      const counts = hostListingCounts.get(l.host_profile_id) || {
        total: 0,
        approved: 0,
        pending: 0,
      };
      counts.total += 1;
      if (l.status === "approved") counts.approved += 1;
      if (l.status === "pending_approval") counts.pending += 1;
      hostListingCounts.set(l.host_profile_id, counts);
    }
  }

  const timeSeriesMap = new Map<
    string,
    {
      dateKey: string;
      label: string;
      grossRevenue: number;
      commission: number;
      hostPayout: number;
      internalRevenue: number;
      externalRevenue: number;
      bookingsCount: number;
    }
  >();

  const serviceBreakdownMap = new Map<
    string,
    { serviceType: string; revenue: number; commission: number; count: number }
  >([
    ["stay", { serviceType: "stay", revenue: 0, commission: 0, count: 0 }],
    ["experience", { serviceType: "experience", revenue: 0, commission: 0, count: 0 }],
    ["rental", { serviceType: "rental", revenue: 0, commission: 0, count: 0 }],
    ["store", { serviceType: "store", revenue: 0, commission: 0, count: 0 }],
  ]);

  const hostLedgerMap = new Map<
    string,
    {
      bookingIds: Set<string>;
      grossRevenue: number;
      commissionDeducted: number;
      netHostPayout: number;
      items: Array<{
        bookingId: string;
        referenceCode: string;
        createdAt: string;
        customerName: string;
        customerEmail: string;
        listingTitle: string;
        serviceType: string;
        grossAmount: number;
        commissionPercent: number;
        commissionAmount: number;
        netPayout: number;
        paymentStatus: string;
      }>;
    }
  >();

  const recentBookings = bookingsRes.rows.map((b) => {
    if (b.payment_status === "refunded" || b.payment_status === "partially_refunded") {
      refundedCount += 1;
    }

    const isPaid =
      b.payment_status === "paid" ||
      (b.status !== "Pending Payment" &&
        b.status !== "Cancelled" &&
        b.payment_status !== "failed" &&
        b.payment_status !== "refunded");

    const items = Array.isArray(b.items) ? b.items : [];
    const createdDate = new Date(b.created_at);
    const dateKey = createdDate.toISOString().slice(0, 10);
    const dateLabel = createdDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });

    if (isPaid) {
      paidCount += 1;
      grossRevenue += b.subtotal;
      totalServiceFees += b.service_fee;
      totalCommission += b.total_commission;
      totalHostPayout += b.total_host_payout;

      const ts = timeSeriesMap.get(dateKey) || {
        dateKey,
        label: dateLabel,
        grossRevenue: 0,
        commission: 0,
        hostPayout: 0,
        internalRevenue: 0,
        externalRevenue: 0,
        bookingsCount: 0,
      };
      ts.grossRevenue += b.subtotal;
      ts.commission += b.total_commission;
      ts.hostPayout += b.total_host_payout;
      ts.bookingsCount += 1;

      for (const item of items) {
        const lineTotal = item.unitPrice * item.quantity;
        const itemComm = item.commissionAmount ?? 0;
        const itemPayout = item.hostPayoutAmount ?? 0;

        if (item.ownerType === "external") {
          externalRevenue += lineTotal;
          ts.externalRevenue += lineTotal;
        } else {
          internalRevenue += lineTotal;
          ts.internalRevenue += lineTotal;
        }

        const svc = serviceBreakdownMap.get(item.kind);
        if (svc) {
          svc.revenue += lineTotal;
          svc.commission += itemComm;
          svc.count += 1;
        }

        const hostProfileId = slugToHostId.get(item.slug);
        if (hostProfileId) {
          const hl = hostLedgerMap.get(hostProfileId) || {
            bookingIds: new Set<string>(),
            grossRevenue: 0,
            commissionDeducted: 0,
            netHostPayout: 0,
            items: [],
          };
          hl.bookingIds.add(b.id);
          hl.grossRevenue += lineTotal;
          hl.commissionDeducted += itemComm;
          hl.netHostPayout += itemPayout;
          hl.items.push({
            bookingId: b.id,
            referenceCode: b.reference_code,
            createdAt: createdDate.toISOString(),
            customerName: b.customer_name,
            customerEmail: b.customer_email,
            listingTitle: item.title,
            serviceType: item.kind,
            grossAmount: lineTotal,
            commissionPercent: item.commissionPercent ?? 0,
            commissionAmount: itemComm,
            netPayout: itemPayout,
            paymentStatus: b.payment_status || "paid",
          });
          hostLedgerMap.set(hostProfileId, hl);
        }
      }

      timeSeriesMap.set(dateKey, ts);
    }

    const referralMap = new Map<string, { earnerName: string; earnerCode: string; channel: string }>();
    for (const item of items) {
      if (item.earnerUserId) {
        const earner = earnerByUserId.get(item.earnerUserId);
        const channel = item.attributionChannel || "direct";
        const key = `${item.earnerUserId}:${channel}`;
        if (!referralMap.has(key)) {
          referralMap.set(key, {
            earnerName: earner?.fullName || "Earner",
            earnerCode: earner?.referralCode || item.earnerUserId.slice(0, 8),
            channel,
          });
        }
      }
    }

    return {
      id: b.id,
      referenceCode: b.reference_code,
      status: b.status,
      paymentStatus: b.payment_status,
      paymentProvider: b.payment_provider,
      transactionId: b.transaction_id,
      customerName: b.customer_name,
      customerEmail: b.customer_email,
      subtotal: b.subtotal,
      serviceFee: b.service_fee,
      total: b.total,
      totalCommission: b.total_commission,
      totalHostPayout: b.total_host_payout,
      items,
      referralSources: Array.from(referralMap.values()),
      createdAt: b.created_at,
    };
  });

  const pendingHostsCount = hostsRes.rows.filter(
    (h) => h.status === "pending_review"
  ).length;

  const hostLedger = hostsRes.rows.map((h) => {
    const counts = hostListingCounts.get(h.id) || {
      total: 0,
      approved: 0,
      pending: 0,
    };
    const stats = hostLedgerMap.get(h.id);
    return {
      hostProfileId: h.id,
      hostUserId: h.user_id,
      hostName: h.full_name,
      hostEmail: h.email,
      hostPhone: h.phone,
      location: h.location,
      hostStatus: h.status,
      payoutStatus: h.payout_status || "not_submitted",
      accountNumberMasked: h.account_number_last4
        ? `••••${h.account_number_last4}`
        : null,
      ifscCode: h.ifsc_code,
      panMasked: h.pan_masked,
      totalListings: counts.total,
      approvedListings: counts.approved,
      pendingListings: counts.pending,
      bookingsCount: stats ? stats.bookingIds.size : 0,
      grossRevenue: stats ? stats.grossRevenue : 0,
      commissionDeducted: stats ? stats.commissionDeducted : 0,
      netHostPayout: stats ? stats.netHostPayout : 0,
      items: stats ? stats.items : [],
    };
  });

  const timeSeries = Array.from(timeSeriesMap.values()).sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey)
  );

  return NextResponse.json({
    range,
    summary: {
      totalBookings: paidCount,
      grossRevenue,
      totalServiceFees,
      totalCommission,
      totalHostPayout,
      internalRevenue,
      internalCommission: 0,
      externalRevenue,
      externalCommission: totalCommission,
      pendingHostsCount,
      pendingListingsCount,
      refundedCount,
    },
    timeSeries,
    serviceTypeBreakdown: Array.from(serviceBreakdownMap.values()),
    hostLedger,
    bookings: recentBookings.slice(0, 50),
  });
}
