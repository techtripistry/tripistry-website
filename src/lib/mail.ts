import fs from "node:fs";
import path from "node:path";
import nodemailer from "nodemailer";

export const TRIP_LOGO_CID = "tripistry-logo@tripistry.in";

export interface SendAppEmailOptions {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface BrandedEmailTemplateOptions {
  eyebrow?: string;
  title: string;
  bodyHtml: string;
  footerNote?: string;
}

export function buildBrandedEmailHtml({
  eyebrow = "Tripistry Goa",
  title,
  bodyHtml,
  footerNote = "Tripistry Private Limited · Anjuna, Goa · help@tripistry.in | info@tripistry.in",
}: BrandedEmailTemplateOptions): string {
  return `
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; border: 1px solid #E8E7E2; border-radius: 14px; padding: 28px; color: #171717; background: #FFFFFF;">
      <table role="presentation" style="width: 100%; border-collapse: collapse; margin-bottom: 18px; border-bottom: 1px solid #E8E7E2;">
        <tr>
          <td align="left" style="padding-bottom: 16px;">
            <img src="cid:${TRIP_LOGO_CID}" alt="Tripistry" width="142" style="display: block; height: auto; max-height: 44px; border: 0;" />
          </td>
        </tr>
      </table>

      <p style="margin: 0 0 8px; font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #056CB9;">
        ${eyebrow}
      </p>
      <h2 style="margin: 0 0 14px; font-size: 22px; line-height: 1.3; color: #171717;">
        ${title}
      </h2>

      ${bodyHtml}

      <p style="margin: 22px 0 0; padding-top: 14px; border-top: 1px solid #E8E7E2; font-size: 11px; line-height: 1.5; color: #666666;">
        ${footerNote}
      </p>
    </div>
  `;
}

export function getSmtpConfig() {
  const host = process.env.SMTP_HOST || "smtp.hostinger.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE !== "false";
  const user = process.env.SMTP_USER;
  const rawPass = process.env.SMTP_PASS;
  const pass =
    host.includes("gmail.com") && rawPass
      ? rawPass.replace(/\s+/g, "")
      : rawPass;
  const fromName = process.env.SMTP_FROM_NAME || "Tripistry";
  const fromEmail = process.env.SMTP_FROM_EMAIL || user;

  return { host, port, secure, user, pass, fromName, fromEmail };
}

export function createSmtpTransporter() {
  const cfg = getSmtpConfig();
  if (!cfg.user || !cfg.pass || !cfg.fromEmail) {
    throw new Error(
      "Email service is not configured. Missing SMTP_USER, SMTP_PASS, or SMTP_FROM_EMAIL."
    );
  }

  return {
    cfg,
    transporter: nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    }),
  };
}

export async function sendAppEmail(options: SendAppEmailOptions) {
  const { cfg, transporter } = createSmtpTransporter();
  const logoPath = path.join(process.cwd(), "public", "images", "logo.png");
  const attachments = fs.existsSync(logoPath)
    ? [
        {
          filename: "logo.png",
          path: logoPath,
          cid: TRIP_LOGO_CID,
        },
      ]
    : [];

  return transporter.sendMail({
    from: `"${cfg.fromName}" <${cfg.fromEmail}>`,
    to: options.to,
    subject: options.subject,
    text: options.text,
    html: options.html,
    attachments,
  });
}
