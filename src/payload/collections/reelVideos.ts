import type { CollectionConfig } from "payload";
import { isAuthorOrAbove, isEditorOrAbove, publicRead } from "../access";

export const ReelVideos: CollectionConfig = {
  slug: "reel-videos",
  labels: {
    singular: "Reel Video",
    plural: "Reel Videos",
  },
  admin: {
    useAsTitle: "title",
    group: "Media",
    description: "Short vertical MP4 / WebM / MOV videos for the Goa Reels section.",
  },
  access: {
    read: publicRead,
    create: isAuthorOrAbove,
    update: isAuthorOrAbove,
    delete: isEditorOrAbove,
  },
  upload: {
    staticDir: "reel-videos",
    mimeTypes: ["video/mp4", "video/webm", "video/quicktime"],
  },
  fields: [
    {
      name: "title",
      type: "text",
      required: true,
      admin: {
        description: "Short descriptive label for this reel video.",
      },
    },
  ],
};
