import type { CollectionConfig } from "payload";
import { isEditorOrAbove, isSuperAdmin, publishedOrAuthenticated } from "../access";
import {
  editorialMetricsGroup,
  externalRefIdField,
  galleryField,
  geoLocationField,
  seoFields,
  slugField,
  stringListField,
} from "../fields";
import { createRevalidateHooks } from "../hooks/revalidate";

const hooks = createRevalidateHooks({
  collectionTag: "experiences",
  entityTagPrefix: "experience",
  listPath: "/experiences",
  detailPathPrefix: "/experiences",
  extraTags: ["global:homepage"],
});

export const Experiences: CollectionConfig = {
  slug: "experiences",
  admin: {
    useAsTitle: "title",
    group: "Marketplace Content",
    defaultColumns: [
      "title",
      "category",
      "displayPricePerPerson",
      "featured",
      "_status",
    ],
  },
  access: {
    read: publishedOrAuthenticated,
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isSuperAdmin,
  },
  versions: {
    drafts: { autosave: { interval: 2000 } },
    maxPerDoc: 20,
  },
  indexes: [
    { fields: ["_status", "featured"] },
    { fields: ["_status", "category", "displayPricePerPerson"] },
  ],
  hooks,
  fields: [
    { name: "title", type: "text", required: true },
    slugField("title"),
    externalRefIdField,
    {
      type: "row",
      fields: [
        {
          name: "category",
          type: "select",
          required: true,
          index: true,
          options: [
            "Beaches & Water Sports",
            "Adventure & Treks",
            "Dining & Nightlife",
            "Sightseeing & Tours",
            "Culture & Hidden Gems",
          ],
          admin: { width: "50%" },
        },
        {
          name: "region",
          type: "relationship",
          relationTo: "regions",
          required: true,
          index: true,
          admin: { width: "50%" },
        },
      ],
    },
    { name: "location", type: "text", required: true },
    {
      name: "host",
      type: "relationship",
      relationTo: "hosts",
      required: true,
      index: true,
    },
    {
      type: "row",
      fields: [
        {
          name: "displayPricePerPerson",
          type: "number",
          label: "Starting Price / Person (INR)",
          required: true,
          min: 0,
          admin: { width: "33%" },
        },
        {
          name: "duration",
          type: "text",
          required: true,
          admin: { width: "33%" },
        },
        {
          name: "groupSize",
          type: "text",
          required: true,
          admin: { width: "34%" },
        },
      ],
    },
    {
      name: "badge",
      type: "text",
      admin: { position: "sidebar" },
    },
    {
      name: "featured",
      type: "checkbox",
      defaultValue: false,
      index: true,
      admin: { position: "sidebar" },
    },
    { name: "coverImage", type: "upload", relationTo: "media", required: true },
    galleryField,
    { name: "description", type: "textarea", required: true },
    stringListField("timeSlots", "Available Time Slots", "Time Slot"),
    stringListField("inclusions", "Inclusions", "Inclusion"),
    stringListField("highlights", "Highlights", "Highlight"),
    {
      name: "itinerary",
      type: "array",
      label: "Multi-Day Itinerary (for 3D/2N–7D/6N packages)",
      fields: [
        { name: "day", type: "text", required: true },
        { name: "title", type: "text", required: true },
        { name: "summary", type: "textarea", required: true },
      ],
    },
    geoLocationField,
    editorialMetricsGroup,
    seoFields,
  ],
};
