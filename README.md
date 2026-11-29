# pnpm-cloudflare-tanstack-template

A TypeScript starter with a waitlist website, Google sign-in, a private dashboard and a REST API on Cloudflare. Uses TanStack Start, Drizzle, D1, R2 and Composables v6. Both frontends load the Kumo preset from `@leitware/composables/presets/kumo.css` through `packages/shared/src/styles.css`.

[Live example](https://devtemplate.leitware.com) · [Beginner setup](docs/getting-started.md) · [Integration verification](docs/verification.md)

The tracked root `.env.store` contains **dotenvx-encrypted settings** for local, test, and production environments. Keep `.env.keys` private. `pnpm setup:local` decrypts local settings into the ignored `apps/api/.dev.vars` file used by Wrangler; CI and pre-commit reject plaintext tracked settings.

## Run locally

Install [Node.js 26.12.0](https://nodejs.org/en/download) and [Git](https://git-scm.com/downloads), then run:

```bash
git clone https://github.com/rowanhen/pnpm-cloudflare-tanstack-template.git my-project
cd my-project
nvm install
nvm use
npm install --global pnpm@10.34.7
pnpm install
pnpm dev
```

The repository pins Node 26.12.0 in `.nvmrc` and pnpm 10.34.7 in `package.json`. `pnpm install` also installs the pinned Node runtime for project scripts. The `nvm` commands use [Node Version Manager](https://github.com/nvm-sh/nvm); if you install Node directly, use the pinned version and skip those two commands. Run commands from the repository root. Leave `pnpm dev` running and open:

| App       | Local address                    | What works first                                    |
| --------- | -------------------------------- | --------------------------------------------------- |
| Marketing | http://localhost:3000            | Waitlist, guest test checkout, public pages and SEO |
| Dashboard | http://localhost:3001            | Sign-in page; Google setup unlocks private examples |
| API       | http://localhost:8787/api/health | Worker REST API and local D1/R2 storage             |

Local D1 and R2 need no Cloudflare account. `pnpm dev` creates local secrets and applies migrations. No provider keys are bundled. Google, Stripe, PostHog and email each need their own setup; an unavailable provider does not stop the waitlist from saving.

## Examples

- Google login, D1 users/sessions and a protected dashboard.
- Private todos, file uploads/downloads, scoped API keys and rate limits.
- Public Stripe **test** products and guest checkout on marketing; authenticated credit checkout and one-credit API requests in the dashboard.
- Optional Cloudflare email and consent-based PostHog analytics, masked replay and error reporting.
- Waitlist success, verified checkout status, custom 404/error pages and marketing SEO.

Start with the [step-by-step guide](docs/getting-started.md). The [verification guide](docs/verification.md) separates tested application behavior from live provider checks and records the maintained demo's remaining setup.

For account credentials, local payments, Google callbacks and a repeatable new-project workflow, follow [Connect the providers](docs/provider-setup.md).

## Test and deploy

```bash
pnpm exec playwright install chromium # once, before the first browser test
pnpm api:generate # after changing OpenAPI contracts
pnpm check        # lint, formatting, migrations, unit/API tests, types, builds and browser tests
pnpm validate     # alias for pnpm check
```

Project-wide lint rules live in [`lint/rules`](lint/rules). `prevent-markdown-docs` runs alongside Oxlint from `pnpm lint`, since Oxlint scans JavaScript and TypeScript rather than Markdown files.

Oxlint flags each comment in hand-written JavaScript and TypeScript for review. Keep brief context about constraints and decisions. The separate Oxlint rule `project/no-stale-todo` reports an error when Git blame attributes a TODO marker line to a commit more than 30 days old. New, uncommitted TODOs receive the ordinary comment warning.

`pnpm lint:publishing` checks the public marketing site's icon set, web manifest, crawler resources, agent discovery files, and required discovery and API contract tests. Marketing and dashboard each need their own default `/og.png`. Both preview images and the crawler resources can be static assets or TanStack file routes. The favicon check rejects exact copies of the stock Vite and React SVG artwork. The homepage Link header is enforced separately by Oxlint.

Marketing and dashboard generate 1200 × 630 previews from the shared Satori template and Composables theme on dev startup and build. In either app’s `src/lib/og-images.ts`, add an override with a unique lowercase slug, title, and description. A key such as `/$locale/guides/getting-started` covers the route, while `/en/guides/getting-started` takes precedence for that specific parameter value. Other pages use the app default. The generator owns `public/og.png` and the PNGs under `public/og/`. Keep the generated artwork with its source changes.

CI runs lint, Vitest unit and Worker integration tests, type checks, builds and Playwright browser regression tests. The Worker tests include Cloudflare's Vitest plugin for runtime and binding checks, plus HTTP integration tests against an isolated local Worker. On main, a separate job deploys the verified build when Cloudflare Actions settings are configured. See the [Wrangler deployment guide](docs/manual-deployment.md#github-actions-deployment). Cloudflare resources, secrets and provider accounts use their native tools; this template does not maintain its own provisioning or teardown framework. Live provider checks are described in [verification](docs/verification.md).

## Guides

| Task                                              | Guide                                               |
| ------------------------------------------------- | --------------------------------------------------- |
| Project structure and adding typed API features   | [One-page architecture guide](docs/architecture.md) |
| First project, pages and deployment               | [Getting started](docs/getting-started.md)          |
| Google client, callback URLs and sign-in problems | [Google sign-in](docs/google-sign-in.md)            |
| Test cards, custom checkout and webhooks          | [Payments](docs/payments.md)                        |
| Charge credits for a private REST endpoint        | [Pay per request](docs/pay-per-request.md)          |
| D1 types, migrations and Cloudflare email         | [Data and email](docs/data-and-email.md)            |
| Analytics, session replay and API errors          | [PostHog](docs/observability.md)                    |
| Agent workflow and provider access                | [Agent setup](docs/agent-setup.md)                  |
| Component conventions, folders and REST routes    | [Code and API reference](docs/reference.md)         |

Start with the [one-page structure guide](docs/architecture.md). The [detailed API walkthrough](docs/api-architecture.md) explains the OpenAPI → Orval → Hono + Effect flow used by every application endpoint, with todos as the smallest example. Better Auth retains its provider-owned OAuth/session protocol. Add or edit feature contracts, run `pnpm api:generate`, and implement the typed entry points; routes, clients, hooks, and mocks are generated automatically.

Application code, scripts and tests are TypeScript; OpenAPI and Wrangler configuration use JSON. D1 schema types live in `@workspace/data`; validated public API types and the client live in `@workspace/contracts`. Both apps share the UI and observability packages. GitHub's required **Verify** check gates dependency auto-merges.

Storage starts with one D1 database containing all application tables, one typed client and one migration history. See [database setup and boundaries](docs/databases.md).
