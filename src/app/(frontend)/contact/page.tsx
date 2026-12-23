import type { Metadata } from "next";
import { getSiteSettings } from "@/lib/cms";
import { ContactClient } from "@/components/pages/ContactClient";

export const metadata: Metadata = {
  title: "Contact Tripistry Goa",
  description:
    "Reach our Anjuna concierge for villa bookings, private yacht charters, Mopa transfers, and host onboarding.",
};

export default async function ContactPage() {
  const settings = await getSiteSettings();
  return (
    <ContactClient
      info={{
        address: settings.address,
        phone: settings.phone,
        email: settings.email,
        supportEmail: settings.supportEmail,
        hours: settings.hours,
      }}
    />
  );
}
