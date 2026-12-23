import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "@/lib/host-auth";
import { sealToken, unsealToken } from "@/lib/otp";
import {
  decryptSensitive,
  encryptSensitive,
  maskAccountNumber,
  maskPan,
} from "@/lib/crypto-vault";

describe("Security, Auth & Encryption Helpers", () => {
  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("StrongPass@2026");
    expect(verifyPassword("StrongPass@2026", hash)).toBe(true);
    expect(verifyPassword("WrongPass", hash)).toBe(false);
  });

  it("seals and verifies HMAC session tokens and rejects tampering", () => {
    const token = sealToken({ userId: "u1", role: "CUSTOMER" });
    expect(unsealToken<{ userId: string }>(token)?.userId).toBe("u1");
    expect(unsealToken(`${token}tampered`)).toBeNull();
  });

  it("encrypts/decrypts sensitive strings with AES-256-GCM and masks identifiers", () => {
    process.env.DATA_ENCRYPTION_KEY =
      "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";
    const cipher = encryptSensitive("123456789012");
    expect(cipher).not.toContain("123456789012");
    expect(decryptSensitive(cipher)).toBe("123456789012");
    expect(maskAccountNumber("123456789012")).toBe("••••••••9012");
    expect(maskPan("ABCDE1234F")).toBe("AB•••••••F");
  });
});
