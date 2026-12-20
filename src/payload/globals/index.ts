import type { GlobalConfig } from "payload";
import { isEditorOrAbove, publicRead } from "../access";
import { isSafeHref } from "../fields";
import { createGlobalRevalidateHook } from "../hooks/revalidate";

export const SiteSettings: GlobalConfig = {
  slug: "site-settings",
  admin: { group: "Globals" },
  access: { read: publicRead, update: isEditorOrAbove },
  hooks: {
    afterChange: [createGlobalRevalidateHook("global:site-settings", ["/"])],
  },
  fields: [
    { name: "company", type: "text", required: true, defaultValue: "Tripistry Private Limited" },
    { name: "tagline", type: "textarea" },
    { name: "logo", type: "upload", relationTo: "media" },
    { name: "address", type: "textarea" },
    { name: "phone", type: "text" },
    { name: "email", type: "email" },
    { name: "supportEmail", type: "email" },
    { name: "hours", type: "text" },
    { name: "defaultOgImage", type: "upload", relationTo: "media" },
  ],
};

export const HeaderNavigation: GlobalConfig = {
  slug: "header-navigation",
  admin: { group: "Globals" },
  access: { read: publicRead, update: isEditorOrAbove },
  hooks: {
    afterChange: [createGlobalRevalidateHook("global:header", ["/"])],
  },
  fields: [
    {
      name: "items",
      type: "array",
      fields: [
        { name: "label", type: "text", required: true },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
        {
          name: "children",
          type: "array",
          fields: [
            { name: "label", type: "text", required: true },
            {
              name: "href",
              type: "text",
              required: true,
              validate: (val: unknown) =>
                isSafeHref(typeof val === "string" ? val : null),
            },
            { name: "description", type: "text" },
          ],
        },
      ],
    },
  ],
};

export const FooterNavigation: GlobalConfig = {
  slug: "footer-navigation",
  admin: { group: "Globals" },
  access: { read: publicRead, update: isEditorOrAbove },
  hooks: {
    afterChange: [createGlobalRevalidateHook("global:footer", ["/"])],
  },
  fields: [
    {
      name: "explore",
      type: "array",
      fields: [
        { name: "label", type: "text", required: true },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
      ],
    },
    {
      name: "blog",
      type: "array",
      fields: [
        { name: "label", type: "text", required: true },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
      ],
    },
    {
      name: "company",
      type: "array",
      fields: [
        { name: "label", type: "text", required: true },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
      ],
    },
  ],
};

export const HomepageConfig: GlobalConfig = {
  slug: "homepage-config",
  admin: { group: "Globals" },
  access: { read: publicRead, update: isEditorOrAbove },
  hooks: {
    afterChange: [createGlobalRevalidateHook("global:homepage", ["/"])],
  },
  fields: [
    { name: "heroTitle", type: "text" },
    { name: "heroSubtitle", type: "textarea" },
    { name: "heroImage", type: "upload", relationTo: "media" },
    {
      name: "experienceCategories",
      type: "array",
      fields: [
        { name: "title", type: "text", required: true },
        { name: "subtitle", type: "text" },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
        { name: "countLabel", type: "text" },
        { name: "image", type: "upload", relationTo: "media" },
      ],
    },
    {
      name: "curatedCollections",
      type: "array",
      fields: [
        { name: "title", type: "text", required: true },
        { name: "description", type: "textarea" },
        { name: "cta", type: "text" },
        {
          name: "href",
          type: "text",
          required: true,
          validate: (val: unknown) =>
            isSafeHref(typeof val === "string" ? val : null),
        },
        { name: "tag", type: "text" },
        { name: "image", type: "upload", relationTo: "media" },
      ],
    },
  ],
};
