"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  User,
} from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { Button, buttonStyles } from "@/components/ui/Button";
import { CityAutocompleteInput } from "@/components/ui/CityAutocompleteInput";
import { Input, Textarea } from "@/components/ui/Input";
import { PhoneWithCountryCodeInput } from "@/components/ui/PhoneWithCountryCodeInput";
import { Badge } from "@/components/ui/Badge";
import { GoaLocationPicker } from "@/components/map/GoaLocationPicker";
import { cn } from "@/lib/utils";

const OFFERING_CATEGORIES = [
  "Luxury Villa / Stay",
  "Water Sports / Adventure Activity",
  "Restaurant / Nightlife Experience",
  "Bike / Car / Yacht Rental",
  "Goan Tour / Sightseeing Package",
  "Goan Local Product (Tripistry Store)",
];

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function isValidMobileNumber(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

async function compressProfileImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error("Invalid image file."));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export default function BecomeAHostPage() {
  const { showToast, refreshSession } = useTripistry();

  // Step 1: Email Verification (Link or OTP)
  const [email, setEmail] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(
    null
  );
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [sendingLink, setSendingLink] = useState(false);
  const [verifyingLink, setVerifyingLink] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resettingOtp, setResettingOtp] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  // Step 2: Host Account + Password + Profile Registration
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [profileImage, setProfileImage] = useState<string>("");
  const [profileImageError, setProfileImageError] = useState("");
  const [offeringCategories, setOfferingCategories] = useState<string[]>([
    "Luxury Villa / Stay",
  ]);
  const [categoryError, setCategoryError] = useState("");
  const [location, setLocation] = useState("Anjuna / Vagator, North Goa");
  const [coords, setCoords] = useState({ lat: 15.5736, lng: 73.7407 });
  const [listingTitle, setListingTitle] = useState("");
  const [description, setDescription] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [registeredHost, setRegisteredHost] = useState<{
    email: string;
    fullName: string;
    listingTitle: string;
    referralCode?: string;
  } | null>(null);

  // Verify ?verifyToken=... from verification email link OR restore cookie status
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const verifyToken = params.get("verifyToken");

    let rafId = 0;
    if (verifyToken) {
      rafId = window.requestAnimationFrame(() => {
        setVerifyingLink(true);
      });
      fetch("/api/host/verify-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: verifyToken }),
      })
        .then(async (res) => ({ ok: res.ok, data: await res.json() }))
        .then(({ ok, data }) => {
          if (!active) return;
          if (ok && data.verified && data.email) {
            setEmail(data.email);
            setVerifiedEmail(data.email);
            setEmailVerified(true);
            setOtpMessage(data.message || "Email verified successfully.");
            setOtpError(null);
            params.delete("verifyToken");
            const qs = params.toString();
            window.history.replaceState(
              null,
              "",
              `${window.location.pathname}${qs ? `?${qs}` : ""}`
            );
          } else {
            setOtpError(
              data.error || "Verification link is invalid or expired."
            );
          }
        })
        .catch(() => {
          if (active) setOtpError("Unable to verify email link right now.");
        })
        .finally(() => {
          if (active) setVerifyingLink(false);
        });
      return () => {
        active = false;
        if (rafId) window.cancelAnimationFrame(rafId);
      };
    }

    fetch("/api/host-otp/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        if (data.verified && data.email) {
          setEmail(data.email);
          setVerifiedEmail(data.email);
          setEmailVerified(true);
          setOtpSent(false);
          setOtpMessage(`Verified email: ${data.email}`);
        } else if (data.pending && data.email) {
          setEmail(data.email);
          setOtpSent(true);
          setExpiresAt(data.exp ?? null);
          setResendAvailableAt(data.resendAvailableAt ?? null);
        }
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!otpSent || emailVerified) return;
    const id = window.setInterval(() => {
      setNowTs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [otpSent, emailVerified]);

  const secondsLeft = expiresAt
    ? Math.max(0, Math.ceil((expiresAt - nowTs) / 1000))
    : 0;
  const resendWaitSeconds = resendAvailableAt
    ? Math.max(0, Math.ceil((resendAvailableAt - nowTs) / 1000))
    : 0;
  const isOtpExpired = Boolean(otpSent && expiresAt && secondsLeft <= 0);

  async function handleSendVerificationLink() {
    setOtpError(null);
    setOtpMessage(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setOtpError("Please enter your email address first.");
      return;
    }

    setSendingLink(true);
    try {
      const res = await fetch("/api/host/send-verification-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error || "Failed to send verification link.");
        return;
      }
      setLinkSent(true);
      setOtpMessage(
        data.message ||
          `Verification link sent to ${trimmed}. Click the link in your inbox to continue.`
      );
      showToast("Verification link sent to your email!", "success");
    } catch {
      setOtpError("Network error while sending verification link.");
    } finally {
      setSendingLink(false);
    }
  }

  async function handleSendOtp() {
    setOtpError(null);
    setOtpMessage(null);
    const trimmed = email.trim();
    if (!trimmed) {
      setOtpError("Please enter your email address first.");
      return;
    }

    setSendingOtp(true);
    try {
      const res = await fetch("/api/host-otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.resendAvailableAt) {
          setResendAvailableAt(data.resendAvailableAt);
        }
        setOtpError(data.error || "Failed to send verification OTP.");
        return;
      }
      setOtpSent(true);
      setEmailVerified(false);
      setVerifiedEmail("");
      setOtpInput("");
      setExpiresAt(data.exp ?? null);
      setResendAvailableAt(data.resendAvailableAt ?? null);
      setNowTs(Date.now());
      setOtpMessage(
        data.message ||
          `6-digit verification code sent to ${trimmed}. Valid for 5 minutes.`
      );
      showToast("Verification OTP sent to your email!", "success");
    } catch {
      setOtpError("Network error while sending OTP. Please try again.");
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtp() {
    setOtpError(null);
    setOtpMessage(null);

    const trimmedEmail = email.trim();
    const cleanedOtp = otpInput.trim();
    if (!trimmedEmail || cleanedOtp.length !== 6) {
      setOtpError("Enter the 6-digit OTP sent to your email.");
      return;
    }

    setVerifyingOtp(true);
    try {
      const res = await fetch("/api/host-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail, otp: cleanedOtp }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error || "Invalid OTP code.");
        return;
      }
      setEmailVerified(true);
      setVerifiedEmail(data.email || trimmedEmail);
      setOtpSent(false);
      setOtpInput("");
      setOtpMessage("Email verified! Create your password below to continue.");
      showToast("Email verified successfully!", "success");
    } catch {
      setOtpError("Unable to verify OTP right now. Please try again.");
    } finally {
      setVerifyingOtp(false);
    }
  }

  async function handleResetOtp() {
    setResettingOtp(true);
    setOtpError(null);
    setOtpMessage(null);
    try {
      await fetch("/api/host-otp/reset", { method: "POST" });
    } catch {
      // Clear local state regardless
    } finally {
      setOtpInput("");
      setOtpSent(false);
      setLinkSent(false);
      setEmailVerified(false);
      setVerifiedEmail("");
      setExpiresAt(null);
      setResendAvailableAt(null);
      setResettingOtp(false);
    }
  }

  function toggleCategory(cat: string) {
    setCategoryError("");
    setOfferingCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  }

  async function handleProfileImageChange(e: ChangeEvent<HTMLInputElement>) {
    setProfileImageError("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setProfileImageError("Please upload a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileImageError("Profile image must be 2 MB or smaller.");
      return;
    }

    try {
      const compressed = await compressProfileImage(file);
      setProfileImage(compressed);
    } catch (err) {
      setProfileImageError(
        err instanceof Error ? err.message : "Failed to load image."
      );
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!emailVerified || !verifiedEmail.trim()) {
      setFormError("Please verify your email address before submitting.");
      return;
    }
    if (password.length < 8) {
      setFormError("Please create a password of at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Passwords do not match. Please confirm your password.");
      return;
    }
    if (!fullName.trim()) {
      setFormError("Full name is required.");
      return;
    }
    if (!isValidMobileNumber(phone)) {
      setFormError(
        "Please enter a valid 10–15 digit mobile / WhatsApp number."
      );
      return;
    }
    if (offeringCategories.length === 0) {
      setCategoryError("Please select at least one offering category.");
      return;
    }
    if (!listingTitle.trim() || !description.trim()) {
      setFormError("Please fill in your offering title and description.");
      return;
    }
    if (!acceptedPolicies) {
      setFormError(
        "Please accept the Privacy Policy and Terms & Conditions to submit."
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/host/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: verifiedEmail.trim(),
          phone: phone.trim(),
          password,
          confirmPassword,
          acceptedPolicies: true,
          profileImage: profileImage || undefined,
          offeringCategories,
          location,
          lat: coords.lat,
          lng: coords.lng,
          listingTitle: listingTitle.trim(),
          description: description.trim(),
          referralCode: referralCode.trim().toUpperCase() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(
          data.error || "Unable to complete host registration. Please try again."
        );
        return;
      }

      await refreshSession();
      setRegisteredHost({
        email: verifiedEmail.trim(),
        fullName: fullName.trim(),
        listingTitle: listingTitle.trim(),
        referralCode: data.profile?.referralCode,
      });
      showToast("Welcome to Tripistry! Host account created.", "success");
    } catch {
      setFormError("Network error while submitting registration.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      {/* Hero Banner */}
      <section className="border-b border-[#E8E7E2] bg-[#FAF9F5] py-10 md:py-14">
        <div className="tripistry-container grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-5">
            <Badge tone="blue">Tripistry Earners Club · Goa Partners</Badge>
            <h1 className="text-[34px] sm:text-[46px] font-bold leading-tight tracking-tight text-[#171717]">
              Partner With Goa&apos;s Curated Travel Marketplace
            </h1>
            <p className="text-[16px] leading-relaxed text-[#666666]">
              Verify your email, set up your secure host password, and unlock
              your dedicated Host Dashboard to publish luxury villas, water
              sports, dining tables, or coastal fleets.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/host-login"
                className={buttonStyles({ variant: "outline", size: "md" })}
              >
                Already a Host? Sign In
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/host-dashboard"
                className={buttonStyles({ variant: "secondary", size: "md" })}
              >
                Open Host Dashboard
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 pt-2">
              {[
                {
                  icon: Sparkles,
                  title: "Zero Listing Fee",
                  body: "Only pay a transparent fee on confirmed bookings.",
                },
                {
                  icon: ShieldCheck,
                  title: "Admin-Verified",
                  body: "Every listing is reviewed by our Goa Super Admin team.",
                },
                {
                  icon: TrendingUp,
                  title: "Instant Reach",
                  body: "Bundle stays with yachts, cabs, and water sports.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-[12px] border border-[#E8E7E2] bg-white p-4"
                >
                  <item.icon className="h-5 w-5 text-[#056CB9]" />
                  <h3 className="mt-2 text-[14px] font-semibold text-[#171717]">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-[12px] text-[#666666]">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6">
            {registeredHost ? (
              <div className="rounded-[18px] border border-[#23865A]/30 bg-white p-6 sm:p-7 shadow-[0_12px_32px_rgba(0,0,0,0.06)] space-y-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#23865A]/15 text-[#23865A]">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-[#23865A]">
                      Registration Complete
                    </p>
                    <h2 className="text-[22px] font-bold text-[#171717]">
                      Welcome, {registeredHost.fullName}!
                    </h2>
                  </div>
                </div>

                <p className="text-[14px] leading-relaxed text-[#666666]">
                  Your host account (
                  <strong className="text-[#171717]">{registeredHost.email}</strong>
                  ) has been saved to our database and a{" "}
                  <strong className="text-[#171717]">Welcome Email</strong> with
                  onboarding details has been sent to your inbox.
                </p>

                <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 space-y-1.5 text-[13px] text-[#666666]">
                  <p className="font-semibold text-[#171717]">
                    Next: Add your property or service listings
                  </p>
                  <p>
                    Open your Host Dashboard to upload photos, pricing,
                    locations, and supporting documents for Super Admin approval.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <Link
                    href="/host-dashboard"
                    className={buttonStyles({
                      variant: "primary",
                      size: "lg",
                      fullWidth: true,
                    })}
                  >
                    Go to Host Dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-[18px] border border-[#E8E7E2] bg-white p-6 sm:p-7 shadow-[0_12px_32px_rgba(0,0,0,0.06)] space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[22px] font-bold text-[#171717]">
                      Become a Goa Host
                    </h2>
                    <p className="mt-1 text-[13px] text-[#666666]">
                      Step 1: Verify email · Step 2: Password &amp; profile.
                    </p>
                  </div>
                  {emailVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#23865A]/15 px-2.5 py-1 text-[11px] font-semibold text-[#23865A]">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  )}
                </div>

                {/* Step 1: Email Verification */}
                <div className="rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#056CB9]">
                      <Mail className="h-3.5 w-3.5" />
                      Step 1 · Email Verification
                    </span>
                    {(otpSent || linkSent || emailVerified) && (
                      <button
                        type="button"
                        onClick={handleResetOtp}
                        disabled={resettingOtp}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#666666] hover:text-[#056CB9] cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset
                      </button>
                    )}
                  </div>

                  {verifyingLink ? (
                    <p className="text-[13px] font-medium text-[#056CB9]">
                      Verifying your email link...
                    </p>
                  ) : emailVerified ? (
                    <div className="flex items-center justify-between gap-3 rounded-[10px] border border-[#23865A]/30 bg-[#23865A]/10 px-3.5 py-2.5 text-[13px]">
                      <div className="flex items-center gap-2 text-[#171717] min-w-0">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#23865A]" />
                        <span className="truncate font-medium">
                          {verifiedEmail}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-[#23865A]">
                        Verified
                      </span>
                    </div>
                  ) : (
                    <>
                      <Input
                        label="Email Address"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="host@example.com"
                        required
                      />
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <Button
                          type="button"
                          variant="primary"
                          size="md"
                          fullWidth
                          onClick={handleSendVerificationLink}
                          disabled={sendingLink || sendingOtp}
                        >
                          <Mail className="h-4 w-4" />
                          {sendingLink
                            ? "Sending Link..."
                            : linkSent
                            ? "Resend Verify Link"
                            : "Send Verification Link"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="md"
                          fullWidth
                          onClick={handleSendOtp}
                          disabled={sendingOtp || sendingLink}
                        >
                          {sendingOtp ? "Sending OTP..." : "Or Send 6-Digit OTP"}
                        </Button>
                      </div>

                      {otpSent && (
                        <div className="space-y-3 pt-2 border-t border-[#E8E7E2]">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                            <span className="inline-flex items-center gap-1 font-medium text-[#666666]">
                              <Clock className="h-3.5 w-3.5 text-[#056CB9]" />
                              {isOtpExpired ? (
                                <span className="text-[#D64545] font-semibold">
                                  OTP expired
                                </span>
                              ) : (
                                <span>
                                  Expires in{" "}
                                  <strong className="text-[#171717]">
                                    {formatTimer(secondsLeft)}
                                  </strong>
                                </span>
                              )}
                            </span>
                            <button
                              type="button"
                              onClick={handleSendOtp}
                              disabled={sendingOtp || resendWaitSeconds > 0}
                              className="inline-flex items-center gap-1 font-semibold text-[#056CB9] hover:text-[#034F88] disabled:text-[#929292] cursor-pointer disabled:cursor-not-allowed"
                            >
                              <RefreshCw className="h-3 w-3" />
                              {resendWaitSeconds > 0
                                ? `Resend (${resendWaitSeconds}s)`
                                : "Resend OTP"}
                            </button>
                          </div>

                          <div className="flex gap-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={otpInput}
                              onChange={(e) =>
                                setOtpInput(
                                  e.target.value.replace(/\D/g, "").slice(0, 6)
                                )
                              }
                              placeholder="Enter 6-digit OTP"
                              aria-label="Enter 6-digit verification OTP"
                              className="h-11 flex-1 rounded-[8px] border border-[#E8E7E2] bg-white px-3.5 text-[15px] font-semibold tracking-[0.22em] text-[#171717] placeholder:tracking-normal placeholder:font-normal placeholder:text-[#929292] focus:border-[#056CB9] focus:outline-none"
                            />
                            <Button
                              type="button"
                              variant="primary"
                              size="md"
                              onClick={handleVerifyOtp}
                              disabled={
                                verifyingOtp ||
                                otpInput.length !== 6 ||
                                isOtpExpired
                              }
                            >
                              {verifyingOtp ? "Checking..." : "Verify"}
                            </Button>
                          </div>
                        </div>
                      )}
                    </>
                  )}

                  {otpMessage && !otpError && (
                    <p className="text-[12px] font-medium text-[#23865A]">
                      {otpMessage}
                    </p>
                  )}
                  {otpError && (
                    <p className="text-[12px] font-medium text-[#D64545]">
                      {otpError}
                    </p>
                  )}
                </div>

                {/* Step 2: Password Setup & Host Application Form */}
                <form onSubmit={handleSubmit} className="space-y-4">
                  {!emailVerified && (
                    <div className="flex items-center gap-2 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] px-3.5 py-2.5 text-[12px] text-[#666666]">
                      <Lock className="h-3.5 w-3.5 shrink-0 text-[#056CB9]" />
                      <span>
                        Verify your email above to unlock password setup &amp;
                        registration.
                      </span>
                    </div>
                  )}

                  <fieldset
                    disabled={!emailVerified || submitting}
                    className={cn(
                      "space-y-4 transition-opacity",
                      !emailVerified && "opacity-60"
                    )}
                  >
                    {/* Password & Confirm Password */}
                    <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-3.5 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-[#056CB9]">
                          <Lock className="h-3.5 w-3.5" />
                          Step 2 · Create Account Password
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#666666] hover:text-[#056CB9] cursor-pointer"
                        >
                          {showPassword ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" /> Hide
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" /> Show
                            </>
                          )}
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Input
                          label="Password (min 8 chars) *"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Create strong password"
                          autoComplete="new-password"
                          required
                        />
                        <Input
                          label="Confirm Password *"
                          type={showPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter password"
                          autoComplete="new-password"
                          required
                        />
                      </div>
                      {confirmPassword && password !== confirmPassword && (
                        <p className="text-[12px] font-medium text-[#D64545]">
                          Passwords do not match.
                        </p>
                      )}
                    </div>

                    {/* Profile Picture Upload */}
                    <div className="space-y-1.5">
                      <span className="block text-[13px] font-medium text-[#171717]">
                        Host Profile Picture (Optional)
                      </span>
                      <div className="flex items-center gap-4 rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-3">
                        <div className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E8E7E2] bg-white">
                          {profileImage ? (
                            <img
                              src={profileImage}
                              alt="Host profile preview"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-6 w-6 text-[#929292]" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-[#E8E7E2] bg-white px-3 text-[12px] font-semibold text-[#171717] transition-colors hover:border-[#056CB9] hover:text-[#056CB9] cursor-pointer">
                              <Camera className="h-3.5 w-3.5 text-[#056CB9]" />
                              <span>
                                {profileImage ? "Change Photo" : "Upload Photo"}
                              </span>
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleProfileImageChange}
                                className="sr-only"
                              />
                            </label>
                            {profileImage && (
                              <button
                                type="button"
                                onClick={() => setProfileImage("")}
                                className="inline-flex h-8 items-center gap-1 rounded-[8px] px-2.5 text-[12px] font-medium text-[#D64545] hover:bg-[#D64545]/10 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Remove
                              </button>
                            )}
                          </div>
                          <p className="text-[11px] text-[#666666]">
                            JPG, PNG, or WebP up to 2 MB.
                          </p>
                          {profileImageError && (
                            <p className="text-[11px] font-medium text-[#D64545]">
                              {profileImageError}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <Input
                        label="Full Name *"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Vikram Dessai"
                        required
                      />
                      <PhoneWithCountryCodeInput
                        label="Mobile / WhatsApp Number *"
                        value={phone}
                        onChange={setPhone}
                        placeholder="98220 11111"
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="block text-[13px] font-medium text-[#171717]">
                          Offering Categories *
                        </span>
                        <span className="text-[11px] text-[#666666]">
                          {offeringCategories.length} selected
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {OFFERING_CATEGORIES.map((cat) => {
                          const selected = offeringCategories.includes(cat);
                          return (
                            <button
                              key={cat}
                              type="button"
                              aria-pressed={selected}
                              onClick={() => toggleCategory(cat)}
                              className={cn(
                                "flex items-center gap-2 rounded-[8px] border px-3 py-2 text-left text-[13px] transition-all cursor-pointer",
                                selected
                                  ? "border-[#056CB9] bg-[#EAF4FB] text-[#056CB9] font-medium"
                                  : "border-[#E8E7E2] bg-white text-[#171717] hover:border-[#056CB9]/40"
                              )}
                            >
                              <span
                                className={cn(
                                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border",
                                  selected
                                    ? "border-[#056CB9] bg-[#056CB9] text-white"
                                    : "border-[#D6D4CC] bg-white"
                                )}
                              >
                                {selected && <Check className="h-3 w-3" />}
                              </span>
                              <span className="leading-snug">{cat}</span>
                            </button>
                          );
                        })}
                      </div>
                      {categoryError && (
                        <p className="text-[12px] font-medium text-[#D64545]">
                          {categoryError}
                        </p>
                      )}
                    </div>

                    <CityAutocompleteInput
                      label="City / Goa Location *"
                      value={location}
                      onChange={setLocation}
                      placeholder="Search city or Goa hub (e.g. Anjuna, Panaji, Mumbai)..."
                      required
                    />

                    <GoaLocationPicker
                      lat={coords.lat}
                      lng={coords.lng}
                      onChange={setCoords}
                    />

                    <Input
                      label="Your Business Name *"
                      value={listingTitle}
                      onChange={(e) => setListingTitle(e.target.value)}
                      placeholder="e.g., Sunset Heritage Pool Villa, Assagao"
                      required
                    />

                    <Textarea
                      label="About Your Property or Service *"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Share highlights, capacity, pricing range, and amenities..."
                      required
                    />

                    <Input
                      label="Referred by a Host? Referral Code (Optional)"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                      placeholder="e.g., TRP-A9K2M"
                    />

                    {/* Consent Checkbox */}
                    <label className="flex items-start gap-2.5 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] p-3 text-[12px] leading-relaxed text-[#666666] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={acceptedPolicies}
                        onChange={(e) => setAcceptedPolicies(e.target.checked)}
                        className="mt-0.5 h-4 w-4 rounded border-[#D6D4CC] accent-[#056CB9]"
                      />
                      <span>
                        I confirm that my contact details are accurate and I
                        agree to Tripistry&apos;s{" "}
                        <Link
                          href="/terms"
                          target="_blank"
                          className="font-semibold text-[#056CB9] underline"
                        >
                          Terms &amp; Conditions
                        </Link>{" "}
                        and{" "}
                        <Link
                          href="/privacy-policy"
                          target="_blank"
                          className="font-semibold text-[#056CB9] underline"
                        >
                          Privacy Policy
                        </Link>
                        .
                      </span>
                    </label>
                  </fieldset>

                  {formError && (
                    <div className="rounded-[8px] border border-[#D64545]/30 bg-[#D64545]/10 px-3.5 py-2.5 text-[12px] font-medium text-[#D64545]">
                      {formError}
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={!emailVerified || !acceptedPolicies || submitting}
                  >
                    {submitting
                      ? "Creating Host Account..."
                      : "Submit Host Application"}
                  </Button>
                </form>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Info strip */}
      <section className="py-10 bg-white">
        <div className="tripistry-container flex flex-wrap items-center justify-between gap-4 rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-5">
          <div className="flex items-center gap-3">
            <Compass className="h-5 w-5 text-[#056CB9]" />
            <p className="text-[14px] text-[#666666]">
              After registering, use your{" "}
              <strong className="text-[#171717]">Host Dashboard</strong> to add
              villas, water sports, or yacht charters for Super Admin review.
            </p>
          </div>
          <Link
            href="/host-dashboard"
            className={buttonStyles({ variant: "outline", size: "sm" })}
          >
            Host Dashboard
          </Link>
        </div>
      </section>
    </div>
  );
}
