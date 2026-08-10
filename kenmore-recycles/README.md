# Kenmore Recycles

A public recycling guide for Kenmore with a shareable poster and an anonymous
community poll. The app runs on Cloudflare Workers and stores poll totals in D1.

## Local development

Requirements: Node.js 22.13 or newer and a Cloudflare account.

```sh
npm ci
npm run cf-typegen
npm run dev
```

## Deploy

Wrangler automatically provisions the D1 database on the first deployment. The
poll creates its table and indexes on first use, so deployment needs no manual
database migration:

```sh
npm run deploy
```

Wrangler prints the public `workers.dev` URL after deployment.
