import type { DocNode, PublicCoverImage, PublicPostDetail } from "../data/types";

/** Small helpers so a post kept in the code reads like writing, not like JSON. */

type Inline = string | DocNode;

const text = (value: Inline): DocNode =>
  typeof value === "string" ? { type: "text", text: value } : value;

const marked = (value: Inline, type: string, attrs?: Record<string, unknown>): DocNode => {
  const node = text(value);
  return { ...node, marks: [...(node.marks ?? []), { type, attrs }] };
};

export const b = (value: Inline) => marked(value, "bold");
export const link = (value: Inline, href: string) => marked(value, "link", { href });
export const p = (...parts: Inline[]): DocNode => ({ type: "paragraph", content: parts.map(text) });
export const h2 = (title: string): DocNode => ({
  type: "heading",
  attrs: { level: 2 },
  content: [text(title)],
});
export const li = (...parts: Inline[]): DocNode => ({ type: "listItem", content: [p(...parts)] });
export const list = (...items: DocNode[]): DocNode => ({ type: "bulletList", content: items });
export const steps = (...items: DocNode[]): DocNode => ({ type: "orderedList", content: items });
export const quote = (value: string): DocNode => ({ type: "blockquote", content: [p(value)] });
export const image = (src: string, alt: string, caption = ""): DocNode => ({
  type: "image",
  attrs: { src, alt, title: caption },
});
export const table = (head: string[], rows: string[][]): DocNode => ({
  type: "table",
  content: [
    { type: "tableRow", content: head.map((cell) => ({ type: "tableHeader", content: [p(cell)] })) },
    ...rows.map((row) => ({
      type: "tableRow",
      content: row.map((cell) => ({ type: "tableCell", content: [p(cell)] })),
    })),
  ],
});

const words = (node: DocNode): number =>
  (node.text?.trim().split(/\s+/).filter(Boolean).length ?? 0) +
  (node.content ?? []).reduce((sum, child) => sum + words(child), 0);

export function post(input: {
  slug: string;
  title: string;
  subtitle: string;
  excerpt: string;
  tags: string[];
  author: string;
  publishedAt: string;
  updatedAt?: string;
  cover: Omit<PublicCoverImage, "focalPoint">;
  body: DocNode[];
}): PublicPostDetail {
  const content: DocNode = { type: "doc", content: input.body };
  const wordCount = words(content);
  const publishedAt = Date.parse(input.publishedAt);
  return {
    id: `local-${input.slug}`,
    slug: input.slug,
    title: input.title,
    subtitle: input.subtitle,
    excerpt: input.excerpt,
    coverImage: { ...input.cover, focalPoint: "50% 50%" },
    category: "",
    tags: input.tags,
    template: null,
    publishedAt,
    updatedAt: input.updatedAt ? Date.parse(input.updatedAt) : publishedAt,
    wordCount,
    readingTime: Math.max(1, Math.round(wordCount / 220)),
    author: { name: input.author },
    content,
  };
}
