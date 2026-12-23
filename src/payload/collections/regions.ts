import type { CollectionConfig } from "payload";
import { isEditorOrAbove, isSuperAdmin, publicRead } from "../access";
import { slugField } from "../fields";
import { createRevalidateHooks } from "../hooks/revalidate";

const hooks = createRevalidateHooks({
  collectionTag: "regions",
  extraTags: ["stays", "experiences", "rentals"],
});

export const Regions: CollectionConfig = {
  slug: "regions",
  admin: {
    useAsTitle: "name",
    group: "Taxonomy",
  },
  access: {
    read: publicRead,
    create: isEditorOrAbove,
    update: isEditorOrAbove,
    delete: isSuperAdmin,
  },
  hooks,
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
      unique: true,
    },
    slugField("name"),
    {
      name: "active",
      type: "checkbox",
      defaultValue: true,
      admin: { position: "sidebar" },
    },
    {
      name: "sortOrder",
      type: "number",
      defaultValue: 0,
      index: true,
      admin: { position: "sidebar" },
    },
  ],
};
