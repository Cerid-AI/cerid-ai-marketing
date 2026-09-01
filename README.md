# Cerid AI Marketing Site

Marketing website for [cerid.ai](https://cerid.ai) — the self-hosted, privacy-first Personal AI Knowledge Companion.

Built with Next.js 16, deployed on Vercel.

## Development

```bash
npm install
npm run dev
```

Opens at [http://localhost:3001](http://localhost:3001).

## Build

```bash
npm run build
npm run start
```

## Deployment

Deployed automatically via Vercel on push to `main`. The Vercel project is linked directly to this repository.

## Environment Variables

| Variable | Required | Where | Purpose |
|----------|----------|-------|---------|
| `NEXT_PUBLIC_SENTRY_DSN` | Yes | Vercel env | Client-side Sentry error reporting |
| `SENTRY_DSN` | Yes | Vercel env | Server-side Sentry error reporting |
| `SENTRY_AUTH_TOKEN` | Yes | GitHub secret + Vercel env | Source map uploads during build |
| `SENTRY_ENVIRONMENT` | No | Vercel env | Defaults to `production` |
| `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | No | Vercel env | Client-side environment label |
| `STRIPE_SECRET_KEY` | Yes (billing) | Vercel env | Stripe live secret key (`sk_live_…`) |
| `STRIPE_WEBHOOK_SECRET` | Yes (billing) | Vercel env | Signing secret for `/api/stripe/webhook` (`whsec_…`) |
| `STRIPE_PRICE_ID_PRO_MONTHLY` | Yes (billing) | Vercel env | Live $15/mo Pro price ID |
| `STRIPE_PRICE_ID_PRO_ANNUAL` | Yes (billing) | Vercel env | Live $144/yr Pro price ID |
| `STRIPE_PRICE_ID_ENTERPRISE_MONTHLY` | No | Vercel env | Enterprise price ID, if one is ever sold; a subscription moved to it mints an `enterprise` key |
| `STRIPE_PRICE_ID_ENTERPRISE_ANNUAL` | No | Vercel env | Same, annual |
| `CERID_LICENSE_PRIVATE_KEY` | Yes (billing) | Vercel env | Ed25519 signing key (raw32 b64) — mints license keys. Never commit. |
| `STRIPE_PORTAL_URL` | No | Vercel env | Stripe-hosted Customer Portal login link; `/billing` redirects here |
| `NEXT_PUBLIC_SITE_URL` | No | Vercel env | Canonical base for Stripe redirect URLs (defaults to `https://cerid.ai`) |

Sentry org: `cerid-ai`, project: `cerid-ai-marketing`.

## Billing

This site is the **billing host** for Cerid Pro and owns the subscription lifecycle. The
self-hosted app never talks to Stripe; it only verifies keys offline with its embedded public key.

- **`/pricing`** → `/api/checkout` creates a Stripe Checkout Session (monthly/annual, 14-day trial).
- **`/success?session_id=…`** reads the **live subscription** behind the session and mints an
  **Ed25519 license key** (signed with `CERID_LICENSE_PRIVATE_KEY`) valid to the end of the current
  billing period **plus 7 days** (`GRACE_DAYS` in `src/lib/entitlement.ts`). The same URL is the
  customer's retrieval link: after each renewal it mints a key for the new period; after a
  cancellation, a failed renewal, or a move to an unknown price it stops minting and says why.
- **`/api/stripe/webhook`** verifies the signature and records lifecycle events for the operator
  log. It cannot recall or deliver keys (keys are offline artifacts; there is no email sender or
  database here) — enforcement is the period-bound validity above. The endpoint must be
  subscribed to `checkout.session.completed`, `customer.subscription.updated`,
  `customer.subscription.deleted`, `invoice.payment_succeeded` and `invoice.payment_failed`
  (Dashboard → Developers → Webhooks → Events to send).
- **`/billing`** redirects to the Stripe-hosted Customer Portal login (`STRIPE_PORTAL_URL`) for
  self-service subscription management — no secret key or customer lookup runs in this app.

Why period-bound keys: a key cannot be taken back once issued, so its validity is the only thing
that makes cancellation mean anything. Binding it to the paid period caps a lapsed subscriber at
one period plus grace, and caps the cost of a missed webhook the same way.

A customer who loses their success link can be re-issued a key by the operator with the
internal repo's manual minter, against the subscription's email and period end.

The Stripe secret key never leaves Vercel; the self-hosted app never holds it.

## Stack

- **Framework:** Next.js 16 (App Router, Turbopack)
- **Styling:** Tailwind CSS v4, shadcn/ui
- **Icons:** Lucide React
- **Error Monitoring:** Sentry (`@sentry/nextjs`)
- **Hosting:** Vercel

## Product demo assets

Shipped under `public/` (assembled from the monorepo demo-video pipeline):

| File | Use |
|------|-----|
| `cerid-90s-demo.mp4` | Homepage + Features primary tour |
| `cerid-30s-demo.mp4` | Short sizzle (toggle on demo player) |
| `cerid-30s-demo-square.mp4` | Social square cut |
| `demo-poster.jpg` | Video poster + Open Graph image |

Rebuild and re-ship from the public monorepo:

```bash
cd ../cerid-ai/docs/assets/demo-video/sizzle/mockups
node record_v4.mjs && node record_map_snappy2.mjs && node record_wiki_trust.mjs
python3 assemble_ux_v4.py   # writes public/ on this marketing repo
```

See `cerid-ai/docs/assets/demo-video/script/SIZZLE_NARRATIVE.md`.

## Repository

This site was extracted from the `cerid-ai` monorepo (`packages/marketing/`) into its own repository at `Cerid-AI/cerid-ai-marketing`.
