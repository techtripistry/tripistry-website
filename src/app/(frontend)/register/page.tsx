"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTripistry } from "@/context/TripistryProvider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function RegisterPage() {
  const router = useRouter();
  const { signInDemo } = useTripistry();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const digits = phone.replace(/\D/g, "");
    if (!email.trim() || digits.length < 10) {
      setError("Both a valid email address and mobile number are required.");
      return;
    }
    if (!acceptedPolicies) {
      setError(
        "Please accept the Terms & Conditions and Privacy Policy to continue."
      );
      return;
    }
    signInDemo({
      name: name.trim() || "Goa Traveler",
      email: email.trim(),
      phone: phone.trim(),
      city: city.trim() || "India",
    });
    router.push("/account");
  }

  return (
    <section className="py-14 md:py-20 bg-[#FAF9F5]">
      <div className="tripistry-container max-w-md">
        <div className="rounded-[18px] border border-[#E8E7E2] bg-white p-7 sm:p-8 shadow-[0_10px_28px_rgba(0,0,0,0.05)] space-y-6">
          <div className="text-center space-y-2">
            <Image
              src="/images/logo.png"
              alt="Tripistry Private Limited"
              width={160}
              height={50}
              className="mx-auto h-10 w-auto object-contain"
            />
            <h1 className="pt-2 text-[26px] font-bold text-[#171717]">
              Create Your Tripistry Account
            </h1>
            <p className="text-[14px] text-[#666666]">
              Save luxury Goa villas, yachts, and itineraries locally in your
              browser.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Meera Kulkarni"
              required
            />
            <Input
              label="Email Address *"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="meera@example.com"
              required
            />
            <Input
              label="Mobile Number *"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98220 55441"
              required
            />
            <Input
              label="City"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />

            <label className="flex items-start gap-2.5 text-[12px] text-[#666666] cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedPolicies}
                onChange={(e) => setAcceptedPolicies(e.target.checked)}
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
                .
              </span>
            </label>

            {error && (
              <p role="alert" className="text-[12px] font-medium text-[#D64545]">
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" size="lg" fullWidth>
              Create Account (Demo)
            </Button>
          </form>

          <p className="text-center text-[13px] text-[#666666]">
            Already have a session?{" "}
            <Link
              href="/login"
              className="font-semibold text-[#056CB9] hover:underline"
            >
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
