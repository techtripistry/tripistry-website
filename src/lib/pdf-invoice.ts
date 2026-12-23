import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import type {
  BookingPaymentTransaction,
  BookingRefundInfo,
  CartItem,
} from "@/types";

interface EmbeddedLogo {
  jpegBuffer: Buffer;
  width: number;
  height: number;
}

let cachedLogo: EmbeddedLogo | null | undefined;

async function getEmbeddedLogo(): Promise<EmbeddedLogo | null> {
  if (cachedLogo !== undefined) return cachedLogo;
  try {
    const logoPath = path.join(process.cwd(), "public", "images", "logo.png");
    const raw = await fs.readFile(logoPath);
    const { data, info } = await sharp(raw)
      .flatten({ background: { r: 255, g: 255, b: 255 } })
      .jpeg({ quality: 92 })
      .toBuffer({ resolveWithObject: true });
    cachedLogo = {
      jpegBuffer: data,
      width: info.width,
      height: info.height,
    };
    return cachedLogo;
  } catch {
    cachedLogo = null;
    return null;
  }
}

function escapePdfText(input: string): string {
  return input
    .replace(/[^\x20-\x7E]/g, " ")
    .replaceAll("\\", "\\\\")
    .replaceAll("(", "\\(")
    .replaceAll(")", "\\)");
}

function formatAmount(amount: number): string {
  return `INR ${Math.round(amount).toLocaleString("en-IN")}`;
}

function formatStatusLabel(status?: string | null): string {
  switch ((status || "").toLowerCase()) {
    case "captured":
    case "paid":
      return "Paid";
    case "authorized":
      return "Authorized";
    case "created":
    case "pending":
      return "Pending";
    case "failed":
      return "Failed";
    case "refunded":
      return "Refunded";
    case "partially_refunded":
      return "Partially Refunded";
    default:
      return (status || "Pending").toUpperCase();
  }
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

function approxTextWidth(text: string, fontSize: number): number {
  return text.length * fontSize * 0.51;
}

export async function buildBookingInvoicePdf(params: {
  referenceCode: string;
  createdAt: string | Date;
  status: string;
  paymentStatus: string;
  paymentProvider?: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: CartItem[];
  subtotal: number;
  serviceFee: number;
  taxAmount?: number;
  discountAmount?: number;
  total: number;
  cancellationReason?: string | null;
  cancelledAt?: string | Date | null;
  transaction?: BookingPaymentTransaction | null;
  refunds?: BookingRefundInfo[];
}): Promise<Uint8Array> {
  const logo = await getEmbeddedLogo();
  const ops: string[] = [];

  const left = 40;
  const right = 555;
  const pageCenter = 297.5;

  const textAt = (
    text: string,
    x: number,
    yPos: number,
    size = 9.5,
    font: "F1" | "F2" = "F1",
    color = "0.12 0.12 0.12"
  ) => {
    ops.push(
      `BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x.toFixed(1)} ${yPos.toFixed(1)} Tm (${escapePdfText(text)}) Tj ET`
    );
  };

  const textRight = (
    text: string,
    rightX: number,
    yPos: number,
    size = 9.5,
    font: "F1" | "F2" = "F1",
    color = "0.12 0.12 0.12"
  ) => {
    const estX = Math.max(left, rightX - approxTextWidth(text, size));
    textAt(text, estX, yPos, size, font, color);
  };

  const hLine = (yPos: number, color = "0.88 0.87 0.84", width = 0.75) => {
    ops.push(`${color} RG ${width} w ${left} ${yPos.toFixed(1)} m ${right} ${yPos.toFixed(1)} l S`);
  };

  const fillBox = (
    x: number,
    yBottom: number,
    w: number,
    h: number,
    fillColor: string,
    strokeColor?: string
  ) => {
    ops.push(`${fillColor} rg ${x.toFixed(1)} ${yBottom.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);
    if (strokeColor) {
      ops.push(`${strokeColor} RG 0.6 w ${x.toFixed(1)} ${yBottom.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`);
    }
  };

  // Top Header (Logo top-left, BOOKING INVOICE top-center, contact top-right)
  if (logo) {
    const drawH = 34;
    const drawW = Math.min(130, (logo.width / logo.height) * drawH);
    ops.push(
      `q ${drawW.toFixed(1)} 0 0 ${drawH.toFixed(1)} ${left} 768 cm /Im1 Do Q`
    );
  } else {
    textAt("Tripistry", left, 780, 18, "F2", "0.02 0.42 0.73");
  }

  const heading = "BOOKING INVOICE";
  const headingSize = 14;
  textAt(
    heading,
    pageCenter - approxTextWidth(heading, headingSize) / 2,
    781,
    headingSize,
    "F2",
    "0.02 0.42 0.73"
  );

  textRight("Anjuna, North Goa 403509", right, 789, 8.5, "F1", "0.42 0.42 0.42");
  textRight("help@tripistry.in | info@tripistry.in", right, 777, 8.5, "F1", "0.42 0.42 0.42");

  hLine(756, "0.02 0.42 0.73", 1.4);

  // Two-Column Info Cards (Billed To + Invoice Details)
  fillBox(left, 676, 248, 68, "0.98 0.98 0.96", "0.90 0.89 0.87");
  fillBox(307, 676, 248, 68, "0.98 0.98 0.96", "0.90 0.89 0.87");

  textAt("BILLED TO", left + 12, 728, 8, "F2", "0.02 0.42 0.73");
  textAt(params.customerName, left + 12, 713, 10.5, "F2");
  textAt(`Email: ${params.customerEmail}`, left + 12, 699, 8.5, "F1", "0.35 0.35 0.35");
  textAt(`Phone: ${params.customerPhone}`, left + 12, 686, 8.5, "F1", "0.35 0.35 0.35");

  const dateStr = new Date(params.createdAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const friendlyPay = formatStatusLabel(params.paymentStatus);

  textAt("INVOICE DETAILS", 319, 728, 8, "F2", "0.02 0.42 0.73");
  textAt("Reference:", 319, 713, 8.5, "F1", "0.4 0.4 0.4");
  textRight(params.referenceCode, right - 12, 713, 9, "F2");
  textAt("Booking Date:", 319, 700, 8.5, "F1", "0.4 0.4 0.4");
  textRight(dateStr, right - 12, 700, 8.5, "F1");
  textAt("Booking Status:", 319, 687, 8.5, "F1", "0.4 0.4 0.4");
  textRight(params.status, right - 12, 687, 8.5, "F2");

  // Payment status pill-row right below or inside Invoice Details:
  let y = 650;
  fillBox(left, y - 4, right - left, 22, "0.92 0.96 0.99", "0.80 0.89 0.96");
  textAt("Payment Status:", left + 12, y + 3, 9, "F2", "0.15 0.15 0.15");
  textAt(
    friendlyPay,
    left + 92,
    y + 3,
    9.5,
    "F2",
    friendlyPay === "Paid" ? "0.12 0.50 0.32" : "0.02 0.42 0.73"
  );
  if (params.transaction?.providerPaymentId) {
    textRight(
      `Payment ID: ${params.transaction.providerPaymentId}`,
      right - 12,
      y + 3,
      8.5,
      "F1",
      "0.35 0.35 0.35"
    );
  }

  y = 626;

  // Dynamic sizing so everything ALWAYS fits on a single page above Terms & Conditions (y >= 125)
  const itemCount = params.items.length;
  const compact = itemCount > 4;
  const titleFontSize = compact ? 8.5 : 9.5;
  const subFontSize = compact ? 7.5 : 8.2;
  const lineStep = compact ? 10 : 12;
  const minSafeY = 235;

  // Table Header
  fillBox(left, y - 5, right - left, 20, "0.95 0.96 0.97", "0.88 0.87 0.84");
  textAt("ITEM DESCRIPTION", left + 10, y + 2, 8.2, "F2", "0.02 0.42 0.73");
  textAt("QTY", 395, y + 2, 8.2, "F2", "0.02 0.42 0.73");
  textRight("AMOUNT", right - 10, y + 2, 8.2, "F2", "0.02 0.42 0.73");

  y -= 20;

  let renderedCount = 0;
  for (const item of params.items) {
    if (y < minSafeY) {
      const remaining = params.items.length - renderedCount;
      textAt(
        `+ ${remaining} more item(s) included in this booking`,
        left + 10,
        y,
        8.5,
        "F1",
        "0.4 0.4 0.4"
      );
      y -= 14;
      break;
    }

    const titleLines = wrapText(item.title, 54);
    const rowStartY = y;
    for (const tl of titleLines) {
      textAt(tl, left + 10, y, titleFontSize, "F2");
      y -= lineStep;
    }
    const sub = [item.subtitle, item.metaLabel].filter(Boolean).join(" | ");
    if (sub && !compact) {
      for (const sl of wrapText(sub, 62).slice(0, 2)) {
        textAt(sl, left + 10, y, subFontSize, "F1", "0.42 0.42 0.42");
        y -= lineStep - 1.5;
      }
    }

    textAt(String(item.quantity), 400, rowStartY, titleFontSize, "F1");
    textRight(
      formatAmount(item.unitPrice * item.quantity),
      right - 10,
      rowStartY,
      titleFontSize,
      "F2"
    );

    y -= 4;
    hLine(y, "0.92 0.91 0.89", 0.5);
    y -= 12;
    renderedCount += 1;
  }

  // Price Breakdown + Payment Summary Side-by-Side (guarantees compact 1-page fit)
  const summaryTopY = Math.max(150, y - 4);
  let py = summaryTopY;
  let ty = summaryTopY;

  // Left: Payment & Transaction Details
  textAt("PAYMENT & TRANSACTION DETAILS", left, py, 8.2, "F2", "0.02 0.42 0.73");
  py -= 13;
  textAt(
    `Gateway: ${(params.transaction?.provider || params.paymentProvider || "Razorpay").toUpperCase()} (${params.transaction?.mode || "TEST"})`,
    left,
    py,
    8.5,
    "F1",
    "0.3 0.3 0.3"
  );
  py -= 12;
  textAt(`Payment Status: ${friendlyPay}`, left, py, 8.5, "F2", "0.15 0.15 0.15");
  py -= 12;
  if (params.transaction?.providerOrderId) {
    textAt(`Order ID: ${params.transaction.providerOrderId}`, left, py, 8, "F1", "0.35 0.35 0.35");
    py -= 11;
  }
  if (params.transaction?.providerPaymentId) {
    textAt(`Payment ID: ${params.transaction.providerPaymentId}`, left, py, 8, "F1", "0.35 0.35 0.35");
    py -= 11;
  }

  if (params.status === "Cancelled" && params.cancellationReason) {
    py -= 4;
    textAt(
      `Cancelled: ${params.cancellationReason}`,
      left,
      py,
      8,
      "F2",
      "0.68 0.22 0.22"
    );
    py -= 11;
  }

  if (params.refunds && params.refunds.length > 0) {
    const latestRefund = params.refunds[0];
    textAt(
      `Refund: ${formatAmount(latestRefund.amountPaise / 100)} (${latestRefund.status})`,
      left,
      py,
      8,
      "F2",
      "0.02 0.42 0.73"
    );
  }

  // Right: Totals Breakdown (GST shown ONLY if taxAmount > 0)
  const labelX = 330;
  textAt("Service Price (Subtotal)", labelX, ty, 9, "F1", "0.35 0.35 0.35");
  textRight(formatAmount(params.subtotal), right, ty, 9, "F1");
  ty -= 14;

  textAt("Platform Service Fee (5%)", labelX, ty, 9, "F1", "0.35 0.35 0.35");
  textRight(formatAmount(params.serviceFee), right, ty, 9, "F1");
  ty -= 14;

  if (params.taxAmount && params.taxAmount > 0) {
    textAt("GST (18% on service price)", labelX, ty, 9, "F1", "0.35 0.35 0.35");
    textRight(formatAmount(params.taxAmount), right, ty, 9, "F1");
    ty -= 14;
  }

  if (params.discountAmount && params.discountAmount > 0) {
    textAt("Discount", labelX, ty, 9, "F1", "0.14 0.52 0.35");
    textRight(`-${formatAmount(params.discountAmount)}`, right, ty, 9, "F1", "0.14 0.52 0.35");
    ty -= 14;
  }

  fillBox(labelX - 8, ty - 18, right - labelX + 8, 22, "0.92 0.96 0.99", "0.02 0.42 0.73");
  textAt("Total Paid", labelX, ty - 10, 10.5, "F2", "0.02 0.42 0.73");
  textRight(formatAmount(params.total), right - 6, ty - 10, 10.5, "F2", "0.02 0.42 0.73");

  // Bottom-Anchored Terms & Conditions + Footer (strictly on Page 1)
  hLine(112, "0.88 0.87 0.84", 0.75);
  textAt("TERMS & CONDITIONS", left, 98, 8, "F2", "0.02 0.42 0.73");
  textAt(
    "1. Check-in/boarding requires valid government photo ID and adherence to Tripistry Goa safety guidelines.",
    left,
    86,
    7.6,
    "F1",
    "0.42 0.42 0.42"
  );
  textAt(
    "2. Cancellations 48h+ prior qualify for 100% refund; 24-48h prior: 50% refund; under 24h: non-refundable.",
    left,
    76,
    7.6,
    "F1",
    "0.42 0.42 0.42"
  );
  textAt(
    "3. Approved refunds are credited to the original payment method within 5-7 business days. Support: help@tripistry.in",
    left,
    66,
    7.6,
    "F1",
    "0.42 0.42 0.42"
  );

  hLine(54, "0.90 0.89 0.87", 0.5);
  const footerMsg = "Thank you for choosing Tripistry. This is a computer-generated invoice";
  textAt(
    footerMsg,
    pageCenter - approxTextWidth(footerMsg, 8.5) / 2,
    40,
    8.5,
    "F1",
    "0.45 0.45 0.45"
  );

  // Assemble PDF 1.4 binary with exact byte offsets
  const streamBuf = Buffer.from(ops.join("\n"), "utf8");
  const xObjectRef = logo ? "/XObject << /Im1 7 0 R >> " : "";

  const objBuffers: Buffer[] = [
    Buffer.from("1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n", "utf8"),
    Buffer.from("2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n", "utf8"),
    Buffer.from(
      `3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << ${xObjectRef}/Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >> endobj\n`,
      "utf8"
    ),
    Buffer.from("4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n", "utf8"),
    Buffer.from("5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj\n", "utf8"),
    Buffer.concat([
      Buffer.from(`6 0 obj << /Length ${streamBuf.length} >>\nstream\n`, "utf8"),
      streamBuf,
      Buffer.from("\nendstream\nendobj\n", "utf8"),
    ]),
  ];

  if (logo) {
    objBuffers.push(
      Buffer.concat([
        Buffer.from(
          `7 0 obj << /Type /XObject /Subtype /Image /Width ${logo.width} /Height ${logo.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${logo.jpegBuffer.length} >>\nstream\n`,
          "utf8"
        ),
        logo.jpegBuffer,
        Buffer.from("\nendstream\nendobj\n", "utf8"),
      ])
    );
  }

  const headerBuf = Buffer.from("%PDF-1.4\n", "utf8");
  const chunks: Buffer[] = [headerBuf];
  const offsets: number[] = [0];
  let cursor = headerBuf.length;

  for (const objBuf of objBuffers) {
    offsets.push(cursor);
    chunks.push(objBuf);
    cursor += objBuf.length;
  }

  const xrefLines = [`xref\n0 ${objBuffers.length + 1}\n0000000000 65535 f \n`];
  for (let i = 1; i <= objBuffers.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  xrefLines.push(
    `trailer << /Size ${objBuffers.length + 1} /Root 1 0 R >>\nstartxref\n${cursor}\n%%EOF\n`
  );
  chunks.push(Buffer.from(xrefLines.join(""), "utf8"));

  return Buffer.concat(chunks);
}
