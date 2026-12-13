// Simple in-memory rate limit. On serverless hosting each instance keeps its own
// counts, so this slows down guessing but is not a hard guarantee. For a bigger
// launch, move it to Upstash Redis or similar.
const hits = new Map<string, { n: number; reset: number }>();

export function tooMany(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const h = hits.get(key);
  if (!h || h.reset < now) {
    hits.set(key, { n: 1, reset: now + windowMs });
    return false;
  }
  h.n++;
  return h.n > max;
}

export function clientIp(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
}
