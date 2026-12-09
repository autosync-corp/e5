/** Responsive delivery for portal-managed Vercel Blob slide photos. */

export const BLOB_IMAGE_WIDTHS = [400, 640, 750, 828, 1080, 1280, 1920] as const;
export const BLOB_IMAGE_QUALITY = 75;
export const BANNER_IMAGE_SIZES =
  '(max-width: 1023px) 100vw, (max-width: 1599px) 1280px, 1920px';

const BLOB_HOST_RE = /^https:\/\/[a-z0-9.-]+\.(?:public\.)?blob\.vercel-storage\.com\//i;

export function isBlobImageUrl(url: string): boolean {
  return BLOB_HOST_RE.test(url);
}

export function blobOrigin(url: string): string | null {
  if (!isBlobImageUrl(url)) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

function useVercelImage(): boolean {
  return import.meta.env.PROD;
}

export function optimizedImageUrl(url: string, width: number, quality = BLOB_IMAGE_QUALITY): string {
  if (!isBlobImageUrl(url) || !useVercelImage()) return url;
  const params = new URLSearchParams({
    url,
    w: String(width),
    q: String(quality),
  });
  return `/_vercel/image?${params.toString()}`;
}

export function optimizedSrcset(url: string, quality = BLOB_IMAGE_QUALITY): string {
  if (!isBlobImageUrl(url) || !useVercelImage()) return '';
  return BLOB_IMAGE_WIDTHS.map((width) => `${optimizedImageUrl(url, width, quality)} ${width}w`).join(
    ', ',
  );
}
