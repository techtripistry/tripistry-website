import type { CollectionConfig } from "payload";
import { isEditorOrAbove, isSuperAdmin, publishedOrAuthenticated } from "../access";
import { seoFields, slugField } from "../fields";
import { createRevalidateHooks } from "../hooks/revalidate";

const hooks = createRevalidateHooks({
  collectionTag: "pages",
  entityTagPrefix: "page",
});

export const Pages: CollectionConfig = {
  slug: "pages",
  labels: {
    singular: "Website & Legal Page",
    plural: "Website & Legal Pages",
  },
  admin: {
    useAsTitle: "title",
    group: "Editorial",
    defaultColumns: ["title", "slug", "template", "_status"],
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
  hooks,
  fields: [
    { name: "title", type: "text", required: true },
    slugField("title"),
    {
      name: "template",
      type: "select",
      defaultValue: "standard",
      options: [
        { label: "Standard Page", value: "standard" },
        { label: "Legal / Policy", value: "legal" },
      ],
      admin: { position: "sidebar" },
    },
    { name: "heroEyebrow", type: "text" },
    { name: "heroSubtitle", type: "textarea" },
    { name: "lastUpdatedLabel", type: "text" },
    { name: "content", type: "richText", required: true },
    seoFields,
  ],
};
