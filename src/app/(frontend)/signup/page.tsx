"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CityAutocompleteInput } from "@/components/ui/CityAutocompleteInput";
import { Input } from "@/components/ui/Input";
import { PhoneWithCountryCodeInput } from "@/components/ui/PhoneWithCountryCodeInput";

export default function CustomerSignUpPage() {
  const router = useRouter();
  const { refreshSession } = useTripistry();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Panaji, Goa");
  const [password, setPassword] = useState("");
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "");
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (digits.length < 10) {
      setError("Please enter a valid 10+ digit mobile number.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (!acceptedPolicies) {
      setError("Please accept the Terms & Conditions and Privacy Policy.");
      return;
    }
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          city: city.trim() || "Goa",
          password,
          acceptedPolicies: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to create customer account.");
        return;
      }
      await refreshSession();
      router.push("/account");
    } catch {
      setError("Network error while creating account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="py-12 md:py-16 bg-[#FAF9F5]">
      <div className="tripistry-container max-w-lg space-y-6">
        {/* Top Role Switcher */}
        <div className="grid grid-cols-2 gap-2.5 rounded-[14px] border border-[#E8E7E2] bg-white p-1.5 shadow-xs">
          <div className="rounded-[10px] bg-[#056CB9] px-3 py-2.5 text-center text-white">
            <p className="text-[13px] font-bold">Sign Up as a Customer</p>
            <p className="text-[11px] text-white/85">For new customers</p>
          </div>
          <Link
            href="/login"
            className="rounded-[10px] px-3 py-2.5 text-center text-[#171717] transition-colors hover:bg-[#EAF4FB]/60"
          >
            <p className="text-[13px] font-bold">Login as a Customer</p>
            <p className="text-[11px] text-[#666666]">Already have an account</p>
          </Link>
        </div>

        <div className="rounded-[18px] border border-[#E8E7E2] bg-white p-7 sm:p-8 shadow-[0_10px_28px_rgba(0,0,0,0.05)] space-y-6">
          <div className="text-center space-y-2">
            <Image
              src="/images/logo.png"
              alt="Tripistry Private Limited"
              width={160}
              height={50}
              className="mx-auto h-10 w-auto object-contain"
            />
            <div className="pt-1">
              <Badge tone="blue">New Customer Registration</Badge>
            </div>
            <h1 className="text-[26px] font-bold text-[#171717]">
              Sign Up as a Customer
            </h1>
            <p className="text-[14px] text-[#666666]">
              For new customers who want to create an account to save Goa villas,
              book experiences, and manage trips.
            </p>
          </div>

          {error && (
            <div className="rounded-[8px] border border-[#D64545]/30 bg-[#D64545]/10 px-3.5 py-2.5 text-[13px] font-medium text-[#D64545]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Riya Naik"
              required
            />
            <Input
              label="Email Address *"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <PhoneWithCountryCodeInput
                label="Mobile Number *"
                value={phone}
                onChange={setPhone}
                placeholder="98220 11223"
                required
              />
              <CityAutocompleteInput
                label="City *"
                value={city}
                onChange={setCity}
                placeholder="Search city..."
                required
              />
            </div>
            <Input
              label="Create Password *"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              required
            />

            <label className="flex items-start gap-2.5 rounded-[10px] border border-[#E8E7E2] bg-[#FAF9F5] p-3 text-[12px] text-[#444444] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedPolicies}
                onChange={(e) => setAcceptedPolicies(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#E8E7E2] text-[#056CB9]"
              />
              <span>
                I agree to Tripistry&apos;s{" "}
                <Link href="/terms" className="font-semibold text-[#056CB9] hover:underline">
                  Terms &amp; Conditions
                </Link>{" "}
                and{" "}
                <Link
                  href="/privacy-policy"
                  className="font-semibold text-[#056CB9] hover:underline"
                >
                  Privacy Policy
                </Link>
                .
              </span>
            </label>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={loading}
            >
              <UserPlus className="h-4 w-4" />
              {loading ? "Creating Account..." : "Sign Up as a Customer"}
            </Button>
          </form>

          <div className="space-y-3 border-t border-[#E8E7E2] pt-4 text-center text-[13px] text-[#666666]">
            <p>
              Already have an account?{" "}
              <Link
                href="/login"
                className="font-semibold text-[#056CB9] hover:underline"
              >
                Log in.
              </Link>
            </p>
            <p className="text-[12px]">
              Want to list your villa, yacht, or Goa experience?{" "}
              <Link
                href="/become-a-host"
                className="font-semibold text-[#056CB9] hover:underline"
              >
                Become a Host
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
