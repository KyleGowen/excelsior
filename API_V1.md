# HTTP API v1 (`/api/v1`)

Database-only application gateways are opt-in transport aliases of existing reads.
BMG uses POST /api/service/v1/service-auth/token and the X-Excelsior-Service-Authorization
Bearer header on GET /api/service/v1/catalog/presentation/{type}, /catalog/foil-card-map,
/dbv/sets and /config/app. The native Database uses /api/apps/excelsior followed by
the canonical /api/v1 path; its identity is verified inside the server, preserving
player cookies/IP and existing UI. Account, saved-view, arbitrary deck and
collection operations are outside these gateways. Presentation, ETag, since_version and image paths
are unchanged; config/app retains its existing bare JSON shape plus the public
databaseServiceAdapter boolean. All gateway responses are no-store, including
304 and errors; production service transport requires origin HTTPS. See
[rollout and rollback](docs/current/DATABASE_SERVICE_ROLLOUT.md).

Builder-only access uses the same confidential service-token issuance. BMG catalog
reads keep the gateway above; POST `/api/service/deckbuilder/v1/decks/evaluate`,
`/decks/candidates/evaluate`, `/decks/draw` and `/decks/export` require `decks:read`
and delegate to the existing stateless handlers. Bodies are bounded to 256 KiB;
no account, guest-deck, saved-deck, favorite or admin operation is exposed. The
service gateway strips player cookies/authorization and never creates a player.
All outcomes are no-store, and production requires HTTPS. Featured decks uses
`GET /api/service/v1/decks/featured` with `decks:read` through the BMG read
gateway. This permits only the fixed curated list and requires no player session.

Opt-in native builder requests use `/api/apps/excelsior-deckbuilder` followed by
the canonical `/api/v1` path. Server-managed excelsior-web identity preserves
player credentials, ownership checks, Guest-session rules and existing IP limits.
The public `deckbuilderServiceAdapter` config boolean is false until both builder
flags are enabled. Unknown operations are denied; safe route templates feed the
existing access-log/application-count tables. The direct API is unchanged.
See [builder handoff](docs/current/BMG_DECKBUILDER_PORT_HANDOFF.md) for activation.

Versioned JSON API for Excelsior. **Legacy** routes remain documented in [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

## Conventions

### Base URL

- Local: `http://localhost:8085` (or `PORT`) + prefix `**/api/v1`**.

### Authentication

- **Bearer JWT:** `Authorization: Bearer <access_token>` for protected v1 routes.
- **Login:** `POST /api/v1/auth/login` with JSON body `{ "username", "password" }` returns an access token. Password verification uses the **same** server stack as `POST /api/auth/login` (no separate hashing implementation).
- **Session cookie (`sessionId`):** Routes that use session auth (e.g. decks, collections, guest decks, admin, DBV backgrounds) accept the same cookie as legacy `/api/`*. If the session is missing or invalid, the server responds with **401** and the standard v1 envelope: `data: null`, `errors: [{ "code": "UNAUTHORIZED", "message": "..." }]`.

**Route auth matrix — which credential each endpoint family accepts:**

| Route family | Session cookie | Bearer JWT | Notes |
| ------------ | :------------: | :--------: | ----- |
| `POST /api/v1/auth/login` | — | — | Open — returns access + refresh tokens |
| `POST /api/v1/auth/refresh` | — | — | Open — accepts refresh token in body |
| `GET /api/v1/auth/me` | ✓ | ✓ | Returns current user; 401 if not authed |
| `POST /api/v1/auth/logout` | ✓ | ✓ | Clears session / revokes refresh token |
| `GET /api/v1/catalog/*` | ✓ (optional) | ✓ (optional) | Unauthenticated allowed (guest catalog reads) |
| `GET /api/v1/dbv/*` | ✓ (optional) | ✓ (optional) | Same as catalog |
| `GET /api/v1/recent-updates` | ✓ (optional) | ✓ (optional) | Same as catalog |
| `GET /api/v1/config/app` | — | — | Open — no auth required |
| `GET /api/v1/decks/featured` | — | — | Public read. Service tokens require `decks:read`. |
| `GET /api/v1/decks/:id` (+ `/full`) | ✓ (optional) | ✓ (optional) | Any persistent deck readable by direct URL |
| `GET /api/v1/decks` (list), `/stats`, `/community`, `/tournament` | ✓ | ✓ | Auth required |
| `POST/PUT/DELETE /api/v1/decks*` | ✓ | ✓ | Owner only; GUEST→403 |
| `GET /api/v1/community/decks` | ✓ (optional) | ✓ (optional) | Public read; guests allowed (`isFavorited:false`) |
| `GET /api/v1/users/:id/public-decks` | ✓ (optional) | ✓ (optional) | Public read; guests allowed |
| `GET /api/v1/decks/favorites` | ✓ | ✓ | USER/ADMIN; guests→401/403 |
| `POST/DELETE /api/v1/decks/:id/favorite` | ✓ | ✓ | USER/ADMIN; guests→403; cannot favorite own |
| `POST /api/v1/users/display-name` | ✓ | — | USER/ADMIN; GUEST→403 |
| `POST /api/v1/users/topdeck` | ✓ | — | USER/ADMIN; GUEST→403; self-service only |
| `GET /api/v1/users/:userId/profile` | ✓ (optional) | ✓ (optional) | Public profile allowlist; no-store |
| `POST /api/v1/feedback` | ✓ | — | Any authenticated role; 5 submissions/minute |
| `GET /api/v1/guest/decks/:id/share` | — | — | Read-only view of an explicitly shared Guest deck |
| Other `/api/v1/guest/decks*` | ✓ (GUEST only) | ✗ | GUEST role required; wrong role→403 |
| `/api/v1/collections/me*` | ✓ | ✗ | USER/ADMIN; GUEST→401 (no collection) |
| `/api/v1/saved-database-views*` | ✓ | ✓ | Current-user-owned records; temporarily ADMIN-only via centralized eligibility policy |
| `/api/v1/admin/*` | ✓ | — | ADMIN role required; other roles→403 |

Bearer support on decks/catalog can be disabled server-side via `DISABLE_BEARER_DECKS_COLLECTIONS=1`. For a complete guide including token lifetimes, cookie names, and the GUEST session flow, see [docs/current/FRONTEND_AUTH_AND_SESSION.md](docs/current/FRONTEND_AUTH_AND_SESSION.md).

### JSON envelope

All v1 JSON responses use:

```json
{
  "data": {},
  "meta": {},
  "errors": [],
  "success": true
}
```

- `**data`:** payload on success; may be `null` on error.
- `**meta`:** optional. Always carries `requestId` (echoed `X-Request-Id`). On catalog / DBV-support responses it also carries `catalogDataVersion` and `catalogLastUpdated` (see [Caching & conditional GET](#caching--conditional-get)).
- `**errors`:** array of `{ "code": string, "message": string, "field"?: string }`. Do not echo raw user input in messages. The full list of stable `code` values is catalogued in `[docs/current/API_V1_ERROR_CATALOG.md](docs/current/API_V1_ERROR_CATALOG.md)`.
- `**success`:** backwards-compatible boolean derived from HTTP status and `errors`. New clients should prefer HTTP status plus `errors`.
- `**error` / `**message`:** optional backwards-compatible strings for older session-era clients and integration tests. New clients should prefer `errors[].message` and typed response DTOs.

### Status codes


| Code | Use                           |
| ---- | ----------------------------- |
| 200  | Success                       |
| 201  | Resource created              |
| 202  | Accepted for delivery          |
| 400  | Validation / bad request      |
| 401  | Missing or invalid auth       |
| 403  | Authenticated but not allowed |
| 409  | Resource limit/conflict       |
| 429  | Rate limited                  |
| 500  | Server error                  |


---

## Table of contents

1. [Auth](#auth)
2. [User account](#user-account)
3. [Feedback](#feedback)
4. [DBV catalog](#dbv-catalog)
5. [DBV support](#dbv-support)
6. [Recent updates](#recent-updates)
7. [User decks (list)](#user-decks-list)
8. [User decks (create + validate)](#user-decks-create--validate)
9. [User decks (single: get, full, update, delete)](#user-decks-single-get-full-update-delete)
10. [User decks (cards)](#user-decks-cards)
11. [User decks (UI preferences)](#user-decks-ui-preferences)
12. [Community, favorites, and public profiles](#community-favorites-and-public-profiles)
13. [Guest decks (session memory)](#guest-decks-session-memory)
14. [Collections (current user)](#collections-current-user)
15. [Saved database views](#saved-database-views)
16. [Admin](#admin)
17. [Image URL contract](#image-url-contract)
18. [Caching & conditional GET](#caching--conditional-get)
19. [Error catalog](#error-catalog)
20. [Changelog](#changelog)
21. [Deprecation policy](#deprecation-policy)

---

## Auth

### `POST /api/v1/auth/login`

**Auth:** None.

**Request model:** `[src/api/http/models/auth/LoginRequestBody.ts](src/api/http/models/auth/LoginRequestBody.ts)`

**Body:**

```json
{ "username": "kyle", "password": "test" }
```

**Response 200** (`data`):

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresInSeconds": 900,
  "refreshToken": "<jwt>",
  "refreshExpiresInSeconds": 2592000,
  "user": {
    "id": "uuid",
    "username": "kyle",
    "role": "USER"
  }
}
```

Access token TTL defaults to 15 minutes (`JWT_ACCESS_TTL`), refresh token TTL to 30 days (`JWT_REFRESH_TTL_SECONDS`). When `DISABLE_AUTH_REFRESH=1` is set the `refreshToken` / `refreshExpiresInSeconds` fields are omitted (legacy shape, pre-Phase-2).

**Response 400:** `errors` include validation (e.g. missing username/password).

**Response 401:** invalid credentials — generic message, no per-field hint.

**Response 429:** too many login attempts from this IP (sliding window).

**Response 500:** server failure.

See `[docs/current/API_V1_AUTH_REFRESH.md](docs/current/API_V1_AUTH_REFRESH.md)` for the full rotation + reuse-detection contract.

---

### `POST /api/v1/auth/refresh`

**Auth:** None (refresh token carried in the JSON body).

**Body:**

```json
{ "refreshToken": "<jwt>" }
```

**Response 200:** same shape as `POST /auth/login`. The supplied refresh token is revoked and a new one is issued, chained via `rotated_from_jti`.

**Response 400:** missing or malformed `refreshToken`.

**Response 401:** `REFRESH_INVALID` (bad token), `REFRESH_EXPIRED` (past `expires_at`), `REFRESH_REUSED` (already-rotated token — the whole family is revoked).

**Response 501:** `REFRESH_DISABLED` (the `DISABLE_AUTH_REFRESH=1` kill switch is set).

---

### `GET /api/v1/auth/me`

**Auth:** Bearer access token.

**Response 200:**

```json
{
  "data": {
    "id": "uuid",
    "username": "kyle",
    "email": "user@example.com",
    "role": "USER",
    "lastLoginAt": "2026-04-03T10:00:00.000Z"
  },
  "meta": {},
  "errors": []
}
```

**Response 401:** missing/invalid/expired token.

---

### `POST /api/v1/auth/logout`

**Auth:** None (refresh token optionally carried in the JSON body). Bearer access token is also accepted but not required — the server identifies the session by `refreshToken`.

**Body (optional):**

```json
{ "refreshToken": "<jwt>" }
```

**Behavior:** When `refreshToken` is present and valid, the server revokes the matching row in `refresh_tokens` synchronously. When absent or invalid, the call is a no-op. Access token invalidation is still the caller's responsibility (short TTL + no server-side denylist).

**Response 200:**

```json
{ "data": { "loggedOut": true }, "meta": {}, "errors": [] }
```

---

## User account

Self-service account updates for **USER** and **ADMIN** (session cookie). **GUEST** receives **403**.

### `POST /api/v1/users/change-email`

**Auth:** Session cookie (`sessionId`).

**Request model:** `[src/api/http/models/users/ChangeEmailRequestBody.ts](src/api/http/models/users/ChangeEmailRequestBody.ts)`

**Body:**

```json
{ "email": "new@example.com" }
```

**Response 200** (`data`):

```json
{ "email": "new@example.com" }
```

**Response 400:** `EMAIL_REQUIRED`, `EMAIL_INVALID`, `EMAIL_UNCHANGED`, or `VALIDATION_ERROR`.

**Response 403:** `FORBIDDEN` (GUEST) or `GOOGLE_EMAIL_LOCKED` (Google-linked account).

**Response 409:** `EMAIL_TAKEN`.

---

### `POST /api/v1/users/change-password`

**Auth:** Session cookie (`sessionId`).

**Request model:** `[src/api/http/models/users/ChangePasswordRequestBody.ts](src/api/http/models/users/ChangePasswordRequestBody.ts)`

**Body:**

```json
{ "newPassword": "secret", "confirmPassword": "secret" }
```

**Response 200** (`data`):

```json
{ "message": "Password updated" }
```

**Response 400:** `PASSWORD_REQUIRED`, `PASSWORD_MISMATCH` (`"Passwords do not match."`), or `VALIDATION_ERROR`.

**Response 403:** `FORBIDDEN` (GUEST) or `GOOGLE_PASSWORD_LOCKED` (Google-linked account).

Legacy `POST /api/users/change-password` remains for backward compatibility and delegates to the same service (accepts `{ newPassword }` only).

---

### `POST /api/v1/users/display-name`

Sets the user's public name. The semantics deliberately differ by auth provider:

- **Password users:** renames their globally-unique `username` (login id). After this they log in with the new value; `display_name` stays `null`.
- **SSO (Google) users:** sets `display_name` only. They still log in via SSO and cannot log in with the display name.

The resolved public name everywhere in the app comes from `resolveUserDisplayName` (`display_name` → SSO `email` fallback → `username`).

**Auth:** Session cookie (`sessionId`).

**Request model:** `[src/api/http/models/users/SetDisplayNameRequestBody.ts](src/api/http/models/users/SetDisplayNameRequestBody.ts)`

**Body:**

```json
{ "displayName": "Spider Fan" }
```

**Response 200** (`data`):

```json
{ "username": "Spider Fan", "displayName": null, "resolvedName": "Spider Fan" }
```

(For SSO users `username` is unchanged and `displayName` holds the new value.)

**Response 400:** `DISPLAY_NAME_REQUIRED` or `VALIDATION_ERROR`.

**Response 403:** `FORBIDDEN` (GUEST).

**Response 409:** `USERNAME_TAKEN` (password user, name already in use).

**Implementation:** `[UserAccountService.setDisplayName](src/api/services/userAccountService.ts)`, `[src/api/http/users.http.ts](src/api/http/users.http.ts)`.

### `POST /api/v1/users/topdeck`

Saves/removes the authenticated USER/ADMIN's optional, self-reported TopDeck handle.
Session cookie required; password and Google accounts are both eligible. No target
user ID is accepted. Unknown body properties are rejected.

**Body:** `{ "topdeckHandle": "@Example_Player" }`. The property is required;
`null`, empty text, or whitespace clears the setting. Trim surrounding whitespace
and remove one leading `@`; preserve case. Excelsior accepts up to 255 Unicode
letters/numbers, dots, underscores, or hyphens. URLs and path/query/control characters
are rejected. These are application input rules, not a TopDeck account-existence check.

**Response 200 (`data`):**
`{ "topdeckHandle": "Example_Player", "topdeckProfileUrl": "https://topdeck.gg/profile/@Example_Player" }`.
Removal returns both fields as `null`. Successful writes use `Cache-Control: no-store`.
Only explicitly saved handles appear in the account menu and public profile.
Session/login/Google-login responses and `GET /api/v1/auth/me` include
`topdeckHandle` (`string | null`); no username is used to populate it.

**Errors:** 400 `VALIDATION_ERROR` / `TOPDECK_HANDLE_INVALID`, 401 `UNAUTHORIZED`,
403 `FORBIDDEN`, 404 `USER_NOT_FOUND`, 500 `SET_TOPDECK_ERROR`.
**Implementation:** `SetTopDeckRequestBody` → `UserAccountService.setTopDeckHandle` →
`PostgreSQLUserRepository.updateUser`; migration V372 adds `users.topdeck_handle`.

### `GET /api/v1/users/:userId/profile`

Guest-viewable public metadata, independent of deck listings. `userId` must be a
valid UUID. Returns 404 for missing/GUEST accounts. Always `Cache-Control: no-store`.

**Response 200 (`data`):**
`{ "id": "uuid", "displayName": "Example player", "topdeckHandle": "Example_Player", "topdeckProfileUrl": "https://topdeck.gg/profile/@Example_Player" }`.
Unset handles/URLs are `null`; the UI omits the TopDeck line entirely. Names resolve
from an explicit display name, then username; this endpoint does not use the SSO
email fallback. No email, role, auth-provider, or private deck fields are returned.
URLs use the fixed TopDeck HTTPS host and an encoded handle path segment.

**Errors:** 400 `VALIDATION_ERROR`, 404 `USER_NOT_FOUND`, 500 `PUBLIC_PROFILE_ERROR`.
**Implementation:** `PublicUserProfileParams` → `CommunityService.getPublicUserProfile`.

---

## Feedback

### `POST /api/v1/feedback`

Accepts an in-app bug report or feature/change request and delivers it to
`kyle@excelsior.cards` through server-side SES. Feedback text is not persisted
or written to application logs. The email identifies the sender with the
authenticated account's resolved display name and email address; registered-user
addresses are also set as the email's reply-to address.

**Auth:** Session cookie (`sessionId`). **GUEST**, **USER**, and **ADMIN** are accepted.

**Rate limit:** 5 submissions per authenticated user per minute.

**Request model:** `[src/api/http/models/feedback/SubmitFeedbackRequestBody.ts](src/api/http/models/feedback/SubmitFeedbackRequestBody.ts)`

**Body:**

```json
{ "category": "bug", "message": "Deck save failed after I changed the background." }
```

`category` is `bug` or `feature`; `message` is trimmed, required, and limited to 4,000 characters.

**Response 202** (`data`):

```json
{ "submitted": true }
```

**Response 400:** `VALIDATION_ERROR`.

**Response 401:** `UNAUTHORIZED`.

**Response 429:** `RATE_LIMITED`.

**Response 500:** `FEEDBACK_DELIVERY_ERROR`.

**Implementation:** `[FeedbackService](src/api/services/feedbackService.ts)`,
`[SesFeedbackEmailSender](src/api/services/sesFeedbackEmailSender.ts)`,
`[src/api/http/feedback.http.ts](src/api/http/feedback.http.ts)`.

---

## DBV catalog

Card rows include `artist` (string or `null`) for the exact printing. A `null` value means
the catalog has no recorded credit for that printing.

**Authentication (all paths in this section):** Valid **session cookie** (`sessionId` after `POST /api/auth/login`) **or** `**Authorization: Bearer <accessToken>`** (after `POST /api/v1/auth/login`). The main web app should send cookies (`credentials: 'include'` in `fetch` when needed). **GUEST**, **USER**, and **ADMIN** all receive full catalog data; only anonymous/unauthenticated clients are denied.

**Response 401:** Missing, invalid, or expired session; missing/invalid Bearer token; or user record missing. Body: `{ "data": null, "meta": {}, "errors": [{ "code": "UNAUTHORIZED", "message": "..." }] }`.

> **Full-catalog download:** There are no server-side pagination or filtering parameters on these endpoints. Each call returns the **complete** array for that card type. The existing frontend downloads all catalogs at page load and filters entirely client-side. A new frontend should do the same — or cache the responses using the `ETag`/`If-None-Match` conditional GET pattern documented in [Caching & conditional GET](#caching--conditional-get) to avoid re-downloading unchanged catalogs. See `meta.catalogDataVersion` and `meta.catalogLastUpdated` in the response for cache keying.

**Official errata:** Any catalog item linked through `card_errata` includes an `errata` array ordered by `source_published_on` descending, then `source_section` ascending. Each entry contains `id`, `source_published_on` (ISO `YYYY-MM-DD` publication date), `source_section` (number within that release), `entry_title`, `entry_text` (card-scoped plain text with shared guidance and paragraph breaks preserved), and `source_url` (the official source deep link). Newer rulings take precedence over older guidance; section numbers can repeat across releases. The canonical full source transcription remains in `errata.entry_text`; an association may narrow the returned text through `card_errata.display_text` when one source entry discusses multiple cards. December 2, 2026 display text explicitly identifies its precedence while retaining the September rulings. Unlinked cards omit the field. See [card errata maintenance](docs/current/CARD_ERRATA.md).

### `GET /api/v1/catalog/presentation/<type>`

Additive authoritative catalog presentation for `characters`, `special-cards`, `power-cards`, `locations`, `battlegrounds`, `missions`, `events`, `aspects`, `advanced-universe`, `teamwork`, `ally-universe`, `training`, and `basic-universe`. Existing raw catalog paths remain compatible. The SPA uses these enriched paths; filtering and visual sorting remain local.

Each unchanged catalog row carries `presentation`: `schemaVersion: 1`, `catalogVersion` (SHA-256 of catalog, foil and linked-character inputs), `rulesVersion: catalog-presentation-compatibility-v1`, `logicalCardId`, `printingId`, nullable `groupKey`, `isFoil`, `isAlternateArt`, `normalizedSet`, `defaultRank`, `addDefaultPrintingId`, nullable `basePrintingId`/`foilPrintingId`, `printingIds`, `searchText`, `searchAliases`, and `characterNames`. Rank selects a representative within the filtered group, preserving set-specific choices. Printing IDs retain persisted row identity; logical IDs derive from the characterized grouping key and may change if that key changes. No permanent identity across catalog renames is promised. `printingIds` preserves mapped-foil/foil-only picker behavior.

Uses the same catalog authentication/kill switch, envelope, ETag/304 and `since` behavior as raw paths. Unknown types return404; query/presentation failures return500 `CATALOG_ERROR`. No player data or writes. Implementation: `CatalogService.getPresentation`, `src/services/catalog-presentation/`, `CatalogPresentationDto`.

Optional **`?compact=1`** returns a lossless compact representation in `data` instead of the full row array. Only the scalar string `1` opts in; absent/other/repeated values retain the full array. Existing clients remain compatible. The SPA requests compact data and expands it into the same `CatalogCard[]` before storing it in its host-scoped query cache. Older hosts that ignore the opt-in can return the existing full array.

The compact object has `format: "catalog-presentation-compact-v1"`, `schemaVersion: 1`, one `catalogVersion` (null for an empty catalog), one `rulesVersion`, and a `cards` array in original order. Each card retains all raw fields and printing-specific presentation fields, with a zero-based `presentation.group`. The first card in each group includes `presentation.shared` containing the exact `logicalCardId`, `groupKey`, `addDefaultPrintingId`, `printingIds`, and `characterNames`; subsequent cards reference that already defined group. New groups are numbered consecutively from zero; forward references and redefinitions are invalid. Definitions stay near their first raw card to preserve gzip matches. Expansion copies the group and top-level versions into each presentation, and restores `printingId` from that row's unchanged raw `id`. No search/printing rules run in the client. See `CompactCatalogPresentationDto` for the complete transport type.

Compact and full payloads have distinct content ETags. Existing query-aware edge caching separates their URLs; native/service gateways retain `no-store` and authorization on every request. `since_version` retains its existing advisory behavior: a current version returns `data: []` even when compact is requested. The client accepts that empty array. No new error codes, routes, privileges, or image path shapes are introduced.

### `GET /api/v1/catalog/characters`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of character objects. Example item:

```json
{
  "id": "98fd610e-39fd-470e-84b7-ab723cc0f39d",
  "name": "Angry Mob (Industrial Age)",
  "set": "ERB",
  "set_number": "008",
  "rarity": "Common",
  "energy": 4,
  "combat": 5,
  "brute_force": 7,
  "intelligence": 3,
  "threat_level": 18,
  "special_abilities": "Must have 25 hits to be Cumulative KO'd.",
  "image": "characters/angry_mob_industrial_age.webp",
  "image_path": "characters/angry_mob_industrial_age.webp",
  "reverse_image_path": null,
  "is_foil": false
}
```

Fields: `id`, `name`, `set`, `set_number` (string|null), `rarity` (`"Common"|"Uncommon"|"Rare"|"Ultra Rare"|null`), `energy`, `combat`, `brute_force`, `intelligence`, `threat_level` (all numbers), `special_abilities` (string), `image`, `image_path`, `reverse_image_path` (string|null; second face for two-faced characters), `is_foil`, and optional `errata`.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/locations`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of location objects. Example item:

```json
{
  "id": "bc4e4d65-cc3f-4527-9005-cc7ebb7307be",
  "name": "221-B Baker St.",
  "threat_level": 0,
  "special_ability": "Any time the 221-B Baker St. team plays a card that Reveals...",
  "image": "alternate/221_b_baker_st.png",
  "image_path": "alternate/221_b_baker_st.png",
  "set": "ERBP",
  "set_number": null,
  "rarity": null
}
```

Fields: `id`, `name`, `threat_level`, `special_ability`, `image`, `image_path`, `set`, `set_number` (string|null), `rarity` (string|null).

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/battlegrounds`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of Battleground objects. Fields: `id`, `name`, `special_ability`, `image`, `image_path`, `set`, `set_number` (string|null), `rarity` (string|null), and `is_foil`. Global Defense Agency (`SKY` #348) is the first catalog entry; Battlegrounds are distinct from Locations.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/special-cards`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of special card objects. Example item:

```json
{
  "id": "79cdbac0-ccfc-4e6f-bc68-5b6f47db5e43",
  "name": "Don't Let it Get Away!",
  "character": "Angry Mob",
  "card_effect": "Acts as a level 2 MultiPower attack...",
  "image": "specials/dont_let_it_get_away.webp",
  "image_path": "specials/dont_let_it_get_away.webp",
  "set": "ERB",
  "set_number": "002",
  "rarity": "Common",
  "icons": ["Energy", "Combat", "Brute Force", "Intelligence"],
  "value": 2,
  "is_cataclysm": false,
  "is_assist": false,
  "is_ambush": false,
  "one_per_deck": false,
  "icon_offensive_swords": true,
  "icon_defensive_shield": false,
  "icon_remainder_of_battle": false,
  "icon_remainder_of_game": false,
  "icon_attached_paperclip": false,
  "icon_astral_plane": false,
  "icon_first_action_only": false,
  "banned": false,
  "is_foil": false
}
```

Fields: `id`, `name`, `character`, `card_effect`, `image`, `image_path`, `set`, `set_number`, `rarity`, `icons` (string[]), `value` (number|null), `is_cataclysm`, `is_assist`, `is_ambush`, `one_per_deck`, icon booleans (`icon_offensive_swords` etc.), `banned`, `is_foil`, and optional `errata`.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/missions`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of mission objects. Example item:

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440015",
  "mission_set": "The Warlord of Mars",
  "card_name": "A Fighting Man of Mars",
  "name": "A Fighting Man of Mars",
  "image": "missions/the-warlord-of-mars/a_fighting_man_of_mars.webp",
  "image_path": "missions/the-warlord-of-mars/a_fighting_man_of_mars.webp",
  "set": "ERB",
  "set_number": "376",
  "rarity": "Common",
  "is_foil": false
}
```

Fields: `id`, `mission_set`, `card_name` (primary display name), `name` (same as `card_name` on list), `image`, `image_path`, `set`, `set_number`, `rarity`, `is_foil`.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/events`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of event card objects. Fields match the special-cards shape: `id`, `name`, `character`, `card_effect`, `image`, `image_path`, `set`, `set_number`, `rarity`, `icons`, `value`, `is_cataclysm`, `is_assist`, `is_ambush`, `one_per_deck`, icon booleans, `banned`, `is_foil`.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/aspects`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of aspect card objects. Fields match the special-cards shape: `id`, `name`, `character`, `card_effect`, `image`, `image_path`, `set`, `set_number`, `rarity`, `icons`, `value`, `is_cataclysm`, `is_assist`, `is_ambush`, `one_per_deck`, icon booleans, `banned`, `is_foil`.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/advanced-universe`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of Universe: Advanced card objects: `id`, `name`, `character`, `card_effect`, `card_description`, `image`, `image_path`, `set`, `set_number`, `rarity`, `is_one_per_deck`, function icon booleans (`icon_offensive_swords`, `icon_defensive_shield`, `icon_remainder_of_battle`, `icon_remainder_of_game`, `icon_astral_plane`).

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/teamwork`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of Universe: Teamwork card objects. Fields match the special-cards shape.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/ally-universe`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of Universe: Ally card objects. Fields match the special-cards shape.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/training`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of Universe: Training card objects. Fields match the special-cards shape.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/basic-universe`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of Universe: Basic card objects. Fields match the special-cards shape.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/power-cards`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of power card objects. Example item:

```json
{
  "id": "b37d8f9c-364c-4b29-a0f2-cae2a54c157b",
  "name": "5 - Any-Power",
  "power_type": "Any-Power",
  "value": 5,
  "image": "power-cards/5_anypower.webp",
  "image_path": "power-cards/5_anypower.webp",
  "set": "ERB",
  "set_number": "473F",
  "rarity": "Uncommon",
  "set_name": "Edgar Rice Burroughs and the World Legends",
  "one_per_deck": true,
  "is_foil": true
}
```

Fields: `id`, `name`, `power_type` (`"Energy"|"Combat"|"Brute Force"|"Intelligence"|"Any-Power"|"Multi-Power"`), `value`, `image`, `image_path`, `set`, `set_number`, `rarity`, `set_name`, `one_per_deck`, `is_foil`.

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)`

### `GET /api/v1/catalog/foil-card-map`

**Auth:** Session cookie or Bearer JWT (see introduction above).

**Request model:** none.

**Response 200:** `data` is an array of `{ "foilCardId", "baseCardId", "cardType" }` rows (camelCase; same objects the legacy route returned in `data`).

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/catalogService.ts](src/api/services/catalogService.ts)` · HTTP `[src/api/http/dbv-catalog.http.ts](src/api/http/dbv-catalog.http.ts)` · response shape `[src/api/dto/v1/CatalogFoilCardMapResponseDto.ts](src/api/dto/v1/CatalogFoilCardMapResponseDto.ts)`

---

## DBV support

Reference data for Database View and collection UI (set codes → display names, etc.).

### `GET /api/v1/dbv/sets`

**Auth:** Session cookie or Bearer JWT (same rules as **DBV catalog** introduction).

**Request model:** none.

**Response 200:** `data` is an array of `{ "code", "name" }` rows from the `sets` table, ordered by `name` ascending (same shape as legacy `data` array).

**Response 500:** `errors` populated; `data` may be `null`.

**Implementation:** `[src/api/services/dbvSupportService.ts](src/api/services/dbvSupportService.ts)` · HTTP `[src/api/http/dbv-support.http.ts](src/api/http/dbv-support.http.ts)` · response shape `[src/api/dto/v1/DbvSetsResponseDto.ts](src/api/dto/v1/DbvSetsResponseDto.ts)`

### `GET /api/v1/dbv/deck-backgrounds`

**Auth:** Session cookie or Bearer JWT (same rules as **DBV catalog** introduction). Unauthenticated requests receive **401** with the **v1** envelope (`errors` with `**UNAUTHORIZED`**).

**Request model:** none.

**Response 200:** `data` is a string array of project-root-relative PNG paths under `src/resources/images/backgrounds/{landscape|portrait}/` (same list as legacy `data`).

**Response 500:** v1 envelope — `errors` with code `**DBV_SUPPORT_ERROR`**; `data` may be `null`.

**Implementation:** `[src/services/deckBackgroundService.ts](src/services/deckBackgroundService.ts)` · HTTP `[src/api/http/dbv-support.http.ts](src/api/http/dbv-support.http.ts)` · response shape `[src/api/dto/v1/DbvDeckBackgroundsResponseDto.ts](src/api/dto/v1/DbvDeckBackgroundsResponseDto.ts)`

---

## Recent updates

Hand-maintained news cards for the Home screen (v2 SPA). Rows live in the `recent_updates` table and are updated manually via SQL or migrations — not inferred from app activity.

### `GET /api/v1/recent-updates`

**Auth:** Session cookie or Bearer JWT (same rules as **DBV catalog** introduction).

**Request model:** none.

**Response 200:** `data` is an array of objects (newest `updatedAt` first):

```json
{
  "id": "uuid",
  "title": "string",
  "type": "feature | fix | news | update | event | new_cards",
  "description": "string (max 400 chars in DB)",
  "cardImageUrl": "characters/anubis.webp | null",
  "createdAt": "ISO 8601",
  "updatedAt": "ISO 8601"
}
```

`cardImageUrl` is a repo-relative card-art path (same convention as catalog image paths); the client resolves it via CDN/thumbnail helpers.

**Response 500:** `errors` with code `RECENT_UPDATES_ERROR`; `data` may be `null`.

**Implementation:** `[src/api/services/recentUpdatesService.ts](src/api/services/recentUpdatesService.ts)` · HTTP `[src/api/http/recent-updates.http.ts](src/api/http/recent-updates.http.ts)` · DB `[src/database/recentUpdatesLookup.ts](src/database/recentUpdatesLookup.ts)`

---

## User decks (list)

### `GET /api/v1/decks`

**Query:** Optional `include=cardNames` adds a deduplicated `metadata.cardNames` array for each deck. Names are resolved from all cards in the deck. The preview `cards` array retains its existing shape.

**Auth:** Valid **session cookie** OR `**Authorization: Bearer <accessToken>`** (`ownedAuth` middleware — accepts either; Bearer can be disabled via env `DISABLE_BEARER_DECKS_COLLECTIONS=1`). Send `credentials: 'include'` when using session cookies. Unauthenticated → **401** v1 envelope.

**Request model:** none.

**Response 200:** v1 envelope; `**data`** is the transformed deck list (array of `{ "metadata", "cards" }` rows from `transformDeckList` — same shapes the legacy list returned inside `{ success, data }`). Each `**metadata`** object includes **`reserve_character`** (UUID string or **`null`**, same semantics as single-deck `**GET /api/v1/decks/:id`**) so clients can show reserve on deck tiles without fetching each deck in full.

**Caching:** `Cache-Control: private, max-age=0, must-revalidate`, `Vary: Cookie`, `**ETag`** over the full v1 JSON body (`SHA-1` of `{"data":...,"meta":{},"errors":[]}`). Clients revalidate each use; if request header `**If-None-Match`** matches `**ETag**`, responds **304** with an **empty** body. (No long freshness window — deck metadata such as `**is_valid`** changes frequently after saves.)

**Response 500:** v1 envelope — `errors` with code `**DECK_LIST_ERROR`**; `data` may be `null`.

**Implementation:** `[src/api/services/deckListService.ts](src/api/services/deckListService.ts)` · HTTP `[src/api/http/decks.http.ts](src/api/http/decks.http.ts)` · response shape `[src/api/dto/v1/DeckListV1DataDto.ts](src/api/dto/v1/DeckListV1DataDto.ts)`

### `GET /api/v1/decks/stats`

**Auth:** Valid **session cookie** or Bearer JWT (same `ownedAuth` as `GET /api/v1/decks`). Unauthenticated → **401** v1 envelope.

**Request model:** none.

**Response 200:** v1 envelope; `**data`** is aggregate counts for the user’s database-backed decks:

- `**totalDecks`** — number of decks owned by the user
- `**totalCards**` — sum of card quantities across all those decks
- `**averageCardsPerDeck**` — `Math.round(totalCards / totalDecks)`, or **0** when `totalDecks` is 0
- `**largestDeckSize`** — maximum per-deck total quantity (sum of `quantity` per deck)

**Response 500:** v1 envelope — `errors` with code `**DECK_STATS_ERROR`**.

**Implementation:** `[DeckStatsService](src/api/services/deckStatsService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)` · response shape `[DeckStatsV1DataDto](src/api/dto/v1/DeckStatsV1DataDto.ts)`

### `GET /api/v1/decks/community`

**Auth:** Valid **session cookie** or Bearer JWT (same `ownedAuth` as `GET /api/v1/decks`). Unauthenticated → **401** v1 envelope.

**Request model:** none.

**Response 200:** v1 envelope; `**data**` is the deck-list array (same tile shape as `GET /api/v1/decks`) for the **community pool**. The pool is backed by the internal **`community_decks`** user account (`communityDecksUserId` = `00000000-0000-0000-0000-000000000002`, also surfaced in `GET /api/v1/config/app`), sorted by `updated_at` descending. Only decks with **`is_private = false`** and **`is_valid = true`** are returned (Limited decks are included when legal). Unlisted or not-legal WIP decks are excluded from this rail but remain readable by direct URL. See [docs/current/FRONTEND_V2.md](docs/current/FRONTEND_V2.md) and `.cursor/skills/add-community-deck/SKILL.md` for importing decks.

**Response 500:** v1 envelope — `errors` with code `**COMMUNITY_DECKS_ERROR**`.

**Note:** registered before `GET /api/v1/decks/:id` so the literal `community` segment is not parsed as a deck id.

### GET /api/v1/decks/featured

Public read for the curated account configured by `FEATURED_DECKS_USER_ID`.
Returns the owner's public decks with saved `is_valid = true` and current
`evaluation.legality.rawValid = true`, newest by `updated_at` first, up to 48.
The v1 envelope's `data` is an array of account deck-list rows with
`metadata.isOwner = false`, art-only `cards`, and a `deckCards` array
of the full `{ type, cardId, quantity, exclude_from_draw }` entries.
An unconfigured account returns `data: []`. Responses use
`Cache-Control: no-store` so visibility changes apply to the next read.

Service-token calls require `decks:read`. The BMG Builder calls
`GET /api/service/v1/decks/featured` with its existing server credential.
A read failure returns `503 FEATURED_DECKS_UNAVAILABLE`.


### `GET /api/v1/decks/tournament`

**Auth:** Valid **session cookie** or Bearer JWT (same `ownedAuth` as `GET /api/v1/decks`). Unauthenticated → **401** v1 envelope.

**Request model:** none.

**Response 200:** v1 envelope; `**data**` is the deck-list array (same tile shape as `GET /api/v1/decks`) for the **tournament pool**. The pool is backed by the internal **`tournament_decks`** user account (`tournamentDecksUserId` = `00000000-0000-0000-0000-000000000003`, also surfaced in `GET /api/v1/config/app`), sorted by `updated_at` descending. A deck appears when **`is_private = false`** and either **`is_valid = true`** or **`is_limited = true`**. See [docs/current/FRONTEND_V2.md](docs/current/FRONTEND_V2.md) for importing decks.

**Response 500:** v1 envelope — `errors` with code `**TOURNAMENT_DECKS_ERROR**`.

**Note:** registered before `GET /api/v1/decks/:id` so the literal `tournament` segment is not parsed as a deck id.

**Implementation:** `[DeckListService](src/api/services/deckListService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)` · guest id constant `[src/constants/guestUser.ts](src/constants/guestUser.ts)`

---

## User decks (create + validate)

### `POST /api/v1/decks`

**Auth:** Valid **session cookie** or Bearer JWT (`ownedAuth`). **GUEST** receives **403** v1 envelope (`errors` with code `**GUEST_FORBIDDEN`**). Unauthenticated → **401** v1 envelope.

**Rate limiting / read-only:** Same behavior as legacy create: **429** v1 envelope (`RATE_LIMIT_EXCEEDED`) when the shared per-IP limit is exceeded; **403** v1 envelope (`READ_ONLY_MODE`) when read-only mode is active (query/header as in [API_DOCUMENTATION.md](API_DOCUMENTATION.md)).

**Request model:** `[src/api/http/models/decks/CreateDeckRequestBody.ts](src/api/http/models/decks/CreateDeckRequestBody.ts)` — JSON body:

- `**name`** (string, required, non-empty after trim, max 100)
- `**description`** (optional string, max 500)
- `**characters**` (optional string array, max 50 entries; business rule still enforces max **4** character IDs via `**DeckService.createDeck`**)

**Response 201:** v1 envelope; `**data`** is the created deck row (same shape as legacy `data` from `POST /api/decks`).

**Response 400:** v1 envelope — validation (`VALIDATION_ERROR` / field hints) or `**Maximum 4 characters allowed per deck`** in `errors`.

The create request also accepts `is_private` (boolean): `true` makes the deck **unlisted** (excluded from Community, public profiles, and favorites), while `false` makes it public. Either persistent-deck setting is readable by direct URL. When omitted, the database default remains unlisted.

**Response 500:** v1 envelope — `errors` with code `**DECK_CREATE_ERROR`**.

**Implementation:** `[src/api/services/deckWriteService.ts](src/api/services/deckWriteService.ts)` · HTTP `[src/api/http/decks.http.ts](src/api/http/decks.http.ts)` · response `[src/api/dto/v1/DeckCreateV1DataDto.ts](src/api/dto/v1/DeckCreateV1DataDto.ts)`

### `POST /api/v1/decks/validate`

**Auth:** Valid **session cookie** or Bearer JWT. Unauthenticated → **401** v1 envelope.

**Request model:** `[src/api/http/models/decks/ValidateDeckRequestBody.ts](src/api/http/models/decks/ValidateDeckRequestBody.ts)` — `{ "cards": [ ... ] }` (array required; card shapes match legacy `**POST /api/decks/validate`**). Each card accepts an optional `**exclude_from_draw`** boolean (pre-placed cards); the pre-placed Basic Universe / Training limit + uniqueness rules read it. Omitted/false means the card is treated as a normal draw-pile card. Because saved cards are grouped by card identity, true marks exactly one physical copy in a row even when `quantity` is greater than 1.

**Response 200:** v1 envelope; `**data`** is `{ "valid": true, "message": "Deck is valid" }` (`[DeckValidateV1SuccessDto](src/api/dto/v1/DeckValidateV1SuccessDto.ts)`).

**Response 400:** v1 envelope — `errors` with code `**DECK_VALIDATION_FAILED`** and summary message; `data` includes a `validationErrors` array. Example:

```json
{
  "data": {
    "validationErrors": [
      "Deck must contain exactly 4 characters",
      "Deck must contain at least 1 location",
      "Total threat exceeds maximum allowed (60)"
    ]
  },
  "errors": [{ "code": "DECK_VALIDATION_FAILED", "message": "Deck validation failed" }],
  "success": false
}
```

**Response 500:** v1 envelope — `errors` with code `**DECK_VALIDATE_ERROR`**.

**Implementation:** `[DeckValidationService](src/services/deckValidationService.ts)` via `[DeckWriteService](src/api/services/deckWriteService.ts)` · HTTP `[src/api/http/decks.http.ts](src/api/http/decks.http.ts)`

---

## User decks (single: get, full, update, delete)

### `GET /api/v1/decks/:id`

**Auth:** Optional **session cookie** or Bearer JWT (`optionalOwnedAuth`). Any persistent deck can be fetched by its direct URL, whether `**is_private**` is `true` or `false`. This makes `is_private` an **unlisted/discovery** setting, not an access-control setting. Guest-session decks remain available only through their guest session endpoints.

**Request model:** none (path param `**id`** = deck UUID).

**Response 200:** v1 envelope; `data` is `{ "metadata", "cards" }`. Example:

```json
{
  "data": {
    "metadata": {
      "id": "e967130b-ca86-4e51-a6b3-c7908a5ce39f",
      "name": "My Deck",
      "description": "",
      "created": "2026-04-05T20:06:53.316Z",
      "lastModified": "2026-04-05T20:06:53.379Z",
      "cardCount": 1,
      "threat": 20,
      "is_valid": false,
      "is_private": true,
      "userId": "c567175f-a07b-41b7-b274-e82901d1b4f1",
      "uiPreferences": null,
      "isOwner": true,
      "is_limited": false,
      "reserve_character": null,
      "display_mission_card_id": null,
      "background_image_path": "src/resources/images/backgrounds/landscape/aesclepnotext.png"
    },
    "cards": [
      {
        "id": "41122877-fa93-4347-9242-d8b00604df6d",
        "type": "character",
        "cardId": "3bf3a341-d100-4718-af7f-de54ddf736ed",
        "quantity": 1,
        "exclude_from_draw": false
      }
    ]
  },
  "meta": {},
  "errors": [],
  "success": true
}
```

Metadata fields: `id`, `name`, `description`, `created` (ISO string), `lastModified` (ISO string), `cardCount`, `threat`, `is_valid` (server-owned — recomputed/persisted on every card mutation, create, import, and sample-deck copy; read-only for clients), `is_private` (boolean — deck listing; `true` = unlisted from Community, public profiles, and favorites, while still link-readable; `false` = public; defaults `true`), `userId`, `uiPreferences` (object or null — see [ui-preferences](#get-apiv1decksidui-preferences)), `isOwner`, `is_limited`, `reserve_character` (UUID or null), `display_mission_card_id` (UUID or null), `background_image_path`.

Card entry fields: `id` (deck-card row id), `type` (card category), `cardId` (catalog card id), `quantity`, optional `displayOrder` (stable zero-based deck-editor/preview order), and `exclude_from_draw` (true means one physical copy in the grouped row is pre-placed).

**Caching:** `Cache-Control: no-store`. Deck contents and calculated counts are mutable and publicly readable, so clients and edge caches must fetch the persisted state for every read.

**Response 404:** v1 envelope — `errors` with code `**DECK_NOT_FOUND`**.

**Response 500:** v1 envelope — `errors` with code `**DECK_FETCH_ERROR`**.

**Implementation:** `[DeckDetailService](src/api/services/deckDetailService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)`

### `GET /api/v1/decks/:id/full`

**Auth:** Same optional auth as `GET /api/v1/decks/:id` (all persistent decks readable by direct URL).

**Request model:** none.

**Response 200:** Same `**data`** shape as `**GET /api/v1/decks/:id`**, using `**getDeckSummaryWithAllCards**` (heavier card hydration).

**Caching:** Same `Cache-Control: no-store` behavior as `GET /api/v1/decks/:id`.

**Response 404 / 500:** Same codes as `**GET /api/v1/decks/:id`** (`DECK_NOT_FOUND` / `DECK_FETCH_ERROR`; full route uses “full deck data” in the 500 message).

### `PUT /api/v1/decks/:id`

**Auth:** Session cookie. **GUEST** → **403** v1 envelope (`GUEST_FORBIDDEN`). **Owner only**; non-owner → **403** (`DECK_ACCESS_DENIED`).

**Rate limiting / read-only:** Same pattern as `**POST /api/v1/decks`** (**429** `RATE_LIMIT_EXCEEDED`, **403** `READ_ONLY_MODE`).

**Request model:** partial JSON (same fields as legacy `**PUT /api/decks/:id`**): optional `**name`**, `**description**`, `**is_limited**`, `**is_private**` (boolean — toggle Community/public-profile listing; `true` means unlisted and `false` means public; owner-only), `**reserve_character**`, `**display_mission_card_id**`, `**background_image_path**` (non-empty paths validated via `**DeckBackgroundService.validateBackgroundPath**`). Validated in `[UpdateDeckRequestBody.ts](src/api/http/models/decks/UpdateDeckRequestBody.ts)`. **`is_valid` is server-owned and ignored on this route** — it is recomputed and persisted from the deck's cards on every card mutation, create, import, and sample-deck copy; clients cannot set it.

**Response 200:** v1 envelope; `**data`** = `{ "metadata", "cards": [] }` (updated metadata, empty cards array on success path).

**Response 400:** validation or invalid background (`INVALID_BACKGROUND`, `VALIDATION_ERROR`).

**Response 404:** `**DECK_NOT_FOUND`**.

**Response 500:** `**DECK_UPDATE_ERROR`**.

**Implementation:** `[DeckDetailService](src/api/services/deckDetailService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)`

### `DELETE /api/v1/decks/:id`

**Auth:** Session cookie. **GUEST** → **403** (`GUEST_FORBIDDEN`). **Owner only**; non-owner → **403** (`DECK_ACCESS_DENIED`).

**Rate limiting / read-only:** Same as `**PUT`**.

**Response 200:** v1 envelope; `**data`** = `{ "message": "Deck deleted successfully" }` (`[DeckDeleteV1DataDto](src/api/dto/v1/DeckDeleteV1DataDto.ts)`).

**Response 404:** `**DECK_NOT_FOUND`**.

**Response 500:** `**DECK_DELETE_ERROR`**.

**Implementation:** `[DeckDetailService](src/api/services/deckDetailService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)`

---

## User decks (cards)

Deck card CRUD for a database-backed deck. **Legacy** `**/api/decks/:id/cards`** routes are **removed** — only these v1 paths are registered.

### `GET /api/v1/decks/:id/cards`

**Auth:** Valid **session cookie** (same `**authenticateUser`** as `**GET /api/v1/decks/:id`**). Matches legacy behavior: **any authenticated user** may read the card list (no ownership check in the service).

**Response 200:** v1 envelope; `**data`** is an array of `{ "type", "cardId", "quantity"? }` rows from the repository’s `**getDeckCards`**.

**Response 501:** v1 envelope — `**NOT_IMPLEMENTED`** if the repository does not expose `**getDeckCards`** (unexpected for PostgreSQL).

**Response 500:** `**DECK_CARDS_FETCH_ERROR`**.

**Implementation:** `[DeckCardsService](src/api/services/deckCardsService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)`

### `POST /api/v1/decks/:id/cards`

**Auth:** Session cookie. **GUEST** → **403** (`GUEST_FORBIDDEN`). **Owner only**; non-owner → **403** (`DECK_ACCESS_DENIED`).

**Rate limiting / read-only:** Same pattern as `**POST /api/v1/decks`** (**429**, **403** `READ_ONLY_MODE`).

**Request model:** `[DeckCardsPostBody.ts](src/api/http/models/decks/DeckCardsPostBody.ts)` — JSON `**{ "cardType", "cardId", "quantity"? }`** (default quantity **1**).

**Response 200:** v1 envelope; `**data`** is transformed deck detail (`metadata` + `cards`) after add.

**Response 400:** validation or game rules (`VALIDATION_ERROR`); **404** `DECK_NOT_FOUND`; **500** `DECK_CARD_ADD_ERROR`.

**Implementation:** `[DeckCardsService](src/api/services/deckCardsService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)`

### `PUT /api/v1/decks/:id/cards`

**Auth:** Session cookie. **GUEST** → **403**. **Owner only**; non-owner → **403** (`DECK_ACCESS_DENIED`).

**Rate limiting / read-only:** Same as `**POST`**.

**Request model:** `[DeckCardsPutBody.ts](src/api/http/models/decks/DeckCardsPutBody.ts)` — `**{ "cards": [ { "cardType", "cardId", "quantity", "displayOrder"?, "exclude_from_draw"? }, … ] }`** (max **100** entries per request). `displayOrder` is a zero-based integer used to preserve deck-editor character order and deck-preview carousel order; omitted values remain backward compatible and sort after explicitly ordered rows.

**Response 200:** v1 envelope; `**data`** is updated deck detail after bulk replace.

**Response 400 / 500:** `**DECK_CARDS_REPLACE_FAILED`** (includes invalid card references); `**DECK_CARDS_REPLACE_ERROR`**.

**Implementation:** `[DeckCardsService](src/api/services/deckCardsService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)`

### `DELETE /api/v1/decks/:id/cards`

**Auth:** Session cookie. **GUEST** → **403**. **Owner only**.

**Rate limiting / read-only:** Same as `**POST`**.

**Request model:** same shape as `**POST`** (`[DeckCardsPostBody](src/api/http/models/decks/DeckCardsPostBody.ts)`) — partial remove with `**cardType`**, `**cardId**`, `**quantity**`, or clear all with `**cardType`: `"all"**`, `**cardId`: `"all"**`.

**Response 200:** v1 envelope; `**data`** is updated deck detail.

**Response 404 / 500:** `**DECK_NOT_FOUND`** / `**DECK_CARD_REMOVE_ERROR`**.

**Implementation:** `[DeckCardsService](src/api/services/deckCardsService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)`

---

## User decks (UI preferences)

### `GET /api/v1/decks/:id/ui-preferences`

**Auth:** Session cookie. **GUEST** → **403** (`GUEST_FORBIDDEN`). **Owner only**; non-owner → **403** (`DECK_ACCESS_DENIED`).

**Response 200:** v1 envelope; `data` = UI preferences object stored in `decks.ui_preferences`, or `{}` if unset. Schema:

```json
{
  "dividerPosition": 350,
  "expansionState": { "character": true, "location": false },
  "powerCardsSortMode": "type",
  "characterGroupExpansionState": { "group-id-abc": true }
}
```

All fields are optional: `dividerPosition` (number), `expansionState` (Record<string, boolean>), `powerCardsSortMode` (`"type"|"value"`), `characterGroupExpansionState` (Record<string, boolean>).

**Response 500:** `**UI_PREFERENCES_FETCH_ERROR`**.

**Implementation:** `[DeckUIPreferencesService](src/api/services/deckUIPreferencesService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)`

### `PUT /api/v1/decks/:id/ui-preferences`

**Auth:** Session cookie. **GUEST** → **403** (`GUEST_FORBIDDEN`). **Owner only**; non-owner → **403** (`DECK_ACCESS_DENIED`).

**Rate limiting / read-only:** Same patterns as other deck mutations (`checkRateLimit`, `blockInReadOnlyMode`).

**Body:** JSON object (optional `**viewMode`** (`tile`  `list`), `**sortBy`**, `**filterBy**`, max object size 1000 characters).

**Response 200:** v1 envelope; `**data`** = saved preferences body.

**Response 400 / 404 / 500:** `**VALIDATION_ERROR`**, `**DECK_NOT_FOUND`**, `**UI_PREFERENCES_UPDATE_ERROR**`.

**Implementation:** `[DeckUIPreferencesService](src/api/services/deckUIPreferencesService.ts)` · HTTP `[decks.http.ts](src/api/http/decks.http.ts)`

---

## Community, favorites, and public profiles

Read-only community feed, deck favorites, and public user profiles. These power the desktop `/community` page and the mobile Decks tabs.

**Enriched list items:** the responses below return deck list items in the same `{ "metadata", "cards" }` shape as `GET /api/v1/decks`, plus two extra `metadata` fields:

- `ownerDisplayName` (string or `null`) — the resolved public name of the deck owner (`resolveUserDisplayName`).
- `isFavorited` (boolean) — whether the **current viewer** has favorited this deck (always `false` for guests).

**Caching:** `GET /api/v1/community/decks`, `GET /api/v1/community/preconstructed-decks`, `GET /api/v1/users/:userId/public-decks`, and `GET /api/v1/decks/favorites` emit `Cache-Control: private, max-age=0, must-revalidate` and `Vary: Cookie` so CloudFront does not serve stale per-viewer favorite state after toggles. See [`docs/current/CLOUDFRONT_CDN.md`](docs/current/CLOUDFRONT_CDN.md).

**Visibility rule:** only decks with `is_private = false` are ever returned by the community feed, search, public profiles, and favorites. Curated internal accounts (`community_decks` `…0002`, `tournament_decks` `…0003`) are **excluded** from the community feed/search (they have their own `GET /api/v1/decks/community` and `GET /api/v1/decks/tournament` rails). The curated community rail requires public, Legal decks. The tournament rail includes public decks marked Legal or Limited.

> **Naming:** `GET /api/v1/community/decks` (this section, user-submitted public feed) is distinct from `GET /api/v1/decks/community` (the curated `community_decks` account rail used by Home).

### `GET /api/v1/community/decks`

**Auth:** Optional session cookie or Bearer. Authenticated viewers get `isFavorited` populated; guests are allowed and always see `isFavorited: false`.

**Query:** optional `**search**` — when omitted/blank, returns the **20 most-recent** public, legal, non-limited decks; when present, name-matches deck titles, owner usernames, characters (slots 1–4 + reserve), or location across **all** public/legal/non-limited decks.

Pass `searchMode=keywords` to use keyword syntax. A space, `&`, or uppercase `AND` requires both terms. `|` or uppercase `OR` matches either term. Double quotes match an exact phrase inside one field. Prefix a term or group with `-` to exclude it. Parentheses group expressions, and AND takes precedence over OR. Unquoted terms are case-insensitive partial matches. A deck can satisfy terms across multiple fields. Matching happens before the 50-result limit, with most-recently-updated decks first. Omitting `searchMode` preserves the existing substring search.

**Response 400:** `VALIDATION_ERROR` on `searchMode` or `search` for invalid keyword syntax or queries over 200 characters.

**Response 200:** v1 envelope; `**data`** = array of enriched deck list items.

**Implementation:** `[CommunityService.getCommunityDecks](src/api/services/communityService.ts)` · HTTP `[community.http.ts](src/api/http/community.http.ts)`

---

### `GET /api/v1/community/preconstructed-decks`

Official starter/preconstructed decks registered by release set. These decks are public and
Limited, remain directly linkable/shareable, and are omitted from the ordinary community feed.

**Auth:** Optional session cookie or Bearer. Authenticated viewers get `isFavorited` populated;
guests are allowed and always see `isFavorited: false`.

**Response 200:** v1 envelope; `**data**` = an array of
`{ "setCode": "SKY", "setName": "Skybound", "decks": [...] }` groups, newest release set first.
`setName` is the friendly name from the canonical sets catalog (for example,
`Edgar Rice Burroughs and the World Legends` rather than `ERB`). Each `decks` array preserves the
workbook-defined deck order and contains enriched deck list items. Each group also includes
`featuredUpgradeRecommendations`; Skybound contains the four curated upgrade decks in configured
display order, while sets without an upgrade row return an empty array. These items use the same
enriched deck shape and viewer-specific favorite state. Production resolves the supplied canonical
deck UUIDs; local development resolves browser-created stand-ins containing the same deck names and
character lineups.

**Response 500:** `PRECONSTRUCTED_DECKS_ERROR`.

**Implementation:** `[CommunityService.getPreconstructedDeckGroups](src/api/services/communityService.ts)` · HTTP `[community.http.ts](src/api/http/community.http.ts)`

---

### `GET /api/v1/users/:userId/public-decks`

Read-only public profile feed: the target user's `is_private = false` decks.

**Auth:** Optional session cookie or Bearer (guests allowed).

**Response 200:** v1 envelope; `**data`** = array of enriched deck list items (empty array if the user has no public decks).

**Implementation:** `[CommunityService.getPublicDecksForUser](src/api/services/communityService.ts)` · HTTP `[community.http.ts](src/api/http/community.http.ts)`

---

### `GET /api/v1/decks/favorites`

The current viewer's favorited decks (filters out private/deleted decks).

**Auth:** Session cookie or Bearer (required). **GUEST/unauthenticated** → **401/403**.

**Response 200:** v1 envelope; `**data`** = array of enriched deck list items (`isFavorited: true`).

**Implementation:** `[CommunityService.getFavorites](src/api/services/communityService.ts)` · HTTP `[community.http.ts](src/api/http/community.http.ts)`

---

### `POST /api/v1/decks/:id/favorite`

Favorite a deck. Idempotent (unique on `(user_id, deck_id)`).

**Auth:** Session cookie or Bearer (required).

**Response 200** (`data`): `{ "deckId": "<id>", "isFavorited": true }`

**Response 400:** `CANNOT_FAVORITE_OWN` (you cannot favorite your own deck).

**Response 404:** `DECK_NOT_FOUND`.

**Implementation:** `[CommunityService.addFavorite](src/api/services/communityService.ts)` · HTTP `[community.http.ts](src/api/http/community.http.ts)`

---

### `DELETE /api/v1/decks/:id/favorite`

Unfavorite a deck. Idempotent.

**Auth:** Session cookie or Bearer (required).

**Response 200** (`data`): `{ "deckId": "<id>", "isFavorited": false }`

**Implementation:** `[CommunityService.removeFavorite](src/api/services/communityService.ts)` · HTTP `[community.http.ts](src/api/http/community.http.ts)`

---

## Guest decks (session memory)

Session-scoped decks for **GUEST** users: stored **in memory** keyed by `**sessionId`** cookie (not persisted to PostgreSQL). **GET list** merges DB decks for the guest user (`getDecksByUserId` + `transformDeckList`) with session guest decks (same list shape as `**GET /api/v1/decks`** entries).

New session decks use an opaque `guest_<uuid>` ID. Guest deck metadata and import responses use the Guest account ID as `userId`. The originating Guest session controls editing and can enable a share link.

> **Guest shared links and samples:** Another account's shared database deck opens read-only for GUEST, even without `?readonly=true`; opening it or returning to Guest Decks must not create a copy. Only preloaded samples owned by the current guest account are automatically copied into guest session decks. The frontend checks the loaded `metadata.userId` against the current guest account before `POST /api/v1/guest/decks` (copy name/description) followed by `PUT /api/v1/guest/decks/:id/cards` (copy cards). There is no server-side clone endpoint — the client drives this sequence.

**Auth:** Valid **session cookie** (`authenticateUser`) **and** `**GUEST`** role **and** `**sessionId`** cookie. Unauthenticated → **401** v1 envelope (`UNAUTHORIZED`). Wrong role → **403** v1 envelope, code `**GUEST_ONLY`**. Missing `**sessionId`** → 401, code `**SESSION_REQUIRED**`.

> **Note:** Guest deck routes use **session cookie only**. The public shared view is the exception and requires no credentials.

**Implementation:** `[GuestDeckService](src/api/services/guestDeckService.ts)` · HTTP `[guest-decks.http.ts](src/api/http/guest-decks.http.ts)`

### `POST /api/v1/guest/decks`

**Body (optional):** `{ "name"?, "description"? }` — defaults `**name`** `"New Deck"`, `**description`** `""`. Request model: `[CreateGuestDeckBody.ts](src/api/http/models/guest-decks/CreateGuestDeckBody.ts)`

**Response 201:** v1 envelope; `**data`** = `{ "id", "name", "description", "created_at", "updated_at" }`.

### `GET /api/v1/guest/decks`

**Query:** Optional `include=cardNames` adds `metadata.cardNames` on Guest sample decks and temporary decks in the requesting session.

**Response 200:** v1 envelope; `**data`** = merged array (DB + session guest decks).

### `GET /api/v1/guest/decks/:id`

**Response 200:** v1 envelope; `**data`** = `{ "metadata": { ..., "isOwner": true }, "cards": [...] }`.

**Response 404:** `**DECK_NOT_FOUND`**.

### `POST /api/v1/guest/decks/:id/share`

The originating Guest session enables a link for this temporary deck. No body required. Returns `200` with `data: { "id": "guest_<uuid>" }` on the first request and on retries. Returns `404 DECK_NOT_FOUND` for an unavailable deck or a different Guest session.

### `GET /api/v1/guest/decks/:id/share`

Public, read-only view of an explicitly shared temporary deck. Returns `200` with `data: { "metadata": { ..., "isOwner": false }, "cards": [...] }` and `Cache-Control: no-store`. Returns `404 DECK_NOT_FOUND` for an unshared, deleted, missing, or expired deck. Viewing does not extend its lifetime.

### `PUT /api/v1/guest/decks/:id`

**Body:** optional `**name`**, `**description`**, `**reserve_character`** (character card UUID or `null`) — `[UpdateGuestDeckBody.ts](src/api/http/models/guest-decks/UpdateGuestDeckBody.ts)`

**Response 200:** v1 envelope; `**data`** = list-item shape (same as merged list entries).

### `PUT /api/v1/guest/decks/:id/cards`

Replace all cards (max **100** entries; per-entry `**quantity`** 1–100). **Body:** `{ "cards": [ { "cardType", "cardId", "quantity"?, "displayOrder"?, "exclude_from_draw"? }, ... ] }` — `[GuestDeckCardsPutBody.ts](src/api/http/models/guest-decks/GuestDeckCardsPutBody.ts)`. Guest decks retain the supplied zero-based `displayOrder` in session memory.

**Response 200:** v1 envelope; `**data`** = full guest deck `{ "metadata", "cards" }`.

### `POST /api/v1/guest/decks/:id/cards`

Add one card; same validation rules as DB deck add (one-per-deck, cataclysm, etc.). **Body:** `**cardType`**, `**cardId`**, optional `**quantity**`.

**Response 200:** v1 envelope; `**data`** = full guest deck.

### `DELETE /api/v1/guest/decks/:id`

**Response 200:** v1 envelope; `**data`** = `{}` (empty object).

**Response 404:** `**DECK_NOT_FOUND`**.

---

## Collections (current user)

> **GUEST users have no server-side collection.** The GUEST role (`POST /api/auth/login` with username `guest` and no password) is denied by `authenticateUser` on all `/api/v1/collections/*` endpoints (**401**). The web app tracks the guest collection entirely in **`localStorage`** (key: `guestCollection`) on the client — no collection API calls are made for GUEST sessions. A new frontend must replicate this localStorage read/write when the user role is `GUEST`.

**Caching (legacy collection GETs):** `Cache-Control: private, max-age=0, must-revalidate`
and `Vary: Cookie`. Collection responses are mutable and user-specific, so CloudFront
must not reuse an older response after a card mutation or share one between sessions.

### `GET /api/v1/collections/me/view`

Authenticated USER/ADMIN session or player Bearer only; Guest is `403 GUEST_FORBIDDEN`, anonymous is `401 UNAUTHORIZED`. Identity comes only from verified authentication. Client actor selectors cannot alter the authenticated identity. Returns `{ data: { cards, evaluation }, meta, errors }`; `cards` retains the existing collection printing-row contract. Both cards and evaluation come from one current-user read snapshot. This read gets or creates that user's empty collection. `Cache-Control: no-store`. Unavailable reads return `503 COLLECTION_VIEW_UNAVAILABLE` without inventing totals.

`evaluation` contains `totalOwned`, `uniqueCards`, `quantities` keyed by `cardType:cardId`, and `capabilities: { canSetQuantity, storage: "account", minimumQuantity: 0, maximumQuantity: 99 }`. Totals sum positive printing-row quantities; unique counts positive printing rows. The display quantity retains the last positive printing row per type/id, preserving the existing foil/alternate display convention. These values do not collapse printing variants into logical cards. The 99 ceiling is the existing UI input range, not a new persistence rule.

Implementation: [CollectionViewDto](src/api/dto/v1/CollectionViewDto.ts), [CollectionEvaluationDto](src/api/dto/v1/CollectionEvaluationDto.ts), [collection-evaluation.http.ts](src/api/http/collection-evaluation.http.ts).

### `POST /api/v1/collections/evaluate`

Public, stateless device-local snapshot evaluation. Strict body `{ "entries": [{ "cardId": "fictional-card", "cardType": "character", "imagePath": "fictional.webp", "quantity": 2 }] }`; an empty array is valid. At most 10,000 entries; IDs 1–200 characters, image paths at most 2,048 characters, existing Collection card types, nonnegative safe-integer quantities and a safe total sum. HTTP JSON body limits also apply. Identity, role, storage and other extra properties are rejected. Entries are supplied quantities, not catalog identities validated for saving.

Returns `{ data: evaluation, meta, errors }` with the same printing semantics and device storage capability. It reads/writes no application records, adopts no player identity and grants no account write permission. `Cache-Control: no-store`; 120 requests/IP/minute. `400 VALIDATION_ERROR` for malformed/oversized/unsafe snapshots; `429 RATE_LIMITED` on exhausted budget. Service-bearing requests require `collections:read`. Inputs remain in device storage; there is no server fallback for unavailable evaluation.

### `GET /api/v1/collections/me`

**Auth:** Valid **session cookie** (`authenticateUser`). Unauthenticated requests receive **401** with the v1 envelope: `{ "data": null, "errors": [{ "code": "UNAUTHORIZED", "message": "..." }], "success": false }`.

**Request model:** none.

**Response 200:** v1 envelope; `**data`** is `{ "id": "<collection uuid>", "user_id": "<authenticated user id>" }` — same field names as removed legacy `**GET /api/collections/me`**. The server **gets or creates** the user’s collection row.

**Response 500:** v1 envelope — `errors` with code `**COLLECTION_ME_ERROR`**; `**data`** may be `null`.

**Implementation:** `[CollectionService](src/services/collectionService.ts)` · HTTP `[collections.http.ts](src/api/http/collections.http.ts)` · response shape `[CollectionMeV1DataDto](src/api/dto/v1/CollectionMeV1DataDto.ts)`

### `GET /api/v1/collections/me/cards`

**Auth:** Valid **session cookie** (`authenticateUser`). Unauthenticated → **401** v1 envelope.

**Response 200:** v1 envelope; `**data`** is an array of collection rows (same shape as legacy `GET /api/collections/me/cards` payload): snake_case fields including `card_id`, `card_type`, `quantity`, `image_path`, plus joined card metadata when present.

**Response 500:** `errors` with code `**COLLECTION_CARDS_FETCH_ERROR`**.

### `GET /api/v1/collections/me/history`

**Auth:** Session cookie (`authenticateUser`). Unauthenticated → **401** v1 envelope.

**Query:** optional `**limit`** — must be a **positive integer** when present (same rule as removed legacy `**GET /api/collections/me/history`**). Omit `**limit`** to return all history (service default).

**Response 200:** v1 envelope; `**data`** is an array of history rows: `id`, `collection_id`, `card_id`, `action` (`ADD`  `REMOVE`), `new_quantity`, `created_at`, ordered by `**created_at` DESC** (most recent first).

**Response 400:** `**VALIDATION_ERROR`** — `limit` not a positive integer.

**Response 500:** `**COLLECTION_HISTORY_ERROR`**.

**Implementation:** `[CollectionService.getCollectionHistory](src/services/collectionService.ts)` · HTTP `[collections.http.ts](src/api/http/collections.http.ts)`

### `POST /api/v1/collections/me/cards`

**Auth:** Session cookie.

**Body:** JSON — `**cardId`** (string), `**cardType`** (valid collection type; see `isValidCollectionCardType` in `[src/validation/collectionCardType.ts](src/validation/collectionCardType.ts)`), optional `**quantity**` (defaults like legacy: numeric `|| 1`), optional `**imagePath**`.

**Response 200:** v1 envelope; `**data`** is the full collection row after add (same as legacy).

**Response 400:** `**VALIDATION_ERROR`** (missing/invalid fields).

**Response 404:** `**COLLECTION_CARD_NOT_FOUND`** when the card does not exist in the catalog table for that type.

**Response 500:** `**COLLECTION_CARD_ADD_ERROR`**.

### `POST /api/v1/collections/me/cards/remove-one`

**Auth:** Session cookie.

**Body:** `**cardId`**, `**cardType`**, `**imagePath**` (all required non-empty strings; `**cardType**` must be valid).

**Response 200:** v1 envelope; `**data`** is the updated row or `**null`** if the last copy was removed.

**Response 400 / 404 / 500:** `**VALIDATION_ERROR`**, `**COLLECTION_REMOVE_ONE_NOT_FOUND`**, `**COLLECTION_REMOVE_ONE_ERROR**`.

### `PUT /api/v1/collections/me/cards/:cardId`

**Auth:** Session cookie.

**Body:** `**quantity`** (number, ≥ 0), `**cardType`** (valid), `**imagePath**` (required), optional `**oldImagePath**`.

**Response 200:** v1 envelope; `**data`** is the updated row, or `**null`** when `**quantity**` is **0** and the row was removed.

**Response 400:** `**VALIDATION_ERROR`** (missing fields, negative quantity, etc.).

**Response 404:** `**COLLECTION_CARD_NOT_IN_COLLECTION`** when the row does not exist (and `**quantity`** was not 0).

**Response 500:** `**COLLECTION_CARD_UPDATE_ERROR`**.

### `DELETE /api/v1/collections/me/cards/:cardId`

**Auth:** Session cookie.

**Query:** `**cardType`** required (valid collection type). Removes **all** rows for that `**cardId` + `cardType`** (same semantics as legacy).

**Response 200:** v1 envelope; `**data`** is `{ "message": "Card removed from collection" }`.

**Response 400 / 404 / 500:** `**VALIDATION_ERROR`**, `**COLLECTION_CARD_NOT_IN_COLLECTION`**, `**COLLECTION_CARD_DELETE_ERROR**`.

**Implementation (cards):** `[CollectionService](src/services/collectionService.ts)` · HTTP `[collections.http.ts](src/api/http/collections.http.ts)` · row type `[CollectionCardRowV1Dto](src/api/dto/v1/CollectionCardRowV1Dto.ts)`

---

## Saved database views

Personal shortcuts for restoring Card Database tabs and filters. Records are always scoped to the authenticated user's ID; no request accepts a `userId`. During the temporary launch phase, the centralized Saved Views access policy allows only the `ADMIN` role. This role check is an eligibility boundary, not an administrator-manages-users-data contract. All responses use `Cache-Control: private, max-age=0, must-revalidate` and `Vary: Cookie`.

The server enforces a maximum of **50** records per user. Names are trimmed, non-empty display labels of at most **80** characters; duplicate names are valid. Create serializes on the owning user row before counting, so concurrent requests cannot exceed the quota.

### Persisted V1 state

`viewState` is a strict, versioned object. Unknown fields, unsupported tabs/operators, tab-incompatible filter fields, and unsupported schema versions are rejected.

```json
{
  "schemaVersion": 1,
  "tab": "characters",
  "search": "invincible",
  "setFilter": "SKY",
  "filters": {
    "numeric": [{ "field": "energy", "op": "gte", "value": 5 }],
    "powerTypes": [],
    "functionIcons": [],
    "missionSet": ""
  },
  "hasFoilFilter": true,
  "hideAltsFilter": false
}
```

`tab` accepts `all` and every Card Database catalog tab. Numeric operators are `eq`, `gte`, and `lte`. The state deliberately excludes pagination, selected-card/detail state, filter-rail presentation state, and Saved Views panel presentation state.

### `GET /api/v1/saved-database-views`

Lists only the caller's records. Pinned records sort first; each section sorts by `createdAt DESC`, then ID descending.

**Response 200** (`data`):

```json
{
  "views": [{
    "id": "uuid",
    "name": "Skybound characters",
    "viewState": { "schemaVersion": 1, "tab": "characters", "search": "", "setFilter": "SKY", "filters": { "numeric": [], "powerTypes": [], "functionIcons": [], "missionSet": "" }, "hasFoilFilter": false, "hideAltsFilter": true },
    "isPinned": true,
    "createdAt": "2026-09-09T12:00:00.000Z",
    "updatedAt": "2026-09-09T12:00:00.000Z"
  }],
  "count": 1,
  "max": 50
}
```

### `POST /api/v1/saved-database-views`

**Body:** `{ "name": "...", "viewState": { ...complete V1 state... } }`.

**Response 201:** `{ "view": <created record>, "count": <current count>, "max": 50 }`. New records are unpinned.

### `PATCH /api/v1/saved-database-views/:id`

**Body:** one or both of `{ "name": "...", "isPinned": true }`. No state-update field is accepted. Metadata changes preserve `createdAt` and advance `updatedAt`.

**Response 200:** `{ "view": <updated record>, "count", "max" }`.

### `DELETE /api/v1/saved-database-views/:id`

Deletes one caller-owned record.

**Response 200:** `{ "deletedCount": 1, "notFoundCount": 0, "count", "max" }`.

### `POST /api/v1/saved-database-views/bulk-delete`

**Body:** `{ "ids": ["uuid", "uuid"] }`, one to 50 IDs. IDs are de-duplicated. The atomic delete remains caller-scoped and returns counts without identifying another user's records.

**Response 200:** `{ "deletedCount", "notFoundCount", "count", "max" }`.

**Shared errors:** 401 `UNAUTHORIZED`; 403 `SAVED_DATABASE_VIEW_FORBIDDEN`; 400 `SAVED_DATABASE_VIEW_INVALID_NAME`, `SAVED_DATABASE_VIEW_INVALID_STATE`, `SAVED_DATABASE_VIEW_UNSUPPORTED_SCHEMA_VERSION`, `SAVED_DATABASE_VIEW_INVALID_ID`, or `SAVED_DATABASE_VIEW_INVALID_METADATA`; 404 `SAVED_DATABASE_VIEW_NOT_FOUND`; 409 `SAVED_DATABASE_VIEW_LIMIT_REACHED`; 500 `SAVED_DATABASE_VIEW_ERROR`.

**Implementation:** HTTP [`saved-database-views.http.ts`](src/api/http/saved-database-views.http.ts) · service [`savedDatabaseViewService.ts`](src/api/services/savedDatabaseViewService.ts) · DTO [`SavedDatabaseViewDto.ts`](src/api/dto/v1/SavedDatabaseViewDto.ts)

---

## Admin

**Auth:** Valid **session cookie** (`authenticateUser`) **and** `**ADMIN`** role. Unauthenticated requests may receive **401** with the **legacy** session middleware shape (`{ "success": false, "error": "..." }`), consistent with other session-backed v1 routes. Non-admin → **403** v1 envelope, code `**ADMIN_REQUIRED`**.

**Implementation:** `[AdminService](src/api/services/adminService.ts)` · HTTP `[admin.http.ts](src/api/http/admin.http.ts)`

### `GET /api/v1/admin/biz-ops-dashboard`

Returns the ledger-backed AWS cost snapshot for the admin-only Biz Ops Dashboard. The server reads the committed `business-operations/metrics/aws-costs.csv` file through `AwsCostLedgerRepository`; the browser never receives the source CSV, record hashes, source identifiers, or ingestion internals.

**Response 200:** v1 envelope; `data` contains:

- `generatedAt`, `currency`
- finalized-invoice coverage: `coverage.finalizedInvoiceCount`, `finalizedPeriodStart`, `finalizedPeriodEnd`
- current estimated month: month, through date, estimated total, daily average, simple month-end projection, previous finalized invoice comparison, and historic-high flag
- year-to-date finalized, estimated, and tracked totals
- `monthlyCosts[]` with finalized/estimated identity for charting
- `serviceCosts[]` with service name, amount, and percentage of current estimated spend
- `serviceTrends[]` with each active service's rolling twelve-month window: the previous eleven finalized invoice-row amounts plus the current Cost Explorer amount marked as estimated
- the latest scheduled weekly digest period and amount when present

**Response 500:** `ADMIN_BIZ_OPS_DASHBOARD_ERROR`.

**Implementation:** [`AdminBizOpsDashboardService`](src/api/services/adminBizOpsDashboardService.ts) · [`AwsCostLedgerRepository`](src/repository/AwsCostLedgerRepository.ts) · HTTP [`admin.http.ts`](src/api/http/admin.http.ts)

### `GET /api/v1/admin/user-analytics`

Returns aggregate-only account, feature-usage, login-time, deck, and collection analytics for the admin User Analytics view. The query includes `USER` role accounts and excludes the `community_decks` and `tournament_decks` utility accounts from user and login metrics. No user identifiers are returned.

**Response 200:** v1 envelope; `**data`** contains:

- snapshot dates: `generatedAt`, `acquisitionPeriodStart`
- aggregate KPIs: `standardUserAccounts`, `newStandardAccounts`, `loggedInLast24Hours`, `loggedInLast30Days`, `inactiveOver30Days`, `googleAuthUsers`, `recordedLoginUsers`
- rolling twelve-month `signupMonths` counts (latest month marked `partial`)
- aggregate `loginRecency` buckets
- `siteSectionUsage`: cumulative classified request counts and percentage share for Home, Database, Decks, and Collection, derived from `endpoint_hit_counts`
- `loginTimeDistribution`: 24 Pacific-hour buckets with rolling-24-hour and all-known-history successful session-start counts, both aggregate totals, IANA timezone, and the rolling window start
- `deckStatistics`: total, legal, and Limited deck counts; legal/Limited percentages; average non-starter decks per standard user with all user-created decks and with legal user-created decks only
- `collectionStatistics`: users with a positive owned-card quantity, collection adoption percentage, average owned-card quantity per standard user, and average owned-card quantity per active collector

The acquisition period is the rolling 30-day window ending at `generatedAt`; `acquisitionPeriodStart` is exactly 30 days before that snapshot time. Recent and inactive account counts use rolling 24-hour and 30-day windows relative to `generatedAt`; inactive accounts include accounts with no recorded login. Login-time telemetry stores no user identifiers, counts successful standard-user session starts (including signup), and groups UTC hourly counters with `America/Los_Angeles` so daylight-saving transitions are handled correctly. Each hour returns `count` for the rolling 24-hour window and `allTimeCount` across the complete aggregate counter history as of `generatedAt`; `totalLogins` and `allTimeTotalLogins` are the corresponding totals. Migrations V341 and V342 seed one known most-recent-login event per standard account from before live counters began; subsequent successful sessions are counted individually. The historical series therefore includes every known latest login, but cannot reconstruct additional earlier sign-ins from before telemetry existed.

`siteSectionUsage` is API request share, not time spent, page views, or unique users. Home includes recent-updates traffic; Database includes catalog and set traffic; Decks includes deck, community, public-deck, and deck-background traffic; Collection includes collection traffic. Shared endpoints may support more than one screen, and auth/admin/feedback/account traffic is not classified.

Deck legality reads the server-authoritative `decks.is_valid` value. Deck totals and percentages include every saved deck, while both per-user deck averages exclude the sample deck automatically copied during signup. Collection averages sum card quantities rather than unique collection-card rows; the per-user average includes users with no collection cards.

**Response 500:** `**ADMIN_USER_ANALYTICS_ERROR`**.

### `GET /api/v1/admin/users`

**Response 200:** v1 envelope; `**data`** = array of `{ "id", "name", "email", "role", "lastLoginAt" }` (no password hash).

**Response 500:** `**ADMIN_USERS_LIST_ERROR`**.

### `POST /api/v1/admin/users`

**Body:** `{ "username", "password" }` — request validation: `[CreateAdminUserBody.ts](src/api/http/models/admin/CreateAdminUserBody.ts)`

**Response 201:** v1 envelope; `**data`** = created user (same shape as list entries).

**Response 400:** validation — e.g. missing `**username`** / `**password`** (`VALIDATION_ERROR`).

**Response 409:** `**USERNAME_EXISTS`**.

**Response 500:** `**ADMIN_USER_CREATE_ERROR`**.

### `GET /api/v1/admin/debug/clear-cache`

Clears deck repository cache (in-memory).

**Response 200:** v1 envelope; `**data`** = `{ "message": "Deck cache cleared" }`.

### `GET /api/v1/admin/debug/clear-card-cache`

Clears card repository caches.

**Response 200:** v1 envelope; `**data`** = `{ "message": "Card repository cache cleared" }`.

### `GET /api/v1/admin/database/status`

**Response 200:** v1 envelope; `**data`** = `{ "status": "OK", "database": { "valid", "upToDate", "migrations" } }` (same semantics as former legacy `**GET /api/database/status`** payload, wrapped in `**data**`).

**Response 500:** `**ADMIN_DATABASE_STATUS_ERROR`**.

---

## Route index (v1)


| Method | Path                                    | Router module       |
| ------ | --------------------------------------- | ------------------- |
| POST   | /api/v1/auth/login                      | auth.http.ts        |
| POST   | /api/v1/auth/refresh                    | auth.http.ts        |
| GET    | /api/v1/auth/me                         | auth.http.ts        |
| POST   | /api/v1/auth/logout                     | auth.http.ts        |
| POST   | /api/v1/users/change-email              | users.http.ts       |
| POST   | /api/v1/users/change-password           | users.http.ts       |
| POST   | /api/v1/users/display-name              | users.http.ts       |
| POST   | /api/v1/users/topdeck                   | users.http.ts       |
| GET    | /api/v1/users/:userId/profile           | community.http.ts   |
| POST   | /api/v1/feedback                        | feedback.http.ts    |
| GET    | /api/v1/catalog/characters              | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/locations               | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/battlegrounds           | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/special-cards           | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/missions                | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/events                  | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/aspects                 | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/advanced-universe       | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/teamwork                | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/ally-universe           | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/training                | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/basic-universe          | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/power-cards             | dbv-catalog.http.ts |
| GET    | /api/v1/catalog/foil-card-map           | dbv-catalog.http.ts |
| GET    | /api/v1/dbv/sets                        | dbv-support.http.ts |
| GET    | /api/v1/dbv/deck-backgrounds            | dbv-support.http.ts |
| GET    | /api/v1/recent-updates                  | recent-updates.http.ts |
| GET    | /api/v1/decks/favorites                 | community.http.ts   |
| POST   | /api/v1/decks/:id/favorite              | community.http.ts   |
| DELETE | /api/v1/decks/:id/favorite              | community.http.ts   |
| GET    | /api/v1/community/decks                 | community.http.ts   |
| GET    | /api/v1/community/preconstructed-decks | community.http.ts   |
| GET    | /api/v1/users/:userId/public-decks      | community.http.ts   |
| GET    | /api/v1/decks                           | decks.http.ts       |
| GET    | /api/v1/decks/stats                     | decks.http.ts       |
| POST   | /api/v1/decks                           | decks.http.ts       |
| POST   | /api/v1/decks/validate                  | decks.http.ts       |
| GET    | /api/v1/decks/:id/full                  | decks.http.ts       |
| GET    | /api/v1/decks/:id                       | decks.http.ts       |
| PUT    | /api/v1/decks/:id                       | decks.http.ts       |
| GET    | /api/v1/decks/:id/cards                 | decks.http.ts       |
| POST   | /api/v1/decks/:id/cards                 | decks.http.ts       |
| PUT    | /api/v1/decks/:id/cards                 | decks.http.ts       |
| DELETE | /api/v1/decks/:id/cards                 | decks.http.ts       |
| GET    | /api/v1/decks/:id/ui-preferences        | decks.http.ts       |
| PUT    | /api/v1/decks/:id/ui-preferences        | decks.http.ts       |
| DELETE | /api/v1/decks/:id                       | decks.http.ts       |
| GET    | /api/v1/guest/decks                     | guest-decks.http.ts |
| POST   | /api/v1/guest/decks                     | guest-decks.http.ts |
| GET    | /api/v1/guest/decks/:id                 | guest-decks.http.ts |
| GET    | /api/v1/guest/decks/:id/share           | guest-decks.http.ts |
| POST   | /api/v1/guest/decks/:id/share           | guest-decks.http.ts |
| PUT    | /api/v1/guest/decks/:id                 | guest-decks.http.ts |
| DELETE | /api/v1/guest/decks/:id                 | guest-decks.http.ts |
| PUT    | /api/v1/guest/decks/:id/cards           | guest-decks.http.ts |
| POST   | /api/v1/guest/decks/:id/cards           | guest-decks.http.ts |
| GET    | /api/v1/collections/me                  | collections.http.ts |
| GET    | /api/v1/collections/me/cards            | collections.http.ts |
| GET    | /api/v1/collections/me/history          | collections.http.ts |
| POST   | /api/v1/collections/me/cards            | collections.http.ts |
| POST   | /api/v1/collections/me/cards/remove-one | collections.http.ts |
| PUT    | /api/v1/collections/me/cards/:cardId    | collections.http.ts |
| DELETE | /api/v1/collections/me/cards/:cardId    | collections.http.ts |
| GET    | /api/v1/admin/users                     | admin.http.ts       |
| GET    | /api/v1/admin/biz-ops-dashboard         | admin.http.ts       |
| GET    | /api/v1/admin/user-analytics            | admin.http.ts       |
| POST   | /api/v1/admin/users                     | admin.http.ts       |
| GET    | /api/v1/admin/debug/clear-cache         | admin.http.ts       |
| GET    | /api/v1/admin/debug/clear-card-cache    | admin.http.ts       |
| GET    | /api/v1/admin/database/status           | admin.http.ts       |


---

## Non-v1 surfaces

These endpoints are **intentionally not** under `**/api/v1`**:

| Path | Notes |
| ---- | ----- |
| `GET /health` | Operations/monitoring; deep health check with DB ping. Shape is health-specific (not v1 envelope). |
| `GET /health/ready` | Readiness for deploy gates — live payload + `SELECT 1` DB ping. |
| `GET /health/live` | Lightweight liveness probe (no DB). Returns `{ "status": "OK" }`. |
| `GET /health/deep` | Same as `GET /health` — alias for deep health check. |
| `GET /api/v1/config/app` | Public bare JSON with `cdnBase`, `communityDecksUserId`, `tournamentDecksUserId`, and the application adapter flags. When configured, `featuredDecksUserId` contains the Featured account's UUID. |
| **Static assets** | `src/resources/` (card images, UI assets) and `frontend/dist/assets/*` when built — see [API_DOCUMENTATION.md](API_DOCUMENTATION.md). |
| **HTML shell routes** | `/`, `/home`, `/login`, `/users/:userId/decks`, `/users/:userId/collection`, `/data` — serve `frontend/dist/index.html`; see [API_DOCUMENTATION.md](API_DOCUMENTATION.md). |

**Legacy** JSON that remains outside v1 (e.g. `**POST /api/users/change-password`**) is documented only in [API_DOCUMENTATION.md](API_DOCUMENTATION.md).

---

## Image URL contract

Excelsior card images are served from the CDN at `APP_CDN_BASE` (production:
`https://cdn.excelsior.cards`). Paths follow `/src/resources/cards/images/<type>/<file>`
and `/src/resources/cards/images/<type>/thumb/<file>` for thumbnails. Clients
MUST consume the `image` / `imagePath` fields on catalog DTOs rather than
constructing filenames from card IDs. Full details, valid `<type>` values,
and fallback behavior are in
`[docs/current/API_V1_IMAGE_CONTRACT.md](docs/current/API_V1_IMAGE_CONTRACT.md)`.

---

## Caching & conditional GET

All global-GET catalog routes (`/api/v1/catalog/`* and `/api/v1/dbv/sets`)
emit:

- `Cache-Control: public, max-age=300, stale-while-revalidate=3600`
- `ETag: "<catalogDataVersion>-<sha1(body)[:12]>"` (strong)
- `Vary: Accept-Encoding`
- `meta.catalogDataVersion` (monotonic integer, bumps on re-ingest)
- `meta.catalogLastUpdated` (ISO-8601 timestamp)

Clients SHOULD send `If-None-Match: "<last-seen-etag>"` to receive `304 Not Modified` when nothing has changed. CloudFront caches these paths at the
edge (`[infra/cloudfront.tf](infra/cloudfront.tf)`) and forwards the
conditional-GET headers to the origin.

Responses are also gzip/brotli compressed via the `compression` middleware;
clients should send `Accept-Encoding: br, gzip`.

Full spec, kill switches, and rollback:
`[docs/current/API_V1_CATALOG_CACHING.md](docs/current/API_V1_CATALOG_CACHING.md)`.

---

## Error catalog

Every stable `errors[].code` value is catalogued in
`[docs/current/API_V1_ERROR_CATALOG.md](docs/current/API_V1_ERROR_CATALOG.md)`
with HTTP status, meaning, and typical remediation. Adding a new `/api/v1`
route requires a new entry there and an entry in
`[docs/openapi.yaml](docs/openapi.yaml)` in the same PR.

---

## Changelog

See `[docs/current/API_V1_CHANGELOG.md](docs/current/API_V1_CHANGELOG.md)`
for the chronological list of v1 changes (one line per change, newest
first).

---

## Deprecation policy

- Additive changes (new endpoints, new optional fields, new error codes)
can ship at any time and are announced in the changelog.
- Breaking changes (removed endpoints, renamed fields, changed error
semantics) require at least 60 days of notice in the changelog and a
deprecation warning logged server-side with `deprecation_warning` in the
structured logs. Clients will see the old behavior during the deprecation
window.
- The `/api/v1` prefix itself is stable; a future `/api/v2` would be
introduced side-by-side rather than as a mutation of v1.
- The OpenAPI spec (`[docs/openapi.yaml](docs/openapi.yaml)`) is the
machine-readable contract. Any breaking change must be reflected there
before the deprecation window starts.

## Optional confidential service access

`POST /api/v1/service-auth/token` issues a short-lived application identity independently of player cookies/JWTs. JSON body: `grant_type: "client_credentials"`, `client_id`, `client_secret`, optional space-separated `scope`. It returns the v1 envelope with `accessToken`, `tokenType`, `expiresInSeconds`, `scopes`. All responses use `Cache-Control: no-store`. The endpoint returns 503 until private server configuration is enabled. An explicit `X-Excelsior-Service-Authorization: Bearer <token>` must validate and authorize the operation; it never supplies a player role, owner ID or admin access. Omit that header for existing direct user-token/session clients. See [SERVICE_ACCESS.md](docs/current/SERVICE_ACCESS.md) for scopes, separate server adapters, rotation, revocation, throttling, audit and deployment limits. Production defaults remain unchanged.

### Stateless draft evaluation — Milestone 3

`POST /api/v1/decks/evaluate` evaluates an unsaved, saved, or Guest draft from typed card IDs without loading a player/deck or persisting records. No player authentication is required; an explicit service token still needs `decks:read`. Rate limit: 120 requests/minute by IP; `Cache-Control: no-store`.

Body: `{ "schemaVersion": 1, "draftId": "host-draft-1", "revision": 3, "cards": [{ "type": "power", "cardId": "<catalog-id>", "quantity": 8, "exclude_from_draw": true }], "reserveCharacterId": null, "limited": false, "format": "venture", "koCharacterIds": [] }`. At most 100 aggregated typed identities, each integer quantity 1–100. No client card values, roles, ownership, or `is_valid` are accepted. Unknown cards, duplicate identities, or reserve/KO IDs outside the draft return 400 `DRAFT_STRUCTURE_INVALID`; malformed input returns 400 `VALIDATION_ERROR`.

Successful evaluation (including editable invalid legality) returns 200 in the v1 envelope, with echoed draft ID/revision; a SHA-256 catalog-content version and explicit rules version; `legality.valid` (Limited bypass), `rawValid` (server Venture rules), structured reasons; separate `threat.editor`/`threat.legality`; printed/effective/active/editor grids; icons; physical-playable/draw-pile/pre-placed/export counts; and Draw Hand eligibility. A flagged aggregate subtracts exactly one physical copy from the draw pile, while retaining it in icons/export. With no KO, the editor retains ordinary starting-team grids; KO mode retains the historical Power/Training overrides. Format remains Venture; no incidental Skirmish/Brawl policy change.

The editor's `venture.total` sums potential Venture points for all drawable copies before duplicate discards. Defense-only Specials add zero. `venture.average` divides that sum by `counts.drawPile` without rounding. An empty pile has a total of 0 and a null average. Unavailable scoring data yields null values.

Unavailable catalog/rule evaluation returns 503 `DRAFT_EVALUATION_UNAVAILABLE`, never a fresh legal response. The editor preserves local edits, debounces one second, cancels superseded requests, rejects mismatched revisions, retries once, and exposes explicit pending/error/retry states without falling back to saved legality. Existing `/decks/validate` remains a compatibility validity-only contract (auth and 400 invalid-deck response); this new endpoint has a distinct stateless display contract. Saved and Guest bulk mutations accept editable invalid decks with server-owned raw validity but structurally reject malformed/unknown references. Incremental add keeps existing add constraints; it is not a full-validity gate.

M3 structural quantity policy: each aggregated typed identity contains 1–100 integer copies. Saved instance rows are coalesced before checking this bound; an over-limit aggregate is rejected before replacement. Editable rule-invalid decks within the structural bounds can still be saved.


### Evaluation attached to deck responses (M3)

Single-deck `GET /decks/:id` and `/decks/:id/full`, saved deck creation and successful metadata/card mutations, and Guest creation/read/metadata/card mutations include `evaluation` alongside the returned cards and metadata. Existing flat creation/update aliases remain. Metadata updates now return the actual cards rather than an empty placeholder. List previews and UI-preference-only updates do not compute metrics.

`evaluation` is the draft evaluation DTO with `revision: 0`, the returned deck ID, empty KO simulation, and `inputKey`, a deterministic serialized identity of all normalized metric inputs. It contains no client catalog values. Counts/threat/grids/legality are calculated from a cloned response snapshot, never a second deck lookup or cached evaluation. Full/compact saved reads obtain metadata/cards from one fresh repeatable-read database snapshot. Single-deck GET and edit snapshots use `Cache-Control: no-store`.

If catalog/rule resolution fails for a readable deck, the successful deck response still includes its cards with `evaluation: null` and `evaluationError: "DRAFT_EVALUATION_UNAVAILABLE"`. This does not make persisted `is_valid` a fresh legality claim. Draft evaluation still returns its documented 503; the editor keeps edits and offers Retry. Structural/card-save validation remains mandatory before replacement.

The editor accepts attached stats only when `inputKey` and deck ID match its current complete inputs. Unsaved changes use stateless evaluation immediately, with request revision/cancellation checks; no result cache or TTL is introduced. A successful save does not mark newer in-flight local edits as saved. The response represents its own cards/settings and resolved catalog snapshot, not a promise that another concurrent writer cannot subsequently change the deck.

### Stateless Add Cards decisions — Milestone 4

`POST /api/v1/decks/candidates/evaluate` resolves starting-team usability from the server catalog, without loading a saved deck/player or persisting application records. Public for unsaved/Guest drafts; a supplied service token requires `decks:read`. It has its own 120/minute IP budget and `Cache-Control: no-store`.

Strict body: `{ "schemaVersion": 1, "revision": 7, "cards": [{ "type": "character", "cardId": "<catalog-id>", "quantity": 1 }], "candidates": [{ "catalogType": "power-cards", "cardId": "<catalog-id>" }] }`. At most 100 aggregated draft identities with integer quantity1–100 and 1,500 candidates using the 13 catalog slugs. Underscore deck-type aliases remain compatible. Client values, ownership, roles, Limited/KO overrides, and unknown extra fields are rejected. Usability uses the starting team including reserve/KO characters, matching existing Add Cards behavior.

Response DTO `DeckCandidatesEvaluationDto`: `schemaVersion`, echoed `revision`, exact canonical `inputKey`, catalog SHA-256/rules versions, ordered `candidates` with typed ID, `usable`, explanatory `reasons` (`STARTING_TEAM`, `POWER_GRID`, `MISSION_SET`, `HOMEBASE`), and `maxCopies`; plus `missionLimitReached`. `maxCopies` preserves the editor tile ceiling (one-per-deck=1, otherwise99), not permission to persist or a whole-deck legality claim. The seven-copy mission UI threshold is preserved. Use of a card and add permission remain separate; editable invalid drafts remain supported.

400 `VALIDATION_ERROR` for malformed/unbounded/forged bodies; 400 `DRAFT_STRUCTURE_INVALID` for unknown typed IDs or duplicate draft identities; 429 `RATE_LIMITED`; 503 `DRAFT_EVALUATION_UNAVAILABLE` for unavailable catalog/rules. No fresh eligibility is asserted on failure. Add Cards retains the local draft and provides Retry; superseded requests are canceled and exact input/revision/returned candidate IDs are required. This bounded slice does not yet migrate bulk construction, pre-placement, simulation, import/export, or Collection workflows.

## M7 stateless deck previews and atomic import

All paths below are under `/api/v1`. Successful responses retain `{data, meta, errors}`. Draw/export/analysis return `schemaVersion:1`, echoed `revision` and the server-computed exact `inputKey`; consumers discard mismatched or cancelled responses. No preview cache or deck writes are introduced.

| POST path | Request | Result and permission |
| --- | --- | --- |
| `/decks/draw` | `{draft: EvaluateDraftInput}` | `DrawDraftDto`: server-selected card copies, at most 8 (9 with the characterized event rule). Public stateless read. |
| `/decks/export` | `{draft, display:{name,description,exportedBy,surface:'editor'|'selection'}}` | `DeckExportDto`: `topDeck` formatted Modern text alongside the unchanged `deck` export JSON, including physical totals, grid, icon counts, raw legality, Limited and timestamp. Presentation names never grant authority. Public stateless read. |
| `/decks/summaries` | `{drafts: EvaluateDraftInput[]}` | `DeckSummaryDto[]`: draft ID, exact key and maximum grid/null. Public stateless read; at most 20 drafts and 500 typed identities across the batch. |
| `/decks/hand-analysis` | `{draft, hand:[{type,cardId}]}` | `HandAnalysisDto`: Venture estimate, duplicate count and indexes. At most 9 existing available copies. Public stateless preview for all viewers. The remote builder service gateway remains excluded. |
| `/decks/import` | `{name,exportData}` | `201 DeckImportDto` success. USER/ADMIN only; obeys read-only mode. `exportData` accepts the existing JSON object or a structured TopDeck string (1–100000 characters). Text preserves quantity/reserve/placement and expands Mission Set summaries; ambiguous identities or malformed rows fail before persistence. All names resolve and bounded structure validates before one complete transaction. |
| `/guest/decks/import` | `{name,exportData}` | Same import result, verified Guest plus its session cookie. One complete session record insertion. Wrong endpoint/role is forbidden. |

Preview routes share a 120/minute limit and `Cache-Control:no-store`; the three public preview POSTs are `decks:read` operations in the application adapter. Imports share 20/minute and no-store; owned imports require `decks:write`. Each draft is bounded to 100 typed identities, quantity 1–100, schema 1, Venture format, and safe revision/identity bounds; unknown cards, duplicate typed identities and malformed copies fail before calculations. Imported names are at most 200 characters, name 100, description 500 and resolved total at most 1,000 copies. Client-computed export totals/legality/privileges are ignored.

Errors: `400 VALIDATION_ERROR` or `DRAFT_STRUCTURE_INVALID`; preview `503 DRAFT_PREVIEW_UNAVAILABLE`; import `400 IMPORT_UNRESOLVED`, `401 UNAUTHORIZED`/`SESSION_REQUIRED`, `403 FORBIDDEN`/`READ_ONLY_MODE`, `429 RATE_LIMITED`, `503 DECK_IMPORT_UNAVAILABLE`. `IMPORT_UNRESOLVED` is a documented structured-error exception: `data` contains `{ok:false,code:'unresolved',message,unresolved:[{name,type}]}` and no insertion occurs. An unavailable import acknowledgement can follow a successful insertion: check the deck list before retrying. There is no automatic retry or import idempotency promise.

Draft evaluation additionally provides authoritative KO dimming, pre-placement eligibility and Add Cards team display metadata. Catalog presentation optionally declares a missing foil display projection; the browser no longer interprets set-specific foil rules or named search aliases. Raw catalog row and printing identities remain unchanged. See [OpenAPI request/result schemas](docs/openapi.yaml), [error catalog](docs/current/API_V1_ERROR_CATALOG.md), and [module host contract](frontend/src/modules/README.md).

## Confidential account deck snapshots

The default-off account gateway adds `GET /api/service/account/v1/decks`, `GET /api/service/account/v1/decks/{uuid}/full`, and `POST /api/service/account/v1/decks/save`. These require `account:self` plus `decks:read` or `decks:write` respectively and the private `X-Excelsior-Account-Session` header. A service token does not choose or grant a player. Both gateway flags must be enabled. Native aliases are guarded and cannot be called using ordinary cookies.

Save accepts exactly operationId, deckId, expectedUpdatedAt, name, cards, reserveCharacterId and limited. New decks require null deckId/revision; updates require both returned values. Cards have unique typed UUID identities, bounded quantities and optional pre-placement. The server evaluates game metrics, verifies ownership and commits metadata, cards, preview metadata and a per-player idempotency receipt in one transaction. Reusing an operation UUID with changed input or a stale revision returns 409. After a timeout, explicitly retry the same operation and payload; never generate another create UUID automatically. A successful response contains metadata (including userId/isOwner), cards and the exact updatedAt revision. Reads retain existing shared-read semantics; writes require ownership. All responses are no-store and errors are sanitized.

The additive receipt migration must run through the owning serialized migration workflow before enabling writes. Runtime uses DML only. Native auth cookies/session behavior remains independent; diagnostic helpers redact all session bytes. Neither source preparation nor fixture success proves a deployed gateway or grants release permission.

## Owner selection account extension

The enabled confidential account gateway adds POST `/api/service/account/v1/decks/import`, `/decks/delete` and `/decks/metadata` with exact aliases. Import accepts operationId UUID, name and the native JSON/TopDeck exportData contract; complete server resolution precedes one atomic snapshot/receipt. Unresolved imports return data `{ok:false,code,message,unresolved}` with no write. Delete and metadata require operationId, deckId and the opaque microsecond expectedUpdatedAt token; metadata allows name, description and isPrivate. Ownership is reconstructed from the authenticated player, never input. Conflicts return409, wrong owners403, missing decks404, invalid bodies400, and unavailable storage503. Receipts survive deck deletion; retrying a prior successful operation returns its original result without resurrecting data.

Account GET `/decks` now returns rich owner snapshots (metadata, art-only ordered cards, fresh server evaluation, grid and missionSetName) using one bulk SQL statement and one catalog resolution. A missing evaluation is unavailable, not confirmed legality. Full snapshots retain description/visibility and ordinary saves preserve omitted fields. New stateless POST `/api/v1/decks/import/prepare` and its confidential deckbuilder alias accept native import input and return resolved draft/evaluation or unresolved diagnostics, with no player or persistence. Old routes remain compatible.
