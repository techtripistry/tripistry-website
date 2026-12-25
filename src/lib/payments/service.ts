import crypto from "node:crypto";
import {
  adjustCommissionsForRefundOrCancellation,
  recordCommissionsForConfirmedBooking,
  type EarnerCommissionEventPayload,
} from "@/lib/commissions";
import { ensureHostSchema, withHostTransaction } from "@/lib/host-db";
import {
  sendBookingConfirmationEmail,
  sendEarnerCommissionEarnedEmail,
  sendHostNewBookingEmail,
  sendPaymentFailedNotification,
  sendPaymentSuccessAndInvoiceNotification,
  sendRefundProcessedNotification,
} from "@/lib/host-emails";
import { getRazorpayConfig } from "@/lib/payments/config";
import { getPaymentAdapter } from "@/lib/payments/registry";
import type { CartItem } from "@/types";

export class PaymentService {
  static async createGatewayOrder(params: {
    bookingId: string;
    referenceCode: string;
    amountInr: number;
    idempotencyKey: string;
    customerEmail: string;
    providerOverride?: string;
  }) {
    const pool = await ensureHostSchema();

    // Idempotency: return existing created/authorized/captured transaction if same key already exists
    const existing = await pool.query<{
      id: string;
      provider: string;
      mode: "TEST" | "LIVE";
      provider_order_id: string;
      amount_paise: number;
      currency: string;
      booking_id: string;
    }>(
      `SELECT id, provider, mode, provider_order_id, amount_paise, currency, booking_id
       FROM payment_transactions
       WHERE idempotency_key = $1
       LIMIT 1`,
      [params.idempotencyKey]
    );

    const adapter = getPaymentAdapter(params.providerOverride);

    if (existing.rows[0]?.provider_order_id) {
      const row = existing.rows[0];
      // Re-fetch publicKeyId from adapter by creating config metadata safely
      const dummyOrderMeta =
        row.provider === "razorpay" ? getRazorpayConfig().keyId : "";
      return {
        transactionId: row.id,
        provider: row.provider,
        mode: row.mode,
        publicKeyId: dummyOrderMeta,
        providerOrderId: row.provider_order_id,
        amountPaise: row.amount_paise,
        currency: row.currency,
      };
    }

    const amountPaise = Math.round(params.amountInr * 100);
    const gatewayOrder = await adapter.createOrder({
      amountPaise,
      currency: "INR",
      receipt: params.referenceCode,
      idempotencyKey: params.idempotencyKey,
      notes: {
        bookingId: params.bookingId,
        referenceCode: params.referenceCode,
        customerEmail: params.customerEmail,
      },
    });

    const transactionId = crypto.randomUUID();
    await pool.query(
      `INSERT INTO payment_transactions (
        id, booking_id, provider, mode, idempotency_key, provider_order_id,
        amount_paise, currency, status, raw_metadata
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'created', $9::jsonb)`,
      [
        transactionId,
        params.bookingId,
        gatewayOrder.provider,
        gatewayOrder.mode,
        params.idempotencyKey,
        gatewayOrder.providerOrderId,
        gatewayOrder.amountPaise,
        gatewayOrder.currency,
        JSON.stringify(gatewayOrder.rawMetadata),
      ]
    );

    return {
      transactionId,
      provider: gatewayOrder.provider,
      mode: gatewayOrder.mode,
      publicKeyId: gatewayOrder.publicKeyId,
      providerOrderId: gatewayOrder.providerOrderId,
      amountPaise: gatewayOrder.amountPaise,
      currency: gatewayOrder.currency,
    };
  }

  static async verifyAndConfirmBooking(params: {
    providerOrderId: string;
    providerPaymentId: string;
    signature: string;
    providerOverride?: string;
  }) {
    const pool = await ensureHostSchema();
    const txRes = await pool.query<{
      id: string;
      booking_id: string;
      provider: string;
      status: string;
    }>(
      `SELECT id, booking_id, provider, status
       FROM payment_transactions
       WHERE provider_order_id = $1
       LIMIT 1`,
      [params.providerOrderId]
    );

    const tx = txRes.rows[0];
    if (!tx) {
      throw new Error("Payment transaction not found for this order.");
    }

    // Idempotent check if already captured
    if (tx.status === "captured") {
      const bookingRes = await pool.query(
        `SELECT id, reference_code, created_at, status, payment_status, customer_name,
                customer_email, customer_phone, items, subtotal, service_fee, total,
                total_commission, total_host_payout, notes
         FROM customer_bookings WHERE id = $1 LIMIT 1`,
        [tx.booking_id]
      );
      return { verified: true, booking: bookingRes.rows[0] };
    }

    const adapter = getPaymentAdapter(params.providerOverride || tx.provider);
    const verification = await adapter.verifyPayment({
      providerOrderId: params.providerOrderId,
      providerPaymentId: params.providerPaymentId,
      signature: params.signature,
    });

    if (!verification.verified) {
      await withHostTransaction(async (client) => {
        await client.query(
          `UPDATE payment_transactions
           SET status = 'failed', provider_payment_id = $1, error_message = $2, updated_at = NOW()
           WHERE id = $3`,
          [
            params.providerPaymentId,
            verification.errorMessage || "Verification failed",
            tx.id,
          ]
        );
        const bkFail = await client.query<{
          user_id: string | null;
          reference_code: string;
          customer_name: string;
          customer_email: string;
        }>(
          `UPDATE customer_bookings
           SET payment_status = 'failed'
           WHERE id = $1 AND payment_status = 'pending'
           RETURNING user_id, reference_code, customer_name, customer_email`,
          [tx.booking_id]
        );
        if (bkFail.rows[0]) {
          void sendPaymentFailedNotification({
            bookingId: tx.booking_id,
            userId: bkFail.rows[0].user_id,
            referenceCode: bkFail.rows[0].reference_code,
            customerName: bkFail.rows[0].customer_name,
            customerEmail: bkFail.rows[0].customer_email,
            reason: verification.errorMessage || "Verification failed",
            attemptKey: params.providerOrderId,
          });
        }
      });
      throw new Error(
        verification.errorMessage || "Payment verification failed."
      );
    }

    let earnerNotifications: EarnerCommissionEventPayload[] = [];
    const booking = await withHostTransaction(async (client) => {
      await client.query(
        `UPDATE payment_transactions
         SET status = 'captured',
             provider_payment_id = $1,
             raw_metadata = $2::jsonb,
             updated_at = NOW()
         WHERE id = $3`,
        [
          params.providerPaymentId,
          JSON.stringify(verification.rawMetadata || {}),
          tx.id,
        ]
      );

      const bkRes = await client.query<{
        id: string;
        user_id: string | null;
        reference_code: string;
        created_at: Date;
        status: string;
        payment_status: string;
        customer_name: string;
        customer_email: string;
        customer_phone: string;
        items: CartItem[];
        subtotal: number;
        service_fee: number;
        total: number;
        total_commission: number;
        total_host_payout: number;
        notes: string | null;
      }>(
        `UPDATE customer_bookings
         SET payment_status = 'paid',
             status = 'Confirmed'
         WHERE id = $1
         RETURNING id, user_id, reference_code, created_at, status, payment_status,
                   customer_name, customer_email, customer_phone, items,
                   subtotal, service_fee, total, total_commission, total_host_payout, notes`,
        [tx.booking_id]
      );
      const commissionRes = await recordCommissionsForConfirmedBooking(
        client,
        tx.booking_id
      );
      earnerNotifications = commissionRes.earnerNotifications;
      return bkRes.rows[0];
    });

    if (earnerNotifications.length > 0) {
      void Promise.all(
        earnerNotifications.map((ev) => sendEarnerCommissionEarnedEmail(ev))
      );
    }

    // Send confirmation email to customer and notifications to external hosts
    const items = Array.isArray(booking.items) ? booking.items : [];
    await Promise.all([
      sendBookingConfirmationEmail({
        bookingId: booking.id,
        referenceCode: booking.reference_code,
        customerName: booking.customer_name,
        customerEmail: booking.customer_email,
        totalInr: booking.total,
        itemsSummary: items.map((i) => ({
          title: i.title,
          subtitle: i.metaLabel ? `${i.subtitle} (${i.metaLabel})` : i.subtitle,
          lineTotal: i.unitPrice * i.quantity,
        })),
      }),
      sendPaymentSuccessAndInvoiceNotification({
        bookingId: booking.id,
        userId: booking.user_id,
        referenceCode: booking.reference_code,
        customerName: booking.customer_name,
        customerEmail: booking.customer_email,
        totalInr: booking.total,
        providerOrderId: params.providerOrderId,
        providerPaymentId: params.providerPaymentId,
      }),
    ]);

    const slugs = items.map((i) => i.slug);
    if (slugs.length > 0) {
      const hostRows = await pool.query<{
        slug: string;
        title: string;
        host_name: string;
        host_email: string;
      }>(
        `SELECT l.slug, l.title, p.full_name AS host_name, p.email AS host_email
         FROM host_listings l
         JOIN host_profiles p ON p.id = l.host_profile_id
         WHERE l.slug = ANY($1::text[]) AND l.owner_type = 'external'`,
        [slugs]
      );
      await Promise.all(
        hostRows.rows.map((h) => {
          const matched = items.find((i) => i.slug === h.slug);
          return sendHostNewBookingEmail({
            bookingId: booking.id,
            hostEmail: h.host_email,
            hostName: h.host_name,
            referenceCode: booking.reference_code,
            listingTitle: h.title,
            customerName: booking.customer_name,
            customerPhone: booking.customer_phone,
            metaLabel: matched
              ? `${matched.subtitle}${matched.metaLabel ? ` · ${matched.metaLabel}` : ""}`
              : "New paid reservation",
          });
        })
      );
    }

    return { verified: true, booking };
  }

  static async handleWebhookEvent(params: {
    provider: string;
    rawBody: string;
    headers: Record<string, string | undefined>;
  }) {
    const adapter = getPaymentAdapter(params.provider);
    const event = await adapter.handleWebhook({
      rawBody: params.rawBody,
      headers: params.headers,
    });

    const pool = await ensureHostSchema();

    // Idempotent webhook deduplication
    const inserted = await pool.query(
      `INSERT INTO payment_webhook_events (id, provider, event_id, event_type)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (event_id) DO NOTHING
       RETURNING id`,
      [crypto.randomUUID(), params.provider, event.eventId, event.eventType]
    );
    if (inserted.rows.length === 0) {
      return { deduplicated: true, eventType: event.eventType };
    }

    if (event.eventType === "payment.captured" && event.providerOrderId) {
      await withHostTransaction(async (client) => {
        const txRes = await client.query<{ booking_id: string }>(
          `UPDATE payment_transactions
           SET status = 'captured',
               provider_payment_id = COALESCE($1, provider_payment_id),
               updated_at = NOW()
           WHERE provider_order_id = $2
           RETURNING booking_id`,
          [event.providerPaymentId ?? null, event.providerOrderId]
        );
        if (txRes.rows[0]) {
          const bkPaid = await client.query<{
            user_id: string | null;
            reference_code: string;
            customer_name: string;
            customer_email: string;
            total: number;
          }>(
            `UPDATE customer_bookings
             SET payment_status = 'paid', status = 'Confirmed'
             WHERE id = $1 AND payment_status != 'paid'
             RETURNING user_id, reference_code, customer_name, customer_email, total`,
            [txRes.rows[0].booking_id]
          );
          if (bkPaid.rows[0]) {
            const webhookComm = await recordCommissionsForConfirmedBooking(
              client,
              txRes.rows[0].booking_id
            );
            if (webhookComm.earnerNotifications.length > 0) {
              void Promise.all(
                webhookComm.earnerNotifications.map((ev) =>
                  sendEarnerCommissionEarnedEmail(ev)
                )
              );
            }
            void sendPaymentSuccessAndInvoiceNotification({
              bookingId: txRes.rows[0].booking_id,
              userId: bkPaid.rows[0].user_id,
              referenceCode: bkPaid.rows[0].reference_code,
              customerName: bkPaid.rows[0].customer_name,
              customerEmail: bkPaid.rows[0].customer_email,
              totalInr: bkPaid.rows[0].total,
              providerOrderId: event.providerOrderId,
              providerPaymentId: event.providerPaymentId,
            });
          }
        }
      });
    } else if (event.eventType === "payment.failed" && event.providerOrderId) {
      await withHostTransaction(async (client) => {
        const txRes = await client.query<{ booking_id: string }>(
          `UPDATE payment_transactions
           SET status = 'failed',
               provider_payment_id = COALESCE($1, provider_payment_id),
               error_message = $2,
               updated_at = NOW()
           WHERE provider_order_id = $3
           RETURNING booking_id`,
          [
            event.providerPaymentId ?? null,
            event.errorMessage || "Payment failed",
            event.providerOrderId,
          ]
        );
        if (txRes.rows[0]) {
          const bkFail = await client.query<{
            user_id: string | null;
            reference_code: string;
            customer_name: string;
            customer_email: string;
          }>(
            `UPDATE customer_bookings
             SET payment_status = 'failed'
             WHERE id = $1 AND payment_status = 'pending'
             RETURNING user_id, reference_code, customer_name, customer_email`,
            [txRes.rows[0].booking_id]
          );
          if (bkFail.rows[0]) {
            void sendPaymentFailedNotification({
              bookingId: txRes.rows[0].booking_id,
              userId: bkFail.rows[0].user_id,
              referenceCode: bkFail.rows[0].reference_code,
              customerName: bkFail.rows[0].customer_name,
              customerEmail: bkFail.rows[0].customer_email,
              reason: event.errorMessage || "Payment failed",
              attemptKey: event.eventId,
            });
          }
        }
      });
    } else if (event.eventType === "refund.processed" && event.providerRefundId) {
      await withHostTransaction(async (client) => {
        const rfRes = await client.query<{
          id: string;
          transaction_id: string;
          amount_paise: number;
          reason: string | null;
        }>(
          `UPDATE payment_refunds
           SET status = 'processed'
           WHERE provider_refund_id = $1
           RETURNING id, transaction_id, amount_paise, reason`,
          [event.providerRefundId]
        );
        if (rfRes.rows[0]) {
          const txBk = await client.query<{
            booking_id: string;
            user_id: string | null;
            reference_code: string;
            customer_name: string;
            customer_email: string;
          }>(
            `SELECT t.booking_id, b.user_id, b.reference_code, b.customer_name, b.customer_email
             FROM payment_transactions t
             JOIN customer_bookings b ON b.id = t.booking_id
             WHERE t.id = $1
             LIMIT 1`,
            [rfRes.rows[0].transaction_id]
          );
          if (txBk.rows[0]) {
            void sendRefundProcessedNotification({
              refundId: rfRes.rows[0].id,
              bookingId: txBk.rows[0].booking_id,
              userId: txBk.rows[0].user_id,
              referenceCode: txBk.rows[0].reference_code,
              customerName: txBk.rows[0].customer_name,
              customerEmail: txBk.rows[0].customer_email,
              amountInr: Math.round(rfRes.rows[0].amount_paise / 100),
              providerRefundId: event.providerRefundId,
              reason: rfRes.rows[0].reason || undefined,
            });
          }
        }
      });
    }

    return { deduplicated: false, eventType: event.eventType };
  }

  static async processRefundForBooking(params: {
    bookingId: string;
    amountPaise?: number;
    reason?: string;
    initiatedByEmail: string;
  }) {
    const pool = await ensureHostSchema();
    const txRes = await pool.query<{ id: string }>(
      `SELECT id
       FROM payment_transactions
       WHERE booking_id = $1 AND status = 'captured' AND provider_payment_id IS NOT NULL
       ORDER BY created_at DESC
       LIMIT 1`,
      [params.bookingId]
    );
    const tx = txRes.rows[0];
    if (!tx) {
      throw new Error("No captured payment transaction found for this booking.");
    }
    return PaymentService.processAdminRefund({
      transactionId: tx.id,
      amountPaise: params.amountPaise,
      reason: params.reason,
      adminEmail: params.initiatedByEmail,
    });
  }

  static async processAdminRefund(params: {
    transactionId: string;
    amountPaise?: number;
    reason?: string;
    adminEmail: string;
  }) {
    const pool = await ensureHostSchema();
    const txRes = await pool.query<{
      id: string;
      booking_id: string;
      provider: string;
      provider_payment_id: string | null;
      amount_paise: number;
      status: string;
    }>(
      `SELECT id, booking_id, provider, provider_payment_id, amount_paise, status
       FROM payment_transactions
       WHERE id = $1
       LIMIT 1`,
      [params.transactionId]
    );
    const tx = txRes.rows[0];
    if (!tx || !tx.provider_payment_id) {
      throw new Error("Captured payment transaction not found.");
    }

    const adapter = getPaymentAdapter(tx.provider);
    const refund = await adapter.processRefund({
      providerPaymentId: tx.provider_payment_id,
      amountPaise: params.amountPaise,
      reason: params.reason,
    });

    const isFull = !params.amountPaise || params.amountPaise >= tx.amount_paise;
    const nextTxStatus = isFull ? "refunded" : "partially_refunded";
    const refundId = crypto.randomUUID();
    const retainRatio = Math.max(
      0,
      Math.min(1, 1 - refund.amountPaise / Math.max(1, tx.amount_paise))
    );

    const bookingInfo = await withHostTransaction(async (client) => {
      await client.query(
        `INSERT INTO payment_refunds (
          id, transaction_id, provider_refund_id, amount_paise, reason, status, initiated_by_email
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          refundId,
          tx.id,
          refund.providerRefundId,
          refund.amountPaise,
          params.reason || null,
          refund.status,
          params.adminEmail,
        ]
      );
      await client.query(
        `UPDATE payment_transactions SET status = $1, updated_at = NOW() WHERE id = $2`,
        [nextTxStatus, tx.id]
      );
      const bkRef = await client.query<{
        user_id: string | null;
        reference_code: string;
        customer_name: string;
        customer_email: string;
      }>(
        `UPDATE customer_bookings
         SET payment_status = $1,
             status = CASE WHEN $2 THEN 'Cancelled' ELSE status END,
             total_commission = ROUND(total_commission * $4),
             total_host_payout = ROUND(total_host_payout * $4)
         WHERE id = $3
         RETURNING user_id, reference_code, customer_name, customer_email`,
        [nextTxStatus, isFull, tx.booking_id, retainRatio]
      );
      await adjustCommissionsForRefundOrCancellation(
        client,
        tx.booking_id,
        retainRatio,
        isFull,
        params.reason || (isFull ? "Full refund issued" : "Partial refund issued")
      );
      return bkRef.rows[0];
    });

    if (bookingInfo) {
      void sendRefundProcessedNotification({
        refundId,
        bookingId: tx.booking_id,
        userId: bookingInfo.user_id,
        referenceCode: bookingInfo.reference_code,
        customerName: bookingInfo.customer_name,
        customerEmail: bookingInfo.customer_email,
        amountInr: Math.round(refund.amountPaise / 100),
        providerRefundId: refund.providerRefundId,
        reason: params.reason,
      });
    }

    return refund;
  }
}
