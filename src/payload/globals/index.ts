import type { GlobalConfig } from "payload";
import { isEditorOrAbove, publicRead } from "../access";
import { isSafeHref, sectionHeaderFields } from "../fields";
import { createGlobalRevalidateHook } from "../hooks/revalidate";

export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  label: "Site Settings & Branding",
  admin: { group: "Website Sections & Globals" },
  access: { read: publicRead, update: isEditorOrAbove },
  hooks: {
    afterChange: [createGlobalRevalidateHook("global:site-settings", ["/"], "layout")],
  },
  fields: [
    { name: "company", type: "text", required: true, defaultValue: "Tripistry Private Limited" },
    { name: "tagline", type: "textarea" },
    { name: "logo", type: "upload", relationTo: "media" },
    { name: "address", type: "textarea" },
    { name: "phone", type: "text" },
    { name: "email", type: "email" },
    { name: "supportEmail", type: "email" },
    { name: "hours", type: "text" },
    { name: "defaultOgImage", type: "upload", relationTo: "media" },
    {
      name: "socialLinks",
      type: "array",
      label: "Footer Social Links",
      fields: [
        { name: "label", type: "text", required: true },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
      ],
    },
  ],
};

export const HeaderNavigation: GlobalConfig = {
  slug: "header-navigation",
  label: "Header Navigation Bar",
  admin: { group: "Website Sections & Globals" },
  access: { read: publicRead, update: isEditorOrAbove },
  hooks: {
    afterChange: [createGlobalRevalidateHook("global:header", ["/"], "layout")],
  },
  fields: [
    {
      name: "items",
      type: "array",
      fields: [
        { name: "label", type: "text", required: true },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
        {
          name: "children",
          type: "array",
          fields: [
            { name: "label", type: "text", required: true },
            {
              name: "href",
              type: "text",
              required: true,
              validate: (val: unknown) =>
                isSafeHref(typeof val === "string" ? val : null),
            },
            { name: "description", type: "text" },
          ],
        },
      ],
    },
  ],
};

export const FooterNavigation: GlobalConfig = {
  slug: "footer-navigation",
  label: "Footer Links & Column Names",
  admin: { group: "Website Sections & Globals" },
  access: { read: publicRead, update: isEditorOrAbove },
  hooks: {
    afterChange: [createGlobalRevalidateHook("global:footer", ["/"], "layout")],
  },
  fields: [
    {
      type: "row",
      fields: [
        {
          name: "exploreHeading",
          type: "text",
          label: "Column 1 Heading",
          defaultValue: "Explore Goa",
          admin: { width: "33%" },
        },
        {
          name: "blogHeading",
          type: "text",
          label: "Column 2 Heading",
          defaultValue: "Travel Journal",
          admin: { width: "33%" },
        },
        {
          name: "companyHeading",
          type: "text",
          label: "Column 3 Heading",
          defaultValue: "Company & Support",
          admin: { width: "34%" },
        },
      ],
    },
    {
      name: "explore",
      type: "array",
      fields: [
        { name: "label", type: "text", required: true },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
      ],
    },
    {
      name: "blog",
      type: "array",
      fields: [
        { name: "label", type: "text", required: true },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
      ],
    },
    {
      name: "company",
      type: "array",
      fields: [
        { name: "label", type: "text", required: true },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
      ],
    },
  ],
};

export const HomepageConfig: GlobalConfig = {
  slug: "homepage-config",
  label: "Homepage Sections & Layout",
  admin: {
    group: "Website Sections & Globals",
    description:
      "Manage and rename every homepage section top-to-bottom. Each tab corresponds directly to a section on the live homepage.",
  },
  access: { read: publicRead, update: isEditorOrAbove },
  hooks: {
    afterChange: [createGlobalRevalidateHook("global:homepage", ["/"])],
  },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "01 · Hero Banner",
          fields: [
            {
              name: "heroBadge",
              type: "text",
              label: "Hero Location Pill",
              defaultValue: "Anjuna · Vagator · Assagao · South Goa",
            },
            {
              name: "heroTitle",
              type: "text",
              label: "Hero Main Heading (H1)",
              defaultValue: "Curated Goa Stays, Yachts & Local Experiences",
            },
            {
              name: "heroSubtitle",
              type: "textarea",
              label: "Hero Subtitle",
              defaultValue:
                "Handpicked private-pool villas, Grand Island scuba adventures, cliffside sundowners, self-drive rides, and authentic Goan hospitality—all in one trusted marketplace.",
            },
            {
              name: "reelsButtonLabel",
              type: "text",
              label: "Reels Quick-Jump Button Label",
              defaultValue: "Watch Goa Reels",
            },
            { name: "heroImage", type: "upload", relationTo: "media" },
          ],
        },
        {
          label: "02 · Explore Goa Grid",
          fields: [
            sectionHeaderFields({
              name: "exploreSection",
              label: "Section 2: Explore Goa Experiences (18-Card Grid)",
              title: "Explore Goa Experiences",
              description:
                "Jump straight into Goa's most popular bookings—from river cruises, private yachts, and water sports to luxury villas, rentals, and guided tours.",
              actionLabel: "Browse All Experiences",
              actionHref: "/experiences",
            }),
          ],
        },
        {
          label: "03 · Goa Reels / Shorts",
          fields: [
            sectionHeaderFields({
              name: "reelsSection",
              label: "Section 3: Goa Reels / Shorts",
              eyebrow: "Tripistry Goa Shorts",
              title: "Watch Goa in Motion",
              description:
                "Swipe through vertical Goa reels—from Mandovi yacht sunsets and Assagao pool villas to Grand Island reefs and Dudhsagar trails.",
              actionLabel: "Open Shorts Feed",
              withAction: true,
            }),
          ],
        },
        {
          label: "04 · Experience Categories",
          fields: [
            sectionHeaderFields({
              name: "categoriesSection",
              label: "Section 4: Explore Goa Experience Categories",
              eyebrow: "Goa By Mood",
              title: "Explore Goa Experience Categories",
              description:
                "From private-pool heritage villas in Assagao to Grand Island reefs, cliffside sundowners, and Fontainhas heritage trails.",
              actionLabel: "All Experiences",
              actionHref: "/experiences",
            }),
            {
              name: "experienceCategories",
              type: "array",
              label: "Category Cards (6 Mood Cards)",
              fields: [
                { name: "title", type: "text", required: true },
                { name: "subtitle", type: "text" },
                {
                  name: "href",
                  type: "text",
                  required: true,
                  validate: (val: unknown) =>
                    isSafeHref(typeof val === "string" ? val : null),
                },
                { name: "countLabel", type: "text" },
                { name: "image", type: "upload", relationTo: "media" },
              ],
            },
          ],
        },
        {
          label: "05 · Curated Collections",
          fields: [
            sectionHeaderFields({
              name: "collectionsSection",
              label: "Section 5: Curated Collections",
              eyebrow: "Tripistry Ecosystem",
              title: "Curated Collections",
              description:
                "Every layer of your Goa trip under one roof—experiences, local artisanal goods, and verified coastal mobility.",
              withAction: false,
            }),
            {
              name: "curatedCollections",
              type: "array",
              label: "Collection Cards",
              fields: [
                { name: "title", type: "text", required: true },
                { name: "description", type: "textarea" },
                { name: "cta", type: "text" },
                {
                  name: "href",
                  type: "text",
                  required: true,
                  validate: (val: unknown) =>
                    isSafeHref(typeof val === "string" ? val : null),
                },
                { name: "tag", type: "text" },
                { name: "image", type: "upload", relationTo: "media" },
              ],
            },
          ],
        },
        {
          label: "06 · Featured Stays",
          fields: [
            sectionHeaderFields({
              name: "staysSection",
              label: "Section 6: Exclusive Luxury Villas & Stays",
              eyebrow: "Handpicked Inventory",
              title: "Exclusive Luxury Villas & Stays",
              description:
                "Verified private-pool villas, restored Indo-Portuguese manors, and beachfront South Goa retreats vetted by our Anjuna team.",
              actionLabel: "Browse All Stays",
              actionHref: "/stays",
            }),
          ],
        },
        {
          label: "07 · Featured Experiences",
          fields: [
            sectionHeaderFields({
              name: "experiencesSection",
              label: "Section 7: Curated Goa Experiences",
              eyebrow: "Local Adventures & Dining",
              title: "Curated Goa Experiences",
              description:
                "Book Grand Island scuba combos, Dudhsagar 4x4 safaris, cliffside sundowner tables, and Fontainhas heritage walks with transparent pricing.",
              actionLabel: "View All Experiences",
              actionHref: "/experiences",
            }),
          ],
        },
        {
          label: "08 · Multi-Day Packages",
          fields: [
            sectionHeaderFields({
              name: "packagesSection",
              label: "Section 8: Multi-Day Goa Tour Packages",
              title: "Multi-Day Goa Tour Packages",
              description:
                "Complete 3-day to 7-day curated Goa itineraries bundling handpicked stays, private transfers, and signature coastal experiences.",
              actionLabel: "View All Packages",
              actionHref: "/experiences/?category=Sightseeing+%26+Tours",
            }),
          ],
        },
        {
          label: "09 · How Tripistry Works",
          fields: [
            sectionHeaderFields({
              name: "howItWorksSection",
              label: "Section 9: How Tripistry Works",
              eyebrow: "Simple & Transparent",
              title: "How Tripistry Works",
              description:
                "Plan, bundle, and enjoy Goa without fragmented WhatsApp threads or last-minute surprises.",
              withAction: false,
            }),
            {
              name: "howItWorksSteps",
              type: "array",
              label: "Step Cards",
              maxRows: 6,
              fields: [
                { name: "step", type: "text", required: true },
                {
                  name: "iconName",
                  type: "select",
                  defaultValue: "Compass",
                  options: ["Compass", "KeyRound", "ShieldCheck"],
                },
                { name: "title", type: "text", required: true },
                { name: "body", type: "textarea", required: true },
              ],
            },
          ],
        },
        {
          label: "10 · Meet Our Goa Hosts",
          fields: [
            sectionHeaderFields({
              name: "hostsSection",
              label: "Section 10: Meet Our Goa Hosts",
              eyebrow: "Trusted Local Community",
              title: "Meet Our Goa Hosts",
              description:
                "Property curators, licensed yacht skippers, and Panjim heritage storytellers bringing authentic Goan warmth to every booking.",
              actionLabel: "Meet All Hosts",
              actionHref: "/hosts",
            }),
          ],
        },
        {
          label: "11 · Goa Journal / Blog",
          fields: [
            sectionHeaderFields({
              name: "blogSection",
              label: "Section 11: Local Stories, Itineraries & Guides",
              eyebrow: "Goa Journal",
              title: "Local Stories, Itineraries & Guides",
              description:
                "Practical neighborhood breakdowns, yacht route guides, and hidden-gem itineraries written by Goa locals.",
              actionLabel: "Read the Blog",
              actionHref: "/blog",
            }),
          ],
        },
        {
          label: "12 · Discovery CTA Banner",
          fields: [
            {
              name: "discoveryCta",
              type: "group",
              label: "Section 12: Yacht & Coastal Escape CTA Banner",
              fields: [
                {
                  name: "enabled",
                  type: "checkbox",
                  label: "Show this section on the homepage",
                  defaultValue: true,
                },
                {
                  name: "badge",
                  type: "text",
                  defaultValue: "Custom Goa Escapes",
                },
                {
                  name: "title",
                  type: "text",
                  required: true,
                  defaultValue:
                    "Ready for Private Yachts, Hidden Coves & Golden-Hour Goa?",
                },
                {
                  name: "description",
                  type: "textarea",
                  defaultValue:
                    "Whether you are planning a 4-day coastal itinerary, a sunset Mandovi yacht charter with drone coverage, or a self-drive expedition, browse our verified Goa fleet and experiences.",
                },
                {
                  type: "row",
                  fields: [
                    {
                      name: "primaryLabel",
                      type: "text",
                      defaultValue: "Explore Yachts & Rentals",
                      admin: { width: "50%" },
                    },
                    {
                      name: "primaryHref",
                      type: "text",
                      defaultValue: "/rentals",
                      validate: (val: unknown) =>
                        !val || isSafeHref(typeof val === "string" ? val : null),
                      admin: { width: "50%" },
                    },
                  ],
                },
                {
                  type: "row",
                  fields: [
                    {
                      name: "secondaryLabel",
                      type: "text",
                      defaultValue: "View 4-Day Goa Package",
                      admin: { width: "50%" },
                    },
                    {
                      name: "secondaryHref",
                      type: "text",
                      defaultValue: "/experiences/goa-explorer-4-days-3-nights",
                      validate: (val: unknown) =>
                        !val || isSafeHref(typeof val === "string" ? val : null),
                      admin: { width: "50%" },
                    },
                  ],
                },
                { name: "image", type: "upload", relationTo: "media" },
              ],
            },
          ],
        },
        {
          label: "13 · Earners Club Host CTA",
          fields: [
            sectionHeaderFields({
              name: "hostCta",
              label: "Section 13: Host Recruitment CTA",
              eyebrow: "Tripistry Earners Club",
              title: "Host Your Goa Villa, Experience, or Fleet on Tripistry",
              description:
                "Partner with our Anjuna concierge team to reach high-intent travelers seeking authentic Goan stays, water sports, culinary tables, and coastal rentals.",
              actionLabel: "Join Earners Club",
              actionHref: "/become-a-host",
            }),
          ],
        },
      ],
    },
  ],
};
