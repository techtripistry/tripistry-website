import type { ReactNode } from "react";
import Link from "next/link";

interface LexicalNode {
  type?: string;
  text?: string;
  format?: number;
  tag?: string;
  listType?: string;
  url?: string;
  children?: LexicalNode[];
}

export function hasLexicalContent(content: unknown): boolean {
  if (!content || typeof content !== "object") return false;
  const root = (content as { root?: LexicalNode }).root;
  if (!root || !Array.isArray(root.children)) return false;
  return root.children.some((node) => {
    if (typeof node.text === "string" && node.text.trim().length > 0) return true;
    if (Array.isArray(node.children)) {
      return node.children.some(
        (c) =>
          (typeof c.text === "string" && c.text.trim().length > 0) ||
          (Array.isArray(c.children) && c.children.length > 0)
      );
    }
    return false;
  });
}

function renderTextNode(node: LexicalNode, key: number): ReactNode {
  let content: ReactNode = node.text ?? "";
  const fmt = Number(node.format ?? 0);
  if (fmt & 1) content = <strong className="font-semibold text-[#171717]">{content}</strong>;
  if (fmt & 2) content = <em>{content}</em>;
  if (fmt & 8) content = <span className="underline">{content}</span>;
  if (fmt & 16) {
    content = (
      <code className="rounded bg-[#FAF9F5] px-1.5 py-0.5 text-[13px] font-mono text-[#056CB9]">
        {content}
      </code>
    );
  }
  return <span key={key}>{content}</span>;
}

function renderNode(node: LexicalNode, key: number): ReactNode {
  if (node.type === "text") {
    return renderTextNode(node, key);
  }
  if (node.type === "linebreak") {
    return <br key={key} />;
  }

  const children = Array.isArray(node.children)
    ? node.children.map((child, idx) => renderNode(child, idx))
    : null;

  if (node.type === "paragraph") {
    return (
      <p key={key} className="text-[15px] leading-relaxed text-[#666666]">
        {children}
      </p>
    );
  }

  if (node.type === "heading") {
    if (node.tag === "h1" || node.tag === "h2") {
      return (
        <h2
          key={key}
          className="pt-3 text-[22px] font-bold leading-snug text-[#171717]"
        >
          {children}
        </h2>
      );
    }
    return (
      <h3
        key={key}
        className="pt-2 text-[18px] font-semibold leading-snug text-[#171717]"
      >
        {children}
      </h3>
    );
  }

  if (node.type === "list") {
    if (node.listType === "number") {
      return (
        <ol
          key={key}
          className="list-decimal pl-6 space-y-1.5 text-[15px] leading-relaxed text-[#666666]"
        >
          {children}
        </ol>
      );
    }
    return (
      <ul
        key={key}
        className="list-disc pl-6 space-y-1.5 text-[15px] leading-relaxed text-[#666666]"
      >
        {children}
      </ul>
    );
  }

  if (node.type === "listitem") {
    return <li key={key}>{children}</li>;
  }

  if (node.type === "quote") {
    return (
      <blockquote
        key={key}
        className="border-l-4 border-[#056CB9] bg-[#FAF9F5] px-4 py-3 text-[15px] italic text-[#171717] rounded-r-[8px]"
      >
        {children}
      </blockquote>
    );
  }

  if (node.type === "link" && typeof node.url === "string") {
    const href = node.url.startsWith("/") ? node.url : "/";
    return (
      <Link
        key={key}
        href={href}
        className="font-medium text-[#056CB9] underline hover:text-[#034F88]"
      >
        {children}
      </Link>
    );
  }

  return <div key={key}>{children}</div>;
}

export function LexicalRichText({ content }: { content: unknown }) {
  if (!hasLexicalContent(content)) return null;
  const root = (content as { root: LexicalNode }).root;
  return (
    <div className="space-y-4">
      {(root.children || []).map((node, idx) => renderNode(node, idx))}
    </div>
  );
}
