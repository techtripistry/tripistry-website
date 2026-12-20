import type { CollectionConfig } from "payload";
import { isAuthorOrAbove, isEditorOrAbove, publicRead } from "../access";

export const Media: CollectionConfig = {
  slug: "media",
  labels: {
    singular: "Media Asset",
    plural: "Media Library",
  },
  admin: {
    useAsTitle: "alt",
    group: "Media",
  },
  access: {
    read: publicRead,
    create: isAuthorOrAbove,
    update: isAuthorOrAbove,
    delete: isEditorOrAbove,
  },
  upload: {
    staticDir: "media",
    mimeTypes: ["image/jpeg", "image/png", "image/webp", "image/avif"],
    focalPoint: true,
    crop: true,
    imageSizes: [
      {
        name: "thumb",
        width: 400,
        height: 300,
        position: "centre",
        formatOptions: { format: "webp", options: { quality: 80 } },
      },
      {
        name: "card",
        width: 800,
        height: 600,
        position: "centre",
        formatOptions: { format: "webp", options: { quality: 82 } },
      },
      {
        name: "hero",
        width: 1600,
        height: undefined,
        position: "centre",
        formatOptions: { format: "webp", options: { quality: 84 } },
      },
    ],
    adminThumbnail: "thumb",
  },
  fields: [
    {
      name: "alt",
      type: "text",
      required: true,
      admin: {
        description: "Accessible description used for screen readers and SEO.",
      },
    },
    {
      name: "caption",
      type: "text",
    },
    {
      name: "sourceChecksum",
      type: "text",
      index: true,
      admin: {
        readOnly: true,
        position: "sidebar",
        description: "SHA-256 hash used by idempotent seed scripts.",
      },
    },
  ],
};
