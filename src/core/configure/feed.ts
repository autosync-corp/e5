export const CONFIGURE_LINKS_URL = 'https://e5-wheel-builder.vercel.app/api/configure-links';
export const CONFIGURE_FETCH_TIMEOUT_MS = 4000;
export const CONFIGURE_LABEL_FALLBACK = 'CONFIGURE';

export type ConfigureStyle = {
  slug: string;
  enabled: boolean;
  url: string | null;
};

export type ConfigureFeed = {
  master: boolean;
  label: string;
  styles: ConfigureStyle[];
};

export type ConfigureLink = {
  href: string;
  label: string;
};

export function parseConfigureFeed(input: unknown): ConfigureFeed | null {
  if (!input || typeof input !== 'object') return null;
  const data = input as Record<string, unknown>;
  if (typeof data.master !== 'boolean') return null;

  const rawStyles = Array.isArray(data.styles) ? data.styles : [];
  const styles: ConfigureStyle[] = [];
  for (const item of rawStyles) {
    if (!item || typeof item !== 'object') continue;
    const row = item as Record<string, unknown>;
    if (typeof row.slug !== 'string' || !row.slug) continue;
    styles.push({
      slug: row.slug,
      enabled: row.enabled === true,
      url: typeof row.url === 'string' && row.url ? row.url : null,
    });
  }

  const label =
    typeof data.label === 'string' && data.label.trim()
      ? data.label.trim()
      : CONFIGURE_LABEL_FALLBACK;

  return { master: data.master, label, styles };
}

export function resolveConfigureLink(
  feed: ConfigureFeed | null,
  slug: string
): ConfigureLink | null {
  if (!feed || feed.master !== true || !slug) return null;
  const style = feed.styles.find((entry) => entry.slug === slug);
  if (!style || style.enabled !== true || !style.url) return null;
  return { href: style.url, label: feed.label || CONFIGURE_LABEL_FALLBACK };
}

let inflight: Promise<ConfigureFeed | null> | null = null;

export function fetchConfigureFeed(): Promise<ConfigureFeed | null> {
  if (!inflight) inflight = loadFeed();
  return inflight;
}

async function loadFeed(): Promise<ConfigureFeed | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONFIGURE_FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(CONFIGURE_LINKS_URL, {
      method: 'GET',
      credentials: 'omit',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return parseConfigureFeed(await res.json());
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
