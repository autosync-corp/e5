import type { APIRoute } from 'astro';
import {
  corvetteIdFromPath,
  isBotUserAgent,
  isCorvetteId,
  isPrefetchRequest,
  recordVehicleStat,
  type VehicleStatKind,
} from '@/core/stats/vehicles.ts';

export const prerender = false;

const NO_STORE = 'private, no-store';

function ok(): Response {
  return new Response(null, {
    status: 204,
    headers: { 'Cache-Control': NO_STORE },
  });
}

function readKind(value: unknown): VehicleStatKind | null {
  return value === 'lookup' || value === 'search' ? value : null;
}

function allowedOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const host = (request.headers.get('host') || new URL(request.url).host).split(':')[0].toLowerCase();
    const originHost = new URL(origin).hostname.toLowerCase();
    return (
      originHost === host ||
      originHost === 'www.e5wheels.com' ||
      originHost === 'e5wheels.com' ||
      originHost === 'portal.e5wheels.com' ||
      originHost.endsWith('.vercel.app')
    );
  } catch {
    return false;
  }
}

async function parseBody(request: Request): Promise<{ kind: VehicleStatKind | null; id: string | null }> {
  const text = await request.text();
  if (!text) return { kind: null, id: null };
  try {
    const body = JSON.parse(text) as { kind?: unknown; id?: unknown; path?: unknown };
    const kind = readKind(body.kind);
    if (typeof body.id === 'string' && isCorvetteId(body.id)) {
      return { kind, id: body.id };
    }
    if (typeof body.path === 'string') {
      return { kind, id: corvetteIdFromPath(body.path) };
    }
  } catch {
    /* ignore malformed beacon */
  }
  return { kind: null, id: null };
}

export const POST: APIRoute = async ({ request }) => {
  if (!allowedOrigin(request)) return ok();
  if (isPrefetchRequest(request)) return ok();
  if (isBotUserAgent(request.headers.get('user-agent') || '')) return ok();

  try {
    const { kind, id } = await parseBody(request);
    if (kind && id) await recordVehicleStat(kind, id);
  } catch {
    /* fail open — never break a public page for stats */
  }
  return ok();
};

export const GET: APIRoute = async () => ok();
