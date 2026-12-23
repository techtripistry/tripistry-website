import type { CollectionConfig } from "payload";
import {
  isAuthorOrAbove,
  isEditorOrAbove,
  isSuperAdmin,
  publishedOrAuthenticated,
} from "../access";
import { isSafeHref } from "../fields";
import { createRevalidateHooks } from "../hooks/revalidate";

const hooks = createRevalidateHooks({
  collectionTag: "reels",
  listPath: "/",
  extraTags: ["global:homepage"],
});

export const Reels: CollectionConfig = {
  slug: "reels",
  labels: {
    singular: "Goa Reel / Short",
    plural: "Goa Reels / Shorts",
  },
  admin: {
    useAsTitle: "title",
    group: "Editorial",
    defaultColumns: ["title", "category", "duration", "sortOrder", "_status"],
  },
  access: {
    read: publishedOrAuthenticated,
    create: isAuthorOrAbove,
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
    {
      type: "row",
      fields: [
        { name: "location", type: "text", required: true, admin: { width: "50%" } },
        { name: "category", type: "text", required: true, admin: { width: "50%" } },
      ],
    },
    {
      type: "row",
      fields: [
        { name: "duration", type: "text", required: true, admin: { width: "33%" } },
        { name: "views", type: "text", defaultValue: "0", admin: { width: "33%" } },
        { name: "likes", type: "number", defaultValue: 0, admin: { width: "34%" } },
      ],
    },
    { name: "caption", type: "textarea", required: true },
    {
      name: "video",
      type: "upload",
      relationTo: "reel-videos",
      label: "Reel Video Upload (MP4 / WebM / MOV)",
      admin: {
        description: "Upload a vertical video directly for this reel.",
      },
    },
    {
      name: "videoUrl",
      type: "text",
      label: "Optional External CDN Video URL (MP4/HLS)",
      validate: (val: unknown) =>
        !val || isSafeHref(typeof val === "string" ? val : null),
    },
    {
      name: "image",
      type: "upload",
      relationTo: "media",
      label: "Optional Poster / Fallback Thumbnail",
      admin: {
        position: "sidebar",
        description: "Optional cover frame shown before video loads.",
      },
    },
    {
      type: "row",
      fields: [
        { name: "ctaLabel", type: "text", required: true, admin: { width: "50%" } },
        {
          name: "ctaHref",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
          admin: { width: "50%" },
        },
      ],
    },
    {
      name: "sortOrder",
      type: "number",
      defaultValue: 0,
      index: true,
      admin: { position: "sidebar" },
    },
    {
      name: "featured",
      type: "checkbox",
      defaultValue: true,
      admin: { position: "sidebar" },
    },
  ],
};
