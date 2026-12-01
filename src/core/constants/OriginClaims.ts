import { toSlug } from '@/core/utils/wheelUrl';

/**
 * Product-origin claims are model-conditional.
 *
 * Made in USA: E5 Forged Series Talladega, Sonoma, and Laguna only.
 * Assembled in USA: two-piece / 2P series only (currently Sebring 2P).
 * Every other series (Form Forged, GT Forged, one-piece Sebring, etc.) has no origin claim.
 *
 * There is no overlap in the catalog: none of the three USA-forged models is 2P.
 */
export const MADE_IN_USA_SERIES_SLUGS = ['talladega', 'sonoma', 'laguna'] as const;

const TWO_PIECE_SERIES_SLUGS = ['sebring-2p'] as const;

export function originSeriesSlug(series: string | null | undefined): string {
  return toSlug(series);
}

export function isMadeInUsaSeries(series: string | null | undefined): boolean {
  const slug = originSeriesSlug(series);
  return (MADE_IN_USA_SERIES_SLUGS as readonly string[]).includes(slug);
}

export function isAssembledInUsaSeries(series: string | null | undefined): boolean {
  const slug = originSeriesSlug(series);
  if (!slug || isMadeInUsaSeries(slug)) return false;
  if ((TWO_PIECE_SERIES_SLUGS as readonly string[]).includes(slug)) return true;
  return /(^|-)2p($|-)/.test(slug) || slug.includes('two-piece') || slug.includes('twopiece');
}

export function originClaimLabel(series: string | null | undefined): 'Made in USA' | 'Assembled in USA' | null {
  if (isMadeInUsaSeries(series)) return 'Made in USA';
  if (isAssembledInUsaSeries(series)) return 'Assembled in USA';
  return null;
}

/** Sentence fragment for shop/meta intros, including the leading space and period. */
export function originClaimSentence(series: string | null | undefined): string {
  const label = originClaimLabel(series);
  return label ? ` ${label}.` : '';
}
