import { fetchConfigureFeed, resolveConfigureLink } from './feed';

const FALLBACK_CLASS: Record<string, string> = {
  listing:
    'inline-block bg-e5-red text-white px-6 md:px-8 py-3 md:py-4 text-[14px] md:text-[16px] font-franklin-demi tracking-[2px] md:tracking-[2.4px] uppercase hover:bg-e5-red/90 transition-colors mt-3',
  detail:
    'bg-e5-red text-white px-10 py-3 text-[12px] md:text-[13px] tracking-[2px] font-bold hover:bg-e5-red/90 transition-colors uppercase text-center min-w-[220px]',
  cta: 'uppercase inline-block text-center no-underline bg-e5-red text-white font-franklin-demi px-6 py-4 text-[14px] tracking-[5.6px] cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-lg px-16',
};

let started = false;

export function hydrateConfigureButtons(): void {
  if (started) return;
  started = true;
  void hydrate();
}

function classNameFor(slot: HTMLElement, variant: string): string {
  const prev = slot.previousElementSibling;
  if (prev instanceof HTMLAnchorElement && prev.className) {
    return variant === 'listing' ? `${prev.className} mt-3` : prev.className;
  }
  return FALLBACK_CLASS[variant] || FALLBACK_CLASS.listing;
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
    link.textContent = resolved.label;
    link.className = classNameFor(slot, variant);
    link.setAttribute('data-gtm-event', 'configure');
    slot.replaceWith(link);
  }
}
