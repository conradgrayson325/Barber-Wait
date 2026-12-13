import crypto from "crypto";
import { cookies } from "next/headers";

const COOKIE = "bw_session";
const SESSION_HOURS = 12;

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET is missing or too short");
  return s;
}

const sign = (v: string) => crypto.createHmac("sha256", secret()).update(v).digest("hex");

export function hashPin(pin: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  return `${salt}:${crypto.scryptSync(pin, salt, 32).toString("hex")}`;
}

export function checkPin(pin: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const attempt = crypto.scryptSync(pin, salt, 32);
  const real = Buffer.from(hash, "hex");
  return attempt.length === real.length && crypto.timingSafeEqual(attempt, real);
}

/** Log a barber in to one shop for 12 hours. */
export function setSession(shopId: string): void {
  const payload = `${shopId}.${Date.now() + SESSION_HOURS * 3600 * 1000}`;
  cookies().set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

/** The shop id the current visitor is logged in to, or null. */
export function sessionShopId(): string | null {
  const raw = cookies().get(COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [id, exp, sig] = parts;
  const good = sign(`${id}.${exp}`);
  if (sig.length !== good.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  if (Date.now() > Number(exp)) return null;
  return id;
}
