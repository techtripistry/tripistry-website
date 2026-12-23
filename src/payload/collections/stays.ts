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
  collectionTag: "stays",
  entityTagPrefix: "stay",
  listPath: "/stays",
  detailPathPrefix: "/stays",
  extraTags: ["global:homepage"],
});

export const Stays: CollectionConfig = {
  slug: "stays",
  admin: {
    useAsTitle: "title",
    group: "Marketplace Content",
    defaultColumns: [
      "title",
      "category",
      "displayPricePerNight",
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
    { fields: ["_status", "category", "displayPricePerNight"] },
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
            "Luxury Villa",
            "Heritage Portuguese Home",
            "Boutique Hotel",
            "Beachfront Cottage",
            "Private Pool Estate",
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
          name: "displayPricePerNight",
          type: "number",
          label: "Starting Price / Night (INR)",
          required: true,
          min: 0,
          admin: { width: "25%" },
        },
        {
          name: "maxGuests",
          type: "number",
          required: true,
          min: 1,
          admin: { width: "25%" },
        },
        {
          name: "bedrooms",
          type: "number",
          required: true,
          min: 1,
          admin: { width: "25%" },
        },
        {
          name: "bathrooms",
          type: "number",
          required: true,
          min: 1,
          admin: { width: "25%" },
        },
      ],
    },
    {
      name: "featured",
      type: "checkbox",
      defaultValue: false,
      index: true,
      admin: { position: "sidebar" },
    },
    {
      name: "instantBookLabel",
      type: "checkbox",
      defaultValue: true,
      admin: { position: "sidebar", hidden: true },
    },
    { name: "coverImage", type: "upload", relationTo: "media", required: true },
    galleryField,
    { name: "description", type: "textarea", required: true },
    stringListField("highlights", "Highlights", "Highlight"),
    stringListField("amenities", "Amenities", "Amenity"),
    { name: "cancellationPolicy", type: "textarea" },
    geoLocationField,
    editorialMetricsGroup,
    seoFields,
  ],
};
