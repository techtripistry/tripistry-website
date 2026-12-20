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
  collectionTag: "hosts",
  entityTagPrefix: "host",
  listPath: "/hosts",
  detailPathPrefix: "/hosts",
});

export const Hosts: CollectionConfig = {
  slug: "hosts",
  admin: {
    useAsTitle: "name",
    group: "Marketplace Content",
    defaultColumns: ["name", "role", "location", "verified", "_status"],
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
    { name: "name", type: "text", required: true },
    slugField("name"),
    externalRefIdField,
    { name: "role", type: "text", required: true },
    { name: "location", type: "text", required: true },
    { name: "memberSince", type: "text", defaultValue: "2024" },
    { name: "responseTime", type: "text", defaultValue: "Within 15 mins" },
    {
      name: "verified",
      type: "checkbox",
      defaultValue: true,
      admin: { position: "sidebar" },
    },
    { name: "avatar", type: "upload", relationTo: "media", required: true },
    { name: "coverImage", type: "upload", relationTo: "media", required: true },
    { name: "bio", type: "textarea", required: true },
    stringListField("languages", "Languages", "Language"),
    stringListField("specialties", "Specialties", "Specialty"),
    editorialMetricsGroup,
    seoFields,
  ],
};
