"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Compass,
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
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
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
  const { submitHostApplication, hostApplications, hydrated, showToast } =
    useTripistry();

  // Step 1: Email OTP Verification State
  const [email, setEmail] = useState("");
  const [otpInput, setOtpInput] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(
    null
  );
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [resettingOtp, setResettingOtp] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  // Step 2: Host Registration State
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
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/host-otp/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            verified?: boolean;
            pending?: boolean;
            email?: string;
            expiresAt?: number;
            resendAvailableAt?: number;
          } | null
        ) => {
          if (!active || !data) return;
          if (data.verified && data.email) {
            setEmail(data.email);
            setVerifiedEmail(data.email);
            setEmailVerified(true);
            setOtpSent(false);
          } else if (data.pending && data.email) {
            setEmail(data.email);
            setOtpSent(true);
            setExpiresAt(data.expiresAt ?? null);
            setResendAvailableAt(data.resendAvailableAt ?? null);
            setNowTs(Date.now());
          }
        }
      )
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

  const expiryRemainingSec = expiresAt
    ? Math.max(0, Math.ceil((expiresAt - nowTs) / 1000))
    : 0;
  const otpExpired = Boolean(otpSent && expiresAt && expiryRemainingSec <= 0);
  const resendCooldownSec = resendAvailableAt
    ? Math.max(0, Math.ceil((resendAvailableAt - nowTs) / 1000))
    : 0;

  async function handleSendOtp(isResend = false) {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setOtpError("Please enter your email address first.");
      return;
    }

    setSendingOtp(true);
    setOtpError(null);
    setOtpMessage(null);

    try {
      const res = await fetch("/api/host-otp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        email?: string;
        expiresAt?: number;
        resendAvailableAt?: number;
        error?: string;
      };

      if (!res.ok) {
        if (data.resendAvailableAt) {
          setResendAvailableAt(data.resendAvailableAt);
          setNowTs(Date.now());
        }
        setOtpError(data.error || "Unable to send OTP. Please try again.");
        return;
      }

      setEmail(data.email || trimmedEmail);
      setOtpSent(true);
      setOtpInput("");
      setEmailVerified(false);
      setVerifiedEmail("");
      setExpiresAt(data.expiresAt ?? Date.now() + 5 * 60 * 1000);
      setResendAvailableAt(data.resendAvailableAt ?? Date.now() + 30 * 1000);
      setNowTs(Date.now());
      const msg = isResend
        ? `A new 6-digit OTP has been sent to ${data.email || trimmedEmail}.`
        : `A 6-digit verification OTP has been sent to ${data.email || trimmedEmail}.`;
      setOtpMessage(msg);
      showToast(isResend ? "OTP resent to your email" : "OTP sent to your email", "success");
    } catch {
      setOtpError("Network error while sending OTP. Please try again.");
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleVerifyOtp() {
    const cleanOtp = otpInput.replace(/\D/g, "").slice(0, 6);
    if (otpExpired) {
      setOtpError("This OTP has expired. Click Resend OTP or Reset to continue.");
      return;
    }
    if (cleanOtp.length !== 6) {
      setOtpError("Please enter the 6-digit verification code from your email.");
      return;
    }

    setVerifyingOtp(true);
    setOtpError(null);
    setOtpMessage(null);

    try {
      const res = await fetch("/api/host-otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), otp: cleanOtp }),
      });
      const data = (await res.json()) as {
        verified?: boolean;
        email?: string;
        error?: string;
      };

      if (!res.ok || !data.verified) {
        setOtpError(data.error || "Verification failed. Please check the OTP.");
        return;
      }

      const confirmedEmail = data.email || email.trim();
      setEmail(confirmedEmail);
      setVerifiedEmail(confirmedEmail);
      setEmailVerified(true);
      setOtpSent(false);
      setOtpInput("");
      setExpiresAt(null);
      setResendAvailableAt(null);
      setOtpMessage(
        `Email (${confirmedEmail}) verified successfully! You can now complete your host registration.`
      );
      showToast("Email verified successfully", "success");
    } catch {
      setOtpError("Network error while verifying OTP. Please try again.");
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
      setEmailVerified(false);
      setVerifiedEmail("");
      setExpiresAt(null);
      setResendAvailableAt(null);
      setResettingOtp(false);
      setOtpMessage("Verification reset. Enter an email address to receive a new OTP.");
    }
  }

  async function handleProfileImageChange(e: ChangeEvent<HTMLInputElement>) {
    setProfileImageError("");
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setProfileImageError("Please upload a JPG, PNG, or WebP image.");
      e.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setProfileImageError("Profile picture must be under 2 MB.");
      e.target.value = "";
      return;
    }

    try {
      const dataUrl = await compressProfileImage(file);
      setProfileImage(dataUrl);
    } catch (err) {
      setProfileImageError(
        err instanceof Error ? err.message : "Could not load selected image."
      );
    }
  }

  function toggleCategory(cat: string) {
    setCategoryError("");
    setOfferingCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!emailVerified || !verifiedEmail.trim()) {
      setOtpError("Email address is compulsory and must be OTP-verified.");
      return;
    }
    if (!isValidMobileNumber(phone)) {
      setFormError(
        "A valid 10–15 digit mobile number is compulsory for host registration."
      );
      return;
    }
    if (offeringCategories.length === 0) {
      setCategoryError("Please select at least one offering category.");
      return;
    }
    if (!acceptedPolicies) {
      setFormError(
        "Please accept the Terms & Conditions and Privacy Policy to complete registration."
      );
      return;
    }
    if (!fullName.trim() || !listingTitle.trim()) {
      setFormError("Please complete all compulsory registration fields.");
      return;
    }

    const created = submitHostApplication({
      fullName: fullName.trim(),
      email: verifiedEmail.trim(),
      phone: phone.trim(),
      profileImage: profileImage || undefined,
      acceptedPolicies: true,
      offeringCategories,
      location,
      lat: coords.lat,
      lng: coords.lng,
      listingTitle: listingTitle.trim(),
      description: description.trim(),
    });
    setSubmittedId(created.id);
    setListingTitle("");
    setDescription("");
    showToast("Host application submitted!", "success");
  }

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <Badge tone="blue">Tripistry Earners Club</Badge>
            <h1 className="text-[32px] sm:text-[40px] font-bold leading-tight tracking-tight text-[#171717]">
              Partner With Tripistry Across Goa
            </h1>
            <p className="text-[15px] leading-relaxed text-[#666666]">
              List your luxury pool villa, heritage home, boat or yacht charter,
              water sports setup, culinary table, or self-drive fleet—and reach
              verified travelers planning Goa trips end-to-end.
            </p>

            <div className="space-y-4 pt-2">
              {[
                {
                  icon: TrendingUp,
                  title: "Higher Multi-Vertical Visibility",
                  body: "Guests booking villas on Tripistry bundle airport cabs, yachts, and water sports in the same cart.",
                },
                {
                  icon: ShieldCheck,
                  title: "Verified Host Onboarding",
                  body: "Quick email OTP verification plus dedicated local onboarding from our Roque's Corner, Anjuna office.",
                },
                {
                  icon: Compass,
                  title: "Curated Brand Positioning",
                  body: "Stand out alongside Goa's top villas and experiences without cluttered discount races.",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3.5 rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-4"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EAF4FB] text-[#056CB9]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-[16px] font-semibold text-[#171717]">
                        {item.title}
                      </h2>
                      <p className="mt-1 text-[13px] leading-relaxed text-[#666666]">
                        {item.body}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <form
              onSubmit={handleSubmit}
              className="rounded-[18px] border border-[#E8E7E2] bg-white p-6 sm:p-8 shadow-[0_8px_24px_rgba(0,0,0,0.05)] space-y-6"
            >
              <div className="flex items-center justify-between border-b border-[#E8E7E2] pb-4">
                <div>
                  <h2 className="text-[22px] font-semibold text-[#171717]">
                    Host Registration Application
                  </h2>
                  <p className="text-[13px] text-[#666666]">
                    Step 1: Verify your email via OTP · Step 2: Complete your Goa listing details.
                  </p>
                </div>
                <Sparkles className="h-5 w-5 text-[#056CB9] shrink-0" />
              </div>

              {/* Step 1: Email OTP Verification Box */}
              <div
                className={cn(
                  "rounded-[14px] border p-4 sm:p-5 space-y-4 transition-colors",
                  emailVerified
                    ? "border-[#23865A]/35 bg-[#23865A]/8"
                    : "border-[#056CB9]/20 bg-[#FAF9F5]"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold text-white",
                        emailVerified ? "bg-[#23865A]" : "bg-[#056CB9]"
                      )}
                    >
                      {emailVerified ? <Check className="h-4 w-4" /> : "1"}
                    </span>
                    <span className="text-[15px] font-semibold text-[#171717]">
                      Email Verification *
                    </span>
                  </div>

                  {emailVerified ? (
                    <Badge tone="success">Email Verified</Badge>
                  ) : otpSent ? (
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-semibold",
                        otpExpired
                          ? "bg-[#D64545]/10 text-[#D64545]"
                          : "bg-[#EAF4FB] text-[#056CB9]"
                      )}
                    >
                      <Clock className="h-3.5 w-3.5" />
                      {otpExpired
                        ? "OTP Expired"
                        : `Expires in ${formatTimer(expiryRemainingSec)}`}
                    </span>
                  ) : null}
                </div>

                {emailVerified ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[10px] border border-[#23865A]/25 bg-white p-3.5">
                    <div className="flex items-center gap-2.5 text-[14px] text-[#171717]">
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#23865A]" />
                      <span>
                        Verified email:{" "}
                        <strong className="font-semibold">{verifiedEmail}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleResetOtp()}
                      disabled={resettingOtp}
                      className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#056CB9] hover:text-[#034F88] cursor-pointer shrink-0"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset / Change Email
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3.5">
                    <div className="flex flex-col sm:flex-row gap-2.5 sm:items-end">
                      <div className="flex-1">
                        <Input
                          label="Host Email Address *"
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="host@goavilla.in"
                          disabled={otpSent || sendingOtp}
                          required
                        />
                      </div>
                      {!otpSent && (
                        <Button
                          type="button"
                          variant="primary"
                          size="md"
                          disabled={sendingOtp || !email.trim()}
                          onClick={() => void handleSendOtp(false)}
                          className="sm:h-[42px] shrink-0"
                        >
                          <Mail className="h-4 w-4" />
                          {sendingOtp ? "Sending OTP..." : "Send OTP"}
                        </Button>
                      )}
                    </div>

                    {otpSent && (
                      <div className="space-y-3 pt-1">
                        <div className="flex flex-col sm:flex-row gap-2.5 sm:items-end">
                          <div className="flex-1">
                            <Input
                              label="Enter 6-Digit Email OTP"
                              type="text"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              maxLength={6}
                              value={otpInput}
                              onChange={(e) =>
                                setOtpInput(e.target.value.replace(/\D/g, "").slice(0, 6))
                              }
                              placeholder="123456"
                            />
                          </div>
                          <Button
                            type="button"
                            variant="primary"
                            size="md"
                            disabled={
                              verifyingOtp ||
                              otpExpired ||
                              otpInput.replace(/\D/g, "").length !== 6
                            }
                            onClick={() => void handleVerifyOtp()}
                            className="sm:h-[42px] shrink-0"
                          >
                            <ShieldCheck className="h-4 w-4" />
                            {verifyingOtp ? "Verifying..." : "Verify Email"}
                          </Button>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                          <div className="flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              disabled={sendingOtp || resendCooldownSec > 0}
                              onClick={() => void handleSendOtp(true)}
                              className="inline-flex items-center gap-1.5 font-semibold text-[#056CB9] hover:text-[#034F88] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            >
                              <RefreshCw
                                className={cn(
                                  "h-3.5 w-3.5",
                                  sendingOtp && "animate-spin"
                                )}
                              />
                              {resendCooldownSec > 0
                                ? `Resend OTP in ${resendCooldownSec}s`
                                : "Resend OTP"}
                            </button>

                            <span className="text-[#E8E7E2]">|</span>

                            <button
                              type="button"
                              disabled={resettingOtp}
                              onClick={() => void handleResetOtp()}
                              className="inline-flex items-center gap-1.5 font-semibold text-[#666666] hover:text-[#171717] cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              Reset
                            </button>
                          </div>

                          <span className="text-[#666666]">
                            OTP expires in 5 minutes
                          </span>
                        </div>
                      </div>
                    )}

                    <p className="text-[12px] text-[#666666]">
                      By verifying your email, you acknowledge our{" "}
                      <Link
                        href="/privacy-policy"
                        target="_blank"
                        className="font-semibold text-[#056CB9] hover:underline"
                      >
                        Privacy Policy
                      </Link>{" "}
                      and{" "}
                      <Link
                        href="/terms"
                        target="_blank"
                        className="font-semibold text-[#056CB9] hover:underline"
                      >
                        Terms &amp; Conditions
                      </Link>
                      .
                    </p>
                  </div>
                )}

                {otpMessage && !emailVerified && (
                  <p className="text-[13px] font-medium text-[#056CB9]">
                    {otpMessage}
                  </p>
                )}
                {otpMessage && emailVerified && (
                  <p className="text-[13px] font-medium text-[#23865A]">
                    {otpMessage}
                  </p>
                )}
                {otpError && (
                  <p
                    role="alert"
                    className="text-[13px] font-medium text-[#D64545]"
                  >
                    {otpError}
                  </p>
                )}
              </div>

              {submittedId && (
                <div className="flex items-start gap-3 rounded-[10px] border border-[#23865A]/30 bg-[#23865A]/10 p-4 text-[14px] text-[#171717]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#23865A]" />
                  <div>
                    <p className="font-semibold">
                      Host Application Submitted!
                    </p>
                    <p className="text-[13px] text-[#666666]">
                      Your verified listing pitch appears below.
                    </p>
                  </div>
                </div>
              )}

              {/* Step 2: Host Registration Fields */}
              <div
                className={cn(
                  "space-y-5 transition-opacity",
                  !emailVerified && "opacity-60"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#171717] text-[12px] font-bold text-white">
                      2
                    </span>
                    <span className="text-[15px] font-semibold text-[#171717]">
                      Host &amp; Property Details
                    </span>
                  </div>
                  {!emailVerified && (
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#666666]">
                      <Lock className="h-3.5 w-3.5 text-[#056CB9]" />
                      Verify email above to unlock
                    </span>
                  )}
                </div>

                <fieldset disabled={!emailVerified} className="space-y-5">
                  {/* Profile Picture Upload */}
                  <div className="rounded-[12px] border border-[#E8E7E2] bg-[#FAF9F5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border border-[#E8E7E2] bg-white flex items-center justify-center">
                        {profileImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={profileImage}
                            alt="Host profile preview"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <User className="h-7 w-7 text-[#929292]" />
                        )}
                      </div>
                      <div>
                        <p className="text-[14px] font-semibold text-[#171717]">
                          Host Profile Picture
                        </p>
                        <p className="text-[12px] text-[#666666]">
                          Optional headshot or property logo (JPG, PNG, WebP · max 2 MB)
                        </p>
                        {profileImageError && (
                          <p className="mt-1 text-[12px] font-medium text-[#D64545]">
                            {profileImageError}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <label className="inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-[#056CB9] bg-white px-3.5 text-[12px] font-semibold text-[#056CB9] hover:bg-[#EAF4FB] cursor-pointer">
                        <Camera className="h-3.5 w-3.5" />
                        <span>{profileImage ? "Change Photo" : "Upload Photo"}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => void handleProfileImageChange(e)}
                          disabled={!emailVerified}
                          className="sr-only"
                        />
                      </label>
                      {profileImage && (
                        <button
                          type="button"
                          onClick={() => setProfileImage("")}
                          aria-label="Remove profile picture"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] border border-[#E8E7E2] bg-white text-[#666666] hover:border-[#D64545] hover:text-[#D64545] cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                      label="Full Name *"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Rohan Deshmukh"
                      required
                    />
                    <Input
                      label="Mobile / WhatsApp Number *"
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setFormError(null);
                        setPhone(e.target.value);
                      }}
                      placeholder="+91 98220 12345"
                      required
                    />
                  </div>

                  <Select
                    label="Goa Location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  >
                    <option>Anjuna / Vagator, North Goa</option>
                    <option>Assagao / Siolim, North Goa</option>
                    <option>Candolim / Calangute, North Goa</option>
                    <option>Panjim / Old Goa / Divar</option>
                    <option>Palolem / Agonda, South Goa</option>
                    <option>Mollem / Bicholim / Hinterland</option>
                  </Select>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="block text-[13px] font-medium text-[#171717]">
                        Offering Categories (select one or more)
                      </span>
                      <span className="text-[12px] font-medium text-[#056CB9]">
                        {offeringCategories.length} selected
                      </span>
                    </div>
                    <div
                      role="group"
                      aria-label="Offering categories"
                      className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                    >
                      {OFFERING_CATEGORIES.map((cat) => {
                        const selected = offeringCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleCategory(cat)}
                            className={cn(
                              "flex items-center justify-between gap-2 rounded-[10px] border px-3.5 py-2.5 text-left text-[13px] font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer disabled:cursor-not-allowed",
                              selected
                                ? "border-[#056CB9] bg-[#EAF4FB] text-[#056CB9]"
                                : "border-[#E8E7E2] bg-white text-[#666666] hover:border-[#056CB9]/40 hover:text-[#171717]"
                            )}
                          >
                            <span className="leading-snug">{cat}</span>
                            <span
                              className={cn(
                                "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-[5px] border transition-colors",
                                selected
                                  ? "border-[#056CB9] bg-[#056CB9] text-white"
                                  : "border-[#E8E7E2] bg-white"
                              )}
                            >
                              {selected && (
                                <Check className="h-3 w-3" strokeWidth={2.5} />
                              )}
                            </span>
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

                  <Input
                    label="Property / Experience Title *"
                    value={listingTitle}
                    onChange={(e) => setListingTitle(e.target.value)}
                    placeholder="Casa Palms 4BHK Pool Villa & Yacht Charters"
                    required
                  />

                  <div className="space-y-1.5">
                    <span className="block text-[13px] font-medium text-[#171717]">
                      Pin Property / Service Location
                    </span>
                    <GoaLocationPicker
                      lat={coords.lat}
                      lng={coords.lng}
                      onChange={setCoords}
                    />
                  </div>

                  <Textarea
                    label="Tell Travelers What Makes It Special"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Private heated pool, walking distance to Assagao cafes, verified permits..."
                  />

                  {/* Privacy Policy & Terms Consent */}
                  <label className="flex items-start gap-3 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] p-3.5 text-[13px] text-[#666666] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedPolicies}
                      onChange={(e) => {
                        setFormError(null);
                        setAcceptedPolicies(e.target.checked);
                      }}
                      required
                      className="mt-0.5 h-4 w-4 rounded border-[#E8E7E2] text-[#056CB9] accent-[#056CB9]"
                    />
                    <span className="leading-relaxed">
                      I agree to Tripistry&apos;s{" "}
                      <Link
                        href="/terms"
                        target="_blank"
                        className="font-semibold text-[#056CB9] hover:underline"
                      >
                        Terms &amp; Conditions
                      </Link>{" "}
                      and{" "}
                      <Link
                        href="/privacy-policy"
                        target="_blank"
                        className="font-semibold text-[#056CB9] hover:underline"
                      >
                        Privacy Policy
                      </Link>
                      , and confirm that my mobile number and email address are accurate.
                    </span>
                  </label>

                  {formError && (
                    <p
                      role="alert"
                      className="text-[13px] font-medium text-[#D64545]"
                    >
                      {formError}
                    </p>
                  )}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    fullWidth
                    disabled={!emailVerified}
                  >
                    Submit Host Application
                  </Button>
                </fieldset>
              </div>
            </form>

            {hydrated && hostApplications.length > 0 && (
              <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-5 space-y-3">
                <h3 className="text-[16px] font-semibold text-[#171717]">
                  Submitted Host Applications ({hostApplications.length})
                </h3>
                <div className="space-y-2.5">
                  {hostApplications.map((app) => {
                    const categories = Array.isArray(app.offeringCategories)
                      ? app.offeringCategories
                      : [];
                    return (
                      <div
                        key={app.id}
                        className="rounded-[10px] border border-[#E8E7E2] bg-white p-4 text-[13px] space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            {app.profileImage && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={app.profileImage}
                                alt={app.fullName}
                                className="h-9 w-9 rounded-full object-cover border border-[#E8E7E2]"
                              />
                            )}
                            <span className="font-semibold text-[#171717]">
                              {app.listingTitle}
                            </span>
                          </div>
                          <Badge tone="success">Email Verified</Badge>
                        </div>
                        {categories.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {categories.map((cat) => (
                              <Badge key={cat} tone="blue">
                                {cat}
                              </Badge>
                            ))}
                          </div>
                        )}
                        <p className="text-[#666666]">
                          {app.fullName} · {app.email} · {app.location} · {app.phone}
                          {typeof app.lat === "number" &&
                            typeof app.lng === "number" && (
                              <span className="ml-1.5 text-[#056CB9]">
                                ({app.lat.toFixed(4)}, {app.lng.toFixed(4)})
                              </span>
                            )}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
