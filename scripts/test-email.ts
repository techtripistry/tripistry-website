import nextEnv from "@next/env";
import {
  buildBrandedEmailHtml,
  createSmtpTransporter,
  sendAppEmail,
} from "../src/lib/mail";

async function sendTestEmail() {
  const { loadEnvConfig } = nextEnv;
  loadEnvConfig(process.cwd());

  const { cfg, transporter } = createSmtpTransporter();
  const to =
    process.argv[2] || process.env.TEST_EMAIL_TO || "solankimahendra8078@gmail.com";

  console.log(`Verifying SMTP connection to ${cfg.host}:${cfg.port} as ${cfg.user}...`);
  await transporter.verify();
  console.log("SMTP authentication verified.");

  const sentAt = new Date().toISOString();
  const info = await sendAppEmail({
    to,
    subject: "Tripistry SMTP Verification — Test Email",
    text: [
      "Hello,",
      "",
      "This is a test email from the Tripistry application to verify SMTP delivery.",
      `Sender: ${cfg.fromName} <${cfg.fromEmail}>`,
      `Recipient: ${to}`,
      `Timestamp (UTC): ${sentAt}`,
      "",
      "Tripistry Private Limited · Anjuna, Goa · help@tripistry.in | info@tripistry.in",
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "SMTP Diagnostics",
      title: "Tripistry Email Delivery Verified",
      bodyHtml: `
        <p style="margin: 0 0 16px; line-height: 1.6; color: #444444;">
          This automated test confirms that the Tripistry SMTP email system is configured and delivering messages cleanly.
        </p>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px; background: #FAF9F5; border-radius: 8px;">
          <tr><td style="padding: 8px 12px; font-weight: 600;">From</td><td style="padding: 8px 12px;">${cfg.fromName} &lt;${cfg.fromEmail}&gt;</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 600;">To</td><td style="padding: 8px 12px;">${to}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 600;">SMTP Host</td><td style="padding: 8px 12px;">${cfg.host}:${cfg.port}</td></tr>
          <tr><td style="padding: 8px 12px; font-weight: 600;">Sent At</td><td style="padding: 8px 12px;">${sentAt}</td></tr>
        </table>
      `,
    }),
  });

  console.log("Test email sent successfully!");
  console.log("Message ID:", info.messageId);
  console.log("Accepted:", info.accepted);
  console.log("Server Response:", info.response);
}

sendTestEmail().catch((err) => {
  console.error("Test email failed:", err);
  process.exit(1);
});
