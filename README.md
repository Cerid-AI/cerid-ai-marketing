# Cerid AI public site

The public page for [cerid.ai](https://cerid.ai). A portfolio excerpt of the repository. There is no subscription. Mail about the project, including the work itself, goes to hello@cerid.ai.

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
| `NEXT_PUBLIC_SITE_URL` | No | Vercel env | Canonical site URL (defaults to `https://cerid.ai`) |

Billing variables (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_ID_*`, `STRIPE_PORTAL_URL`, `CERID_LICENSE_PRIVATE_KEY`) are unused. Remove them from the Vercel project. In Stripe, confirm there is no active subscription, then deactivate the old prices, the customer portal, and the webhook aimed at `/api/stripe/webhook`. That route now returns 200 and discards the body so a leftover endpoint does not retry. It does not mint a key.

Sentry org: `cerid-ai`, project: `cerid-ai-marketing`.

## Contact

`/contact` is the mailbox. `hello@cerid.ai` is forwarded and is the address for a note about the project, including an offer for the work. `security@cerid.ai` is for a vulnerability report. `support@`, `privacy@`, and `contact@` are not accepted by the forwarder.

`/pricing` and `/pro` stay as URLs. Released binaries redirect `/pro` to `/pricing`, and that page carries the same note as `/contact`. `/billing` redirects to `/contact`. `/success` does not mint a key.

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
