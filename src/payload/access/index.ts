import type { Access, FieldAccess } from "payload";

export type CmsRole = "super_admin" | "editor" | "author" | "viewer";

function getUserRole(user: unknown): CmsRole | null {
  if (!user || typeof user !== "object") return null;
  const role = (user as { role?: unknown }).role;
  if (
    role === "super_admin" ||
    role === "editor" ||
    role === "author" ||
    role === "viewer"
  ) {
    return role;
  }
  return null;
}

export const isAuthenticated: Access = ({ req: { user } }) => Boolean(user);

export const isSuperAdmin: Access = ({ req: { user } }) =>
  getUserRole(user) === "super_admin";

export const isSuperAdminField: FieldAccess = ({ req: { user } }) =>
  getUserRole(user) === "super_admin";

export const isEditorOrAbove: Access = ({ req: { user } }) => {
  const role = getUserRole(user);
  return role === "super_admin" || role === "editor";
};

export const isEditorOrAboveField: FieldAccess = ({ req: { user } }) => {
  const role = getUserRole(user);
  return role === "super_admin" || role === "editor";
};

export const isAuthorOrAbove: Access = ({ req: { user } }) => {
  const role = getUserRole(user);
  return role === "super_admin" || role === "editor" || role === "author";
};

export const isAnyCmsUser: Access = ({ req: { user } }) =>
  getUserRole(user) !== null;

export const publishedOrAuthenticated: Access = ({ req: { user } }) => {
  if (user) return true;
  return {
    _status: {
      equals: "published",
    },
  };
};

export const publicRead: Access = () => true;

export const isOwnAuthorOrEditor: Access = ({ req: { user } }) => {
  if (!user) return false;
  const role = getUserRole(user);
  if (role === "super_admin" || role === "editor") return true;
  if (role === "author") {
    return {
      authorUser: {
        equals: user.id,
      },
    };
  }
  return false;
};
