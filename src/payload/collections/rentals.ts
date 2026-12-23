import type { CollectionConfig } from "payload";
import { isEditorOrAbove, isSuperAdmin, publishedOrAuthenticated } from "../access";
import {
  createGeoLocationField,
  editorialMetricsGroup,
  externalRefIdField,
  galleryField,
  seoFields,
  slugField,
  stringListField,
} from "../fields";
import { createRevalidateHooks } from "../hooks/revalidate";

const hooks = createRevalidateHooks({
  collectionTag: "rentals",
  entityTagPrefix: "rental",
  listPath: "/rentals",
  detailPathPrefix: "/rentals",
  extraTags: ["global:homepage"],
});

export const Rentals: CollectionConfig = {
  slug: "rentals",
  admin: {
    useAsTitle: "title",
    group: "Marketplace Content",
    defaultColumns: ["title", "category", "displayPrice", "priceUnit", "_status"],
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
  indexes: [{ fields: ["_status", "category", "displayPrice"] }],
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
            "Bike & Scooter",
            "Self-Drive Car",
            "Chauffeur Cab & Transfer",
            "Private Yacht Charter",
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
      type: "row",
      fields: [
        {
          name: "displayPrice",
          type: "number",
          label: "Starting Price (INR)",
          required: true,
          min: 0,
          admin: { width: "33%" },
        },
        {
          name: "priceUnit",
          type: "select",
          required: true,
          defaultValue: "day",
          options: ["day", "hour", "trip"],
          admin: { width: "33%" },
        },
        {
          name: "capacity",
          type: "text",
          required: true,
          admin: { width: "34%" },
        },
      ],
    },
    { name: "transmission", type: "text" },
    { name: "fuelIncluded", type: "checkbox", defaultValue: false },
    { name: "driverOption", type: "checkbox", defaultValue: false },
    { name: "badge", type: "text", admin: { position: "sidebar" } },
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
    stringListField("specs", "Specifications", "Spec"),
    stringListField("inclusions", "Inclusions", "Inclusion"),
    createGeoLocationField(false),
    editorialMetricsGroup,
    seoFields,
  ],
};
