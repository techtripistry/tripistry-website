"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, Clock, Mail, MapPin, Phone } from "lucide-react";
import { useTripistry } from "@/context/TripistryProvider";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";

export interface ContactInfoProps {
  address: string;
  phone: string;
  email: string;
  supportEmail: string;
  hours: string;
}

export function ContactClient({ info }: { info: ContactInfoProps }) {
  const { showToast } = useTripistry();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Goa Villa / Stay Concierge");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          topic,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send inquiry right now.");
        return;
      }
      setSent(true);
      showToast("Inquiry sent to our Goa concierge team!", "success");
      setMessage("");
    } catch {
      setError("Network error while sending inquiry.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="py-12 md:py-16">
      <div className="tripistry-container">
        <div className="max-w-2xl mb-10">
          <span className="text-[12px] font-semibold uppercase tracking-[0.12em] text-[#056CB9]">
            Goa Concierge &amp; Support
          </span>
          <h1 className="mt-1.5 text-[32px] sm:text-[40px] font-bold tracking-tight text-[#171717]">
            Contact Tripistry Goa
          </h1>
          <p className="mt-2.5 text-[15px] text-[#666666] leading-relaxed">
            Questions about group villa bookings, private yacht routes, Mopa
            transfers, or hosting with us? Reach our Anjuna team directly.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            {[
              {
                icon: MapPin,
                title: "Registered Goa Office",
                value: info.address,
              },
              {
                icon: Phone,
                title: "Helpline & WhatsApp",
                value: info.phone,
              },
              {
                icon: Mail,
                title: "Email Support",
                value: `${info.email} · ${info.supportEmail}`,
              },
              {
                icon: Clock,
                title: "Concierge Hours",
                value: info.hours,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 rounded-[14px] border border-[#E8E7E2] bg-[#FAF9F5] p-5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#EAF4FB] text-[#056CB9]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-[15px] font-semibold text-[#171717]">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-[14px] text-[#666666]">
                      {item.value}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 rounded-[18px] border border-[#E8E7E2] bg-white p-6 sm:p-8 shadow-[0_6px_20px_rgba(0,0,0,0.04)] space-y-5"
          >
            <h2 className="text-[22px] font-semibold text-[#171717]">
              Send Us a Message
            </h2>

            {error && (
              <div className="rounded-[8px] border border-[#D64545]/30 bg-[#D64545]/10 px-4 py-3 text-[13px] font-medium text-[#D64545]">
                {error}
              </div>
            )}

            {sent && (
              <div className="flex items-center gap-2.5 rounded-[10px] border border-[#23865A]/30 bg-[#23865A]/10 p-4 text-[14px] text-[#171717]">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#23865A]" />
                <span>
                  Thank you! Your inquiry has been sent to our Anjuna concierge
                  team and a confirmation has been emailed to you. For urgent
                  assistance, call {info.phone}.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Your Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Priya Sawant"
                required
              />
              <Input
                label="Email Address"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="priya@example.com"
                required
              />
            </div>

            <Select
              label="Topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            >
              <option>Goa Villa / Stay Concierge</option>
              <option>Private Yacht Charter &amp; Drone Shoot</option>
              <option>Water Sports, Tours &amp; Nightlife</option>
              <option>Bike, Car or Airport Transfer</option>
              <option>Earners Club / Host Onboarding</option>
            </Select>

            <Textarea
              label="Message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share your travel dates, group size, or Goa neighborhood preference..."
              required
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={submitting}
            >
              {submitting ? "Sending Inquiry..." : "Send Inquiry"}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
