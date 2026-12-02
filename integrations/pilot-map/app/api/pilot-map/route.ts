import { readPilot } from '../../../lib/pilot-map.mjs';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return readPilot(request); }
export function HEAD(request: Request) { return readPilot(request); }
