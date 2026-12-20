import type { CollectionConfig } from "payload";
import {
  isAnyCmsUser,
  isSuperAdmin,
  isSuperAdminField,
} from "../access";

export const CmsUsers: CollectionConfig = {
  slug: "cms-users",
  labels: {
    singular: "CMS User",
    plural: "CMS Users",
  },
  admin: {
    useAsTitle: "email",
    group: "System",
    description:
      "Editorial & admin accounts ONLY. Customer and host accounts are out of scope.",
  },
  auth: {
    tokenExpiration: 7200,
    maxLoginAttempts: 5,
    lockTime: 10 * 60 * 1000,
    cookies: {
      sameSite: "Lax",
      secure: process.env.NODE_ENV === "production",
    },
  },
  access: {
    read: isAnyCmsUser,
    create: isSuperAdmin,
    update: ({ req: { user }, id }) => {
      if (!user) return false;
      if ((user as { role?: string }).role === "super_admin") return true;
      return user.id === id;
    },
    delete: isSuperAdmin,
  },
  fields: [
    {
      name: "name",
      type: "text",
      required: true,
    },
    {
      name: "role",
      type: "select",
      required: true,
      defaultValue: "editor",
      saveToJWT: true,
      access: {
        create: isSuperAdminField,
        update: isSuperAdminField,
      },
      options: [
        { label: "Super Admin", value: "super_admin" },
        { label: "Editor", value: "editor" },
        { label: "Author", value: "author" },
        { label: "Viewer", value: "viewer" },
      ],
    },
  ],
};
