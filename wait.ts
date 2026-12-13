import type { ChairRow } from "./db";

/** Minutes left on one chair. null = chair is free. */
export function minutesLeft(chair: ChairRow, now = Date.now()): number | null {
  if (!chair.busy_until) return null;
  const m = (Date.parse(chair.busy_until) - now) / 60000;
  return m > 0 ? Math.ceil(m) : null; // overrun counts as free
}

/**
 * Minutes until someone with `ahead` people in front of them gets a chair.
 * 0 = a chair is free right now. null = the shop has no chairs.
 */
export function minutesUntilStart(
  chairs: ChairRow[],
  ahead: number,
  haircutMinutes: number,
  now = Date.now()
): number | null {
  if (chairs.length === 0) return null;
  const t = chairs.map((c) => minutesLeft(c, now) ?? 0);
  for (let i = 0; i < ahead; i++) {
    t.sort((a, b) => a - b);
    t[0] += haircutMinutes;
  }
  return Math.ceil(Math.min(...t));
}
