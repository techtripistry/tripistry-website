import crypto from "node:crypto";
import { ensureHostSchema, getSuperAdminRecipients } from "@/lib/host-db";
import { buildBrandedEmailHtml, sendAppEmail } from "@/lib/mail";

function getSiteBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function sendDeduplicatedEmail({
  eventKey,
  to,
  subject,
  text,
  html,
}: {
  eventKey: string;
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<boolean> {
  const pool = await ensureHostSchema();
  const recipient = to.trim().toLowerCase();

  const existing = await pool.query<{ status: string }>(
    "SELECT status FROM email_notification_logs WHERE event_key = $1 LIMIT 1",
    [eventKey]
  );
  if (existing.rows[0]?.status === "sent") {
    return false;
  }

  try {
    await sendAppEmail({ to: recipient, subject, text, html });
    await pool.query(
      `INSERT INTO email_notification_logs (id, event_key, recipient_email, subject, status)
       VALUES ($1, $2, $3, $4, 'sent')
       ON CONFLICT (event_key) DO UPDATE SET status = 'sent', error_message = NULL`,
      [crypto.randomUUID(), eventKey, recipient, subject]
    );
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await pool.query(
      `INSERT INTO email_notification_logs (id, event_key, recipient_email, subject, status, error_message)
       VALUES ($1, $2, $3, $4, 'failed', $5)
       ON CONFLICT (event_key) DO UPDATE SET status = 'failed', error_message = $5`,
      [crypto.randomUUID(), eventKey, recipient, subject, message]
    );
    console.error(`[Tripistry Email] Failed (${eventKey}) -> ${recipient}:`, err);
    return false;
  }
}

export async function sendHostVerificationLinkEmail(params: {
  email: string;
  token: string;
  tokenId: string;
}) {
  const verifyUrl = `${getSiteBaseUrl()}/become-a-host?verifyToken=${encodeURIComponent(params.token)}`;
  const safeEmail = escapeHtml(params.email);

  return sendDeduplicatedEmail({
    eventKey: `host-verify-link:${params.tokenId}`,
    to: params.email,
    subject: "Verify your email to join Tripistry Earners Club",
    text: [
      "Hello,",
      "",
      `Please verify your email address (${params.email}) to continue your Tripistry Host registration:`,
      verifyUrl,
      "",
      "This verification link expires in 30 minutes.",
      "Once verified, you will be prompted to create your password and submit your host profile.",
      "",
      "Tripistry Private Limited · Anjuna, Goa · help@tripistry.in | info@tripistry.in",
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Tripistry Earners Club",
      title: "Verify Your Host Email Address",
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Click the button below to verify <strong>${safeEmail}</strong> and unlock password setup for your Tripistry Host account:
        </p>
        <div style="margin: 22px 0;">
          <a href="${verifyUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 22px; border-radius: 8px;">
            Verify Email &amp; Continue Registration
          </a>
        </div>
        <p style="margin: 0 0 10px; font-size: 12px; line-height: 1.5; color: #666666;">
          Or copy and paste this link into your browser:<br />
          <span style="word-break: break-all; color: #056CB9;">${verifyUrl}</span>
        </p>
        <p style="margin: 0; font-size: 12px; color: #666666;">
          This verification link expires in <strong>30 minutes</strong>. If you did not request this, you can safely ignore this email.
        </p>
      `,
    }),
  });
}

export async function sendHostWelcomeEmail(params: {
  userId: string;
  email: string;
  fullName: string;
  listingTitle: string;
  referralCode?: string;
}) {
  const baseUrl = getSiteBaseUrl();
  const dashboardUrl = `${baseUrl}/host-dashboard`;
  const loginUrl = `${baseUrl}/host-login`;
  const safeName = escapeHtml(params.fullName);
  const safeTitle = escapeHtml(params.listingTitle);
  const safeRefCode = params.referralCode ? escapeHtml(params.referralCode) : "";

  return sendDeduplicatedEmail({
    eventKey: `host-welcome:${params.userId}`,
    to: params.email,
    subject: "Welcome to Tripistry Earners Club — Host Registration Confirmed",
    text: [
      `Hello ${params.fullName},`,
      "",
      "Welcome to Tripistry Goa! Your host registration has been received and your account is now active.",
      "",
      `Primary Offering: ${params.listingTitle}`,
      params.referralCode ? `Your Unique Host Referral Code: ${params.referralCode}` : "",
      "",
      "What happens next:",
      "1. Our Anjuna host onboarding team reviews your host profile and submitted details.",
      "2. You can sign in to your Host Dashboard right away to add villas, experiences, or rental listings, upload photos and supporting documents, and track approval status.",
      "3. Once a listing is approved by our Super Admin team, it goes live on the Tripistry website automatically.",
      "",
      `Host Dashboard: ${dashboardUrl}`,
      `Host Sign In: ${loginUrl}`,
      "",
      "Tripistry Private Limited · Anjuna, Goa · help@tripistry.in | info@tripistry.in",
    ]
      .filter(Boolean)
      .join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Welcome to Tripistry",
      title: `Welcome aboard, ${safeName}!`,
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Thank you for verifying your email and registering as a Goa Host with <strong>Tripistry Private Limited</strong>. Your host account and profile (<strong>${safeTitle}</strong>) are now saved in our system.
        </p>
        ${
          safeRefCode
            ? `<div style="background: #EAF4FB; border: 1px solid #056CB9; border-radius: 10px; padding: 14px 16px; margin: 16px 0;">
                 <p style="margin: 0 0 4px; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #056CB9;">Your Unique Referral Code</p>
                 <p style="margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.08em; color: #171717;">${safeRefCode}</p>
               </div>`
            : ""
        }
        <div style="background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 10px; padding: 16px; margin: 16px 0;">
          <p style="margin: 0 0 8px; font-size: 13px; font-weight: 700; color: #171717;">
            Next Steps &amp; Review Process
          </p>
          <ul style="margin: 0; padding-left: 18px; font-size: 13px; line-height: 1.65; color: #444444;">
            <li>Sign in to your dedicated <strong>Host Dashboard</strong> anytime using your registered email and password.</li>
            <li>Submit property, experience, or rental listings with photos, pricing, location, and supporting documents.</li>
            <li>New submissions enter <strong>Pending Approval</strong> while our Super Admin reviews them before publishing live on Tripistry.</li>
          </ul>
        </div>
        <div style="margin: 20px 0;">
          <a href="${dashboardUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 22px; border-radius: 8px; margin-right: 10px;">
            Open Host Dashboard
          </a>
          <a href="${loginUrl}" style="display: inline-block; background: #FAF9F5; color: #171717; border: 1px solid #E8E7E2; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 18px; border-radius: 8px;">
            Host Sign In
          </a>
        </div>
      `,
    }),
  });
}

export async function sendPasswordResetEmail(params: {
  email: string;
  token: string;
  tokenId: string;
}) {
  const resetUrl = `${getSiteBaseUrl()}/host-login?resetToken=${encodeURIComponent(params.token)}`;
  return sendDeduplicatedEmail({
    eventKey: `password-reset:${params.tokenId}`,
    to: params.email,
    subject: "Reset Your Tripistry Host Password",
    text: [
      "Hello,",
      "",
      "We received a request to set or reset the password for your Tripistry Host account.",
      `Reset link: ${resetUrl}`,
      "",
      "This link expires in 30 minutes. If you did not request this change, please ignore this email.",
      "",
      "Tripistry Private Limited · Anjuna, Goa · help@tripistry.in | info@tripistry.in",
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Account Security",
      title: "Password Setup & Reset",
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Click the button below to create a new password for your Tripistry Host account:
        </p>
        <div style="margin: 20px 0;">
          <a href="${resetUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 22px; border-radius: 8px;">
            Set New Password
          </a>
        </div>
        <p style="margin: 0; font-size: 12px; color: #666666;">
          This link expires in <strong>30 minutes</strong>. If you did not request a password reset, you can safely ignore this message.
        </p>
      `,
    }),
  });
}

export async function sendPasswordChangedEmail(params: {
  userId: string;
  email: string;
  changeStamp: string;
}) {
  return sendDeduplicatedEmail({
    eventKey: `password-changed:${params.userId}:${params.changeStamp}`,
    to: params.email,
    subject: "Security Alert: Your Tripistry Host Password Was Updated",
    text: [
      "Hello,",
      "",
      "Your Tripistry Host account password was just set or updated.",
      "If you made this change, no further action is needed.",
      "If you did not authorize this change, please contact help@tripistry.in immediately.",
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Security Notification",
      title: "Your Password Was Updated",
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          The password for your Tripistry Host account (<strong>${escapeHtml(params.email)}</strong>) was just updated.
        </p>
        <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #666666;">
          If this was you, no action is required. If you did not make this change, please contact us immediately at <a href="mailto:help@tripistry.in" style="color: #056CB9;">help@tripistry.in</a>.
        </p>
      `,
    }),
  });
}

export async function sendHostListingSubmittedEmail(params: {
  listingId: string;
  hostEmail: string;
  hostName: string;
  listingTitle: string;
  category: string;
  versionStamp: string;
}) {
  const dashboardUrl = `${getSiteBaseUrl()}/host-dashboard`;
  return sendDeduplicatedEmail({
    eventKey: `listing-submitted-host:${params.listingId}:${params.versionStamp}`,
    to: params.hostEmail,
    subject: `Listing Submitted for Approval: ${params.listingTitle}`,
    text: [
      `Hello ${params.hostName},`,
      "",
      `Your listing "${params.listingTitle}" (${params.category}) has been submitted and saved with status Pending Approval.`,
      "It will remain unpublished until reviewed by our Super Admin team. You will receive an email as soon as a decision is made.",
      "",
      `Track status in your Host Dashboard: ${dashboardUrl}`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Listing Submitted",
      title: "Your Listing Is Pending Approval",
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Hi <strong>${escapeHtml(params.hostName)}</strong>, we received your listing submission for <strong>${escapeHtml(params.listingTitle)}</strong> (${escapeHtml(params.category)}).
        </p>
        <p style="margin: 0 0 18px; font-size: 14px; line-height: 1.6; color: #666666;">
          Its current status is <strong>Pending Approval</strong>. Once our Super Admin approves it, it will automatically go live on the Tripistry website.
        </p>
        <a href="${dashboardUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
          View My Listings
        </a>
      `,
    }),
  });
}

export async function sendHostListingUpdatedEmail(params: {
  listingId: string;
  hostEmail: string;
  hostName: string;
  listingTitle: string;
  versionStamp: string;
}) {
  const dashboardUrl = `${getSiteBaseUrl()}/host-dashboard`;
  return sendDeduplicatedEmail({
    eventKey: `listing-updated-host:${params.listingId}:${params.versionStamp}`,
    to: params.hostEmail,
    subject: `Listing Updated & Resubmitted: ${params.listingTitle}`,
    text: [
      `Hello ${params.hostName},`,
      "",
      `Your updates to "${params.listingTitle}" have been saved and submitted for Super Admin review (Pending Approval).`,
      `View your dashboard: ${dashboardUrl}`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Listing Updated",
      title: "Updates Saved & Queued for Review",
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Hi <strong>${escapeHtml(params.hostName)}</strong>, your changes to <strong>${escapeHtml(params.listingTitle)}</strong> have been saved and placed in <strong>Pending Approval</strong> for Super Admin review.
        </p>
        <a href="${dashboardUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
          Open Host Dashboard
        </a>
      `,
    }),
  });
}

export async function sendSuperAdminPendingListingEmail(params: {
  listingId: string;
  hostName: string;
  hostEmail: string;
  listingTitle: string;
  listingType: string;
  category: string;
  location: string;
  priceLabel: string;
  summary: string;
  submittedAtIso: string;
  versionStamp: string;
}) {
  const recipients = await getSuperAdminRecipients();
  const reviewUrl = `${getSiteBaseUrl()}/super-admin?listing=${encodeURIComponent(params.listingId)}`;
  const formattedDate = new Date(params.submittedAtIso).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });

  await Promise.all(
    recipients.map((adminEmail) =>
      sendDeduplicatedEmail({
        eventKey: `listing-pending-admin:${params.listingId}:${params.versionStamp}:${adminEmail}`,
        to: adminEmail,
        subject: "New Pending Request: Host Service Listing Requires Approval",
        text: [
          "New Pending Host Listing Request",
          "",
          `Host Name: ${params.hostName}`,
          `Host Email: ${params.hostEmail}`,
          `Listing Name: ${params.listingTitle}`,
          `Type / Category: ${params.listingType} / ${params.category}`,
          `Location: ${params.location}`,
          `Pricing: ${params.priceLabel}`,
          `Submission Date: ${formattedDate}`,
          "",
          `Summary: ${params.summary}`,
          "",
          `Review in Super Admin Dashboard: ${reviewUrl}`,
        ].join("\n"),
        html: buildBrandedEmailHtml({
          eyebrow: "Super Admin Action Required",
          title: "New Pending Request: Host Service Listing Requires Approval",
          bodyHtml: `
            <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
              A host has submitted a new property or service listing that requires your review before going live on Tripistry.
            </p>
            <table style="width: 100%; border-collapse: collapse; font-size: 13px; background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 8px; margin-bottom: 16px;">
              <tr><td style="padding: 8px 12px; font-weight: 600; width: 140px;">Host Name</td><td style="padding: 8px 12px;">${escapeHtml(params.hostName)}</td></tr>
              <tr><td style="padding: 8px 12px; font-weight: 600;">Host Email</td><td style="padding: 8px 12px;">${escapeHtml(params.hostEmail)}</td></tr>
              <tr><td style="padding: 8px 12px; font-weight: 600;">Listing Name</td><td style="padding: 8px 12px;"><strong>${escapeHtml(params.listingTitle)}</strong></td></tr>
              <tr><td style="padding: 8px 12px; font-weight: 600;">Category</td><td style="padding: 8px 12px;">${escapeHtml(params.category)} (${escapeHtml(params.listingType)})</td></tr>
              <tr><td style="padding: 8px 12px; font-weight: 600;">Location &amp; Price</td><td style="padding: 8px 12px;">${escapeHtml(params.location)} · ${escapeHtml(params.priceLabel)}</td></tr>
              <tr><td style="padding: 8px 12px; font-weight: 600;">Submitted</td><td style="padding: 8px 12px;">${escapeHtml(formattedDate)}</td></tr>
            </table>
            <p style="margin: 0 0 18px; font-size: 13px; line-height: 1.6; color: #666666;">
              <strong>Summary:</strong> ${escapeHtml(params.summary)}
            </p>
            <a href="${reviewUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 22px; border-radius: 8px;">
              Review Request in Super Admin Dashboard
            </a>
          `,
        }),
      })
    )
  );
}

export async function sendHostListingApprovedEmail(params: {
  listingId: string;
  hostEmail: string;
  hostName: string;
  listingTitle: string;
  listingType: "stay" | "experience" | "rental";
  slug: string;
  decisionStamp: string;
}) {
  const baseUrl = getSiteBaseUrl();
  const segment =
    params.listingType === "stay"
      ? "stays"
      : params.listingType === "rental"
      ? "rentals"
      : "experiences";
  const publicUrl = `${baseUrl}/${segment}/${encodeURIComponent(params.slug)}`;

  return sendDeduplicatedEmail({
    eventKey: `listing-approved:${params.listingId}:${params.decisionStamp}`,
    to: params.hostEmail,
    subject: `Approved & Published: "${params.listingTitle}" is now live on Tripistry`,
    text: [
      `Hello ${params.hostName},`,
      "",
      `Great news! Your listing "${params.listingTitle}" has been approved by our Super Admin team.`,
      "Your listing is now published and visible to travelers on the Tripistry website.",
      "",
      `View your published listing: ${publicUrl}`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Listing Approved",
      title: "Your Listing Is Now Live on Tripistry!",
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Hi <strong>${escapeHtml(params.hostName)}</strong>, congratulations! Your property/service listing <strong>${escapeHtml(params.listingTitle)}</strong> has been approved and is now published on the Tripistry website.
        </p>
        <div style="margin: 20px 0;">
          <a href="${publicUrl}" style="display: inline-block; background: #23865A; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 22px; border-radius: 8px;">
            View Published Listing
          </a>
        </div>
        <p style="margin: 0; font-size: 12px; color: #666666;">
          You can manage or update your listing anytime from your Host Dashboard.
        </p>
      `,
    }),
  });
}

export async function sendHostListingRejectedEmail(params: {
  listingId: string;
  hostEmail: string;
  hostName: string;
  listingTitle: string;
  rejectionReason: string;
  decisionStamp: string;
}) {
  const dashboardUrl = `${getSiteBaseUrl()}/host-dashboard`;
  return sendDeduplicatedEmail({
    eventKey: `listing-rejected:${params.listingId}:${params.decisionStamp}`,
    to: params.hostEmail,
    subject: `Action Required: Listing "${params.listingTitle}" Was Not Approved`,
    text: [
      `Hello ${params.hostName},`,
      "",
      `Your listing "${params.listingTitle}" was reviewed by our Super Admin team and could not be approved at this time.`,
      "",
      `Rejection Reason: ${params.rejectionReason}`,
      "",
      "How to fix and resubmit:",
      `Sign in to your Host Dashboard (${dashboardUrl}), click "Edit / Resubmit" on your listing, address the feedback above, and submit it again for approval.`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Listing Review Update",
      title: "Updates Needed Before Publishing",
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Hi <strong>${escapeHtml(params.hostName)}</strong>, thank you for submitting <strong>${escapeHtml(params.listingTitle)}</strong>. After reviewing your submission, our Super Admin team has requested changes before it can be published.
        </p>
        <div style="background: #FAF9F5; border-left: 4px solid #D64545; border-radius: 8px; padding: 14px 16px; margin: 16px 0;">
          <p style="margin: 0 0 4px; font-size: 12px; font-weight: 700; text-transform: uppercase; color: #D64545;">
            Rejection Reason
          </p>
          <p style="margin: 0; font-size: 14px; line-height: 1.55; color: #171717;">
            ${escapeHtml(params.rejectionReason)}
          </p>
        </div>
        <p style="margin: 0 0 18px; font-size: 13px; line-height: 1.6; color: #666666;">
          You can update the listing details, images, or supporting documents in your Host Dashboard and resubmit it for approval anytime.
        </p>
        <a href="${dashboardUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 22px; border-radius: 8px;">
          Edit &amp; Resubmit Listing
        </a>
      `,
    }),
  });
}

export async function sendHostAccountStatusEmail(params: {
  userId: string;
  hostEmail: string;
  hostName: string;
  status: "approved" | "suspended" | "pending_review";
  stamp: string;
}) {
  const dashboardUrl = `${getSiteBaseUrl()}/host-dashboard`;
  const statusLabel =
    params.status === "approved"
      ? "Approved"
      : params.status === "suspended"
      ? "Suspended"
      : "Pending Review";

  return sendDeduplicatedEmail({
    eventKey: `host-account-status:${params.userId}:${params.status}:${params.stamp}`,
    to: params.hostEmail,
    subject: `Tripistry Host Account Status Updated: ${statusLabel}`,
    text: [
      `Hello ${params.hostName},`,
      "",
      `Your Tripistry Host account status has been updated to: ${statusLabel}.`,
      params.status === "approved"
        ? `You can manage your properties and services from ${dashboardUrl}.`
        : "If you have questions about your account status, please contact help@tripistry.in.",
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Host Account Update",
      title: `Host Account Status: ${statusLabel}`,
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Hi <strong>${escapeHtml(params.hostName)}</strong>, your Tripistry Earners Club host account status is now <strong>${statusLabel}</strong>.
        </p>
        <p style="margin: 0 0 18px; font-size: 13px; line-height: 1.6; color: #666666;">
          ${
            params.status === "approved"
              ? "Your host profile has been verified by our Super Admin team. You can continue publishing listings from your Host Dashboard."
              : "Please contact our Goa host support team at help@tripistry.in if you need any assistance."
          }
        </p>
        ${
          params.status === "approved"
            ? `<a href="${dashboardUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">Open Host Dashboard</a>`
            : ""
        }
      `,
    }),
  });
}

export async function sendBookingConfirmationEmail(params: {
  bookingId: string;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  totalInr: number;
  itemsSummary: Array<{ title: string; subtitle: string; lineTotal: number }>;
}) {
  const accountUrl = `${getSiteBaseUrl()}/account`;
  const rowsHtml = params.itemsSummary
    .map(
      (i) =>
        `<tr><td style="padding: 8px 12px; border-bottom: 1px solid #E8E7E2;"><strong>${escapeHtml(
          i.title
        )}</strong><br /><span style="font-size: 12px; color: #666666;">${escapeHtml(
          i.subtitle
        )}</span></td><td style="padding: 8px 12px; border-bottom: 1px solid #E8E7E2; text-align: right; font-weight: 600;">₹${i.lineTotal.toLocaleString(
          "en-IN"
        )}</td></tr>`
    )
    .join("");

  return sendDeduplicatedEmail({
    eventKey: `booking-confirmed:${params.bookingId}`,
    to: params.customerEmail,
    subject: `Tripistry Booking Confirmed (${params.referenceCode})`,
    text: [
      `Hello ${params.customerName},`,
      "",
      `Your Tripistry booking (${params.referenceCode}) is confirmed!`,
      `Total: ₹${params.totalInr.toLocaleString("en-IN")}`,
      "",
      ...params.itemsSummary.map(
        (i) => `- ${i.title} (${i.subtitle}): ₹${i.lineTotal.toLocaleString("en-IN")}`
      ),
      "",
      `View your bookings: ${accountUrl}`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: `Reference: ${escapeHtml(params.referenceCode)}`,
      title: "Your Tripistry Booking Is Confirmed!",
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Hi <strong>${escapeHtml(params.customerName)}</strong>, thank you for booking with Tripistry Goa. Here is your confirmed itinerary summary:
        </p>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 8px; margin-bottom: 16px;">
          ${rowsHtml}
          <tr>
            <td style="padding: 10px 12px; font-weight: 700;">Total (incl. 5% concierge fee)</td>
            <td style="padding: 10px 12px; text-align: right; font-weight: 700; color: #056CB9;">₹${params.totalInr.toLocaleString(
              "en-IN"
            )}</td>
          </tr>
        </table>
        <a href="${accountUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
          View My Bookings
        </a>
      `,
    }),
  });
}

export async function sendHostNewBookingEmail(params: {
  bookingId: string;
  hostEmail: string;
  hostName: string;
  referenceCode: string;
  listingTitle: string;
  customerName: string;
  customerPhone: string;
  metaLabel: string;
}) {
  const dashboardUrl = `${getSiteBaseUrl()}/host-dashboard`;
  return sendDeduplicatedEmail({
    eventKey: `booking-host-alert:${params.bookingId}:${params.hostEmail}`,
    to: params.hostEmail,
    subject: `New Booking (${params.referenceCode}): ${params.listingTitle}`,
    text: [
      `Hello ${params.hostName},`,
      "",
      `You have received a new booking (${params.referenceCode}) for "${params.listingTitle}".`,
      `Guest: ${params.customerName} (${params.customerPhone})`,
      `Details: ${params.metaLabel}`,
      "",
      `View bookings in your Host Dashboard: ${dashboardUrl}`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "New Host Booking",
      title: `Booking Received: ${escapeHtml(params.listingTitle)}`,
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Hi <strong>${escapeHtml(params.hostName)}</strong>, a traveler has booked your listing <strong>${escapeHtml(params.listingTitle)}</strong> (${escapeHtml(params.referenceCode)}).
        </p>
        <p style="margin: 0 0 18px; font-size: 13px; line-height: 1.6; color: #666666;">
          <strong>Guest:</strong> ${escapeHtml(params.customerName)} (${escapeHtml(params.customerPhone)})<br />
          <strong>Summary:</strong> ${escapeHtml(params.metaLabel)}
        </p>
        <a href="${dashboardUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
          Open Host Dashboard
        </a>
      `,
    }),
  });
}

export async function sendContactInquiryEmails(params: {
  inquiryId: string;
  name: string;
  email: string;
  topic: string;
  message: string;
}) {
  const supportInbox = process.env.SUPPORT_INBOX_EMAIL || "info@tripistry.in";
  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `contact-admin:${params.inquiryId}`,
      to: supportInbox,
      subject: `New Tripistry Inquiry: ${params.topic} — ${params.name}`,
      text: [
        `Name: ${params.name}`,
        `Email: ${params.email}`,
        `Topic: ${params.topic}`,
        "",
        params.message,
      ].join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Website Contact Inquiry",
        title: escapeHtml(params.topic),
        bodyHtml: `
          <p style="margin: 0 0 10px; font-size: 13px; color: #444444;">
            <strong>From:</strong> ${escapeHtml(params.name)} (${escapeHtml(params.email)})
          </p>
          <div style="background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 8px; padding: 14px; font-size: 14px; line-height: 1.6; color: #171717;">
            ${escapeHtml(params.message)}
          </div>
        `,
      }),
    }),
    sendDeduplicatedEmail({
      eventKey: `contact-ack:${params.inquiryId}`,
      to: params.email,
      subject: "We received your Tripistry Goa inquiry",
      text: [
        `Hello ${params.name},`,
        "",
        `Thank you for contacting Tripistry Goa regarding "${params.topic}". Our Anjuna concierge team will respond shortly.`,
      ].join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Tripistry Concierge",
        title: "Thank You for Reaching Out",
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.name)}</strong>, we have received your message regarding <strong>${escapeHtml(params.topic)}</strong>. Our Anjuna concierge team will reply within 2 hours during concierge hours.
          </p>
        `,
      }),
    }),
  ]);
}

export async function createInAppNotification(params: {
  userId?: string | null;
  eventKey: string;
  type: string;
  title: string;
  message: string;
  link?: string;
}): Promise<void> {
  if (!params.userId) return;
  try {
    const pool = await ensureHostSchema();
    await pool.query(
      `INSERT INTO user_notifications (id, user_id, event_key, type, title, message, link)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (event_key) DO NOTHING`,
      [
        crypto.randomUUID(),
        params.userId,
        params.eventKey,
        params.type,
        params.title,
        params.message,
        params.link ?? null,
      ]
    );
  } catch (err) {
    console.error("[Tripistry In-App Notification] Failed:", err);
  }
}

export async function sendCustomerWelcomeEmail(params: {
  userId: string;
  name: string;
  email: string;
  city: string;
}) {
  const baseUrl = getSiteBaseUrl();
  const accountUrl = `${baseUrl}/account`;
  const staysUrl = `${baseUrl}/stays`;
  const safeName = escapeHtml(params.name);
  const safeEmail = escapeHtml(params.email);
  const safeCity = escapeHtml(params.city);

  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `customer-welcome:${params.userId}`,
      to: params.email,
      subject: "Welcome to Tripistry Goa — Your account has been successfully created",
      text: [
        `Hello ${params.name},`,
        "",
        "Your account has been successfully created.",
        "Welcome to Tripistry Goa! You can now book curated villas, coastal experiences, yachts, vehicles, and download invoices directly from your account.",
        "",
        `Account Email: ${params.email}`,
        `City: ${params.city}`,
        `My Account: ${accountUrl}`,
        `Explore Goa Stays: ${staysUrl}`,
        "",
        "Tripistry Private Limited · Anjuna, Goa · help@tripistry.in | info@tripistry.in",
      ].join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Welcome to Tripistry Goa",
        title: "Your Account Has Been Successfully Created",
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${safeName}</strong>,
          </p>
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            <strong>Your account has been successfully created.</strong> Welcome to Tripistry Goa — your gateway to handpicked villas, private yachts, water sports, and Goan hospitality.
          </p>
          <div style="margin: 16px 0; background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 10px; padding: 14px; font-size: 13px; color: #444444; line-height: 1.7;">
            <strong>Account Name:</strong> ${safeName}<br />
            <strong>Email:</strong> ${safeEmail}<br />
            <strong>City:</strong> ${safeCity}
          </div>
          <div style="margin: 22px 0;">
            <a href="${accountUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 22px; border-radius: 8px;">
              Open My Account
            </a>
          </div>
        `,
      }),
    }),
    createInAppNotification({
      userId: params.userId,
      eventKey: `inapp:customer-welcome:${params.userId}`,
      type: "account",
      title: "Welcome to Tripistry Goa",
      message: "Your account has been successfully created. Explore stays, yachts, and experiences across Goa.",
      link: "/stays",
    }),
  ]);
}

export async function sendBookingInitiatedNotification(params: {
  bookingId: string;
  userId?: string | null;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  totalInr: number;
  providerOrderId: string;
}) {
  const accountUrl = `${getSiteBaseUrl()}/account?tab=bookings`;
  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `booking-initiated:${params.bookingId}`,
      to: params.customerEmail,
      subject: `Booking Initiated (${params.referenceCode}) — Complete Payment`,
      text: [
        `Hello ${params.customerName},`,
        "",
        `Your booking ${params.referenceCode} for INR ${params.totalInr.toLocaleString("en-IN")} has been created and is awaiting payment completion.`,
        `Gateway Order ID: ${params.providerOrderId}`,
        `View your booking: ${accountUrl}`,
      ].join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Payment Pending",
        title: `Booking Initiated: ${escapeHtml(params.referenceCode)}`,
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.customerName)}</strong>, your reservation <strong>${escapeHtml(params.referenceCode)}</strong> (INR ${params.totalInr.toLocaleString("en-IN")}) has been created and is awaiting payment confirmation.
          </p>
          <p style="margin: 0 0 18px; font-size: 13px; color: #666666;">
            Gateway Order ID: <strong>${escapeHtml(params.providerOrderId)}</strong>
          </p>
          <a href="${accountUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
            View Booking Status
          </a>
        `,
      }),
    }),
    createInAppNotification({
      userId: params.userId,
      eventKey: `inapp:booking-initiated:${params.bookingId}`,
      type: "booking",
      title: `Booking ${params.referenceCode} Initiated`,
      message: `Awaiting payment of INR ${params.totalInr.toLocaleString("en-IN")}.`,
      link: `/account?tab=bookings&booking=${params.bookingId}`,
    }),
  ]);
}

export async function sendPaymentSuccessAndInvoiceNotification(params: {
  bookingId: string;
  userId?: string | null;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  totalInr: number;
  providerOrderId?: string;
  providerPaymentId?: string;
}) {
  const baseUrl = getSiteBaseUrl();
  const invoiceUrl = `${baseUrl}/api/bookings/${params.bookingId}/invoice`;
  const accountUrl = `${baseUrl}/account?tab=bookings&booking=${params.bookingId}`;

  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `payment-confirmed:${params.bookingId}`,
      to: params.customerEmail,
      subject: `Payment Successful & Invoice Ready (${params.referenceCode})`,
      text: [
        `Hello ${params.customerName},`,
        "",
        `We received your payment of INR ${params.totalInr.toLocaleString("en-IN")} for booking ${params.referenceCode}.`,
        params.providerPaymentId ? `Payment ID: ${params.providerPaymentId}` : "",
        params.providerOrderId ? `Order ID: ${params.providerOrderId}` : "",
        "",
        `Download PDF Invoice: ${invoiceUrl}`,
        `View Booking Details: ${accountUrl}`,
      ]
        .filter(Boolean)
        .join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Payment Confirmed · Invoice Ready",
        title: `Payment Received for ${escapeHtml(params.referenceCode)}`,
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.customerName)}</strong>, your payment of <strong>INR ${params.totalInr.toLocaleString("en-IN")}</strong> is confirmed and your PDF invoice is now ready.
          </p>
          <div style="margin: 14px 0; background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 10px; padding: 12px 14px; font-size: 13px; color: #444444;">
            ${params.providerPaymentId ? `<strong>Payment ID:</strong> ${escapeHtml(params.providerPaymentId)}<br />` : ""}
            ${params.providerOrderId ? `<strong>Order ID:</strong> ${escapeHtml(params.providerOrderId)}` : ""}
          </div>
          <div style="margin: 20px 0;">
            <a href="${accountUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px; margin-right: 10px;">
              View Booking &amp; Invoice
            </a>
          </div>
        `,
      }),
    }),
    createInAppNotification({
      userId: params.userId,
      eventKey: `inapp:payment-confirmed:${params.bookingId}`,
      type: "payment",
      title: `Payment Confirmed · ${params.referenceCode}`,
      message: `INR ${params.totalInr.toLocaleString("en-IN")} paid successfully. Your PDF invoice is ready in My Bookings.`,
      link: `/account?tab=bookings&booking=${params.bookingId}`,
    }),
  ]);
}

export async function sendPaymentFailedNotification(params: {
  bookingId: string;
  userId?: string | null;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  reason?: string;
  attemptKey: string;
}) {
  const retryUrl = `${getSiteBaseUrl()}/account?tab=bookings&booking=${params.bookingId}`;
  const reasonText = params.reason || "Payment was declined or could not be verified.";

  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `payment-failed:${params.bookingId}:${params.attemptKey}`,
      to: params.customerEmail,
      subject: `Payment Failed for Booking ${params.referenceCode} — Action Required`,
      text: [
        `Hello ${params.customerName},`,
        "",
        `Your payment for booking ${params.referenceCode} could not be completed.`,
        `Reason: ${reasonText}`,
        "",
        `Please review your booking and retry payment from your account: ${retryUrl}`,
      ].join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Payment Failed",
        title: `Action Required: ${escapeHtml(params.referenceCode)}`,
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.customerName)}</strong>, we could not complete the payment for booking <strong>${escapeHtml(params.referenceCode)}</strong>.
          </p>
          <p style="margin: 0 0 18px; font-size: 13px; color: #A63A3A;">
            <strong>Details:</strong> ${escapeHtml(reasonText)}
          </p>
          <a href="${retryUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
            Open My Bookings to Retry
          </a>
        `,
      }),
    }),
    createInAppNotification({
      userId: params.userId,
      eventKey: `inapp:payment-failed:${params.bookingId}:${params.attemptKey}`,
      type: "payment_failed",
      title: `Payment Failed · ${params.referenceCode}`,
      message: `${reasonText} Open My Bookings to retry or place a new payment.`,
      link: `/account?tab=bookings&booking=${params.bookingId}`,
    }),
  ]);
}

export async function sendBookingStatusUpdateNotification(params: {
  bookingId: string;
  userId?: string | null;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  newStatus: string;
}) {
  const accountUrl = `${getSiteBaseUrl()}/account?tab=bookings&booking=${params.bookingId}`;

  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `booking-status:${params.bookingId}:${params.newStatus}`,
      to: params.customerEmail,
      subject: `Booking ${params.referenceCode} Status Updated: ${params.newStatus}`,
      text: [
        `Hello ${params.customerName},`,
        "",
        `Your booking ${params.referenceCode} status is now: ${params.newStatus}.`,
        params.newStatus === "Completed"
          ? "Thank you for experiencing Goa with Tripistry! You can now submit a verified review and rating from My Bookings."
          : "",
        "",
        `View details: ${accountUrl}`,
      ]
        .filter(Boolean)
        .join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Booking Status Update",
        title: `${escapeHtml(params.referenceCode)} is now ${escapeHtml(params.newStatus)}`,
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.customerName)}</strong>, your Tripistry booking <strong>${escapeHtml(params.referenceCode)}</strong> has been updated to <strong>${escapeHtml(params.newStatus)}</strong>.
          </p>
          ${
            params.newStatus === "Completed"
              ? `<p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #23865A;"><strong>Share your experience:</strong> Your booking is complete and you are now eligible to leave a verified rating and review!</p>`
              : ""
          }
          <a href="${accountUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
            ${params.newStatus === "Completed" ? "Write a Review" : "View Booking Details"}
          </a>
        `,
      }),
    }),
    createInAppNotification({
      userId: params.userId,
      eventKey: `inapp:booking-status:${params.bookingId}:${params.newStatus}`,
      type: params.newStatus === "Completed" ? "review" : "booking",
      title: `Booking ${params.referenceCode}: ${params.newStatus}`,
      message:
        params.newStatus === "Completed"
          ? "Your trip is marked Completed! Tap to rate & review your experience."
          : `Your booking status changed to ${params.newStatus}.`,
      link: `/account?tab=bookings&booking=${params.bookingId}`,
    }),
  ]);
}

export async function sendBookingCancelledNotification(params: {
  bookingId: string;
  userId?: string | null;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  wasPaid: boolean;
  cancellationReason?: string;
  cancellationNotes?: string;
  refundEligibleInr?: number;
  autoRefundInitiated?: boolean;
}) {
  const accountUrl = `${getSiteBaseUrl()}/account?tab=bookings&booking=${params.bookingId}`;
  const refundCopy = !params.wasPaid
    ? "No payment was captured for this cancelled reservation."
    : params.autoRefundInitiated && (params.refundEligibleInr || 0) > 0
    ? `An automatic refund of INR ${(params.refundEligibleInr || 0).toLocaleString("en-IN")} has been initiated to your original Razorpay payment method and will reflect within 5–7 business days.`
    : (params.refundEligibleInr || 0) > 0
    ? `Your booking is eligible for a refund of INR ${(params.refundEligibleInr || 0).toLocaleString("en-IN")} and has been queued for processing to your original Razorpay payment method (5–7 business days).`
    : "Per our cancellation policy, bookings cancelled within 24 hours of check-in/activity start are not eligible for an automatic refund.";

  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `booking-cancelled:${params.bookingId}`,
      to: params.customerEmail,
      subject: `Booking Cancelled (${params.referenceCode})`,
      text: [
        `Hello ${params.customerName},`,
        "",
        `Your booking ${params.referenceCode} has been cancelled as requested.`,
        params.cancellationReason ? `Reason: ${params.cancellationReason}` : "",
        params.cancellationNotes ? `Details: ${params.cancellationNotes}` : "",
        refundCopy,
        "",
        `View booking details: ${accountUrl}`,
      ]
        .filter(Boolean)
        .join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Booking Cancelled",
        title: `Booking ${escapeHtml(params.referenceCode)} Cancelled`,
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.customerName)}</strong>, your booking <strong>${escapeHtml(params.referenceCode)}</strong> has been cancelled.
          </p>
          ${
            params.cancellationReason
              ? `<div style="margin: 0 0 14px; background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 10px; padding: 12px 14px; font-size: 13px; color: #444444;"><strong>Reason:</strong> ${escapeHtml(params.cancellationReason)}${params.cancellationNotes ? `<br /><strong>Details:</strong> ${escapeHtml(params.cancellationNotes)}` : ""}</div>`
              : ""
          }
          <p style="margin: 0 0 18px; font-size: 13px; color: #666666;">
            ${escapeHtml(refundCopy)}
          </p>
          <a href="${accountUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
            View Booking History
          </a>
        `,
      }),
    }),
    createInAppNotification({
      userId: params.userId,
      eventKey: `inapp:booking-cancelled:${params.bookingId}`,
      type: "cancellation",
      title: `Booking Cancelled · ${params.referenceCode}`,
      message: refundCopy,
      link: `/account?tab=bookings&booking=${params.bookingId}`,
    }),
  ]);
}

export async function sendHostBookingCancelledEmail(params: {
  bookingId: string;
  hostEmail: string;
  hostName: string;
  referenceCode: string;
  listingTitle: string;
  customerName: string;
  cancellationReason: string;
}) {
  const dashboardUrl = `${getSiteBaseUrl()}/host-dashboard`;
  return sendDeduplicatedEmail({
    eventKey: `booking-host-cancelled:${params.bookingId}:${params.hostEmail}`,
    to: params.hostEmail,
    subject: `Booking Cancelled (${params.referenceCode}): ${params.listingTitle}`,
    text: [
      `Hello ${params.hostName},`,
      "",
      `Guest ${params.customerName} has cancelled booking ${params.referenceCode} for "${params.listingTitle}".`,
      `Reason: ${params.cancellationReason}`,
      "",
      `View your Host Dashboard: ${dashboardUrl}`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Booking Cancelled by Guest",
      title: `Cancelled: ${escapeHtml(params.listingTitle)}`,
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Hi <strong>${escapeHtml(params.hostName)}</strong>, guest <strong>${escapeHtml(params.customerName)}</strong> has cancelled booking <strong>${escapeHtml(params.referenceCode)}</strong> for <strong>${escapeHtml(params.listingTitle)}</strong>.
        </p>
        <p style="margin: 0 0 18px; font-size: 13px; color: #666666;">
          <strong>Cancellation Reason:</strong> ${escapeHtml(params.cancellationReason)}
        </p>
        <a href="${dashboardUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
          Open Host Dashboard
        </a>
      `,
    }),
  });
}

export async function sendRefundProcessedNotification(params: {
  refundId: string;
  bookingId: string;
  userId?: string | null;
  referenceCode: string;
  customerName: string;
  customerEmail: string;
  amountInr: number;
  providerRefundId?: string;
  reason?: string;
}) {
  const accountUrl = `${getSiteBaseUrl()}/account?tab=bookings&booking=${params.bookingId}`;

  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `refund-processed:${params.refundId}`,
      to: params.customerEmail,
      subject: `Refund Processed for ${params.referenceCode} (INR ${params.amountInr.toLocaleString("en-IN")})`,
      text: [
        `Hello ${params.customerName},`,
        "",
        `A refund of INR ${params.amountInr.toLocaleString("en-IN")} has been processed for booking ${params.referenceCode}.`,
        params.providerRefundId ? `Refund ID: ${params.providerRefundId}` : "",
        params.reason ? `Reason: ${params.reason}` : "",
        "The amount will reflect in your original payment method within 5-7 business days.",
        "",
        `View details: ${accountUrl}`,
      ]
        .filter(Boolean)
        .join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Refund Processed",
        title: `Refund of INR ${params.amountInr.toLocaleString("en-IN")} Issued`,
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.customerName)}</strong>, a refund of <strong>INR ${params.amountInr.toLocaleString("en-IN")}</strong> has been issued for booking <strong>${escapeHtml(params.referenceCode)}</strong>.
          </p>
          <div style="margin: 14px 0; background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 10px; padding: 12px 14px; font-size: 13px; color: #444444;">
            ${params.providerRefundId ? `<strong>Refund ID:</strong> ${escapeHtml(params.providerRefundId)}<br />` : ""}
            ${params.reason ? `<strong>Note:</strong> ${escapeHtml(params.reason)}` : "Credited to original payment method within 5–7 business days."}
          </div>
          <a href="${accountUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
            View Refund Details
          </a>
        `,
      }),
    }),
    createInAppNotification({
      userId: params.userId,
      eventKey: `inapp:refund-processed:${params.refundId}`,
      type: "refund",
      title: `Refund Issued · ${params.referenceCode}`,
      message: `INR ${params.amountInr.toLocaleString("en-IN")} refunded to your original payment method.`,
      link: `/account?tab=bookings&booking=${params.bookingId}`,
    }),
  ]);
}


// ============================================================
// Earner Affiliate, Referral Commission & Manual Payout Emails
// ============================================================

export async function sendEarnerWelcomeEmail(params: {
  userId: string;
  email: string;
  fullName: string;
  referralCode: string;
  status: string;
}) {
  const dashboardUrl = `${getSiteBaseUrl()}/earner-dashboard`;
  return sendDeduplicatedEmail({
    eventKey: `earner-welcome:${params.userId}`,
    to: params.email,
    subject: "Welcome to Tripistry Affiliate Program — Application Received",
    text: [
      `Hello ${params.fullName},`,
      "",
      "Your Earner account registration on Tripistry has been received.",
      `Your Unique Earner Code: ${params.referralCode}`,
      `Current Status: ${params.status.replace("_", " ")}`,
      "",
      params.status === "approved"
        ? "Your account is active. You can generate affiliate links right away."
        : "Our admin team will review your application shortly. Once approved, you can generate affiliate links and start earning commissions.",
      "",
      `Earner Dashboard: ${dashboardUrl}`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "Tripistry Affiliate Program",
      title: `Welcome, ${escapeHtml(params.fullName)}!`,
      bodyHtml: `
        <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
          Thank you for joining the Tripistry Affiliate Program as an Earner.
        </p>
        <div style="background: #EAF4FB; border: 1px solid #056CB9; border-radius: 10px; padding: 14px 16px; margin: 16px 0;">
          <p style="margin: 0 0 4px; font-size: 11px; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; color: #056CB9;">Your Unique Earner Code</p>
          <p style="margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.08em; color: #171717;">${escapeHtml(params.referralCode)}</p>
        </div>
        <p style="margin: 0 0 16px; font-size: 13px; color: #444444;">
          ${
            params.status === "approved"
              ? "Your account is <strong>approved</strong>. Sign in to browse eligible listings and generate affiliate links."
              : "Your application is currently <strong>Pending Review</strong>. You will receive an email as soon as our Admin team approves your account."
          }
        </p>
        <a href="${dashboardUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
          Open Earner Dashboard
        </a>
      `,
    }),
  });
}

export async function sendEarnerApplicationDecisionEmail(params: {
  userId: string;
  email: string;
  fullName: string;
  referralCode: string;
  decision: "approved" | "rejected" | "suspended";
  reason?: string;
  decisionKey: string;
}) {
  const dashboardUrl = `${getSiteBaseUrl()}/earner-dashboard`;
  const isApproved = params.decision === "approved";
  const label =
    params.decision === "approved"
      ? "Approved"
      : params.decision === "suspended"
        ? "Suspended"
        : "Not Approved";

  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `earner-decision:${params.userId}:${params.decision}:${params.decisionKey}`,
      to: params.email,
      subject: `Tripistry Earner Application ${label} (${params.referralCode})`,
      text: [
        `Hello ${params.fullName},`,
        "",
        `Your Tripistry Earner account (${params.referralCode}) status has been updated to: ${label}.`,
        params.reason ? `Reason: ${params.reason}` : "",
        isApproved
          ? `You can now generate unique affiliate links and track commissions at: ${dashboardUrl}`
          : "If you have questions, please contact help@tripistry.in.",
      ]
        .filter(Boolean)
        .join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Earner Account Update",
        title: `Application ${label}`,
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.fullName)}</strong>, your Tripistry Earner account (<strong>${escapeHtml(params.referralCode)}</strong>) is now <strong>${escapeHtml(label)}</strong>.
          </p>
          ${
            params.reason
              ? `<div style="margin: 14px 0; background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 10px; padding: 12px 14px; font-size: 13px; color: #444444;">
                   <strong>Note:</strong> ${escapeHtml(params.reason)}
                 </div>`
              : ""
          }
          ${
            isApproved
              ? `<a href="${dashboardUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">Start Sharing Affiliate Links</a>`
              : `<p style="margin: 0; font-size: 13px; color: #666666;">For assistance, reach out to help@tripistry.in.</p>`
          }
        `,
      }),
    }),
    createInAppNotification({
      userId: params.userId,
      eventKey: `inapp:earner-decision:${params.userId}:${params.decision}:${params.decisionKey}`,
      type: "earner_status",
      title: `Earner Account ${label}`,
      message: params.reason
        ? `Status updated to ${label}. ${params.reason}`
        : `Your affiliate account (${params.referralCode}) is now ${label}.`,
      link: "/earner-dashboard",
    }),
  ]);
}

export async function sendEarnerCommissionEarnedEmail(params: {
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
}) {
  const dashboardUrl = `${getSiteBaseUrl()}/earner-dashboard?tab=earnings`;
  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `earner-commission:${params.ledgerId}`,
      to: params.earnerEmail,
      subject: `New Affiliate Commission Earned: INR ${params.commissionAmount.toLocaleString("en-IN")} (${params.bookingReference})`,
      text: [
        `Hello ${params.earnerName},`,
        "",
        `Great news! A booking was confirmed via your affiliate link for "${params.listingTitle}".`,
        `Booking Reference: ${params.bookingReference}`,
        `Source / Channel: ${params.sourceChannel}`,
        `Booking Item Value: INR ${params.grossItemAmount.toLocaleString("en-IN")}`,
        `Commission Rule: ${params.ruleLabel}`,
        `Commission Earned: INR ${params.commissionAmount.toLocaleString("en-IN")} (Status: Pending)`,
        "",
        "Commissions become eligible for payout after the stay/service is completed and the validation period ends.",
        `Track earnings: ${dashboardUrl}`,
      ].join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "New Commission Earned",
        title: `You earned INR ${params.commissionAmount.toLocaleString("en-IN")}!`,
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.earnerName)}</strong>, a customer completed a booking through your affiliate link for <strong>${escapeHtml(params.listingTitle)}</strong>.
          </p>
          <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; color: #444444;">
            <tr><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2;">Booking Reference</td><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2; text-align: right; font-weight: 600;">${escapeHtml(params.bookingReference)}</td></tr>
            <tr><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2;">Source / Channel</td><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2; text-align: right;">${escapeHtml(params.sourceChannel)}</td></tr>
            <tr><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2;">Item Amount</td><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2; text-align: right;">INR ${params.grossItemAmount.toLocaleString("en-IN")}</td></tr>
            <tr><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2;">Commission Rate</td><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2; text-align: right;">${escapeHtml(params.ruleLabel)}</td></tr>
            <tr><td style="padding: 8px 0; font-weight: 700; color: #171717;">Commission Earned (Pending)</td><td style="padding: 8px 0; text-align: right; font-weight: 700; color: #056CB9;">INR ${params.commissionAmount.toLocaleString("en-IN")}</td></tr>
          </table>
          <p style="margin: 0 0 16px; font-size: 12px; color: #666666;">
            Commissions move from Pending to Eligible after service completion and the post-completion validation period.
          </p>
          <a href="${dashboardUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
            View Earnings Ledger
          </a>
        `,
      }),
    }),
    createInAppNotification({
      userId: params.earnerUserId,
      eventKey: `inapp:earner-commission:${params.ledgerId}`,
      type: "commission",
      title: `Commission Earned · INR ${params.commissionAmount.toLocaleString("en-IN")}`,
      message: `${params.listingTitle} (${params.bookingReference}) via ${params.sourceChannel}.`,
      link: "/earner-dashboard?tab=earnings",
    }),
  ]);
}

export async function sendPayoutRequestSubmittedAdminEmail(params: {
  requestId: string;
  requestCode: string;
  recipientRole: "HOST" | "EARNER";
  recipientName: string;
  recipientEmail: string;
  referralCode?: string;
  grossRequestedAmount: number;
}) {
  const admins = await getSuperAdminRecipients();
  const adminUrl = `${getSiteBaseUrl()}/admin-portal?tab=payouts`;

  await Promise.all(
    admins.map((adminEmail) =>
      sendDeduplicatedEmail({
        eventKey: `payout-req-admin:${params.requestId}:${adminEmail}`,
        to: adminEmail,
        subject: `New Payout Request ${params.requestCode} — INR ${params.grossRequestedAmount.toLocaleString("en-IN")} (${params.recipientRole})`,
        text: [
          "A new manual payout request has been submitted.",
          `Request Code: ${params.requestCode}`,
          `Role: ${params.recipientRole}`,
          `Recipient: ${params.recipientName} (${params.recipientEmail})`,
          params.referralCode ? `Referral Code: ${params.referralCode}` : "",
          `Requested Gross Amount: INR ${params.grossRequestedAmount.toLocaleString("en-IN")}`,
          "",
          `Review in Admin Portal: ${adminUrl}`,
        ]
          .filter(Boolean)
          .join("\n"),
        html: buildBrandedEmailHtml({
          eyebrow: "Manual Payout Request",
          title: `New Request: ${escapeHtml(params.requestCode)}`,
          bodyHtml: `
            <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
              <strong>${escapeHtml(params.recipientName)}</strong> (${escapeHtml(params.recipientRole)}${params.referralCode ? ` · ${escapeHtml(params.referralCode)}` : ""}) requested a manual payout of <strong>INR ${params.grossRequestedAmount.toLocaleString("en-IN")}</strong>.
            </p>
            <a href="${adminUrl}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
              Review Payout Request
            </a>
          `,
        }),
      })
    )
  );
}

export async function sendPayoutRequestDecisionEmail(params: {
  requestId: string;
  requestCode: string;
  recipientUserId: string;
  recipientRole: "HOST" | "EARNER";
  recipientName: string;
  recipientEmail: string;
  decision: "approved" | "rejected";
  grossRequestedAmount: number;
  note?: string;
}) {
  const link =
    params.recipientRole === "EARNER"
      ? "/earner-dashboard?tab=payouts"
      : "/host-dashboard?tab=referrals";
  const url = `${getSiteBaseUrl()}${link}`;
  const label = params.decision === "approved" ? "Approved" : "Rejected";

  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `payout-req-decision:${params.requestId}:${params.decision}`,
      to: params.recipientEmail,
      subject: `Payout Request ${params.requestCode} ${label}`,
      text: [
        `Hello ${params.recipientName},`,
        "",
        `Your payout request ${params.requestCode} for INR ${params.grossRequestedAmount.toLocaleString("en-IN")} has been ${label.toLowerCase()}.`,
        params.note ? `Note: ${params.note}` : "",
        params.decision === "approved"
          ? "Our finance team will process your manual transfer and email you the transaction reference once completed."
          : "Please review the note and contact help@tripistry.in if needed.",
        `View details: ${url}`,
      ]
        .filter(Boolean)
        .join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Payout Request Update",
        title: `Request ${escapeHtml(params.requestCode)} ${label}`,
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.recipientName)}</strong>, your payout request for <strong>INR ${params.grossRequestedAmount.toLocaleString("en-IN")}</strong> has been <strong>${label}</strong>.
          </p>
          ${
            params.note
              ? `<div style="margin: 14px 0; background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 10px; padding: 12px 14px; font-size: 13px; color: #444444;">
                   <strong>Note:</strong> ${escapeHtml(params.note)}
                 </div>`
              : ""
          }
          <a href="${url}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
            View Payout Status
          </a>
        `,
      }),
    }),
    createInAppNotification({
      userId: params.recipientUserId,
      eventKey: `inapp:payout-req-decision:${params.requestId}:${params.decision}`,
      type: "payout",
      title: `Payout Request ${label} · ${params.requestCode}`,
      message: `INR ${params.grossRequestedAmount.toLocaleString("en-IN")}${params.note ? ` — ${params.note}` : ""}`,
      link,
    }),
  ]);
}

export async function sendPayoutPaidEmail(params: {
  payoutRecordId: string;
  recipientUserId: string;
  recipientRole: "HOST" | "EARNER";
  recipientName: string;
  recipientEmail: string;
  grossAmount: number;
  otherDeductions: number;
  otherDeductionNotes?: string | null;
  netPayableAmount: number;
  gstApplicable: boolean;
  gstPercent: number;
  gstAmount: number;
  recipientGstin?: string | null;
  paymentDate: string;
  paymentMethod: string;
  transactionReference: string;
  adminNotes?: string | null;
}) {
  const link =
    params.recipientRole === "EARNER"
      ? "/earner-dashboard?tab=payouts"
      : "/host-dashboard?tab=referrals";
  const url = `${getSiteBaseUrl()}${link}`;
  const methodLabel = params.paymentMethod.replace(/_/g, " ").toUpperCase();

  await Promise.all([
    sendDeduplicatedEmail({
      eventKey: `payout-paid:${params.payoutRecordId}`,
      to: params.recipientEmail,
      subject: `Payout Completed: INR ${params.netPayableAmount.toLocaleString("en-IN")} (Ref: ${params.transactionReference})`,
      text: [
        `Hello ${params.recipientName},`,
        "",
        "Your manual commission payout has been processed by Tripistry.",
        `Payment Date: ${params.paymentDate}`,
        `Payment Method: ${methodLabel}`,
        `Transaction Reference: ${params.transactionReference}`,
        `Gross Commission Amount: INR ${params.grossAmount.toLocaleString("en-IN")}`,
        params.otherDeductions > 0
          ? `Deductions${params.otherDeductionNotes ? ` (${params.otherDeductionNotes})` : ""}: -INR ${params.otherDeductions.toLocaleString("en-IN")}`
          : "",
        `Net Amount Received: INR ${params.netPayableAmount.toLocaleString("en-IN")}`,
        params.gstApplicable
          ? `GST Info: ${params.gstPercent}% / INR ${params.gstAmount.toLocaleString("en-IN")}${params.recipientGstin ? ` (GSTIN: ${params.recipientGstin})` : ""}`
          : "",
        params.adminNotes ? `Notes: ${params.adminNotes}` : "",
        "",
        `View payout history: ${url}`,
      ]
        .filter(Boolean)
        .join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Payout Completed",
        title: `INR ${params.netPayableAmount.toLocaleString("en-IN")} Paid`,
        bodyHtml: `
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.6; color: #444444;">
            Hi <strong>${escapeHtml(params.recipientName)}</strong>, your commission payout has been manually transferred. Here is your payment summary:
          </p>
          <table style="width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 13px; color: #444444;">
            <tr><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2;">Payment Date</td><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2; text-align: right; font-weight: 600;">${escapeHtml(params.paymentDate)}</td></tr>
            <tr><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2;">Payment Method</td><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2; text-align: right;">${escapeHtml(methodLabel)}</td></tr>
            <tr><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2;">Transaction Reference</td><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2; text-align: right; font-family: monospace; font-weight: 600;">${escapeHtml(params.transactionReference)}</td></tr>
            <tr><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2;">Gross Commission</td><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2; text-align: right;">INR ${params.grossAmount.toLocaleString("en-IN")}</td></tr>
            ${
              params.otherDeductions > 0
                ? `<tr><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2;">Deductions${params.otherDeductionNotes ? ` (${escapeHtml(params.otherDeductionNotes)})` : ""}</td><td style="padding: 6px 0; border-bottom: 1px solid #E8E7E2; text-align: right; color: #B91C1C;">−INR ${params.otherDeductions.toLocaleString("en-IN")}</td></tr>`
                : ""
            }
            <tr><td style="padding: 9px 0; font-weight: 700; font-size: 14px; color: #171717;">Net Amount Received</td><td style="padding: 9px 0; text-align: right; font-weight: 700; font-size: 15px; color: #056CB9;">INR ${params.netPayableAmount.toLocaleString("en-IN")}</td></tr>
          </table>
          ${
            params.gstApplicable
              ? `<div style="margin: 12px 0; background: #FAF9F5; border: 1px solid #E8E7E2; border-radius: 8px; padding: 10px 12px; font-size: 12px; color: #555555;">
                   <strong>GST Details:</strong> ${params.gstPercent}% · INR ${params.gstAmount.toLocaleString("en-IN")}${params.recipientGstin ? ` · GSTIN: ${escapeHtml(params.recipientGstin)}` : ""}
                 </div>`
              : ""
          }
          ${
            params.adminNotes
              ? `<p style="margin: 0 0 14px; font-size: 12px; color: #666666;"><strong>Note:</strong> ${escapeHtml(params.adminNotes)}</p>`
              : ""
          }
          <a href="${url}" style="display: inline-block; background: #056CB9; color: #FFFFFF; text-decoration: none; font-size: 14px; font-weight: 600; padding: 11px 20px; border-radius: 8px;">
            View Payout History
          </a>
        `,
      }),
    }),
    createInAppNotification({
      userId: params.recipientUserId,
      eventKey: `inapp:payout-paid:${params.payoutRecordId}`,
      type: "payout",
      title: `Payout Paid · INR ${params.netPayableAmount.toLocaleString("en-IN")}`,
      message: `${methodLabel} ref: ${params.transactionReference} (${params.paymentDate}).`,
      link,
    }),
  ]);
}
