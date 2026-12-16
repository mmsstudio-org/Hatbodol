// HatBodol — delete a blog post's uploaded images (cover + inline).
// Only files in our own storage are removed: deleteObjectByUrl
// ignores Drive/external URLs with no provider or StoredFile row.
import { deleteObject, deleteObjectByUrl } from "@/lib/storage";

export function inlineImageUrls(content: unknown): string[] {
  const urls = new Set<string>();
  const walk = (node: unknown): void => {
    if (!node || typeof node !== "object") return;
    const n = node as Record<string, unknown>;
    if (n.type === "image") {
      const src = (n.attrs as Record<string, unknown> | undefined)?.src;
      if (typeof src === "string" && src) urls.add(src);
    }
    if (Array.isArray(n.content)) n.content.forEach(walk);
  };
  walk(content);
  return [...urls];
}

export async function deleteBlogImages(post: {
  coverStorageKey?: string | null;
  coverProviderId?: string | null;
  coverImageUrl?: string | null;
  content?: unknown;
}): Promise<void> {
  if (post.coverStorageKey) {
    await deleteObject(post.coverStorageKey, post.coverProviderId).catch(() => undefined);
  } else if (post.coverImageUrl) {
    await deleteObjectByUrl(post.coverImageUrl, post.coverProviderId).catch(() => undefined);
  }
  for (const url of inlineImageUrls(post.content)) {
    if (url === post.coverImageUrl) continue;
    await deleteObjectByUrl(url).catch(() => undefined);
  }
}
