import type { CollectionConfig } from "payload";
import { isEditorOrAbove, isSuperAdmin, publishedOrAuthenticated } from "../access";
import {
  editorialMetricsGroup,
  externalRefIdField,
  seoFields,
  slugField,
  stringListField,
} from "../fields";
import { createRevalidateHooks } from "../hooks/revalidate";

const hooks = createRevalidateHooks({
  collectionTag: "store",
  entityTagPrefix: "product",
  listPath: "/store",
  detailPathPrefix: "/store",
});

export const StoreProducts: CollectionConfig = {
  slug: "store-products",
  admin: {
    useAsTitle: "title",
    group: "Marketplace Content",
    defaultColumns: ["title", "category", "displayPrice", "inStockLabel", "_status"],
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
  indexes: [{ fields: ["_status", "category", "inStockLabel"] }],
  hooks,
  fields: [
    { name: "title", type: "text", required: true },
    slugField("title"),
    externalRefIdField,
    {
      name: "category",
      type: "select",
      required: true,
      index: true,
      options: [
        "Artisanal & Souvenirs",
        "Wellness & Organics",
        "Gourmet & Spices",
        "Resort Fashion & Decor",
      ],
    },
    { name: "origin", type: "text", required: true },
    {
      type: "row",
      fields: [
        {
          name: "displayPrice",
          type: "number",
          label: "Price (INR)",
          required: true,
          min: 0,
          admin: { width: "33%" },
        },
        {
          name: "compareAtPrice",
          type: "number",
          label: "Compare-at Price (INR)",
          min: 0,
          admin: { width: "33%" },
        },
        {
          name: "weightOrSize",
          type: "text",
          required: true,
          admin: { width: "34%" },
        },
      ],
    },
    { name: "badge", type: "text", admin: { position: "sidebar" } },
    {
      name: "inStockLabel",
      type: "checkbox",
      defaultValue: true,
      admin: { position: "sidebar" },
    },
    { name: "coverImage", type: "upload", relationTo: "media", required: true },
    { name: "description", type: "textarea", required: true },
    stringListField("details", "Product Details", "Detail"),
    editorialMetricsGroup,
    seoFields,
  ],
};
