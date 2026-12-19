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

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    signInDemo({
      name: name.trim() || "Goa Traveler",
      email: email.trim() || "traveler@tripistry.in",
      phone: phone.trim() || "+91 98220 00000",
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
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Meera Kulkarni"
              required
            />
            <Input
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="meera@example.com"
              required
            />
            <Input
              label="Phone Number"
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
