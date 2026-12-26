import type { Product } from "@/server/types";

export const MAX_PHOTOS = 8;
type WithPhotos = Pick<Product, "image" | "photos">;
/** All of a product's photos, the main one first. */
export const photosOf = (p: WithPhotos) => [p.image, ...(p.photos ?? [])].filter(Boolean);
/** The sample pictures the catalogue started with. The first real photo replaces them. */
export const isSample = (url: string) => url.startsWith("/products/");
export const ownPhotos = (p: WithPhotos) => photosOf(p).filter((u) => !isSample(u));
/** Back to the two columns they are stored in. */
export const toColumns = (urls: string[]) => ({ image: urls[0] ?? "", photos: urls.slice(1) });
