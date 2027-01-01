# API v1 — changelog

- 2027-01-01: Move hand analysis from `POST /admin/decks/hand-analysis` to public `POST /decks/hand-analysis` for everyone who can draw.

- 2026-12-04: Catalog errata adds the ISO `source_published_on` publication date and orders newer releases first. Import the four December 2 rulings for all eight affected card identities and their printings; retain the September rulings.

- 2026-11-16: Add public Featured decks and its service-token alias for the LRG Builder. App config exposes the curated account ID when configured.

- 2026-10-14: Add opt-in `?compact=1` on existing catalog presentation GETs. Send versions and shared printing metadata once, with lossless client expansion; default arrays, authorization, no-store native gateways, ETags and since-version behavior remain compatible. Precompute printing indexes and reuse content-validated immutable deck catalog lookups without caching player evaluations.

- 2026-10-10: Add opt-in stateless BMG builder gateway and in-process native
  builder identity, preserving player authorization and catalog access. Builder
  evaluation, candidate evaluation, draw, and JSON/TopDeck export remain no-store.

- 2026-10-06: Add opt-in database-only service/native transport aliases, verified
  application attribution, additive request fields and atomic daily application
  aggregates (V368). Preserve canonical contracts and native player operations.
  Origin TLS and zero-cache edge activation precede enabling native attribution.

One line per change. Newest first. Keep this in sync with
[`API_V1.md`](../../API_V1.md) and [`docs/openapi.yaml`](../openapi.yaml).

## Unreleased — Phase 3 (scale + docs)

- Catalog card lists include the nullable `artist` field for each printing.

- Guest-session deck IDs use opaque `guest_<uuid>` values. The originating session can enable sharing via `POST /api/v1/guest/decks/:id/share`. The corresponding public GET provides a read-only view until the deck expires.
- Personal and Guest deck lists accept `include=cardNames` for the deck search UI. Existing requests retain their response shape.

- Added self-service `POST /api/v1/users/topdeck`, public `GET /api/v1/users/:userId/profile`,
  and nullable `topdeckHandle` on current-user responses. Handles are user supplied;
  no TopDeck authentication, verification, or synchronization is performed.

- M8 adds authoritative Collection cards/totals/capabilities in authenticated `GET /api/v1/collections/me/view` and bounded public stateless `POST /api/v1/collections/evaluate`. Guest persistence stays device-local; failures retain inputs and never fabricate totals. Catalog presentation is explicitly read-scoped through both service adapters. Development harness adapter basenames survive native links and deep reloads; no production service activation.

- M7 adds server-only random draw, export, bounded grid summaries and ADMIN hand analysis; retires browser rule kernels and backend source imports from module delivery. Preview results bind exact input/revision; cancellation protects newer input. Adds atomic owned/Guest JSON import with pre-resolution, transactional rollback and explicit uncertain-acknowledgement errors. Catalog presentation declares missing foil projections; public previews remain read-scoped. Private frontend ESM/types/fonts/asset delivery and an independent compiled consumer are preparation, with no package publication or rebrand.

- M4 adds public stateless `POST /api/v1/decks/candidates/evaluate`: server-resolved Add Cards usability/reasons, editor quantity ceilings and mission threshold. It is read-scoped, bounded and no-store; it grants no deck-write authority. Add Cards rejects stale responses and exposes retry on failure.

- M4 adds thirteen read-only `/api/v1/catalog/presentation/<type>` paths carrying server-derived grouping, printing/default selection, aliases and character associations. Raw catalog contracts remain unchanged. Database Add to Deck now publishes the returned authoritative deck snapshot before normal navigation, preventing a cached editor from hiding the newly added card.

- Added optional, disabled-by-default `POST /api/v1/service-auth/token` with private confidential-client configuration, separate application/player identity, explicit scopes, short TTL, revocation/rotation, client/IP limits and redacted audit. Added server adapters for Excelsior and the future host with local fixture mounts and configurable browser transport. Existing direct cookie/JWT API clients and login UX remain compatible; production credential provisioning is separate. See [SERVICE_ACCESS.md](SERVICE_ACCESS.md).

- User Analytics deck averages now exclude the sample starter-deck copy automatically
  assigned during signup; total, legal, and Limited deck inventory counts remain unchanged.
- Added `GET /api/v1/community/preconstructed-decks` and the Community page's
  Preconstructed tab. Two deterministic migrations seed the four Skybound and four ERB
  starter decks as public Limited decks using set-number/non-foil printing resolution; the
  grouped response uses canonical friendly set names, preserves release and workbook order, and
  supports viewer favorites. The Skybound group also includes an ordered featured precon-upgrade
  recommendation row sourced from four stable public deck UUIDs.
- Added current-user-owned Saved Database Views under `/api/v1/saved-database-views`:
  strict versioned state, list/create/rename/pin/delete/bulk-delete, private
  cache headers, non-enumerating ownership failures, and a transactionally enforced
  50-view cap. Eligibility is temporarily ADMIN-only behind a replaceable centralized policy.
- Expanded the User Analytics Pacific-hour distribution with an all-known-history
  total and per-hour counts alongside the rolling 24-hour values. The paired radar
  series use the same aggregate, identifier-free telemetry table; the historical
  series begins with the V341/V342 known-last-login backfill and is not presented as
  complete pre-telemetry history.
- Expanded `GET /api/v1/admin/user-analytics` with unique standard accounts signed in
  during the last 24 hours, accounts inactive over 30 days (including never-signed-in
  accounts), cumulative API request share across Home/Database/Decks/Collection, and a
  privacy-bounded rolling-24-hour Pacific login distribution. Login-hour counters begin
  collecting after migration V340 and store no user identifiers; V341 seeds the first
  window's earlier hours from existing most-recent-login timestamps.
- Collection GET responses now emit `Cache-Control: private, max-age=0, must-revalidate`
  and `Vary: Cookie`, preventing CloudFront's default one-day TTL from restoring stale
  quantities after a successful collection mutation.
- Added `GET /api/v1/admin/biz-ops-dashboard` and the ADMIN-only `/admin/biz-ops`
  React view. The endpoint aggregates the committed AWS cost ledger into finalized invoice
  history, the current Cost Explorer estimate, year-to-date totals, service share, rolling
  twelve-month per-service invoice-row trends, and the latest weekly digest without exposing the source CSV or
  ingestion identifiers.
- Deck-card bulk replace accepts optional zero-based `displayOrder`, and deck detail reads return cards in that stable order. The deck editor uses it to persist character arrangement and keep every deck-preview carousel in character → location → battleground order.
- Added authenticated `POST /api/v1/feedback` for bug reports and feature/change
  requests. The endpoint validates and rate-limits submissions, sends them to
  `kyle@excelsior.cards` through SES with the authenticated sender's resolved
  display name and email address, and does not persist feedback text.
- Added `GET /api/v1/admin/user-analytics` and the admin-only `/admin/user-analytics`
  React view. The endpoint returns de-identified aggregate acquisition, authentication,
  login-recency, deck inventory, deck legality, per-user deck average, collection adoption,
  and average owned-card metrics; it excludes the community/tournament utility accounts.
- **`decks.is_valid` is now server-authoritative.** Deck card mutations
  (`POST`/`PUT`/`DELETE /api/v1/decks/:id/cards`) recompute the full deck legality
  via `DeckValidationService` and persist `is_valid`, and `importDeckFromExport`
  does the same. Previously the column was only written when a client explicitly
  PUT it, so deck tiles and the community feed (which filters `is_valid = true`)
  could disagree with the editor's live validation. Run
  `npm run backfill:deck-validity` once to correct historical rows.
- **Community decks, favorites, public profiles, display names** (V2 UI). New endpoints:
  `GET /api/v1/community/decks` (`?search=`), `GET /api/v1/users/:userId/public-decks`,
  `GET /api/v1/decks/favorites`, `POST`/`DELETE /api/v1/decks/:id/favorite`, and
  `POST /api/v1/users/display-name`. Deck metadata gains `is_private` (default `true`);
  `PUT /api/v1/decks/:id` accepts `is_private`. Community/profile/favorites list items add
  `ownerDisplayName` + `isFavorited`. Backed by migrations V284 (`users.display_name`),
  V285 (`decks.is_private`), V286 (`deck_favorites`), V287 (curated accounts public).
- `POST /api/v1/users/change-email` and `POST /api/v1/users/change-password` — self-service
  account updates for USER/ADMIN (session cookie). Google-linked accounts cannot
  change email (`GOOGLE_EMAIL_LOCKED`) or password (`GOOGLE_PASSWORD_LOCKED`).
- V1 envelopes now include backwards-compatible top-level `success` and optional
  `error` / `message` fields while preserving canonical `data`, `meta`, and
  `errors`. New clients should continue to use HTTP status and `errors[]`.
- `GET /api/v1/catalog/*` and `GET /api/v1/dbv/sets` now emit
  `Cache-Control: public, max-age=300, stale-while-revalidate=3600` plus a
  strong `ETag`, and honor `If-None-Match` for 304 responses. Meta envelope
  now includes `catalogDataVersion` and `catalogLastUpdated`. See
  [`API_V1_CATALOG_CACHING.md`](API_V1_CATALOG_CACHING.md).
- Optional `?since_version=<n>` query parameter accepted on catalog routes;
  currently a no-op filter but clients can use the response
  `meta.catalogDataVersion` to decide when to refresh.
- CloudFront now has ordered cache behaviors for `/api/v1/catalog/*` and
  `/api/v1/dbv/sets`. Authorization is not forwarded; responses are global.
- `compression` middleware added so responses negotiate gzip/brotli.
- OpenAPI 3 stub published at [`docs/openapi.yaml`](../openapi.yaml).
- New docs: [`API_V1_IMAGE_CONTRACT.md`](API_V1_IMAGE_CONTRACT.md),
  [`API_V1_ERROR_CATALOG.md`](API_V1_ERROR_CATALOG.md),
  [`API_V1_OPENAPI.md`](API_V1_OPENAPI.md), this changelog.

## Phase 2 (auth + audit)

- Refresh token flow: `POST /api/v1/auth/login` now optionally returns
  `refreshToken` and `refreshExpiresInSeconds`; access-token TTL reduced to
  `15m` (`JWT_ACCESS_TTL`). `POST /api/v1/auth/refresh` rotates tokens;
  `POST /api/v1/auth/logout` revokes the supplied refresh token. Reuse of a
  rotated refresh token revokes the entire family.
- Bearer JWT is now accepted on `/api/v1/decks/*` and
  `/api/v1/collections/*` in addition to session cookies. Kill switch:
  `DISABLE_BEARER_DECKS_COLLECTIONS=1`.
- New `api_access_log` table + async middleware logs every `/api/v1/*`
  request's `user_id`, `route_key`, `method`, `status`, `ip`, `request_id`,
  `ts`. Retention: 90 days.
- Zod validation on v1 request bodies via `parseV1Body`; errors come back
  as `VALIDATION_ERROR` with `errors[].field`.
- Consolidated per-user / per-IP rate limits with `X-RateLimit-*` headers
  and `RATE_LIMITED` 429s. Kill switches: `DISABLE_V1_RATE_LIMIT=1`,
  `LEGACY_RATE_LIMITS=1`.

## Phase 1 (security hygiene)

- CORS allowlist middleware (`ALLOWED_ORIGINS` env).
- `helmet` security headers (HSTS, `X-Content-Type-Options`,
  `Referrer-Policy`, `X-Frame-Options`). CSP intentionally omitted.
- Request-ID middleware: echoes or generates `X-Request-Id`.
- Structured logging via `pino` / `pino-http` with `request_id`.
- `/health` split into `/health/live` (public, minimal) and `/health/deep`
  (ADMIN-only). Backward-compatible `/health` route preserved.
- RDS security group closed: PostgreSQL ingress restricted to the EC2
  application SG and an optional `var.rds_admin_cidrs` allowlist.
- Application secrets moved to SSM Parameter Store where feasible.

## Phase 0 (HTTPS)

- ACM certificate for `excelsior.cards` + `www.excelsior.cards` in
  `us-east-1`, wired into CloudFront.
- CloudFront `viewer_protocol_policy = "redirect-to-https"`.
- `origin.excelsior.cards` subdomain added to break the CloudFront DNS
  loop.
- Express trusts the proxy, session cookies are `Secure` +
  `SameSite=strict` in production.
- `APP_CDN_BASE` is HTTPS.

- Milestone 3: added public stateless `POST /decks/evaluate`, compatibility metrics, echoed revision/catalog/rule versions, explicit unavailable state, and server-owned Guest/save validity. No persistence or new format policy.

- M3: attach exact-input evaluation to single-deck loads and saved/Guest creation/edit responses; metadata updates return actual cards; unavailable stats leave readable decks unchecked; immediate unsaved preview replaces the one-second delay.

M7 local regression also corrects Guest list serialization: retain the persisted Limited flag and calculate session-deck threat through the authoritative evaluator. Summary evaluation failure returns an explicit list failure rather than a fresh incorrect threat value.

## Owner selection account extension

The enabled confidential account gateway adds POST `/api/service/account/v1/decks/import`, `/decks/delete` and `/decks/metadata` with exact aliases. Import accepts operationId UUID, name and the native JSON/TopDeck exportData contract; complete server resolution precedes one atomic snapshot/receipt. Unresolved imports return data `{ok:false,code,message,unresolved}` with no write. Delete and metadata require operationId, deckId and the opaque microsecond expectedUpdatedAt token; metadata allows name, description and isPrivate. Ownership is reconstructed from the authenticated player, never input. Conflicts return409, wrong owners403, missing decks404, invalid bodies400, and unavailable storage503. Receipts survive deck deletion; retrying a prior successful operation returns its original result without resurrecting data.

Account GET `/decks` now returns rich owner snapshots (metadata, art-only ordered cards, fresh server evaluation, grid and missionSetName) using one bulk SQL statement and one catalog resolution. A missing evaluation is unavailable, not confirmed legality. Full snapshots retain description/visibility and ordinary saves preserve omitted fields. New stateless POST `/api/v1/decks/import/prepare` and its confidential deckbuilder alias accept native import input and return resolved draft/evaluation or unresolved diagnostics, with no player or persistence. Old routes remain compatible.
