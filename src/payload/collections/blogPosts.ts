import type { CollectionConfig } from "payload";
import {
  isAuthorOrAbove,
  isOwnAuthorOrEditor,
  isSuperAdmin,
  publishedOrAuthenticated,
} from "../access";
import { seoFields, slugField, stringListField } from "../fields";
import { createRevalidateHooks } from "../hooks/revalidate";

const hooks = createRevalidateHooks({
  collectionTag: "blog",
  entityTagPrefix: "post",
  listPath: "/blog",
  detailPathPrefix: "/blog",
  extraTags: ["global:homepage"],
});

export const BlogPosts: CollectionConfig = {
  slug: "blog-posts",
  admin: {
    useAsTitle: "title",
    group: "Editorial",
    defaultColumns: ["title", "category", "publishedAt", "_status"],
  },
  access: {
    read: publishedOrAuthenticated,
    create: isAuthorOrAbove,
    update: isOwnAuthorOrEditor,
    delete: isSuperAdmin,
  },
  versions: {
    drafts: { autosave: { interval: 2000 } },
    maxPerDoc: 20,
  },
  indexes: [{ fields: ["_status", "category", "publishedAt"] }],
  hooks,
  fields: [
    { name: "title", type: "text", required: true },
    slugField("title"),
    { name: "excerpt", type: "textarea", required: true },
    {
      type: "row",
      fields: [
        {
          name: "category",
          type: "select",
          required: true,
          index: true,
          options: ["Activities", "Itinerary", "Yacht", "Stays"],
          admin: { width: "33%" },
        },
        {
          name: "publishedAt",
          type: "date",
          required: true,
          index: true,
          admin: { width: "33%" },
        },
        {
          name: "readTime",
          type: "text",
          defaultValue: "5 min read",
          admin: { width: "34%" },
        },
      ],
    },
    { name: "author", type: "text", required: true },
    {
      name: "authorUser",
      type: "relationship",
      relationTo: "cms-users",
      admin: { position: "sidebar" },
      hooks: {
        beforeChange: [
          ({ value, req, operation }) => {
            if (operation === "create" && !value && req.user) {
              return req.user.id;
            }
            return value;
          },
        ],
      },
    },
    { name: "coverImage", type: "upload", relationTo: "media", required: true },
    stringListField("tags", "Tags", "Tag"),
    {
      name: "sections",
      type: "array",
      label: "Article Sections",
      minRows: 1,
      fields: [
        { name: "heading", type: "text", required: true },
        { name: "body", type: "textarea", required: true },
      ],
    },
    {
      name: "content",
      type: "richText",
      label: "Rich Body (Optional Lexical Content)",
      admin: {
        description:
          "Use for formatted editorial articles alongside or replacing structured sections.",
      },
    },
    seoFields,
  ],
};
