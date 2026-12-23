import crypto from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;

function getEncryptionKey(): Buffer {
  const raw = process.env.DATA_ENCRYPTION_KEY?.trim();
  if (raw && /^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  if (raw && raw.length >= 32) {
    return crypto.createHash("sha256").update(raw).digest();
  }
  // Deterministic dev fallback derived from PAYLOAD_SECRET only when DATA_ENCRYPTION_KEY is unset
  const fallbackSeed = process.env.PAYLOAD_SECRET || process.env.RAZORPAY_KEY_SECRET;
  if (!fallbackSeed) {
    throw new Error("DATA_ENCRYPTION_KEY is not configured.");
  }
  return crypto.createHash("sha256").update(`tripistry-vault:${fallbackSeed}`).digest();
}

/**
 * Encrypts sensitive PII/financial strings using AES-256-GCM with a random 96-bit IV.
 * Output format: ivHex:authTagHex:cipherHex
 */
export function encryptSensitive(plaintext: string): string {
  const value = plaintext.trim();
  if (!value) return "";
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${authTag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSensitive(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) {
    throw new Error("Invalid encrypted payload format.");
  }
  const [ivHex, tagHex, cipherHex] = parts;
  const key = getEncryptionKey();
  const decipher = crypto.createDecipheriv(
    ALGORITHM,
    key,
    Buffer.from(ivHex, "hex")
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(cipherHex, "hex")),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}

export function maskAccountNumber(accountNumber: string): string {
  const clean = accountNumber.replace(/\s+/g, "");
  if (clean.length <= 4) return "••••";
  return `${"•".repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
}

export function maskPan(pan: string): string {
  const clean = pan.trim().toUpperCase();
  if (clean.length < 6) return "•••••";
  return `${clean.slice(0, 2)}${"•".repeat(clean.length - 3)}${clean.slice(-1)}`;
}

export function maskUpi(upi: string): string {
  const trimmed = upi.trim();
  const atIdx = trimmed.indexOf("@");
  if (atIdx <= 2) return trimmed;
  return `${trimmed.slice(0, 2)}${"•".repeat(Math.max(2, atIdx - 2))}${trimmed.slice(atIdx)}`;
}
