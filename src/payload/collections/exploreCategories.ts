import type { CollectionConfig } from "payload";
import { isEditorOrAbove, isSuperAdmin, publishedOrAuthenticated } from "../access";
import { isSafeHref, slugField } from "../fields";
import { createRevalidateHooks } from "../hooks/revalidate";

const hooks = createRevalidateHooks({
  collectionTag: "explore",
  listPath: "/",
  extraTags: ["global:homepage"],
});

export const ExploreCategories: CollectionConfig = {
  slug: "explore-categories",
  labels: {
    singular: "Explore Goa Card",
    plural: "Explore Goa Cards (18 Grid)",
  },
  admin: {
    useAsTitle: "title",
    group: "Editorial",
    defaultColumns: ["title", "external", "sortOrder", "_status"],
  },
  access: {
    read: publishedOrAuthenticated,
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isSuperAdmin,
  },
  versions: {
    drafts: { autosave: { interval: 2000 } },
    maxPerDoc: 10,
  },
  indexes: [{ fields: ["_status", "sortOrder"] }],
  hooks,
  fields: [
    { name: "title", type: "text", required: true },
    slugField("title"),
    { name: "description", type: "textarea", required: true },
    {
      name: "href",
      type: "text",
      required: true,
      validate: (val: unknown) =>
        isSafeHref(typeof val === "string" ? val : null),
    },
    {
      name: "external",
      type: "checkbox",
      defaultValue: false,
      admin: { position: "sidebar", hidden: true },
    },
    {
      name: "sortOrder",
      type: "number",
      defaultValue: 0,
      index: true,
      admin: { position: "sidebar" },
    },
    { name: "image", type: "upload", relationTo: "media", required: true },
  ],
};
