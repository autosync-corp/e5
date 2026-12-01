import { peekHomepageSlides } from '@/core/portal/slides.ts';
import { peekSiteNav, type SiteNav } from '@/core/portal/nav.ts';
import { loadPortalPosts } from '@/core/portal/posts.ts';
import { loadPortalGalleryStats } from '@/core/portal/galleries.ts';
import { formatMoney, formatWinRate, peekSalesSnapshot, type SalesPeek } from '@/core/portal/sales.ts';
import { peekVehicleStats, VEHICLE_STATS_STARTED, formatStatsDay, type VehicleStatsPeek } from '@/core/stats/vehicles.ts';
import {
  compareData,
  formatDay,
  formatDelta,
  formatMetric,
  homepageCompare,
  type Direction,
} from '@/core/portal/performance.ts';

export type CountSplit = { total: number; visible: number; hidden: number };

export type DashboardSlides = CountSplit & { source: 'redis' | 'seed' };

export type DashboardNav = {
  source: 'redis' | 'seed';
  header: CountSplit;
  children: CountSplit;
  footer: CountSplit;
  socials: CountSplit;
  legal: CountSplit;
};

export type DashboardBlog = {
  published: number;
  hidden: number;
  total: number;
  lastUpdated: string | null;
  lastUpdatedLabel: string | null;
};

export type DashboardGalleries = {
  visible: number;
  hidden: number;
  total: number;
  photos: number;
  source: 'redis' | 'catalog';
  error?: boolean;
};

export type DashboardPerformance = {
  baselineLabel: string;
  latestLabel: string;
  mobileScore: number | null;
  desktopScore: number | null;
  mobileDelta: number | null;
  desktopDelta: number | null;
  mobileDirection: Direction | null;
  desktopDirection: Direction | null;
  mobileDeltaLabel: string;
  desktopDeltaLabel: string;
  mobileLcp: number | null;
  desktopLcp: number | null;
  mobileCls: number | null;
  desktopCls: number | null;
  mobileLcpLabel: string;
  desktopLcpLabel: string;
  mobileClsLabel: string;
  desktopClsLabel: string;
};

export type DashboardSales = SalesPeek & {
  days: 30;
  newContacts?: number;
  openCount?: number;
  openValueLabel?: string;
  wonCount?: number;
  wonValueLabel?: string;
  winRate?: number | null;
  winRateLabel?: string;
};

export type PortalDashboard = {
  slides: DashboardSlides;
  nav: DashboardNav;
  blog: DashboardBlog;
  galleries: DashboardGalleries;
  performance: DashboardPerformance;
  sales: DashboardSales;
  corvettes: VehicleStatsPeek;
};

export type DashboardLoadOptions = {
  corvetteDays?: 7 | 30;
};

function split(items: Array<{ hidden: boolean }>): CountSplit {
  const hidden = items.filter((item) => item.hidden).length;
  return { total: items.length, visible: items.length - hidden, hidden };
}

function countNav(nav: SiteNav): Omit<DashboardNav, 'source'> {
  const header = split(nav.header);
  const children = split(nav.header.flatMap((item) => item.children));
  const footerLinks = nav.footer.columns.flatMap((column) =>
    column.hidden ? column.links.map((link) => ({ ...link, hidden: true })) : column.links,
  );
  return {
    header,
    children,
    footer: split(footerLinks),
    socials: split(nav.footer.socials),
    legal: split(nav.footer.legal),
  };
}

function latestPostTime(iso: string): number {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

function formatPostDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York',
  }).format(date);
}

function summarizeSales(peek: SalesPeek): DashboardSales {
  if (peek.status !== 'ok') return { ...peek, days: 30 };
  const { summary } = peek.snapshot;
  return {
    status: 'ok',
    snapshot: peek.snapshot,
    days: 30,
    newContacts: summary.newContacts,
    openCount: summary.openCount,
    openValueLabel: formatMoney(summary.openValue),
    wonCount: summary.wonCount,
    wonValueLabel: formatMoney(summary.wonValue),
    winRate: summary.winRate,
    winRateLabel: formatWinRate(summary.winRate),
  };
}

function summarizePerformance(): DashboardPerformance {
  const page = homepageCompare(compareData);
  const mobile = page.mobile;
  const desktop = page.desktop;
  return {
    baselineLabel: formatDay(compareData.baseline_date),
    latestLabel: compareData.latest_date ? formatDay(compareData.latest_date) : 'Latest',
    mobileScore: mobile?.score.latest ?? null,
    desktopScore: desktop?.score.latest ?? null,
    mobileDelta: mobile?.score.delta ?? null,
    desktopDelta: desktop?.score.delta ?? null,
    mobileDirection: mobile?.score.direction ?? null,
    desktopDirection: desktop?.score.direction ?? null,
    mobileDeltaLabel: mobile ? formatDelta('score', mobile.score.delta) : '—',
    desktopDeltaLabel: desktop ? formatDelta('score', desktop.score.delta) : '—',
    mobileLcp: mobile?.lcp.latest ?? null,
    desktopLcp: desktop?.lcp.latest ?? null,
    mobileCls: mobile?.cls.latest ?? null,
    desktopCls: desktop?.cls.latest ?? null,
    mobileLcpLabel: formatMetric('time', mobile?.lcp.latest ?? null),
    desktopLcpLabel: formatMetric('time', desktop?.lcp.latest ?? null),
    mobileClsLabel: formatMetric('cls', mobile?.cls.latest ?? null),
    desktopClsLabel: formatMetric('cls', desktop?.cls.latest ?? null),
  };
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function loadPortalDashboard(opts: DashboardLoadOptions = {}): Promise<PortalDashboard> {
  const corvetteDays = opts.corvetteDays === 7 ? 7 : 30;
  const [slidesPeek, navPeek, posts, galleries, salesPeek, corvettes] = await Promise.all([
    peekHomepageSlides(),
    peekSiteNav(),
    loadPortalPosts().catch(() => []),
    withTimeout(loadPortalGalleryStats(), 12000).catch(() => ({
      visible: 0,
      hidden: 0,
      photos: 0,
      source: 'catalog' as const,
      error: true,
    })),
    peekSalesSnapshot(30),
    withTimeout(peekVehicleStats(corvetteDays), 8000).catch((): VehicleStatsPeek => ({
      days: corvetteDays,
      since: VEHICLE_STATS_STARTED,
      sinceLabel: formatStatsDay(VEHICLE_STATS_STARTED),
      rows: [],
      totalLookups: 0,
      totalSearches: 0,
      hasData: false,
    })),
  ]);

  const published = posts.filter((post) => post.published).length;
  const hidden = posts.filter((post) => !post.published).length;
  const lastStamp = posts.reduce((max, post) => Math.max(max, latestPostTime(post.modified || post.date)), 0);
  const lastIso = lastStamp ? new Date(lastStamp).toISOString() : null;

  return {
    slides: {
      ...split(slidesPeek.slides),
      source: slidesPeek.source,
    },
    nav: {
      source: navPeek.source,
      ...countNav(navPeek.nav),
    },
    blog: {
      published,
      hidden,
      total: posts.length,
      lastUpdated: lastIso,
      lastUpdatedLabel: lastIso ? formatPostDay(lastIso) : null,
    },
    galleries: {
      ...galleries,
      total: galleries.visible + galleries.hidden,
    },
    performance: summarizePerformance(),
    sales: summarizeSales(salesPeek),
    corvettes,
  };
}

export function clampPct(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

export function polar(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

export function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polar(cx, cy, r, startDeg);
  const end = polar(cx, cy, r, endDeg);
  const sweep = (endDeg - startDeg + 360) % 360;
  const large = sweep > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

export const SPEEDO_START = 210;
export const SPEEDO_SWEEP = 240;

export function speedoDeg(value: number, min = 0, max = 100): number {
  const t = max === min ? 0 : clampPct(((value - min) / (max - min)) * 100) / 100;
  return SPEEDO_START + t * SPEEDO_SWEEP;
}

export function lcpGaugePct(ms: number | null): number {
  if (ms == null || !Number.isFinite(ms)) return 0;
  return clampPct(100 - (ms / 4000) * 100);
}

export function clsGaugePct(cls: number | null): number {
  if (cls == null || !Number.isFinite(cls)) return 0;
  return clampPct(100 - (cls / 0.25) * 100);
}
