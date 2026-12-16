import { fetchConfigureFeed, resolveConfigureLink } from './feed';

export const CUSTOMIZE_TEXT = 'CUSTOMIZE';

const CUSTOMIZE_CLASS =
  'inline-block w-fit text-e5-red text-[11px] md:text-[12px] font-franklin-demi tracking-[2px] md:tracking-[2.4px] uppercase leading-none no-underline hover:underline underline-offset-4 decoration-e5-red';

let started = false;

export function hydrateConfigureButtons(): void {
  if (started) return;
  started = true;
  void hydrate();
}

function classNameFor(variant: string): string {
  return variant === 'listing' ? `${CUSTOMIZE_CLASS} mt-2` : CUSTOMIZE_CLASS;
}

async function hydrate(): Promise<void> {
  const slots = document.querySelectorAll<HTMLElement>('[data-configure-slug]');
  if (slots.length === 0) return;

  const feed = await fetchConfigureFeed();
  for (const slot of slots) {
    const slug = slot.getAttribute('data-configure-slug') || '';
    const variant = slot.getAttribute('data-configure-variant') || 'listing';
    const resolved = resolveConfigureLink(feed, slug);
    if (!resolved) continue;

    const link = document.createElement('a');
    link.href = resolved.href;
    link.textContent = CUSTOMIZE_TEXT;
    link.className = classNameFor(variant);
    if (resolved.label) {
      link.title = resolved.label;
      link.setAttribute('aria-label', resolved.label);
    }
    link.setAttribute('data-gtm-event', 'configure');
    slot.replaceWith(link);
  }
}
