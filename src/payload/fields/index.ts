import type { Field } from "payload";
import { isEditorOrAboveField } from "../access";

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function slugField(sourceField = "title"): Field {
  return {
    name: "slug",
    type: "text",
    required: true,
    unique: true,
    index: true,
    admin: {
      position: "sidebar",
      description: "URL-safe unique identifier. Keep stable after publishing.",
    },
    hooks: {
      beforeValidate: [
        ({ value, siblingData, operation }) => {
          if (typeof value === "string" && value.trim().length > 0) {
            return slugify(value);
          }
          if (operation === "create" || !value) {
            const raw = siblingData?.[sourceField];
            if (typeof raw === "string" && raw.trim().length > 0) {
              return slugify(raw);
            }
          }
          return value;
        },
      ],
    },
  };
}

export const externalRefIdField: Field = {
  name: "externalRefId",
  type: "text",
  unique: true,
  index: true,
  access: {
    read: isEditorOrAboveField,
    update: isEditorOrAboveField,
  },
  admin: {
    position: "sidebar",
    description:
      "Optional stable key linking this CMS entry to future application services (no cross-DB FK).",
  },
};

export const seoFields: Field = {
  name: "seo",
  type: "group",
  label: "SEO & Social Sharing",
  fields: [
    {
      name: "metaTitle",
      type: "text",
      maxLength: 70,
      admin: {
        description: "Recommended max 60 characters.",
      },
    },
    {
      name: "metaDescription",
      type: "textarea",
      maxLength: 180,
      admin: {
        description: "Recommended max 160 characters.",
      },
    },
    {
      name: "ogImage",
      type: "upload",
      relationTo: "media",
    },
    {
      name: "canonicalUrl",
      type: "text",
    },
    {
      name: "noIndex",
      type: "checkbox",
      defaultValue: false,
    },
  ],
};

export function createGeoLocationField(required = true): Field {
  return {
    name: "geo",
    type: "group",
    label: "Map Coordinates (Click / Search / Add)",
    admin: {
      components: {
        Field: "@/payload/components/MapLocationField#MapLocationField",
      },
    },
    fields: [
      {
        type: "row",
        fields: [
          {
            name: "lat",
            type: "number",
            required,
            min: -90,
            max: 90,
            admin: {
              width: "50%",
              step: 0.0001,
            },
          },
          {
            name: "lng",
            type: "number",
            required,
            min: -180,
            max: 180,
            admin: {
              width: "50%",
              step: 0.0001,
            },
          },
        ],
      },
    ],
  };
}

export const geoLocationField: Field = createGeoLocationField(true);

export interface SectionHeaderDefaults {
  name: string;
  label: string;
  eyebrow?: string;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
  withAction?: boolean;
}

export function sectionHeaderFields(cfg: SectionHeaderDefaults): Field {
  const baseFields: Field[] = [
    {
      name: "enabled",
      type: "checkbox",
      label: "Show this section on the homepage",
      defaultValue: true,
    },
    {
      type: "row",
      fields: [
        {
          name: "eyebrow",
          type: "text",
          label: "Section Eyebrow / Tag",
          defaultValue: cfg.eyebrow || "",
          admin: { width: "40%" },
        },
        {
          name: "title",
          type: "text",
          label: "Section Name / Heading (Editable)",
          required: true,
          defaultValue: cfg.title,
          admin: {
            width: "60%",
            description: "Displayed as the main heading for this website section.",
          },
        },
      ],
    },
    {
      name: "description",
      type: "textarea",
      label: "Section Subtitle / Description",
      defaultValue: cfg.description,
    },
  ];

  if (cfg.withAction !== false) {
    baseFields.push({
      type: "row",
      fields: [
        {
          name: "actionLabel",
          type: "text",
          label: "Section Link / Button Label",
          defaultValue: cfg.actionLabel || "",
          admin: { width: "50%" },
        },
        {
          name: "actionHref",
          type: "text",
          label: "Section Link / Button URL",
          defaultValue: cfg.actionHref || "",
          validate: (val: unknown) =>
            !val || isSafeHref(typeof val === "string" ? val : null),
          admin: { width: "50%" },
        },
      ],
    });
  }

  return {
    name: cfg.name,
    type: "group",
    label: cfg.label,
    fields: baseFields,
  };
}

export const editorialMetricsGroup: Field = {
  name: "editorialMetrics",
  type: "group",
  label: "Editorial / Fallback Display Metrics",
  admin: {
    position: "sidebar",
    description:
      "Display fallback only. Live verified ratings belong in the future application DB.",
  },
  fields: [
    {
      name: "ratingDisplay",
      type: "number",
      min: 0,
      max: 5,
      defaultValue: 4.8,
      admin: {
        step: 0.01,
      },
    },
    {
      name: "reviewCountDisplay",
      type: "number",
      min: 0,
      defaultValue: 0,
    },
  ],
};

export const galleryField: Field = {
  name: "gallery",
  type: "array",
  label: "Image Gallery",
  fields: [
    {
      name: "image",
      type: "upload",
      relationTo: "media",
      required: true,
    },
    {
      name: "caption",
      type: "text",
    },
  ],
};

export const stringListField = (
  name: string,
  label: string,
  itemLabel = "Value"
): Field => ({
  name,
  type: "array",
  label,
  fields: [
    {
      name: "value",
      type: "text",
      label: itemLabel,
      required: true,
    },
  ],
});

export function isSafeHref(val: string | null | undefined): string | true {
  if (!val) return "Link URL is required";
  if (val.startsWith("/")) return true;
  try {
    const parsed = new URL(val);
    if (
      parsed.hostname === "tripistry.in" ||
      parsed.hostname.endsWith(".tripistry.in")
    ) {
      return "External links to tripistry.in are disabled. Use an internal route starting with '/'.";
    }
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return true;
    }
    return "Only http:, https:, or relative '/' URLs are allowed.";
  } catch {
    return "Enter a valid relative path (starting with '/') or http(s) URL.";
  }
}
