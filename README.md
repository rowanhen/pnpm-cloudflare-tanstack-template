# pnpm-cloudflare-tanstack-template

A TypeScript starter with a waitlist website, email code sign-in, a private dashboard and a REST API on Cloudflare. Uses TanStack Start, Drizzle, D1, R2 and Composables v6. Both frontends load the Kumo preset from `@leitware/composables/presets/kumo.css` through `packages/shared/src/styles.css`.

[Live example](https://devtemplate.leitware.com) · [Live API health](https://api.devtemplate.leitware.com/api/health) · [Beginner setup](docs/getting-started.md) · [Integration verification](docs/verification.md)

The tracked root `.env.store` contains **dotenvx-encrypted settings** for local, test, and production environments. Keep `.env.keys` private. `pnpm setup:local` decrypts local settings into the ignored `apps/api/.dev.vars` file used by Wrangler.

## Run locally

Install [Git](https://git-scm.com/downloads) and [Node Version Manager](https://github.com/nvm-sh/nvm), then run:

```bash
git clone https://github.com/rowanhen/pnpm-cloudflare-tanstack-template.git my-project
cd my-project
nvm install
nvm use
npm install --global "$(node -p "require('./package.json').packageManager")"
pnpm install
pnpm dev
```

The repository pins Node in `.nvmrc` and pnpm in the `packageManager` field of `package.json`. If you install [Node.js](https://nodejs.org/en/download) directly, use the version in `.nvmrc` and skip the two `nvm` commands. Run commands from the repository root. Leave `pnpm dev` running and open:

| App       | Local address                    | What works first                                    |
| --------- | -------------------------------- | --------------------------------------------------- |
| Marketing | http://localhost:3000            | Waitlist, guest test checkout, public pages and SEO |
| Dashboard | http://localhost:3001            | Email code sign-in and private workspace            |
| API       | http://localhost:8787/api/health | Worker REST API and local D1/R2 storage             |

Local D1 and R2 need no Cloudflare account. `pnpm dev` creates local secrets and applies migrations. No provider keys are bundled. Stripe, PostHog and email each need their own setup; an unavailable provider does not stop the waitlist from saving.

## Examples

- Email code login, D1 users/sessions and a protected dashboard.
- Private todos, file uploads/downloads, scoped API keys and rate limits.
- Public Stripe **test** products and guest checkout on marketing; authenticated credit checkout and one-credit API requests in the dashboard.
- Cloudflare email and consent-based PostHog analytics, masked replay and error reporting.
- Waitlist success, verified checkout status, custom 404/error pages and marketing SEO.

Start with the [step-by-step guide](docs/getting-started.md). The [verification guide](docs/verification.md) separates tested application behavior from live provider checks and records the maintained demo's remaining setup.

For account credentials, local payments, email delivery and a repeatable new-project workflow, follow [Connect the providers](docs/provider-setup.md).

## Test and deploy

```bash
pnpm api:generate # after changing OpenAPI contracts
pnpm check        # lint, formatting, unit/API tests, types and builds
pnpm validate     # alias for pnpm check
```

Project-wide lint rules live in [`lint/rules`](lint/rules).

Oxlint flags each comment in hand-written JavaScript and TypeScript for review. Keep brief context about constraints and decisions. The separate Oxlint rule `project/no-stale-todo` reports an error when Git blame attributes a TODO marker line to a commit more than 30 days old. New, uncommitted TODOs receive the ordinary comment warning.

Marketing and dashboard generate 1200 × 630 previews from the shared Satori template and Composables theme on dev startup and build. In either app’s `src/lib/og-images.ts`, add an override with a unique lowercase slug, title, and description. A key such as `/$locale/guides/getting-started` covers the route, while `/en/guides/getting-started` takes precedence for that specific parameter value. Other pages use the app default. The generator owns `public/og.png` and the PNGs under `public/og/`. Keep the generated artwork with its source changes.

CI runs lint, Vitest unit and Worker integration tests, type checks and builds. The integration tests exercise the API over HTTP against an isolated local Worker with D1 and R2. On main, a separate job deploys the verified build when Cloudflare Actions settings are configured. See the [Wrangler deployment guide](docs/manual-deployment.md#github-actions-deployment). Cloudflare resources, secrets and provider accounts use their native tools; this template does not maintain its own provisioning or teardown framework. Live provider checks are described in [verification](docs/verification.md).

## Guides

| Task                                            | Guide                                               |
| ----------------------------------------------- | --------------------------------------------------- |
| Project structure and adding typed API features | [One-page architecture guide](docs/architecture.md) |
| First project, pages and deployment             | [Getting started](docs/getting-started.md)          |
| Test cards, custom checkout and webhooks        | [Payments](docs/payments.md)                        |
| Charge credits for a private REST endpoint      | [Pay per request](docs/pay-per-request.md)          |
| D1 types, migrations and Cloudflare email       | [Data and email](docs/data-and-email.md)            |
| Analytics, session replay and API errors        | [PostHog](docs/observability.md)                    |
| Agent workflow and provider access              | [Agent setup](docs/agent-setup.md)                  |
| Component conventions, folders and REST routes  | [Code and API reference](docs/reference.md)         |

Start with the [one-page structure guide](docs/architecture.md). The [detailed API walkthrough](docs/api-architecture.md) explains the OpenAPI → Orval → Hono + Effect flow used by every application endpoint, with todos as the smallest example. Better Auth retains its provider-owned OAuth/session protocol. Add or edit feature contracts, run `pnpm api:generate`, and implement the typed entry points; routes, clients, hooks, and mocks are generated automatically.

Application code, scripts and tests are TypeScript; OpenAPI and Wrangler configuration use JSON. D1 schema types live in `@workspace/data`; validated public API types and the client live in `@workspace/contracts`. Both apps share the UI and observability packages. GitHub's required **Verify** check gates dependency auto-merges.

After editing the Drizzle schema, run `pnpm --filter @workspace/data exec drizzle-kit generate` and review the generated SQL before applying it with `pnpm db:migrate`.

Storage starts with one D1 database containing all application tables, one typed client and one migration history. See [database setup and boundaries](docs/databases.md).

## Email sign-in and remote MCP

Run `pnpm dev`, open the dashboard login, and enter an email address. In local development, read the six-digit code under Email sending in [Wrangler Local Explorer](http://localhost:8787/cdn-cgi/local/explorer). For production, configure the Worker's `EMAIL` binding and set `EMAIL_FROM` to a sender on a verified Cloudflare Email Service domain.

Set `API_URL` to the public API origin, `DASHBOARD_URL` to the dashboard origin, and `SITE_URL` to the marketing origin. Include the browser origins in `ALLOWED_ORIGINS`. Apply the D1 migrations before starting the Worker. In a remote MCP client that supports OAuth dynamic client registration, connect to `<API_URL>/mcp`. Sign in on the dashboard and approve the connection once. The `workspace` grant covers every enabled tool for that user.

To publish an operation as an MCP tool, keep its feature tag first and append `mcp` (for example, `"tags": ["todos", "mcp"]`). Give the operation a description that explains its purpose, result and side effects. Orval derives the tool name from the operation ID, schemas from the contract, and behavioral hints from the HTTP method. Run `pnpm api:generate` after changing the contract. The generated tools support listing, creating, reading, updating and deleting the signed-in user's todos. The contract's API description supplies the MCP server instructions. For HTTP operations, omit `security` to inherit the session requirement, use `"security": []` for public access, or use the existing named scheme for API keys or signed Stripe webhooks.
