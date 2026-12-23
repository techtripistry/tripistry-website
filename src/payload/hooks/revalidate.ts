import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  GlobalAfterChangeHook,
} from "payload";
import { revalidatePath, revalidateTag } from "next/cache";

function safeRevalidateTag(tag: string) {
  try {
    revalidateTag(tag, { expire: 0 });
  } catch {
    // Ignored when executed outside Next.js request context (e.g., CLI seed scripts)
  }
}

function safeRevalidatePath(path: string, type?: "page" | "layout") {
  try {
    revalidatePath(path, type);
  } catch {
    // Ignored when executed outside Next.js request context (e.g., CLI seed scripts)
  }
}

function logAudit(
  action: "change" | "delete" | "global_change",
  entity: string,
  docId: string | number | undefined,
  userId: string | number | undefined
) {
  if (process.env.NODE_ENV === "test") return;
  console.info(
    JSON.stringify({
      scope: "tripistry-cms-audit",
      action,
      entity,
      docId: docId ?? null,
      userId: userId ?? "system",
      timestamp: new Date().toISOString(),
    })
  );
}

interface RevalidateOptions {
  collectionTag: string;
  entityTagPrefix?: string;
  listPath?: string;
  detailPathPrefix?: string;
  extraTags?: string[];
}

export function createRevalidateHooks(opts: RevalidateOptions): {
  afterChange: CollectionAfterChangeHook[];
  afterDelete: CollectionAfterDeleteHook[];
} {
  const revalidate = (doc: { slug?: string | null; id?: string | number }) => {
    safeRevalidateTag(opts.collectionTag);
    if (opts.extraTags) {
      for (const tag of opts.extraTags) safeRevalidateTag(tag);
      if (opts.extraTags.includes("global:homepage")) {
        safeRevalidatePath("/");
      }
    }
    if (opts.listPath) safeRevalidatePath(opts.listPath);
    if (doc.slug && opts.entityTagPrefix) {
      safeRevalidateTag(`${opts.entityTagPrefix}:${doc.slug}`);
    }
    if (doc.slug && opts.detailPathPrefix) {
      safeRevalidatePath(`${opts.detailPathPrefix}/${doc.slug}`);
    }
  };

  return {
    afterChange: [
      ({ doc, req, operation }) => {
        revalidate(doc as { slug?: string | null; id?: string | number });
        logAudit(
          "change",
          `${opts.collectionTag}:${operation}`,
          (doc as { id?: string | number }).id,
          req.user?.id
        );
        return doc;
      },
    ],
    afterDelete: [
      ({ doc, req }) => {
        revalidate(doc as { slug?: string | null; id?: string | number });
        logAudit(
          "delete",
          opts.collectionTag,
          (doc as { id?: string | number }).id,
          req.user?.id
        );
        return doc;
      },
    ],
  };
}

export function createGlobalRevalidateHook(
  globalTag: string,
  paths: string[] = ["/"],
  type?: "page" | "layout"
): GlobalAfterChangeHook {
  return ({ doc, req }) => {
    safeRevalidateTag(globalTag);
    for (const p of paths) safeRevalidatePath(p, type);
    logAudit("global_change", globalTag, (doc as { id?: string | number }).id, req.user?.id);
    return doc;
  };
}
