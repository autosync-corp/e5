/**
 * C6 gallery section on /gallery/vehicles.
 * Match by generation/model, then C6 in the slug or title, then C6 model years.
 */

export const C6_SECTION_LABEL = 'C6 2005-2013';
export const C6_SECTION_ANCHOR = 'c6';

const C6_TOKEN = /(?:^|[^a-z0-9])c6(?:[^a-z0-9]|$)/i;

export type C6GalleryFields = {
  galleryId?: string | null;
  submodel?: string | null;
  generation?: string | null;
  model?: string | null;
  vehicleTitle?: string | null;
  title?: string | null;
  year?: string | number | null;
};

function isC6Label(value: string | null | undefined): boolean {
  return String(value || '').trim().toUpperCase() === 'C6';
}

export function isC6GalleryItem(item: C6GalleryFields): boolean {
  if (isC6Label(item.generation) || isC6Label(item.submodel) || isC6Label(item.model)) {
    return true;
  }
  if (C6_TOKEN.test(item.galleryId || '')) return true;
  if (C6_TOKEN.test(item.vehicleTitle || '') || C6_TOKEN.test(item.title || '')) return true;
  const year = Number(item.year);
  return Number.isFinite(year) && year >= 2005 && year <= 2013;
}

export function partitionC6GalleryItems<T extends C6GalleryFields>(items: T[]): {
  main: T[];
  c6: T[];
} {
  const main: T[] = [];
  const c6: T[] = [];
  for (const item of items) {
    if (isC6GalleryItem(item)) c6.push(item);
    else main.push(item);
  }
  return { main, c6 };
}
