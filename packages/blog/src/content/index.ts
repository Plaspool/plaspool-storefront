import { whyBecomeAnEducator } from "./why-become-a-plaspool-educator";
import type { ListParams, PostList, PublicPost, PublicPostDetail } from "../data/types";

/** Posts that live in the code. A post in the admin with the same slug replaces one of these. */
const LOCAL_POSTS: PublicPostDetail[] = [whyBecomeAnEducator];

export function localPost(slug: string): PublicPostDetail | null {
  return LOCAL_POSTS.find((post) => post.slug === slug) ?? null;
}

function matches(post: PublicPost, { category, tag, search }: ListParams): boolean {
  if (category && post.category !== category) return false;
  if (tag && !post.tags.includes(tag)) return false;
  if (!search) return true;
  const haystack = [post.title, post.subtitle, post.excerpt, ...post.tags].join(" ").toLowerCase();
  return search.toLowerCase().split(/\s+/).every((word) => haystack.includes(word));
}

/** First page only, newest first: later pages are fetched in the browser by cursor. */
export function withLocalPosts(page: PostList, params: ListParams, held: string[]): PostList {
  if (params.cursor || (params.sort && params.sort !== "published")) return page;
  const taken = new Set(page.items.map((post) => post.slug));
  const mine = LOCAL_POSTS.filter((post) => !taken.has(post.slug) && !held.includes(post.slug) && matches(post, params)).map(
    ({ content: _content, ...post }) => post,
  );
  if (!mine.length) return page;
  return {
    ...page,
    items: [...page.items, ...mine].sort((a, z) => z.publishedAt - a.publishedAt),
  };
}
