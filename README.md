# BarberWait

Live wait times for barbershops. Barbers tap when someone sits down or finishes; customers see the wait on their phone (scan a QR code, no app). Many shops can use the same site, each with its own link.

Built with Next.js 14 (App Router) and Supabase (Postgres). Optional text alerts through Twilio.

**Status: first version, written but not yet run.** Expect to fix small things when you first start it (see "First run" below).

## How it works

| Page | Who | What |
|---|---|---|
| `/` | anyone | Landing page |
| `/signup` | shop owner | Create a shop (name, chairs, haircut length, PIN) |
| `/s/<shop>` | customers | Live wait, chair status, join the line |
| `/s/<shop>/barber` | staff (PIN) | Tap screen: start, finish, +5 min, add or remove people, close up |
| `/s/<shop>/qr` | anyone | Printable QR sign for the window |

- Wait time = for each chair, minutes left on the current haircut (set when a barber taps), plus the usual haircut length for each person in line.
- Only the server talks to the database. Phone numbers and PIN hashes are never sent to the browser.
- Customer pages refresh every 5 seconds.

## Set up (about 20 minutes)

1. **Database.** Create a free project at supabase.com. Open SQL Editor, paste all of `supabase/schema.sql`, and run it.
2. **Keys.** Copy `.env.example` to `.env.local`. Fill in `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (Project Settings > API) and a long random `SESSION_SECRET`.
3. **Run locally.** Install Node 20 or newer, then:
   ```
   npm install
   npm run dev
   ```
   Open http://localhost:3000, click "Set up your shop", and try the barber and customer screens on two browser tabs.
4. **Put it online.** Push the folder to GitHub, import it at vercel.com, and add the same environment variables (set `NEXT_PUBLIC_SITE_URL` to your real address). Add your own domain in Vercel when ready.
5. **Text alerts (optional).** Create a Twilio account, buy a number, and fill in the three `TWILIO_` values. Without them the app works and simply sends no texts.

## First run: things to check

- `npm run build` should pass. If TypeScript complains, it will point to the exact line.
- Sign up a shop, then in a second browser tab open the customer link, join the line, and tap buttons on the barber screen. The customer tab should update within 5 seconds.
- Test a text with your own phone number before telling any shop about it.

## Known limits (worth fixing before charging money)

- **Alerts fire only on barber taps and new joins**, not as the clock runs down. If nobody taps, nobody is texted. A scheduled job that calls `notifyNext` every minute would fix this.
- **Texts cost money** per message through Twilio, and some countries need sender registration. Check the rules where you operate.
- **Rate limits are in memory**, so they are weak on serverless hosting. Use Redis (e.g. Upstash) for a real launch.
- **One shared PIN per shop**, no PIN reset, no barber names, no shop settings page. Chairs are called "Chair 1, 2…".
- **Phone numbers stay in the database** after a customer is seated. Add a cleanup job and a privacy policy page before launch.
- **No payments or admin area** yet. Shops are free; Stripe billing can be added later.
- Wait times assume every haircut takes the same time. Learning each barber's real average would make them more accurate.

## Files

- `supabase/schema.sql`: tables
- `src/lib/`: database, PIN login, wait-time maths, texts, rate limit
- `src/app/api/`: server endpoints
- `src/app/`: pages (customer, barber, signup, QR)
