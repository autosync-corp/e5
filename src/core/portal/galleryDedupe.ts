import type { CorvetteGalleryItem } from '@/pages/gallery/constants/CorvetteGalleryData.ts';
import galleryStaticRedirects from '@/data/gallery-static-redirects.json';
import { publicSlugFor } from '@/core/portal/gallerySeo.ts';

export const GALLERY_STATIC_REDIRECTS: Record<string, string> = galleryStaticRedirects;

export const DROPPED_STATIC_SLUGS = new Set(Object.keys(GALLERY_STATIC_REDIRECTS));

type CatalogLike = {
  galleryId?: string | null;
  catalogSource?: string;
  autosyncId?: number;
};

export function isDroppedStaticSlug(slug: string | null | undefined): boolean {
  return Boolean(slug && DROPPED_STATIC_SLUGS.has(slug));
}

export function galleryRedirectTarget(slug: string): string | null {
  if (!slug) return null;
  const direct = GALLERY_STATIC_REDIRECTS[slug];
  if (direct && direct !== slug) return direct;
  const viaPublic = publicSlugFor(slug);
  if (viaPublic && viaPublic !== slug) {
    const hop = GALLERY_STATIC_REDIRECTS[viaPublic] || viaPublic;
    if (hop !== slug) return hop;
  }
  return null;
}

export function staticSlugsRedirectingTo(slug: string): string[] {
  if (!slug) return [];
  const publicSlug = publicSlugFor(slug);
  return Object.entries(GALLERY_STATIC_REDIRECTS)
    .filter(([, dest]) => dest === slug || dest === publicSlug)
    .map(([src]) => src);
}

export function catalogPreferenceScore(item: CatalogLike): number {
  let score = 0;
  const id = item.galleryId || '';
  if (item.catalogSource === 'store') score += 8;
  if (item.catalogSource === 'matched') score += 4;
  if (item.catalogSource === 'autosync') score += 2;
  if (id && publicSlugFor(id) === id) score += 1;
  if (id && !isDroppedStaticSlug(id)) score += 1;
  return score;
}

export function uniqueByPublicSlug<T extends CatalogLike>(items: T[]): T[] {
  const winners = new Map<string, T>();
  const order: string[] = [];
  for (const item of items) {
    const id = item.galleryId;
    if (!id || isDroppedStaticSlug(id)) continue;
    const key = publicSlugFor(id);
    if (!key || isDroppedStaticSlug(key)) continue;
    const prev = winners.get(key);
    if (!prev) {
      winners.set(key, item);
      order.push(key);
      continue;
    }
    if (catalogPreferenceScore(item) > catalogPreferenceScore(prev)) {
      winners.set(key, item);
    }
  }
  return order.map((key) => winners.get(key)!);
}

type PnItem = Pick<CorvetteGalleryItem, 'galleryId' | 'year' | 'partF' | 'wheelPartR'>;

function pnHit(item: PnItem, pns: Set<string>): { both: boolean; either: boolean } {
  const front = (item.partF || '').toUpperCase();
  const rear = (item.wheelPartR || '').toUpperCase();
  const frontHit = Boolean(front && pns.has(front));
  const rearHit = Boolean(rear && pns.has(rear));
  return { both: frontHit && rearHit, either: frontHit || rearHit };
}

export function relatedStaticGalleryIds(
  items: PnItem[],
  year: string,
  pns: Set<string>,
  claimed: Set<string>,
): string[] {
  if (!year || pns.size === 0) return [];
  const unused = items.filter((item) => {
    const id = item.galleryId;
    if (!id || claimed.has(id) || isDroppedStaticSlug(id)) return false;
    return item.year === year;
  });
  const both = unused.filter((item) => pnHit(item, pns).both);
  if (both.length >= 1) return both.map((item) => item.galleryId as string);
  return unused.filter((item) => pnHit(item, pns).either).map((item) => item.galleryId as string);
}
