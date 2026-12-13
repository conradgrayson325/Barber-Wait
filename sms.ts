import { db, getChairs, getWaiting } from "./db";
import { minutesUntilStart } from "./wait";

/** Turn what a customer typed into +E.164, or null if it doesn't look like a phone number. */
export function normalizePhone(input: string): string | null {
  let p = input.replace(/[\s()-]/g, "");
  if (p.startsWith("00")) p = "+" + p.slice(2);
  if (p.startsWith("0")) p = (process.env.DEFAULT_COUNTRY_CODE || "") + p.slice(1);
  return /^\+[1-9]\d{7,14}$/.test(p) ? p : null;
}

/** Send one text through Twilio. Returns false (and sends nothing) if Twilio isn't set up. */
export async function sendSms(to: string, body: string): Promise<boolean> {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM;
  if (!sid || !token || !from) return false;
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(`${sid}:${token}`).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: from, Body: body }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Text the first two people in line once they are within 10 minutes of a chair.
 * Runs after every barber tap. Each person is only ever texted once.
 */
export async function notifyNext(shop: {
  id: string;
  slug: string;
  name: string;
  haircut_minutes: number;
}): Promise<void> {
  const [chairs, waiting] = await Promise.all([getChairs(shop.id), getWaiting(shop.id)]);
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  for (let i = 0; i < Math.min(2, waiting.length); i++) {
    const p = waiting[i];
    if (!p.phone || p.notified_at) continue;
    const mins = minutesUntilStart(chairs, i, shop.haircut_minutes);
    if (mins === null || mins > 10) continue;
    const when = mins <= 1 ? "now" : `in about ${mins} min`;
    const sent = await sendSms(
      p.phone,
      `Hi ${p.name}, you're up ${when} at ${shop.name}. Live line: ${site}/s/${shop.slug}`
    );
    if (sent) {
      await db().from("queue").update({ notified_at: new Date().toISOString() }).eq("id", p.id);
    }
  }
}
