import type { CollectionConfig } from "payload";
import { isEditorOrAbove, isSuperAdmin, publicRead } from "../access";
import { isSafeHref } from "../fields";

export const Redirects: CollectionConfig = {
  slug: "redirects",
  admin: {
    useAsTitle: "fromPath",
    group: "System",
    description: "SEO-safe 301/302 redirects when slugs are changed or archived.",
  },
  access: {
    read: publicRead,
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isSuperAdmin,
  },
  fields: [
    {
      name: "fromPath",
      type: "text",
      required: true,
      unique: true,
      index: true,
      admin: { placeholder: "/stays/old-villa-slug" },
    },
    {
      name: "toPath",
      type: "text",
      required: true,
      validate: (val: unknown) =>
        isSafeHref(typeof val === "string" ? val : null),
      admin: { placeholder: "/stays/new-villa-slug" },
    },
    {
      name: "statusCode",
      type: "select",
      defaultValue: "301",
      required: true,
      options: [
        { label: "301 Permanent", value: "301" },
        { label: "302 Temporary", value: "302" },
      ],
    },
  ],
};
