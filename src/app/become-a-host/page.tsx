"use client";

import { useState, type FormEvent } from "react";
import { Check, CheckCircle2, Compass, ShieldCheck, Sparkles, TrendingUp } from "lucide-react";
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

export default function BecomeAHostPage() {
  const { submitHostApplication, hostApplications, hydrated } = useTripistry();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [offeringCategories, setOfferingCategories] = useState<string[]>([
    "Luxury Villa / Stay",
  ]);
  const [categoryError, setCategoryError] = useState("");
  const [location, setLocation] = useState("Anjuna / Vagator, North Goa");
  const [coords, setCoords] = useState({ lat: 15.5736, lng: 73.7407 });
  const [listingTitle, setListingTitle] = useState("");
  const [description, setDescription] = useState("");
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  function toggleCategory(cat: string) {
    setCategoryError("");
    setOfferingCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (offeringCategories.length === 0) {
      setCategoryError("Please select at least one offering category.");
      return;
    }
    if (!fullName.trim() || !email.trim() || !phone.trim() || !listingTitle.trim()) {
      return;
    }
    const created = submitHostApplication({
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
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
                  title: "Anjuna-Based Partner Support",
                  body: "Dedicated local onboarding from our Roque's Corner, Anjuna office with transparent payouts.",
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
              className="rounded-[18px] border border-[#E8E7E2] bg-white p-6 sm:p-8 shadow-[0_8px_24px_rgba(0,0,0,0.05)] space-y-5"
            >
              <div className="flex items-center justify-between border-b border-[#E8E7E2] pb-4">
                <div>
                  <h2 className="text-[22px] font-semibold text-[#171717]">
                    Host Registration Application
                  </h2>
                  <p className="text-[13px] text-[#666666]">
                    Static preview: saves locally in your browser so you can
                    verify the full host submission flow.
                  </p>
                </div>
                <Sparkles className="h-5 w-5 text-[#056CB9] shrink-0" />
              </div>

              {submittedId && (
                <div className="flex items-start gap-3 rounded-[10px] border border-[#23865A]/30 bg-[#23865A]/10 p-4 text-[14px] text-[#171717]">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#23865A]" />
                  <div>
                    <p className="font-semibold">
                      Application Recorded Locally!
                    </p>
                    <p className="text-[13px] text-[#666666]">
                      Your listing pitch appears below in your browser preview.
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Full Name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Rohan Deshmukh"
                  required
                />
                <Input
                  label="Email Address"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="host@goavilla.in"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="WhatsApp / Mobile Number"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98220 12345"
                  required
                />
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
              </div>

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
                          "flex items-center justify-between gap-2 rounded-[10px] border px-3.5 py-2.5 text-left text-[13px] font-medium transition-all duration-150 active:scale-[0.98] cursor-pointer",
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
                          {selected && <Check className="h-3 w-3" strokeWidth={2.5} />}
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
                label="Property / Experience Title"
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

              <Button type="submit" variant="primary" size="lg" fullWidth>
                Submit Host Application
              </Button>
            </form>

            {hydrated && hostApplications.length > 0 && (
              <div className="rounded-[15px] border border-[#E8E7E2] bg-[#FAF9F5] p-5 space-y-3">
                <h3 className="text-[16px] font-semibold text-[#171717]">
                  Submitted Host Previews ({hostApplications.length})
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
                          <span className="font-semibold text-[#171717]">
                            {app.listingTitle}
                          </span>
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
                          {app.fullName} · {app.location} · {app.phone}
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
