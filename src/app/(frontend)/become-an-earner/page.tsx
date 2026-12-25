"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Link2, Share2, Wallet } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { Button, buttonStyles } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Input";

export default function BecomeAnEarnerPage() {
  const { refreshSession } = useTripistry();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Goa");
  const [bio, setBio] = useState("");
  const [instagram, setInstagram] = useState("");
  const [youtube, setYoutube] = useState("");
  const [website, setWebsite] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<{
    fullName: string;
    referralCode: string;
    status: string;
  } | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!acceptedPolicies) {
      setError("Please accept the Privacy Policy and Terms & Conditions.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/earner/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          city: city.trim(),
          bio: bio.trim(),
          socialLinks: {
            instagram: instagram.trim() || undefined,
            youtube: youtube.trim() || undefined,
            website: website.trim() || undefined,
          },
          password,
          confirmPassword,
          acceptedPolicies: true,
        }),
      });
      const json = (await res.json()) as {
        error?: string;
        profile?: { fullName: string; referralCode: string; status: string };
      };
      if (!res.ok || !json.profile) {
        setError(json.error || "Unable to complete registration.");
        return;
      }
      await refreshSession();
      setCreated(json.profile);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (created) {
    return (
      <div className="bg-[#FAF9F5] py-16 px-4">
        <div className="mx-auto max-w-xl rounded-2xl border border-[#E8E7E2] bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF4FB] text-[#056CB9]">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#171717]">
            Application Received, {created.fullName}!
          </h1>
          <p className="mt-2 text-sm text-[#666666]">
            Your unique Earner Affiliate Code has been created:
          </p>
          <div className="mx-auto mt-4 inline-flex items-center rounded-xl border border-[#056CB9]/30 bg-[#EAF4FB] px-5 py-3 text-xl font-bold tracking-widest text-[#056CB9]">
            {created.referralCode}
          </div>
          <p className="mt-4 text-sm text-[#555555]">
            {created.status === "approved"
              ? "Your Earner account is approved and ready to generate affiliate links."
              : "Your application is currently Pending Admin Review. We will email you as soon as your account is approved so you can start generating affiliate links and earning commissions."}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Link href="/earner-dashboard" className={buttonStyles({ variant: "primary", size: "md" })}>
              Open Earner Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/" className={buttonStyles({ variant: "outline", size: "md" })}>
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF9F5] py-10 sm:py-14 px-4">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 text-center">
          <span className="inline-block rounded-full bg-[#EAF4FB] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#056CB9]">
            Tripistry Affiliate Program
          </span>
          <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-[#171717]">
            Become a Tripistry Earner
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm sm:text-base text-[#666666]">
            Share Goa villas, tours, experiences, rentals, and store products using your unique tracked affiliate links and earn commissions on every confirmed booking.
          </p>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-3">
          {[
            { icon: Link2, title: "Unique ERN-XXXXX Code", desc: "Auto-generated at signup with per-property short links (/r/code)." },
            { icon: Share2, title: "30-Day Referral Tracking", desc: "Per-property referral tracking preserved across login and checkout." },
            { icon: Wallet, title: "Manual Bank / UPI Payouts", desc: "Transparent ledger with completion validation and payout receipts." },
          ].map((item) => (
            <div key={item.title} className="rounded-xl border border-[#E8E7E2] bg-white p-4">
              <item.icon className="h-5 w-5 text-[#056CB9]" />
              <h2 className="mt-2 text-sm font-semibold text-[#171717]">{item.title}</h2>
              <p className="mt-1 text-xs text-[#666666] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E8E7E2] bg-white p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E7E2] pb-4">
            <div>
              <h2 className="text-lg font-bold text-[#171717]">Earner Registration</h2>
              <p className="text-xs text-[#666666]">
                Note: Each role requires its own email address (no dual-role accounts).
              </p>
            </div>
            <Link href="/earner-login" className="text-sm font-semibold text-[#056CB9] hover:underline">
              Already an Earner? Sign In
            </Link>
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Full Name *"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g. Rohan Kulkarni"
            />
            <Input
              label="Email Address *"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
            <Input
              label="Mobile Number *"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98765 43210"
            />
            <Input
              label="City *"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Goa / Mumbai / Bengaluru"
            />
          </div>

          <Textarea
            label="How do you plan to promote Tripistry?"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share a quick note about your audience, travel blog, Instagram page, or WhatsApp community."
            rows={3}
          />

          <div className="grid gap-4 sm:grid-cols-3">
            <Input
              label="Instagram Handle / URL"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="@yourhandle"
            />
            <Input
              label="YouTube Channel"
              value={youtube}
              onChange={(e) => setYoutube(e.target.value)}
              placeholder="youtube.com/@..."
            />
            <Input
              label="Website / Blog"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://..."
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Password *"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />
            <Input
              label="Confirm Password *"
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#555555] cursor-pointer">
            <input
              type="checkbox"
              checked={acceptedPolicies}
              onChange={(e) => setAcceptedPolicies(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[#CCCCCC] text-[#056CB9]"
            />
            <span>
              I agree to Tripistry&apos;s{" "}
              <Link href="/terms" className="font-semibold text-[#056CB9] hover:underline">
                Terms &amp; Conditions
              </Link>{" "}
              and{" "}
              <Link href="/privacy-policy" className="font-semibold text-[#056CB9] hover:underline">
                Privacy Policy
              </Link>
              , and understand that affiliate accounts require Admin approval before generating active links.
            </span>
          </label>

          <Button type="submit" variant="primary" size="lg" fullWidth disabled={loading}>
            {loading ? "Submitting Application..." : "Apply as an Earner"}
          </Button>
        </form>
      </div>
    </div>
  );
}
