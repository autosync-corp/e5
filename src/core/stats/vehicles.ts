import { portalRedis } from '@/core/portal/slides.ts';
import {
  GENERATIONS_C5_BASE_ROUTE,
  GENERATIONS_C5_Z06_ROUTE,
  GENERATIONS_C6_GRAND_SPORT_ROUTE,
  GENERATIONS_C6_Z06_ROUTE,
  GENERATIONS_C6_ZR1_ROUTE,
  GENERATIONS_C7_GRAND_SPORT_ROUTE,
  GENERATIONS_C7_STINGRAY_ROUTE,
  GENERATIONS_C7_Z06_ROUTE,
  GENERATIONS_C7_ZR1_ROUTE,
  GENERATIONS_C8_E_RAY_ROUTE,
  GENERATIONS_C8_STINGRAY_ROUTE,
  GENERATIONS_C8_Z06_ROUTE,
  GENERATIONS_C8_ZR1_ROUTE,
} from '@/core/constants/Routes.ts';
import { parseWheelUrl } from '@/core/utils/wheelUrl.ts';

/** First recorded lookup/search date if Redis has not stored one yet. Collection starts when this panel ships. */
export const VEHICLE_STATS_STARTED = '2026-12-01';

export const VEHICLE_STATS_PREFIX = 'e5:stats:vehicle-lookups:v1';
export const VEHICLE_STATS_SINCE_KEY = `${VEHICLE_STATS_PREFIX}:since`;

export function vehicleLookupsDayKey(day: string): string {
  return `${VEHICLE_STATS_PREFIX}:lookups:${day}`;
}

export function vehicleSearchesDayKey(day: string): string {
  return `${VEHICLE_STATS_PREFIX}:searches:${day}`;
}

export type VehicleStatKind = 'lookup' | 'search';

export type CorvetteModel = {
  id: string;
  generation: string;
  trim: string;
  label: string;
  yearStart: number;
  yearEnd: number;
  yearRange: string;
  preferredYear: number;
  make: string;
  model: string;
  submodel: string;
  path: string | null;
};

export const CORVETTE_MODELS: CorvetteModel[] = [
  {
    id: 'c8-stingray',
    generation: 'C8',
    trim: 'Stingray',
    label: 'C8 Stingray',
    yearStart: 2020,
    yearEnd: 2026,
    yearRange: '2020–2026',
    preferredYear: 2023,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'Stingray',
    path: GENERATIONS_C8_STINGRAY_ROUTE,
  },
  {
    id: 'c8-z06',
    generation: 'C8',
    trim: 'Z06',
    label: 'C8 Z06',
    yearStart: 2023,
    yearEnd: 2026,
    yearRange: '2023–2026',
    preferredYear: 2023,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'Z06',
    path: GENERATIONS_C8_Z06_ROUTE,
  },
  {
    id: 'c8-zr1',
    generation: 'C8',
    trim: 'ZR1',
    label: 'C8 ZR1',
    yearStart: 2025,
    yearEnd: 2026,
    yearRange: '2025–2026',
    preferredYear: 2025,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'ZR1',
    path: GENERATIONS_C8_ZR1_ROUTE,
  },
  {
    id: 'c8-e-ray',
    generation: 'C8',
    trim: 'E-Ray',
    label: 'C8 E-Ray',
    yearStart: 2024,
    yearEnd: 2026,
    yearRange: '2024–2026',
    preferredYear: 2024,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'eray',
    path: GENERATIONS_C8_E_RAY_ROUTE,
  },
  {
    id: 'c7-stingray',
    generation: 'C7',
    trim: 'Stingray',
    label: 'C7 Stingray',
    yearStart: 2014,
    yearEnd: 2019,
    yearRange: '2014–2019',
    preferredYear: 2018,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'Stingray',
    path: GENERATIONS_C7_STINGRAY_ROUTE,
  },
  {
    id: 'c7-grand-sport',
    generation: 'C7',
    trim: 'Grand Sport',
    label: 'C7 Grand Sport',
    yearStart: 2017,
    yearEnd: 2019,
    yearRange: '2017–2019',
    preferredYear: 2018,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'Grand Sport',
    path: GENERATIONS_C7_GRAND_SPORT_ROUTE,
  },
  {
    id: 'c7-z06',
    generation: 'C7',
    trim: 'Z06',
    label: 'C7 Z06',
    yearStart: 2015,
    yearEnd: 2019,
    yearRange: '2015–2019',
    preferredYear: 2018,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'Z06',
    path: GENERATIONS_C7_Z06_ROUTE,
  },
  {
    id: 'c7-zr1',
    generation: 'C7',
    trim: 'ZR1',
    label: 'C7 ZR1',
    yearStart: 2019,
    yearEnd: 2019,
    yearRange: '2019',
    preferredYear: 2019,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'ZR1',
    path: GENERATIONS_C7_ZR1_ROUTE,
  },
  {
    id: 'c6-base',
    generation: 'C6',
    trim: 'Base',
    label: 'C6 Base',
    yearStart: 2005,
    yearEnd: 2013,
    yearRange: '2005–2013',
    preferredYear: 2009,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'Coupe',
    path: null,
  },
  {
    id: 'c6-grand-sport',
    generation: 'C6',
    trim: 'Grand Sport',
    label: 'C6 Grand Sport',
    yearStart: 2010,
    yearEnd: 2013,
    yearRange: '2010–2013',
    preferredYear: 2011,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'Grand Sport',
    path: GENERATIONS_C6_GRAND_SPORT_ROUTE,
  },
  {
    id: 'c6-z06',
    generation: 'C6',
    trim: 'Z06',
    label: 'C6 Z06',
    yearStart: 2006,
    yearEnd: 2013,
    yearRange: '2006–2013',
    preferredYear: 2009,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'Z06',
    path: GENERATIONS_C6_Z06_ROUTE,
  },
  {
    id: 'c6-zr1',
    generation: 'C6',
    trim: 'ZR1',
    label: 'C6 ZR1',
    yearStart: 2009,
    yearEnd: 2013,
    yearRange: '2009–2013',
    preferredYear: 2011,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'ZR1',
    path: GENERATIONS_C6_ZR1_ROUTE,
  },
  {
    id: 'c5-base',
    generation: 'C5',
    trim: 'Base',
    label: 'C5 Base',
    yearStart: 1997,
    yearEnd: 2004,
    yearRange: '1997–2004',
    preferredYear: 2001,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'Coupe',
    path: GENERATIONS_C5_BASE_ROUTE,
  },
  {
    id: 'c5-z06',
    generation: 'C5',
    trim: 'Z06',
    label: 'C5 Z06',
    yearStart: 2001,
    yearEnd: 2004,
    yearRange: '2001–2004',
    preferredYear: 2002,
    make: 'Chevrolet',
    model: 'Corvette',
    submodel: 'Z06',
    path: GENERATIONS_C5_Z06_ROUTE,
  },
];

const MODEL_BY_ID = new Map(CORVETTE_MODELS.map((model) => [model.id, model]));
const MODEL_BY_PATH = new Map(
  CORVETTE_MODELS.filter((model) => model.path).map((model) => [model.path as string, model]),
);

export type RankedCorvette = {
  id: string;
  generation: string;
  trim: string;
  label: string;
  yearRange: string;
  lookups: number;
  searches: number;
  total: number;
  sharePct: number;
  thumbUrl: string | null;
};

export type VehicleStatsPeek = {
  days: 7 | 30;
  since: string;
  sinceLabel: string;
  rows: RankedCorvette[];
  totalLookups: number;
  totalSearches: number;
  hasData: boolean;
};

const AUTOSYNC_VEHICLES_URL = 'https://api.autosyncstudio.com/vehicles';
const AUTOSYNC_IMG_BASE = 'https://vehicles.autosyncstudio.com/webp/';
const DAY_TTL_SEC = 120 * 24 * 60 * 60;
const THUMB_CACHE_MS = 6 * 60 * 60 * 1000;
const TOP_LIMIT = 10;

type ThumbCache = { ts: number; map: Record<string, string | null> };

const g = globalThis as typeof globalThis & { __e5VehicleThumbs?: ThumbCache };

function env(name: string): string {
  const fromProcess = process.env[name];
  if (fromProcess) return fromProcess;
  const fromMeta = (import.meta.env as Record<string, string | undefined>)[name];
  return fromMeta || '';
}

function autosyncKey(): string {
  return env('PUBLIC_AUTOSYNC_API_KEY') || env('AUTOSYNC_API_KEY') || 'efive';
}

export function isCorvetteId(id: string): boolean {
  return MODEL_BY_ID.has(id);
}

export function corvetteModel(id: string): CorvetteModel | undefined {
  return MODEL_BY_ID.get(id);
}

function slugTrim(trim: string): string {
  return trim.trim().toLowerCase().replace(/\s+/g, '-');
}

export function corvetteIdFromGenerationTrim(generation: string, trim: string): string | null {
  if (!generation || !trim) return null;
  const id = `${generation.trim().toLowerCase()}-${slugTrim(trim)}`;
  return isCorvetteId(id) ? id : null;
}

export function corvetteIdFromOptionKey(optionKey: string): string | null {
  const i = optionKey.indexOf('-');
  if (i < 1) return null;
  return corvetteIdFromGenerationTrim(optionKey.slice(0, i), optionKey.slice(i + 1));
}

export function normalizePathname(pathname: string): string {
  const path = pathname.split('?')[0] || '/';
  return path.replace(/\/+$/, '') || '/';
}

export function corvetteIdFromPath(pathname: string): string | null {
  const path = normalizePathname(pathname);
  const fromGeneration = MODEL_BY_PATH.get(path);
  if (fromGeneration) return fromGeneration.id;

  const shop = parseWheelUrl(path);
  if (shop.generation && shop.trim) {
    return corvetteIdFromGenerationTrim(shop.generation, shop.trim);
  }
  return null;
}

export function statsDay(date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function statsDays(n: 7 | 30, now = new Date()): string[] {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const year = Number(parts.find((part) => part.type === 'year')?.value);
  const month = Number(parts.find((part) => part.type === 'month')?.value);
  const day = Number(parts.find((part) => part.type === 'day')?.value);
  const start = Date.UTC(year, month - 1, day);
  const days: string[] = [];
  for (let i = 0; i < n; i += 1) {
    const t = new Date(start - i * 86400000);
    days.push(
      `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`,
    );
  }
  return days;
}

export function formatStatsDay(isoOrDay: string): string {
  const day = isoOrDay.length >= 10 ? isoOrDay.slice(0, 10) : isoOrDay;
  const date = new Date(`${day}T12:00:00-05:00`);
  if (Number.isNaN(date.getTime())) return day;
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'America/New_York',
  }).format(date);
}

export function parseCorvetteDays(raw: string | null): 7 | 30 {
  return raw === '7' ? 7 : 30;
}

function asCount(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n);
}

function hashCounts(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const n = asCount(value);
    if (n && isCorvetteId(key)) out[key] = n;
  }
  return out;
}

export function rankCorvetteCounts(
  lookupHashes: Array<Record<string, number>>,
  searchHashes: Array<Record<string, number>>,
  limit = TOP_LIMIT,
): { rows: RankedCorvette[]; totalLookups: number; totalSearches: number } {
  const lookups: Record<string, number> = {};
  const searches: Record<string, number> = {};
  for (const hash of lookupHashes) {
    for (const [id, n] of Object.entries(hash)) lookups[id] = (lookups[id] || 0) + n;
  }
  for (const hash of searchHashes) {
    for (const [id, n] of Object.entries(hash)) searches[id] = (searches[id] || 0) + n;
  }

  const ids = new Set([...Object.keys(lookups), ...Object.keys(searches)]);
  const ranked: RankedCorvette[] = [];
  let totalLookups = 0;
  let totalSearches = 0;

  for (const id of ids) {
    const model = MODEL_BY_ID.get(id);
    if (!model) continue;
    const lookupCount = lookups[id] || 0;
    const searchCount = searches[id] || 0;
    const total = lookupCount + searchCount;
    if (total <= 0) continue;
    totalLookups += lookupCount;
    totalSearches += searchCount;
    ranked.push({
      id,
      generation: model.generation,
      trim: model.trim,
      label: model.label,
      yearRange: model.yearRange,
      lookups: lookupCount,
      searches: searchCount,
      total,
      sharePct: 0,
      thumbUrl: null,
    });
  }

  ranked.sort((a, b) => b.total - a.total || b.lookups - a.lookups || a.label.localeCompare(b.label));
  const rows = ranked.slice(0, limit);
  const grand = rows.reduce((sum, row) => sum + row.total, 0);
  for (const row of rows) {
    row.sharePct = grand ? Math.round((row.total / grand) * 1000) / 10 : 0;
  }
  return { rows, totalLookups, totalSearches };
}

function emptyPeek(days: 7 | 30, since = VEHICLE_STATS_STARTED): VehicleStatsPeek {
  return {
    days,
    since,
    sinceLabel: formatStatsDay(since),
    rows: [],
    totalLookups: 0,
    totalSearches: 0,
    hasData: false,
  };
}

function sinceFromRedis(raw: unknown): string {
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  if (raw && typeof raw === 'object' && 'toString' in raw) {
    const text = String(raw);
    if (/^\d{4}-\d{2}-\d{2}/.test(text)) return text.slice(0, 10);
  }
  return VEHICLE_STATS_STARTED;
}

export async function recordVehicleStat(kind: VehicleStatKind, id: string): Promise<void> {
  if (kind !== 'lookup' && kind !== 'search') return;
  if (!isCorvetteId(id)) return;
  const redis = portalRedis();
  if (!redis) return;
  const day = statsDay();
  const key = kind === 'lookup' ? vehicleLookupsDayKey(day) : vehicleSearchesDayKey(day);
  const pipe = redis.pipeline();
  pipe.set(VEHICLE_STATS_SINCE_KEY, new Date().toISOString(), { nx: true });
  pipe.hincrby(key, id, 1);
  pipe.expire(key, DAY_TTL_SEC);
  await pipe.exec();
}

export async function peekVehicleStats(days: 7 | 30 = 30): Promise<VehicleStatsPeek> {
  const redis = portalRedis();
  if (!redis) return emptyPeek(days);

  try {
    const range = statsDays(days);
    const pipe = redis.pipeline();
    pipe.get(VEHICLE_STATS_SINCE_KEY);
    for (const day of range) {
      pipe.hgetall(vehicleLookupsDayKey(day));
      pipe.hgetall(vehicleSearchesDayKey(day));
    }
    const exec = (await pipe.exec()) as unknown[];
    const since = sinceFromRedis(exec[0]);
    const lookupHashes: Array<Record<string, number>> = [];
    const searchHashes: Array<Record<string, number>> = [];
    for (let i = 0; i < range.length; i += 1) {
      lookupHashes.push(hashCounts(exec[1 + i * 2]));
      searchHashes.push(hashCounts(exec[2 + i * 2]));
    }
    const ranked = rankCorvetteCounts(lookupHashes, searchHashes);
    let rows = ranked.rows;
    try {
      rows = await Promise.race([
        attachFactoryThumbs(ranked.rows),
        new Promise<RankedCorvette[]>((resolve) => {
          setTimeout(() => resolve(ranked.rows), 5000);
        }),
      ]);
    } catch {
      rows = ranked.rows;
    }
    return {
      days,
      since,
      sinceLabel: formatStatsDay(since),
      rows,
      totalLookups: ranked.totalLookups,
      totalSearches: ranked.totalSearches,
      hasData: rows.length > 0,
    };
  } catch {
    return emptyPeek(days);
  }
}

function matchesSubmodel(vehicleSubmodel: string, wanted: string, isBase: boolean): boolean {
  if (isBase) return true;
  const a = vehicleSubmodel.toLowerCase().replace(/[-\s]/g, '');
  const b = wanted.toLowerCase().replace(/[-\s]/g, '');
  return a === b || a.includes(b) || b.includes(a);
}

function factoryThumbFromPayload(payload: {
  ImgUrlBase?: string;
  Vehicles?: Array<{ Submodel?: string; Img001?: Record<string, string> }>;
}, model: CorvetteModel): string | null {
  const vehicles = payload.Vehicles || [];
  const match = model.trim === 'Base'
    ? vehicles[0]
    : vehicles.find((vehicle) => matchesSubmodel(vehicle.Submodel || '', model.submodel, false));
  const file = match?.Img001?.['240'] || match?.Img001?.['350'] || match?.Img001?.['640'];
  if (!file) return null;
  const base = String(payload.ImgUrlBase || AUTOSYNC_IMG_BASE).replace(/\/?$/, '/');
  return `${base}${String(file).replace(/^\//, '')}`;
}

async function fetchFactoryThumb(model: CorvetteModel): Promise<string | null> {
  const years = [model.preferredYear];
  for (let year = model.yearEnd; year >= model.yearStart; year -= 1) {
    if (year !== model.preferredYear) years.push(year);
  }
  for (const year of years.slice(0, 3)) {
    const params = new URLSearchParams({
      source: 'vvs',
      key: autosyncKey(),
      'f-year': String(year),
      'f-make': model.make,
      'f-model': model.model,
      'p-number': '1',
      'p-size': '20',
      'i-img': 'true',
    });
    try {
      const response = await fetch(`${AUTOSYNC_VEHICLES_URL}?${params.toString()}`, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) continue;
      const payload = (await response.json()) as {
        ImgUrlBase?: string;
        Vehicles?: Array<{ Submodel?: string; Img001?: Record<string, string> }>;
      };
      const url = factoryThumbFromPayload(payload, model);
      if (url) return url;
    } catch {
      /* try next year */
    }
  }
  return null;
}

async function attachFactoryThumbs(rows: RankedCorvette[]): Promise<RankedCorvette[]> {
  if (!rows.length) return rows;
  const now = Date.now();
  const cache = g.__e5VehicleThumbs;
  const map = cache && now - cache.ts < THUMB_CACHE_MS ? { ...cache.map } : {};
  const missing = rows.filter((row) => map[row.id] === undefined);
  if (missing.length) {
    const fetched = await Promise.all(
      missing.map(async (row) => {
        const model = MODEL_BY_ID.get(row.id);
        if (!model) return [row.id, null] as const;
        try {
          return [row.id, await fetchFactoryThumb(model)] as const;
        } catch {
          return [row.id, null] as const;
        }
      }),
    );
    for (const [id, url] of fetched) map[id] = url;
    g.__e5VehicleThumbs = { ts: now, map };
  }
  return rows.map((row) => ({ ...row, thumbUrl: map[row.id] || null }));
}

export function isBotUserAgent(ua: string): boolean {
  return /bot|crawl|spider|slurp|preview|lighthouse|pagespeed|facebookexternalhit|bingpreview|headless/i.test(ua);
}

export function isPrefetchRequest(request: Request): boolean {
  const purpose = `${request.headers.get('purpose') || ''} ${request.headers.get('sec-purpose') || ''}`;
  return /prefetch/i.test(purpose);
}
