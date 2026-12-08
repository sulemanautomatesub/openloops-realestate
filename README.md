# @sulemanautomates/openloops-realestate

[![npm version](https://img.shields.io/npm/v/@sulemanautomates/openloops-realestate)](https://www.npmjs.com/package/@sulemanautomates/openloops-realestate)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![CI](https://github.com/sulemanautomatesub/openloops-realestate/actions/workflows/ci.yml/badge.svg)](https://github.com/sulemanautomatesub/openloops-realestate/actions/workflows/ci.yml)
[![Publish (provenance)](https://github.com/sulemanautomatesub/openloops-realestate/actions/workflows/publish.yml/badge.svg)](https://github.com/sulemanautomatesub/openloops-realestate/actions/workflows/publish.yml)

A small, well-made **lead-qualification concierge for real-estate brokerages**, built on the [openloops](https://github.com/jbarcosdev/openloops) agent harness.

`openloops` is the chassis: persistence, tool validation, guardrails, MCP trust and the AGI loop. This package is a body for it — the tools, guards and skill a brokerage concierge agent actually needs, with the domain logic deliberately kept **pure, offline and unit-tested** so it runs without MongoDB, a model or an API key.

> Built as the technical exercise for a *TypeScript Developer, AI Agents* role: an open-source package that implements `openloops`, published to npm from GitHub Actions with the **Provenance** badge.

---

## Install

```bash
npm install openloops nanosaas @sulemanautomates/openloops-realestate
```

`openloops` and `nanosaas` are the harness and its identity layer; this package is the body on top.

## Quick start

```ts
import { createRealEstateConciergeAgent } from '@sulemanautomates/openloops-realestate/agent'
import { Actor } from 'nanosaas/common'

const catalog = [
  { id: 'DM-101', dealType: 'sale', propertyType: 'apartment', price: 1_850_000, bedrooms: 2, bathrooms: 3, areaSqft: 1_340, location: 'Dubai Marina' },
  { id: 'PG-201', dealType: 'sale', propertyType: 'villa', price: 6_200_000, bedrooms: 4, bathrooms: 5, areaSqft: 4_900, location: 'Palm Jumeirah' },
]

const agent = createRealEstateConciergeAgent({ catalog })
// agent.addTool(/* your app's tools */)
// agent.addGuard(/* your app's guards */)

const actor = Actor.fromClaims({ userId })
const result = await agent.run({
  input: { message: 'Looking for a 2 bedroom apartment under AED 2M in Dubai Marina, ready to visit' },
  actor,
})
```

`createRealEstateConciergeAgent` returns a plain `Agent` (from `openloops/core`) wired with:

| Subpath | Exports |
| --- | --- |
| `…/tools` | `formatAedPriceTool`, `leadScoreTool`, `makeSearchListingsTool`, `makeCompareListingsTool` |
| `…/guardrails` | `blockCardNumbersGuard`, `blockDepositOverChatGuard` |
| `…/skills` | `extractLeadProfileSkill` |
| `…/agent` | `createRealEstateConciergeAgent`, plus re-exported `Agent`/`AgiLoop` |
| `.` | the pure domain logic (`searchListings`, `compareListings`, `scoreLead`, `formatAed`, types & constants) |

## Tools

Everything an agent does here is a function you can unit-test without a model. Tool arguments are validated by the harness against a **closed** schema (`additionalProperties: false`), and replies are small so the prompt stays cheap.

| Tool | Params | Returns |
| --- | --- | --- |
| `formatAedPriceTool` | `amount` | `{ full: 'AED 1,850,000', short: 'AED 1.85M' }` |
| `makeSearchListingsTool(catalog)` | `deal_type`, `property_type`, `max_price`, `min_bedrooms`, `location`, `max_results` | Filtered listings, cheapest first, digested to 8 fields |
| `makeCompareListingsTool(catalog)` | `ids[]` | Up to 4 listings side by side |
| `leadScoreTool` | `intent`, `budget_max`, `timeline_months`, `ready_for_visit`, … | `{ score, label, reasons[] }` |

**`scoreLead` is a pure, transparent rule engine (0–100)** — no model involved, so a broker can explain why a buyer is a `priority`:

```
selling intent ............ +20
budget ≥ AED 5M ........... +30
moving within 3 months .... +25
ready to visit ............ +15
matching listings in stock  +10
→ 90 → "priority"
```

## Guardrails

The concierge refuses what a brokerage chat should never receive — the same spirit as `openloops`' own guards, tuned for this domain:

- **`blockCardNumbersGuard`** — blocks full Visa / Mastercard / Amex / Discover numbers and bare CVVs. Card details belong on a payment page, never in a listing chat.
- **`blockDepositOverChatGuard`** — blocks a buyer asking the bot to take a deposit or transfer a fee inside the chat, and redirects them to the agent's verified payment link.

Both are plain `Guard` instances; call `.withReply(...)` to localize the message without changing the logic.

## Skill

- **`extractLeadProfileSkill`** — an LLM-backed `Skill` that turns a free-form opening message into a strict-JSON `LeadProfile` (`intent`, `budgetMin/Max`, `timelineMonths`, `preferredLocations`, `preferredBedrooms`, `propertyType`, `readyForVisit`, `contactPreference`). It is instructed to **never invent** budget/timeline/locations that the user did not state, and its output schema matches the `score_lead` tool, so a loop can qualify and score with the same data contract.

## Design notes

- **Pure domain, thin harness.** All rules live outside `openloops` (`src/listings.ts`); the tools, guards and factory only adapt those rules to the harness. Tests run in CI with no database and no network.
- **Small prompts.** Listings are digested to 8 fields and capped, and tools return counts + top results — the model reads less, so providers' caches work better (the same reason `openloops` keeps its prompt small).
- **Closed schemas.** Unknown tool arguments are rejected by the harness, so the model cannot sneak unchecked inputs through.

## Scripts

```bash
npm run typecheck   # tsc --noEmit
npm test            # vitest run — 33 tests, offline
npm run build       # tsup: ESM + CJS + d.ts on package.json exports
npm run snapshot    # npm pack --dry-run
```

## Publishing with Provenance

`.github/workflows/publish.yml` follows the same pattern as `openloops` itself:

- Tag push (`v*`) → `npm install` → `npm test` → `npm run build` → `npm publish --provenance --access public`.
- `permissions: { contents: read, id-token: write }` lets GitHub sign the package with OIDC so npm shows the **Verified Provenance** badge.
- The publishing credential is an npm **automation token** stored only as the `NPM_TOKEN` repo secret — it never appears on a developer machine or in a chat.

## Scope & honesty

This is a **concept/demo** built for the hiring exercise. The catalog is an illustrative sample, not a live inventory; `AgiLoop` replaces the real model wiring you configure on your side, and any broker would bring their own listings source. Everything advertised here — the tools, the guards, the score — is real, offline-tested code.

## License

MIT
