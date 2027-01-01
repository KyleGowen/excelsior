# Excelsior Style Guide (v2)

Visual source of truth for the **v2 React SPA** under [`frontend/`](frontend/). This
guide describes the dark, neon, card-game-companion theme derived from the mocks in
`docs/mocks`.

> **Rule:** Whenever you change a visual pattern, token, or add a screen in `frontend/`,
> update this file. Tokens are defined in
> [`frontend/src/styles/tokens.css`](frontend/src/styles/tokens.css) — this doc and that
> file must always agree.

## Table of Contents
1. [Design Principles](#design-principles)
2. [Design Tokens](#design-tokens)
3. [Typography](#typography)
4. [Buttons & Controls](#buttons--controls)
5. [Layout & Navigation](#layout--navigation)
6. [Cards & Card Art](#cards--card-art)
7. [Stats, Badges & Status](#stats-badges--status)
8. [Panels & Overlays](#panels--overlays)
9. [Responsive (Mobile vs Desktop)](#responsive-mobile-vs-desktop)
10. [Motion](#motion)
11. [Per-Screen Notes](#per-screen-notes)
12. [Database Filter Rail](#database-filter-rail)
13. [Home Recent Updates](#home-recent-updates)
14. [Home — Regionals stats rail](#home--regionals-stats-rail)
15. [Database Saved Views](#database-saved-views)

---

## Design Principles
- **Dark, layered surfaces.** Deep navy base with progressively lighter "elevated"
  surfaces; never pure black, never light mode.
- **Neon cyan accent.** A single dominant accent (`--color-accent`) used for primary
  actions, active states, and glows. Use sparingly so it stays special.
- **Card art is the hero.** OverPower card images carry the visual weight. Chrome stays
  understated (muted text, thin borders) so art pops. Only ever render real card images
  shipped in the repo — never invent or hotlink art.
- **Calm density.** Generous spacing on a full-width layout with edge padding; grids breathe and scale with viewport width.

## Design Tokens
All tokens live in `:root` in `tokens.css`. Reference them via `var(--token)`; **never**
hardcode hex values in component CSS.

### Surfaces
| Token | Value | Use |
|---|---|---|
| `--color-bg-base` | `#070b16` | App background |
| `--color-bg-surface` | `#0d1526` | Cards, rows, default surface |
| `--color-bg-elevated` | `#141f35` | Raised tiles, hovered surfaces |
| `--color-bg-panel` | `#0f1928` | Slide-out panels |
| `--color-bg-input` | `#0a1220` | Inputs, selects |
| `--color-bg-hover` | `#18243d` | Hover fill |
| `--color-bg-scrim` | `rgba(4,7,14,.72)` | Modal/drawer scrim |

### Accent (neon cyan)
| Token | Value |
|---|---|
| `--color-accent` | `#00c8e8` |
| `--color-accent-bright` | `#00e5ff` |
| `--color-accent-dim` | `#1c7d92` |
| `--color-accent-soft` | `rgba(0,200,232,.14)` |
| `--color-accent-glow` | `rgba(0,229,255,.35)` |

### Text & Borders
| Token | Value |
|---|---|
| `--color-text` | `#e8edf7` |
| `--color-text-muted` | `#8aa0c2` |
| `--color-text-dim` | `#56678a` |
| `--color-text-on-accent` | `#021018` |
| `--color-border` | `#1d2c47` |
| `--color-border-strong` | `#2a3e63` |
| `--color-border-accent` | `rgba(0,200,232,.45)` |

### Semantic (KO simulation)
| Token | Value | Use |
|---|---|---|
| `--color-ko` | `#e85d6a` | Simulate KO toggle active fill |
| `--color-ko-soft` | `rgba(232,93,106,.16)` | KO button default background |
| `--color-ko-border` | `rgba(232,93,106,.38)` | KO button border |

### Radius / Shadows
- Radii: `--radius-sm 6px`, `--radius-md 10px`, `--radius-lg 14px`, `--radius-xl 20px`,
  `--radius-full 999px`.
- Shadows: `--shadow-card`, `--shadow-panel`, `--shadow-pop`, and `--shadow-glow`
  (accent ring + glow used on focus/active art).
- Spacing scale: `--space-1` (4px) … `--space-16` (64px), 4px-based.

## Typography
- Family: `--font-sans` = Inter, then system fallbacks (no remote webfont required).
- Scale: `--font-size-xs` (.6875rem) → `--font-size-4xl` (3rem).
- Weights: 400 / 500 / 600 / 700.
- Page titles use `--font-size-2xl`/`3xl`, semibold, with a leading icon in
  `--color-accent`. Body copy is `--font-size-base` in `--color-text`; secondary copy in
  `--color-text-muted`.

## Buttons & Controls
Defined in [`frontend/src/styles/global.css`](frontend/src/styles/global.css).

| Class | Look | Use |
|---|---|---|
| `.btn .btn-primary` | Cyan gradient fill, dark text, glow on hover | Primary action (Log In, New Deck, Save) |
| `.btn .btn-secondary` | Elevated surface, border, light text | Secondary actions |
| `.btn .btn-ghost` | Transparent, text only | Tertiary / inline |
| `.btn .btn-danger` | Red (`--color-danger`) | Destructive (Delete) |

- **Home hero CTA** (`.home__hero-cta`): accent-outline pill (`btn-ghost` + local overrides), not `btn-primary` gradient — compact chip sizing aligned with deck-editor header actions.
- **Home hero art** (`.home__hero-art-image`): explicit responsive 1×/2× pairs live in
  `src/resources/images/home/banners/`. The active Skybound Immortal banner is mirrored to keep
  the character on the visual right and copy readable on the left; the original Victory Harben
  pair remains available. Desktop and mobile both use a broad left-to-right panel fade plus soft
  bottom/radial shading so copy transitions into art without a hard edge. On desktop, hero art
  grows fluidly from `100%` to a hard `140%` height cap as the hero widens; it remains top- and
  right-anchored at its native aspect ratio so Immortal fills an ultrawide banner without clipping
  his head. Mobile stays at `100%` height. Do not restore a width-driven `cover` scale. Banner
  rotation/randomization is not enabled.
- **DBV detail slide-out actions** (`.db__detail-actions .btn`): same accent-outline pill family for Add to Deck / Collection under `CardDetailPanel` on `/data`.
- Disabled buttons drop to ~50% opacity and `cursor: not-allowed`; loading buttons show
  text like `Saving...` / `Creating...` and are disabled.
- Guest sign-in and account creation use inline forms in the profile menu. Authentication
  failures appear beside the form; recoverable Google popup failures offer **Continue with
  Google in this window** there. Each form expands directly below its own menu action. Opening
  Log In focuses Email or Username; opening Create Account focuses Username. When a Guest has
  session decks, a muted note explains that those decks will not transfer to an account.
- Inputs/selects/textareas use `--color-bg-input`, `--color-border`, `--radius-md`, and a
  cyan focus ring (`--color-border-accent`).

### Checkbox (`Checkbox` component)

Reusable stylized checkbox for filter toggles. Component:
[`frontend/src/components/Checkbox/`](frontend/src/components/Checkbox/). Native
`<input type="checkbox">` is sr-only; custom face is `.checkbox__control`.

| Element | Tokens / values |
|---|---|
| Root (`.checkbox`) | `inline-flex`, `gap: var(--space-2)`, `--font-size-sm`, `--color-text-muted`; checked (`.is-checked`) brightens label to `--color-text` |
| Control face (`.checkbox__control`) | **20×20px**, `--radius-sm`, `--color-bg-input` bg, `1px solid --color-border` |
| Hover (enabled) | `--color-bg-hover` bg, `--color-border-accent` border |
| Checked | `--color-accent-soft` bg, `--color-border-accent` border, `box-shadow: 0 0 0 1px var(--color-accent-glow)`; `IconCheck` at 12px in `--color-accent-bright` |
| Focus | `outline: 2px solid --color-border-accent; outline-offset: 2px` on control when input `:focus-visible` |
| Disabled (`.is-disabled`) | `opacity: 0.45`, `cursor: not-allowed` |
| Mobile (`.layout-mobile .checkbox`) | `min-height: 44px`, `padding-inline: var(--space-1)` for thumb-friendly tap rows |

**`labelPosition`:** default `'start'` (box before label) for filter toggles; `'end'` for
account-sheet row (`.account-sheet__toggle`) with `justify-content: space-between`.

**Usages:** Collection **Owned only** (`.col__owned-toggle`), DBV **Has Foil**
(`.dbv-filter-rail__foil-toggle`), deck editor Add Cards **Hide Unusables**
(`.add-cards__filters-toggle`), mobile account sheet **Use desktop layout**.

## Layout & Navigation
- Full-width layout: `--content-max-width: none`; page `*__inner` wrappers and `.top-nav__inner` span the viewport with horizontal padding (`--space-6` desktop, `--space-4` mobile) as side gutters. Deck editor uses the same full-bleed pattern with its own chrome (no AppShell wrapper); on mobile it still mounts the shared [`MobileBottomNav`](frontend/src/components/MobileBottomNav/MobileBottomNav.tsx).
- **`html.layout-desktop { scrollbar-gutter: stable; }`** reserves vertical scrollbar space so the centered
  top nav does not shift when shorter pages (e.g. Decks) hide the document scrollbar.
- **Mobile horizontal containment:** `html.layout-mobile`, `body`, `#root`, and `.app-shell` / `.app-shell__content` use `overflow-x: clip` and `max-width: 100%` so the page cannot pan sideways. Intentional horizontal scroll stays on inner regions (`.db__types`, `.col__types`, `.dbv-filter-rail__controls`, `.home__rail`) via `overflow-x: auto`, `min-width: 0`, and `overscroll-behavior-x: contain`.
- **Collection mobile header** (`layout-mobile`, [`CollectionPage.css`](frontend/src/features/collection/CollectionPage.css)): four stacked rows — (1) `.col__heading` flex row with `.col__title` left and `.col__stats` right on one line (`margin-top: 0` on stats); (2) `.col__search` full width (`flex: 1 1 100%`); (3) `.col__set` + `.col__owned-toggle` on the next line (set select `min-width: 173px` / `max-width: 230px`, left-aligned; toggle `margin-left: auto`); (4) `.col__types` horizontal chip scroll below the header. Desktop keeps the original side-by-side header band. **Mobile type-tab swipe** (`.layout-mobile .col`): horizontal swipe on card grid, All list, or empty content cycles type tabs cyclically (`DBV_TAB_ORDER`: All → Characters → … → Basic → wrap); `touch-action: pan-y` on `.col`; blocked regions in `COLLECTION_SWIPE_BLOCK_SELECTOR` (`.col__types`, `.col__header`, `.pagination`, `.qty-stepper`); disabled while `CardDetailPanel` is open; active `[data-col-tab]` chip centers on tab change.
- **Desktop** (`> 900px`): sticky **top nav** (`--top-nav-height: 60px`) with the logo,
  primary links (Home, Database, Decks, Collection), and the user menu on the right. The
  active link is cyan with a soft pill background.
- **Desktop deck editor:** The account badge is the first rail control beneath the logo.
  A 42×42px button shows the shared 30px initial badge and opens the same account
  dropdown to the right of the rail. The dropdown scrolls within the viewport when needed.
- **Mobile** (`<= 900px`): a fixed **bottom nav** (`--bottom-nav-height: 66px`) with
  icon+label tabs ordered **Database, Decks, Home, Collection, Profile** (Home centered;
  `.bottom-nav__item--home .bottom-nav__icon` at `calc(1.4rem * 1.15)` vs `1.4rem` for other
  tabs). Top nav is hidden. Deck editor (outside AppShell) uses the same bottom nav on mobile;
  `.deck-editor__content` bottom padding clears the fixed bar (`--bottom-nav-height` + safe area).
- **Guest entry:** New visitors arrive at Home in Guest mode. Desktop account actions live in
  the top-right profile dropdown; mobile uses the Profile bottom sheet. Both surfaces show Log In,
  Create Account, and Sign in with Google. Expanded forms scroll within the available viewport.
  Signing in or out keeps the current view when accessible; personal Decks and Collection URLs
  switch to the current account. A Guest session deck returns to Decks when the account changes.
  If Guest session setup fails, a centered retry card appears before the app shell.
- When a phone is set to **Use desktop layout**, the top tabs scroll within the header so the
  profile menu remains reachable at narrow widths.
- **TopDeck profile link:** Signed-in accounts can add/edit/remove a self-reported
  handle in the existing inline profile settings. Show the underlined, wrapping
  `TopDeck: @handle` link beneath account details and beneath the public profile
  heading only when explicitly saved. Unset accounts have no line/placeholder.
  Keep the owner Add/Edit action separate from the link. The form explains public
  visibility, links to TopDeck Account Settings, and supports removal. The same
  form is used in the desktop dropdown and mobile account sheet. Public profiles
  show the link even with no public decks. External links use a new tab.
- Nav, dropdowns, and tooltips sit at `--z-nav: 9999` so they always clear page content.

### Branding & favicon
- **In-app logo:** [`Logo`](frontend/src/components/Logo/Logo.tsx) `variant="emblem"` uses
  `/src/resources/images/logo/logo6.png` (textless triangle mark) in desktop top nav and deck
  editor rail.
- **Browser tab favicon:** [`frontend/index.html`](frontend/index.html) links
  `/src/resources/images/favicon.png` (32×32 PNG) and
  `/src/resources/images/apple-touch-icon.png` (180×180). Both are generated from `logo6.png`
  via `npm run generate:favicon` ([`src/scripts/generateFavicon.ts`](src/scripts/generateFavicon.ts)).
  Output PNGs use a **transparent** background (near-black keyed out from `logo6.png`). Generation
  trims padding and applies a slight zoom so the emblem fills more of the favicon canvas (browser
  tabs still render favicons at a fixed ~16px; this maximizes visual weight within that slot).
- **Regenerate** after changing `logo6.png`: `npm run generate:favicon` (or `--force`).

## Cards & Card Art
- Card art is rendered exclusively through the `CardImage` component, which resolves
  paths via [`frontend/src/lib/images/cardImages.ts`](frontend/src/lib/images/cardImages.ts)
  (CDN base + thumbnail rules). Never hardcode image URLs.
- Progressive thumbnail → full-resolution reveals must preserve the same painted framing;
  loading may improve sharpness but must not visibly scale, crop, or shift the card art.
- Database browse grids keep the type-aware thumbnail without automatically upgrading to
  full-size art. Opening a card still shows its full-resolution detail image. Missing
  thumbnails retain the shared full-art fallback; Collection and Add Cards retain their
  existing progressive behavior.
- Deck-grid thumbnails use native lazy loading and progressive full-art upgrades
  begin only near the viewport. Draw Hand explicitly keeps eager loading for all
  displayed hand cards, including its full-resolution event images.
- Two-faced cards expose a compact circular flip control at the lower-right of the
  detail image. The control uses the elevated/input surface, strong border, standard
  pop shadow, and accent focus ring; flipping changes art only and never mutates deck state.
- Released Skybound alternate art (collectors 419–472) renders its own non-foil source image
  through the standard landscape character frame and progressive image pipeline. Collector 450
  exposes the same compact flip control as collector 226 for its reverse face. Skybound
  printing-production foil images remain excluded; foil rows reuse their non-foil image and
  receive the existing sheen. Character tiles with the same alphabetic name use numeric collector
  order so the default/earliest art appears before alternates. The Database foil marker, Has Foil
  filter, and detail value are printing-specific: collector `N` is foil-capable only when its own
  `NF` mapping exists, never because a different alternate printing has a foil.
- Card tiles (`CardTile`) use a type-aware aspect frame (`catalogType` prop): portrait
  `5:7` by default; characters `380:280`; locations and events `236:151`. Tiles use
  `--radius-md` corners, subtle border, and a name row + set/rarity row beneath. The Database
  foil ✦ sits at the right of the name row; set/collector number and rarity stay paired on the
  row below. Owned/selected tiles
  get the accent glow; unowned tiles in the Collection are dimmed. Database and Collection
  grids use 4 columns for landscape types and 6 for portrait (1 on mobile).
- **All tab** (first tab on Database and Collection; Collection defaults to **All**): cross-type **text list** via
  `CatalogAllList` — no card images. **Database** rows: `#set_number`, card name, type badge, friendly set name,
  spacer, and (Collection only) trailing `QuantityStepper`. **Collection** All uses `typeBetweenNumberAndName`:
  `#` → type → name → set on desktop with fixed scan-band column widths and tabular `#` numerals;
  mobile row 1 is set code + `#` + compact type + name (single row, `compactTypeLabels`).
  Sort is fixed checklist
  order: set → non-foil before foil → set_number → name (`compareAllCatalogCards`). Selected
  row: accent left border + `--color-accent-soft` background. DBV All opens detail slideout on
  row click only (deck/collection actions in panel). Pagination uses 48 rows per page on All
  (24 on image grids). Search + set filter apply; DBV hides `DbvFilterRail` on All.
- **Catalog search copy and scope:** Database, Collection, and deck-editor Add Cards placeholders
  advertise artist and mission-set search. Their shared search matches card name, linked character
  or location, mission-set name, card text, and artist. Artist matching ignores case and accents.
  Collection also advertises the `foil` keyword. Add Cards Stacks matches character names and artists
  credited on cards in the stack.
- **Database per-type grids with All Sets selected** ignore set/collector number: linked
  character/location or mission-set alphabetic order applies to named categories, while Power
  and Universe value cards use OverPower type order then ascending value. Selecting a specific
  set keeps Characters in that same name → numeric collector order so default and alternate art
  stay adjacent; other tabs restore collector-number order. Database All and every Collection view
  retain checklist order, with Skybound Prize Pack printings appended in PP number order.
- Missing art shows a neutral "No image" placeholder frame (no broken-image icon).
- **Deck tiles (`DeckTile`)** use a feature-character art zone at landscape card ratio
  (`aspect-ratio: 380 / 280`): characters (and the location card when set) cycle on hover after a
  1s delay. Slides follow the saved deck-editor order: first four characters → location →
  battleground → repeat. Character slides use `object-fit: contain`; location and battleground slides use full-res art with
  `object-fit: cover` so the 236×151 location frame fills the hero slot without letterboxing. A bottom
  gradient scrim carries the deck **name** (`.deck-tile__name`: `calc(var(--font-size-lg) * 1.1)`;
  compact tiles use `calc(var(--font-size-base) * 1.1)`). The info panel opens with a single
  **meta bar**: 18×18 cards icon + count on the left, mission set chip centered (`full`,
  catalog `mission_set`), and `threat.png` + threat on the right. Max-stat bar follows on `full` tiles. A **footer** row
  shows the updated date (left) and optional legality badge lower-right (**Limited** or **Not Legal**
  only; legal decks show date only).
- **Community search** uses the standard search input and matches deck titles, owner usernames,
  character names, and location names with the same query. Its accent focus ring surrounds the
  outer search pill, keeping the icon and text aligned in one control.
- **Community Preconstructed tab:** official decks are grouped by release set, newest set first.
  Each set uses a teal uppercase `--font-size-xl` label aligned to the deck-row edge, with a half-line
  buffer below it, and a centered four-tile desktop row
  at 85% of the available content width; subsequent sets begin after a thin standard border and
  extra vertical space. Mobile keeps the same order, centered 85% width, and divider with a
  two-column tile grid. Official preconstructed tiles retain the favorite heart and normal deck art,
  stats, card count, and threat, but omit owner, updated date, and the shared Limited badge.
  Skybound's nested featured-upgrade row uses the same grid with no divider from the official row;
  its muted `--font-size-md` heading establishes the H2-level hierarchy beneath the teal set label.
  Featured recommendations use regular deck metadata, including the selected mission set, owner,
  updated date, and legality badge. On desktop, the updated date is geometrically centered in the tile
  independently of the owner and legality badge. On mobile, featured tiles preserve the mission-set
  chip in the summary bar and place legality beside the owner in the footer; the date follows the
  standard mobile tile behavior and remains hidden.
- **Foil laminate (per screen):** The prismatic `FoilCard` overlay is controlled by `showFoilEffect`
  on `CardImage` / `CardTile` / `CardDetailPanel` (default `true`). Base cards that merely have a
  foil variant show a silver ✦ badge (`.card-tile__foil-badge`) instead of the laminate.

  | Screen | Laminate | Indicator |
  |---|---|---|
  | Database View — grid | Off | ✦ badge + **Has Foil** metadata |
  | Database View — detail slide-out | On for foil printings | **Has Foil** / **Is Foil** metadata |
  | Deck editor — Add Cards slideout | Off | Plain catalog art |
  | Deck editor — card grid, Draw Hand, detail | On when `is_foil` or foil printing selected | — |
  | Collection (grid + detail) | On for foil printings | — |
  | Deck tiles (selection / home / community) | On when deck entry `is_foil` on character slides | — |

## Stats, Badges & Status
OverPower stat colors (also exposed as `.stat-energy` etc. utility classes):

| Stat | Token | Color |
|---|---|---|
| Energy | `--color-stat-energy` | amber `#f6a623` |
| Combat | `--color-stat-combat` | red `#ef4d5a` |
| Brute Force | `--color-stat-brute-force` | green `#4bd07b` |
| Intelligence | `--color-stat-intelligence` | blue `#3aa0ff` |
| Total | `--color-stat-total` | violet `#b06bff` |

- Stat tiles show the value in the stat color over an elevated surface with a muted label.
- **Deck tile legality** (`DeckTile` footer): show **Limited** when `is_limited`; else **Not
  Legal** when `!is_valid`; else no badge. Never show Legal + Limited together.
- **Legality** (deck editor, etc.): `Legal` uses `--color-legal` (green), `Not Legal` uses
  `--color-not-legal` (red); `Limited` uses `--color-warning` (yellow `#f6a623`, `.badge-limited`).
- **Legality chip is interactive in the deck editor for the owner**: rendered as a clickable
  `<button>` (`.deck-editor__legality-toggle`, `cursor: pointer`). Clicking a Legal/Not-Legal chip
  toggles the deck to the yellow **Limited** chip (skips legality validation); clicking Limited
  reverts. Non-owners/read-only see a static chip. All other surfaces remain display-only.
- **Legality errors**: desktop keeps the hover/focus popover. Mobile keeps the header collapsed;
  pressing and holding **Not Legal** for 500ms opens a scrollable, half-viewport-height panel
  anchored directly below the chip and constrained to the visible screen. The panel dismisses by
  tapping outside, **Close**, or Escape, and the
  completed long press never activates the owner's Limited toggle.
- **Rarity** dots/labels use the `--color-rarity-*` ramp.
- Quantity badges (`x2`) overlay the top-right of a card tile in an accent pill.

## Panels & Overlays
- **Export deck:** opens in TopDeck with a JSON / TopDeck segmented selector. Reopening resets to TopDeck; Copy follows the selected preview and switching clears feedback. Selected buttons use accent-soft background, accent border/text, `aria-pressed`, and a visible focus ring. The same control appears on desktop and mobile in Decks and the editor.
- **Copy deck link:** sits above the export format selector. It confirms with **Deck link copied** or reveals and selects the link for manual copying. Temporary Guest decks explain that anyone with the link can view the deck until it expires. **Copy decklist** and **Copy JSON** label the footer action by active format.
- **Import deck:** uses the same JSON / TopDeck segmented selector as Export, defaulting to TopDeck each time it opens. The selected format controls the helper, textarea label, and placeholder. Switching retains the pasted list and deck name, clears errors, and both buttons are disabled during import. Text lists use the entered deck name.

- `SlideOutPanel` is the standard right-hand drawer for details and forms (card detail,
  create deck, deck actions, add cards). It uses `--color-bg-panel`, `--shadow-pop`, a
  scrim at `--z-drawer`, focus trapping, `Esc` to close, and slides in with `--ease-out`.
- The New Deck form presents unlisted/public Community-listing choices as a compact stacked radio
  group with readable supporting text; unlisted is selected by default, remains link-readable, and
  is persisted with the deck.
- **Help & feedback:** the profile menu places a question-mark action after account settings and
  before Log Out for signed-in users. Guests see sign-in actions and no exit action. It closes the profile surface before opening a
  compact, top-right desktop inspector or mobile bottom sheet. Bug and feature/change rows use
  48px accent-soft icon tiles and open a focused text-entry modal; Email support uses a `mailto:` link,
  while Message on Discord shows `@GirlsGoneKyle` in its subtext and opens the OverPower invite in a
  new tab. Contact-card hover and keyboard-focus states use the accent background and border without
  underlining their text. The
  success confirmation uses 24px internal spacing so its icon and Done action remain clear of the
  dialog border.
  Successful API delivery replaces the form with
  a centered confirmation dialog. Feedback forms use the standard input surface, accent focus ring,
  explicit category label, 4,000-character count, disabled sending state, Escape/backdrop dismissal,
  and a stacked edge-to-edge sheet treatment below 560px.
- The card **detail panel** shows the full art, type/set chips, an action slot (e.g. Add to
  Deck / + Collection), the color-coded stat row, and a Details key/value list
  (Set, **Is Foil** on Collection, **Has Foil** on Database, Set Number, abilities when present). Default width **504px** (20% wider
  than the original 420px drawer). Character detail uses a landscape art frame (`380:280`);
  the fifth stat tile is gray **Threat** instead of purple **Total**.

## Responsive (Mobile vs Desktop)
- Single breakpoint: **900px** (`--layout-mobile-max`).
- Never branch on user-agent. The `<html>` element carries `.layout-mobile` /
  `.layout-desktop`, driven by `useLayoutMode()`
  ([`LayoutModeProvider`](frontend/src/lib/layout/LayoutModeProvider.tsx)) using
  `matchMedia`. An inline script in `index.html` sets the class before first paint to avoid
  FOUC, honoring a `localStorage.preferDesktopLayout` override.
- Write desktop styles as the default and scope mobile overrides under `.layout-mobile`.

## Motion
- Easing: `--ease-out` (`cubic-bezier(.16,1,.3,1)`).
- Durations: `--dur-fast 120ms` (hovers), `--dur-med 220ms` (panels), `--dur-slow 360ms`.
- Respect `prefers-reduced-motion`: transitions collapse to near-instant.

## Per-Screen Notes
Each screen has a companion doc in its feature folder:
- Home — [`frontend/src/features/home/HomePage.md`](frontend/src/features/home/HomePage.md)
- Home Recent Updates list — [`frontend/src/features/home/HomeUpdatesPage.md`](frontend/src/features/home/HomeUpdatesPage.md)
- Database (DBV) — [`frontend/src/features/database/DatabasePage.md`](frontend/src/features/database/DatabasePage.md)
- Collection — [`frontend/src/features/collection/CollectionPage.md`](frontend/src/features/collection/CollectionPage.md)
- Deck Selection — [`frontend/src/features/deck-selection/DeckSelectionPage.md`](frontend/src/features/deck-selection/DeckSelectionPage.md)

My Decks and Guest Decks show the filtered count by the heading and the matched card names in each result tile. Title-only results show **Deck name match**.
- Deck Editor (DEV) — [`frontend/src/features/deck-editor/DeckEditorPage.md`](frontend/src/features/deck-editor/DeckEditorPage.md)

On mobile, Deck Selection exposes the discovery collections as a horizontally scrollable tab strip
ordered **My Decks, Favorites, Community, Preconstructed, Tournament**. The Preconstructed tab uses
the same teal set headings, centered 85%-width two-column deck rows, set separators, simplified
official tiles, and full-metadata featured upgrade row as the Community page.

Deck tiles and linked tournament entries use browser links. A click or tap opens the deck in the
current tab, and the browser supports modifier clicks, middle-click, and its link menu. Deck tiles
keep the favorite, owner profile, and ⋯ controls independently interactive. My Decks and Guest Decks
show **Open in new tab** immediately below **Open / Edit** in the Deck actions panel on desktop and mobile.
Press-and-hold on tile art on mobile cycles the art.

### Deck Editor — Desktop header compaction

Shared links to another account's deck show the read-only header for Guest on desktop
and mobile, including when the URL has no `readonly` flag. The deck name is static;
Save, Add Cards, and card-removal controls are hidden. Opening or leaving this view
does not add a guest deck. The guest account's built-in samples still open as editable
temporary copies.

DTV and mobile deck views show an **Export** action pill beside Draw Hand. It uses the existing compact header-pill treatment and opens the shared Export deck slide-out. The action is visible to owners and read-only viewers; the mobile bottom nav hides while the slide-out is open.

DTV topbar (`.deck-editor__topbar`) uses a 3-column grid on wide viewports: leading (name + meta) | stats panel | actions. When the main column is narrow (`@container deck-editor-main (max-width: 1780px)`, desktop only), it switches to a **two-row** layout in [`DeckEditorPage.css`](frontend/src/features/deck-editor/DeckEditorPage.css):

| Row | Content |
|---|---|
| Row 1 | Leading (back + name + meta chips on one line) \| actions (right-aligned) |
| Row 2 | Full-width stats panel (average Venture, threat, character max, icon totals), centered, top border separator |

At 1020px of main-column width and below, the metadata moves below the name so the card count stays on one line. If desktop mode is forced at 820px or below, stack the summary, Max, Total, and actions. Long deck names truncate within the available space.

**Average Venture Per Card** sits immediately before Threat. Use a muted uppercase **Avg Venture** label above a bright cyan, tabular two-decimal value. An em dash indicates an empty pile or unavailable card data. Hover, keyboard focus, or tap opens an explanation with the actual total, card count, and average. Escape or tapping outside dismisses it.

On mobile, keep the average and Threat together at the right of the metadata row. Keep Max and Total aligned in the existing four icon columns. At 440px or below, compact the chips and distribute the action buttons across the row. At 355px or below, abbreviate the label to **Avg VP** and arrange the actions in two columns.

**Header stat icons** (`.layout-desktop .deck-editor__header .stat-icon-badge--lg`): `StatIconBadge` `lg` scaled to **90%** (40px → 36px, value overlay 16px → 14.4px). Card-tile stat icons in the deck body use full `lg` (40px). Each badge centers the visible digits on the number area of its artwork. Longer values fit that area with horizontal compression.

**Stat tooltips**

- Keep the silver Threat icon and its total. Threat and Avg Venture share a cyan hover highlight, a navy panel with a bold heading, cyan figures, and muted explanatory text. Hover, keyboard focus, or tap opens one panel at a time. Escape or an outside tap dismisses it. Align both panels to the right edge of the summary on mobile.
- **Threat Value** shows the current total, shared cap, and remaining points, for example `72 of 76 used · 4 remaining`. Use “Threat Value limit” in the explanation and the amber warning. Above the limit, keep the negative remainder and explain how much Threat to remove.
- Max section: `Character max stats`; each icon: `Character max — {Stat}: {value}`
- Total section: `Deck icon totals`; each icon: `Icon total — {Stat}: {value}`

### Deck Editor — Simulate KO
| Element | Tokens / values |
|---|---|
| KO toggle (`.deck-editor__ko-btn`) | `--color-ko-soft` fill, `--color-ko` text, `--color-ko-border` border; `min-width: 36px`, `font-size-xs`, semibold |
| KO active (`.deck-editor__ko-btn.is-active`) | `--color-ko` fill, `--color-text-on-accent` label |
| KO-dimmed card (`.deck-editor__card--ko-dimmed .deck-editor__card-media`) | `filter: grayscale(0.7) brightness(0.55)` on art only — matches `CardTile` dimming; footer controls stay full contrast |

KO dimming accounts for Negan's Combat attacks, Cecil's Ally blocks, and Time Traveler's Intelligence Power defenses while the relevant character is active. Add Cards' **Hide Unusables** and the legality badge use the starting roster.

### Deck Editor — Pre-Placed
Owner-only toggle (eligible cards) that marks a card as placed at game start (`exclude_from_draw`). The active status is visible on public/read-only deck tiles and inspectors; only the owner can change it. Full spec: [`DeckEditorPage.md`](frontend/src/features/deck-editor/DeckEditorPage.md#pre-placed). Eligibility: [`prePlaced.ts`](frontend/src/lib/decks/prePlaced.ts).

Equivalent location effects share eligibility: Spartan Training Ground / Teen Team Headquarters enable non-OPD Training cards, and Dracula's Armory / The Sanctuary enable non-OPD Basic Universe cards. Character start-in-play specials use the same toggle for Lancelot / Sword and Shield, Immortal / I am Immortal, Mauler Twins / My Brother, and Ezekiel / Shiva.

| Element | Tokens / values |
|---|---|
| Toggle button (`.card-detail__preplaced-btn`) | Pill (`--radius-pill`); `--color-accent-bright` border/text, transparent fill; hover `--color-accent-soft`; `font-size-xs`, semibold. In `CardDetailPanel` slide-out |
| Toggle active (`.card-detail__preplaced-btn.is-active`) | `--color-accent-bright` fill, `--color-text-on-accent` label |
| Hint (`.card-detail__preplaced-hint`) | `--font-size-xs`, `--color-text-muted` |
| Tile chip (`.deck-editor__preplaced-chip`) | Subtle — matches Reserve button: `--color-bg-scrim` fill, `--color-text-dim` text, `--color-border` border, `--radius-sm`, `height: 26px`, `font-size: 10px`, medium weight; **center-aligned** in footer |
| Footer layout (`.deck-editor__card-footer`) | `display: grid; grid-template-columns: 1fr auto 1fr` — spacer / centered chip / right-aligned `.deck-editor__card-controls` |

### Deck Editor — Draw Hand
Top slide-out overlay ([`DrawHandPanel.css`](frontend/src/features/deck-editor/DrawHandPanel.css)). Full spec: [`docs/current/DRAW_HAND_FEATURE.md`](docs/current/DRAW_HAND_FEATURE.md). After draw/redraw, cards sort by deck section order then within-type deck sort (manual drag reorder still allowed until next draw).

| Element | Tokens / values |
|---|---|
| Trigger active (`.deck-editor__actions .btn-ghost.is-active`) | `--color-accent-bright` text, `--color-border-accent` border, `rgba(0, 200, 232, 0.08)` background |
| Panel (`.draw-hand-slideout`) | `SlideOutPanel` `side="top"`; `max-height: 70vh` desktop, `55vh` mobile |
| Card slot width | `--deck-editor-portrait-col`: **210px** desktop, **165px** mobile (`DeckEditorPage.css`) |
| Desktop row scaling | Intrinsic `max-content` rail with `flex: 0 0 auto`; `useDrawHandScale` uniformly transforms it from the top center so every edge card remains visible |
| Portrait card art | Same progressive thumb → full-res as deck grid (`deckEditorCardImage.ts`; events excepted — rotated landscape in `.draw-hand__event-rotate`) |
| Row gap | `var(--space-4)` between slots |
| Event rotation | `.draw-hand__event-rotate` — landscape art `rotate(-90deg)` in portrait slot |
| Missing art label (`.draw-hand__missing-art`) | `--font-size-xs`, `--color-text-muted`, ellipsis |
| Redraw (`.draw-hand__redraw`) | Compact accent-outline action in the header rail; keeps an extra `--space-2` gap before the close control |
| Close (`.draw-hand-slideout .slideout__close`) | Standard 34px hit target with the X glyph reduced 15% to `1.0625rem` |
| KO-dimmed drawn card | Same `.deck-editor__card--ko-dimmed` art filter as main grid |
| ADMIN metrics (`.draw-hand__analysis`) | Compact summary surface centered against the full desktop panel in the same universal header rail as **Drawn Hand**, **Draw again**, and close. A restrained accent edge and “After duplicate rules” caption establish context; the two metrics share one container and matching hierarchy. Venture is the rules-based potential numerical total after duplicate discards: Basic and Training Universe bonuses are excluded. Venture uses Excelsior teal `--color-accent-bright`, while only a nonzero Duplicates value uses `--color-danger`. On mobile, the module spans the full padded header width on row one; **Drawn Hand**, **Draw again**, and close share row two |
| Duplicate group (`.draw-hand__card--duplicate`) | Restrained `--color-danger` border/ring/glow on every card in an over-limit group; mobile reduces each layer’s color intensity by roughly 20% to compensate for the larger cards; no duplicate styling is rendered outside the ADMIN gate |

### Deck Editor — Card detail Printings (owners)
Shown in [`CardDetailPanel`](frontend/src/components/CardDetailPanel/CardDetailPanel.tsx) when a deck tile has **more than one** catalog printing. Section sits **above Details** (after Ability/stats). In Add Cards, tiles with Skybound Prize Pack printings use a secondary **Printings** button in the tile footer. It opens the same detail drawer. **Apply** previews the printing, including its collector number and rarity. **Add selected printing** adds that printing to the draft.

| Element | Tokens / values |
|---|---|
| Section title (`.card-detail__section-title`) | `--font-size-sm`, uppercase, `--color-text-muted` |
| Row (`.card-detail__printing-row`) | flex space-between; `--space-2` vertical padding; `border-bottom: 1px solid var(--color-border)` |
| Meta (`.card-detail__printing-meta`) | `--font-size-sm`, `--color-text` — `{friendly set name} · #{set_number}` |
| Apply (`.card-detail__printing-apply`) | `--color-accent` border/text; `--radius-sm`; hover fills accent |
| Current / disabled (`.card-detail__printing-apply--current`) | `opacity: 0.45`; `--color-border` border; `--color-text-muted` text; `cursor: not-allowed` |

### Card detail — More disclosure and official errata

The shared card-detail slide-out shows the selected printing's **Artist** in **Details**, directly
below **Set** when a credit is available. Secondary rules
metadata (One Per Deck, function-icon flags, and Banned) is collapsed by default beneath
a native **More** disclosure. Official errata always sits at the bottom of the drawer so
it follows the card's printed ability and catalog details.

On mobile, the card-detail drawer's scroll body reserves bottom space equal to
`--bottom-nav-height + env(safe-area-inset-bottom) + --space-5`. The final detail or errata
row must scroll completely above the fixed bottom navigation; this clearance is scoped to
`.card-detail-slideout` and does not alter other drawers.

| Element | Tokens / values |
|---|---|
| More summary (`.card-detail__more-summary`) | Native `<summary>` keyboard semantics; centered uppercase `font-size-xs` label with 16px chevron; `--color-border` horizontal rules on both sides; muted text, accent-bright hover/focus |
| Expanded state (`.card-detail__more[open]`) | Chevron rotates 180 degrees; secondary rows use the standard `.card-detail__field` treatment |
| Errata list / entry (`.card-detail__errata-list`, `.card-detail__errata-entry`) | Flat content using the slide panel background; standard `--color-border` horizontal separators; no nested card border, accent rail, radius, tint, or gradient; `--space-3`/`--space-4` vertical rhythm |
| Errata title/text | Title uses `font-size-sm`, semibold, `--color-text`; full plain text matches the slide's readable `--color-text` and 1.6 line-height while preserving paragraph breaks |
| Source link (`.card-detail__errata-link`) | `font-size-xs`, semibold, quieter `--color-accent`; underline on hover; visible 2px accent focus ring; opens canonical source in a new tab |
| Mobile scroll clearance (`.card-detail-slideout .slideout__body`) | Bottom padding and scroll padding reserve the fixed `--bottom-nav-height`, safe-area inset, and `--space-5` so the final row clears the nav |

### Deck Editor — Add Cards quantity overlay
Top-right overlay on Add Cards catalog tiles ([`AddCardsQtyOverlay.css`](frontend/src/features/deck-editor/AddCardsQtyOverlay.css)). Positioned via `.card-tile__overlay`.

| State | Class | Visual |
|---|---|---|
| Zero in deck | `.add-cards__add` | `--color-bg-scrim` fill, `--color-accent-bright` `+`, `1px solid var(--color-border-accent)`, `--radius-full`, `--font-size-xs`, bold; `padding: 2px 8px` (mobile: `4px 10px`) |
| One or more | `.add-cards__qty` | `--color-bg-scrim` fill, `1px solid rgba(54, 211, 153, 0.5)`, `--radius-full`, inline-flex, `gap: 2px`, `padding: 2px 4px` |
| − / + buttons | `.add-cards__qty-btn` | 20×20 desktop, 28×28 mobile; transparent bg, `--color-text`; hover: `rgba(255,255,255,0.12)` + `--color-accent-bright`; disabled: `opacity: 0.35` |
| Count | `.add-cards__qty-value` | `--font-size-xs`, bold, `--color-text`, read-only (no input) |

Mobile swipe: `.add-cards__qty` and `.add-cards__add` are in `ADD_CARDS_SWIPE_BLOCK_SELECTOR` so tab swipes do not fire when adjusting quantity.

### Deck Editor — Add Cards wide desktop context pane

On desktop viewports **above 1200px**, Add Cards expands the right `SlideOutPanel` from the normal **575px** drawer to `.add-cards-slideout { width: min(1060px, calc(100vw - 72px)) }`. Below 1200px, the drawer uses the existing single-pane layout and inline filters.

| Element | Tokens / values |
|---|---|
| Shell (`.add-cards-shell`) | Wide desktop `display: grid`; columns `minmax(360px, 1fr) 575px`; `gap: var(--space-4)` |
| Context pane (`.add-cards__context-pane`) | Wide desktop only; `grid-template-rows: max-content max-content minmax(0, 1fr)` with `gap: var(--space-2)` so Team and filters use only their intrinsic height while the preview receives all remaining space; right separator `1px solid var(--color-border)`; no self scrolling |
| Team heading (`.add-cards__pane-heading`) | `--font-size-xs`, uppercase, `--color-text-muted`, `letter-spacing: 0.05em`, `4px` bottom margin |
| Team rows (`.add-cards__team-row`) | `grid-template-columns: minmax(185px, 1fr) minmax(220px, auto)`; `min-height: 35px`; five rows total: four character slots plus one Location row; every slot row, including the fourth character and Location row, keeps the same bottom rule; team section has `4px` bottom padding before filters |
| Team stat icons (`.add-cards__team-stat-list .stat-icon-badge--md`) | Large readable generated `StatIconBadge` values; 38×38px in the context pane for Energy, Combat, Brute Force, Intelligence, and Threat Value. Grid-changing inherent abilities display their effective team value, such as Michonne Combat 8 with Rick Grimes and Alexandria present |
| Team threat heading (`.add-cards__team-threat`) | Replaces the old `4/4` count with `Threat: {total}`. Uses shared `TOURNAMENT_LEGAL_THREAT_LIMIT` (`76`); over-cap totals render only the total number in `--color-danger`, followed by `/ 76` |
| Location and Battleground row (`.add-cards__team-row--location`) | One structural row shows the selected Location and Battleground names joined with `&`; Location Threat Value remains right-aligned with character TV icons. Empty state reads `No Location or Battleground Set` |
| Compact filters (`.add-cards__filters`, `.add-cards__dynamic-filters`) | Set + Hide Unusables plus type-specific DBV-style controls; no top rule in the wide context pane; `4px` top buffer above the Set row keeps the filters visually attached to the Location row without crowding its divider; filter text/icons/controls are scaled about 10% larger than the compact baseline; controls wrap within their intrinsic context-pane row without horizontal scrolling; numeric stat filters use a compact 3-column grid so character stats fit in 2 rows, with `Clear` occupying the empty sixth cell when active; Location Threat Value uses a subtly larger single-filter treatment; Type and Function icon groups stack as rows with a fixed 76px label column so first icons align vertically; no active-filter summary chips in this compact pane. Mobile uses the shared `CatalogFilterRail` shell: the collapsed row scrolls horizontally, and its 44px chevron opens the same wrapping overlay behavior as Database. |
| Hover preview (`.add-cards__hover-preview`) | Bottom 65%; image-only `CardImage` preview; hidden overflow so the full-card image scales to fit the pane without detail text or buttons |
| Placeholder (`.add-cards__hover-placeholder`) | Centered muted text, `--font-size-sm`, top border separator |
| Slide-out header/footer (`.add-cards-slideout .slideout__header`, `.add-cards-slideout .slideout__footer`) | Add Cards uses compact chrome to preserve vertical working space: header padding `var(--space-2) var(--space-5)` and footer padding `var(--space-3) var(--space-5)` |
| Done (`.add-cards__done`) | Compact centered primary pill scaled down from the larger toolbar-chip treatment: `padding: 4px 9px`, `font-size: calc(var(--font-size-xs) * 0.9)`, icon `13×13px`, `gap: calc(var(--space-2) * 0.6)` |

**Behavior:** Hovering a result-pane card or filled team row populates the preview with the selected full-card image. Clicking a result card still adds it; the preview remains until the pointer leaves the hovered card/team row. Add Cards permits multiple Locations and Battlegrounds so builders can create an invalid draft and rely on deck legality feedback; explicit `one_per_deck` cards retain their one-copy ceiling. Add Cards includes an Add Cards-only `Any-Char` tab immediately after `Special`; it reuses the `special-cards` catalog/deck type and shows only specials linked to `Any Character`, while `Special` shows character-specific specials. Search, type tab, Set, Hide Unusables, current page, and dynamic filters persist while closing/reopening Add Cards in the same deck-editor session. Dynamic filters are cached per card type so tabbing away and back restores that type's selections; the cache resets when the deck editor unloads. Hide Unusables requires the Rainbow Bridge Battleground for ERB Any Character Specials, including ERBP promo printings; changing the selected Battleground immediately refreshes those results. G.D.A. Any Character cards retain their separate Global Defense Agency requirement and cannot mix with ERB Any Character cards.

### Deck Editor — Instance tiles
Each physical copy is one deck tile (`instanceId` client-side). Owners remove via trash on every type; **Save** aggregates instances by `(type, cardId)` for the API.

In card view, the Special Cards grid keeps character-linked and Any Character specials in one section. When the deck contains at least one of each, a full-width `--color-border` divider (`.deck-editor__special-category-divider`) starts a fresh row before the first Any Character special; no divider appears when either category is absent.

| View | Control | Class |
|---|---|---|
| Card view | Trash in tile footer | `.deck-editor__card-remove` (26×26, scrim + border) |
| List view | Trash at row end | `.deck-editor__list-remove` (24×24 desktop, 44×44 mobile; icon-only default, danger tint on hover/focus) |

List rows aggregate duplicate `type + cardId` copies; each trash click removes one instance (last in `instanceIds`). Character list rows keep Reserve + KO left of trash.

### Deck Editor — Character preview order

Owners arrange the Characters card grid to set the carousel order shared by compact and full `DeckTile` variants. Desktop cards use grab/grabbing cursors, a subtle grip hint, drag target lift, and accent border; hover/focus also reveals accessible earlier/later buttons. Mobile press-and-hold reveals a scrim pill with 44px up/down controls, slot count, and Done. The active card gets the accent ring. Reordering is local/dirty until Save; read-only decks show no controls.

### Deck Editor — Mobile bottom nav
On `.layout-mobile`, the deck editor renders the shared `MobileBottomNav` (`--bottom-nav-height: 66px`,
`--z-nav: 9999`). Nav is hidden during Add Cards, Draw Hand, and Card Detail slide-outs. Content
scroll area: `padding-bottom: calc(var(--bottom-nav-height) + env(safe-area-inset-bottom) + var(--space-2))`.

### Deck Editor — Mobile card grids
On `.layout-mobile`, main deck body (`.deck-editor__cards`, `.deck-editor__cards--landscape`) and Add Cards grids (`.add-cards__grid--portrait`, `--landscape`, `--portrait-4`) use **one card per row**: `grid-template-columns: minmax(0, 1fr)`. Stacks tab character tile is full width. Draw Hand carousel is unchanged (horizontal snap). Add Cards pagination: **8** cards/page on mobile.

### Deck Editor — Mobile type tabs
Sticky `.deck-editor__type-tabs` below the header when the deck has **2+ types** on mobile. Chips use `.deck-editor__type` / `.deck-editor__type-count` (Add Cards pill style); labels are `shortLabel` from `CATALOG_TYPES`. Only types with cards in the deck appear. Swipe left/right on `.deck-editor__content` cycles types cyclically via native `touchstart`/`touchmove`/`touchend` listeners (`useHorizontalSwipe`); horizontal swipes work on card art; gestures starting on footer controls, tabs, or header are ignored. `touch-action: pan-y` on content preserves vertical scroll.

Architecture, data flow, and serving are documented in
[`docs/current/FRONTEND_V2.md`](docs/current/FRONTEND_V2.md).

## Keyword search

Database, Collection, Add Cards, My Decks, and both Community search bars use the shared pill-shaped keyword search field. Keep the placeholder specific to the fields that view searches. The question-mark button opens Search tips with examples on both desktop and mobile. Show syntax guidance below the field and retain the last valid results while the user finishes editing.

## Database Filter Rail

**Linked character stacks.** One rounded shell contains Characters, the chain button, Special Cards and Universe: Advanced in that order. Any Character follows immediately outside the shell. All three enclosed pills take the selected style when linked, and the chain uses a solid bright accent. On mobile, use the short labels and center the entire group in the type strip. The rail aligns Character stats above Special power types and shared Special and Advanced Universe function icons. Both rows share one set of printing controls, active filters and collapse control.

Each stack has a character heading, separate counts for Specials and Advanced Universe cards when present, and a short excerpt showing the search match. Show landscape character art followed by portrait Specials, then that character’s Advanced Universe cards. Omit all tile captions, stats, and metadata in this view. A bright cyan outline, corner flag and soft cyan glow identify search hits. Give the inner glow a 2px spread so it stays visible beyond the outline, fading into a wider 30px blur. Keep the glow outside the artwork and limited to matching cards. A character name search also highlights Advanced Universe cards bearing that name. Specials need a match beyond the owner when the character itself matches. For stack containers up to 600px wide, align the full-width character card with the outer edges of the two portrait columns beneath it. Six portrait cards fill three rows. From 601px to 900px, show three columns alongside the character. Show the result count and search legend above a continuous vertical list of all matching stacks. Omit pagination on mobile and desktop. Reserve the bottom navigation height and device safe area at the end of the mobile list so the final row scrolls fully into view. Keep full card details accessible by selecting any image.

Always-visible per-type filter rail on DBV (`/data`), inserted between `.db__types` and
`.db__grid`. Its responsive outer shell is shared with deck-editor Add Cards through
[`CatalogFilterRail`](frontend/src/features/database/components/CatalogFilterRail.tsx); Database-only
filter composition remains in `DbvFilterRail`. See
[`DbvFilterRail.css`](frontend/src/features/database/components/DbvFilterRail.css).

| Element | Tokens / values |
|---|---|
| Type tabs (`.db__type`) | Pill controls use 95% of the prior type-tab padding and font size: `calc(var(--space-2) * 0.95)` vertical, `calc(var(--space-4) * 0.95)` horizontal, and `calc(var(--font-size-sm) * 0.95)` text |
| Landscape catalog tiles (`.card-tile--locations`, `.card-tile--events`) | Locations, Battlegrounds, and Events use the shared `236:151` landscape frame with `contain` image fit |
| Rail (`.dbv-filter-rail`) | `--color-bg-elevated`, `--radius-md`, `--space-2` vertical / `--space-3` horizontal padding, `min-height: 40px`, `border: 1px solid var(--color-border)` |
| Group labels (`.dbv-filter-rail__label`) | `--font-size-xs`, `--color-text-dim` |
| Active icon toggles (`.dbv-power-strip__btn.is-active`, `.dbv-func-strip__btn.is-active`) | `--color-border-accent`, `box-shadow: 0 0 0 1px var(--color-accent-glow)` (matches `.db__type.is-active`) |
| Active stat cell (`.dbv-stat-cell.has-filter`) | `--color-border-accent`, `--color-accent-soft` |
| Chips (`.dbv-filter-rail__chip`) | `--color-accent-soft`, `--color-border-accent`, `--font-size-xs` |
| Clear (`.dbv-filter-rail__clear`) | `--color-accent-bright` |
| Has Foil (`.dbv-filter-rail__foil-toggle`) | Shared `Checkbox` component; label `--color-text`; persists across tab switches; hidden when rail collapsed |
| Hide Alts (`.dbv-filter-rail__hide-alts-toggle`) | Shared `Checkbox` component beside Has Foil; checked by default; keeps the canonical main printing for each logical card and restores all printings when unchecked |
| Stat op/value (`.dbv-stat-cell__op`, `.dbv-stat-cell__value`) | `width: calc(2.75rem * 1.15)`, `min-height: calc(1.5rem * 1.15)`, `font-size: calc(var(--font-size-xs) * 1.15)`; mobile `min-height: calc(36px * 1.15)`; numeric values do not auto-snap to configured min/max while the user types |
| Collapse toggle (`.dbv-filter-rail__toggle`) | Left-edge chevron; `28×28px` desktop, `44×44px` mobile; `--color-text-muted`, hover `--color-bg-hover` |
| Collapsed rail (`.dbv-filter-rail.is-collapsed`) | Desktop is transparent with a left chevron and `1px` rule. Mobile keeps the complete one-row rail visible and horizontally scrollable, with a chevron-down indicating that more space is available. |
| Expanded mobile pane (`.layout-mobile .dbv-filter-rail:not(.is-collapsed) .dbv-filter-rail__body`) | Drops below the rail over the card results, uses `--color-bg-panel`, `--color-border-strong`, and `--shadow-panel`, wraps every available filter group, sizes sections to their content so one-row panes stay compact, and caps height with contained vertical scrolling. |

**Layout:** On Database and Add Cards, the collapsed mobile row scrolls horizontally; expanding it
turns the same controls into a wrapping overlay pane so all available filters can be reached without
horizontal hunting. Mobile icon/stat tap targets are **44px** under `.layout-mobile`. Database
trailing chips + Clear sit at the rail end; Add Cards places Set + Hide Unusables there.

## Database Saved Views

Saved Views adds a quiet navy workflow surface to `/data` without restricting any catalog information.

- Saved Views controls render only for admins. Other users retain the complete database, search,
  filters, details, and deck-building workflow.

| Element | Visual and behavior contract |
|---|---|
| Header actions (`.db__saved-controls`) | Accent-outline **Save this view** and **Saved views (N)** controls beside search/Set; wrap as a clean full-width row on mobile, never horizontal-overflow the header |
| Desktop panel (`.saved-views__panel--desktop`) | 340px docked right sidebar, `--color-bg-panel`, accent left border, no scrim, no modal semantics/focus trap; reflows the flexible database grid |
| Mobile drawer (`.saved-views__panel--mobile`) | Full viewport width at `useLayoutMode` mobile, `--color-bg-scrim` backdrop, `--z-modal`, Escape/backdrop close, contained/restored focus, vertical scroll, safe-area top/bottom padding, and fixed-bottom-nav clearance |
| Section hierarchy | Optional muted uppercase **Pinned** heading first, then **Views**; both sort newest-created first. Rows are full-width `--color-bg-surface` with restrained hover and an accent-soft active-recall state |
| Inline draft/rename (`.saved-views__row--editor`) | Row-level input on `--color-bg-input`, accent border, compact check/cancel buttons, inline danger validation; draft sits at the top of the unpinned list |
| Row actions | Quiet database icon, ellipsized name, and 36px desktop/44px mobile three-dot menu for Rename, Pin/Unpin, and confirmed Delete |
| Bulk management | Explicit Manage mode with accessible checkboxes, select-all/clear, selected count, Cancel, and danger-colored **Delete selected** confirmation |
| Quota disabled | Save uses `--color-text-dim`/`--color-border`, `cursor: not-allowed`, plus a separate focusable wrapper exposing a custom hover/focus tooltip; never rely only on `title` |
| Empty state | Bookmark icon and concise workflow guidance; no marketing, pricing, card art, or implication that database information is restricted |

Motion uses `--dur-med`/`--ease-out` for mobile entry and is removed under `prefers-reduced-motion`. Desktop is static because it is part of the page layout rather than an overlay.

## Home Recent Updates

News/announcement tiles on `/home` (rail) and `/home/updates` (full list). Shared styles in
[`recentUpdates.css`](frontend/src/features/home/recentUpdates.css); components
[`RecentUpdateTile.tsx`](frontend/src/features/home/RecentUpdateTile.tsx),
[`RecentUpdatesList.tsx`](frontend/src/features/home/RecentUpdatesList.tsx).

The PAX Unplugged Regional Recap tile links to the event and shows the centered, text-free Invincible crop.

| Element | Tokens / values |
|---|---|
| Section View All (`.home__view-all`) | `--color-accent-bright`, `--font-size-sm`, semibold; matches deck rails |
| Tile (`.home__news-item`) | `--color-bg-panel` fill, `--color-border` border, `--radius-lg`, `134px` height on desktop rail |
| Open tile (`.home__news-item--open`) | `flex-grow: 2.4` (horizontal expand on desktop rail) |
| Thumbnail (`.home__news-thumb`) | `72×72px`, `--radius-md`, `object-position: center 22%` |
| Skybound launch thumbnail (`.home__news-thumb-image--skybound-launch`) | Invincible #003 art centered near the upper action pose with a `1.78×` crop, keeping the printed yellow name rail, card frame, and rules text outside the thumbnail |
| Skybound alternate-art reveal thumbnail (`.home__news-thumb-image--skybound-alt-art`) | Omni-Man #420 enlarged to `1.15×`, anchored at left center with matching `object-position` and `transform-origin` |
| Skybound Prize Pack thumbnail | Dupli-Kate #PP261 artwork from the supplied crop, centered in the square thumbnail with no foil effect. Uses the **New Cards** badge |
| Seattle Weekend thumbnail (`.home__news-thumb-image--seattle-weekend`) | Advanced Alien Arsenal #053 at `2.5017671188125×`, offset `25px` right and `35px` down to center the Flaxan action while keeping the printed card frame outside the compact crop |
| TopDeck export thumbnail (`.home__news-thumb-image--topdeck-export`) | Battle Beast's Paltry Attempts #083 at `1.71×` (5% smaller), shifted up `5px`, anchored at `60% 8%` to emphasize Battle Beast and keep the yellow name rail outside the crop; announcement uses the default **Update** badge |
| TopDeck profile thumbnail (`.home__news-thumb-image--topdeck-profile`) | Global Coordination Network #110 at `1.21×`, `object-position: right 22%`, `transform-origin: right 56%`; follows the monitor-and-foreground-figures reference crop with the yellow rail and rules outside the image; uses the **Feature** badge |
| Search Character Stacks thumbnail (`.home__news-thumb--natural`) | The Maggie character card crop keeps its original 598 × 536 proportions at 72px wide. |
| Prepared update thumbnails | Crops under `/src/resources/images/home/` use the original image file. |
| Type badge (`.home__news-tag`) | `10px` bold caps; default accent soft; `.home__news-tag--feature` uses `--color-info` |
| Summary clamped (`.home__news-summary--clamped`) | `-webkit-line-clamp: 2` |
| Summary expanded (`.home__news-summary--expanded`) | `-webkit-line-clamp: 6` |
| Date (`.home__news-date`) | `--font-size-xs`, `--color-text-dim`; displays `updatedAt` |
| Stacked list (`.recent-updates-list--stacked`) | Full-width column, `height: auto`, vertical expand — used on `/home/updates` and mobile home rail |
| Updates page shell (`.home-updates__inner`) | `--content-max-width`, `--space-6` padding; pagination in `.home-updates__pagination` with `--space-4` top margin |

**Home rail:** shows 3 newest tiles; View All appears when total count exceeds 3.
**Updates page:** 10 tiles per page via shared `Pagination`; no global nav entry.

## Home Deck Rails

Below Recent Updates and the Seattle Weekend preview, deck rails appear in this order:
**Community Decks**, **Tournament Winning Decks**, then **Preconstructed Decks**. All use the
shared compact `DeckTile` rail sizing. The Tournament Winning Decks rail groups public Legal
and Limited decks by tournament, newest event first, with each tournament’s best finish first.
Limited decks show the standard **Limited** badge. The Preconstructed rail flattens official decks in
newest-first release-set order, excludes featured upgrades, suppresses owner/date/legality
metadata, and links View All to `/community#preconstructed`.

## Home — Regionals stats rail (Preview Data Tiles)

The newest tournament post is featured on `/home` as one horizontal **rail**. Philadelphia Regional
opens with an event placard subtitled **PAX Unplugged · S1** and a Regional Podium tile. Placed rows show each player's Swiss
points, and the header shows the cut score. The expanded Top 8 Results tile includes all eight
finishers. Hovering, focusing, or tapping a row updates the visible event win–loss record, front
line, reserve, and homebase. Lineup values stay on one line and automatically scroll only when
they overflow and the pointer is over that finisher’s row. **Deck List ↗** appears in the selected finisher’s details
when their public deck is available and opens it on Excelsior in a new tab. The link is 1 pt larger
than the surrounding detail text. **View All** opens
`/home/regionals?event=s1-philadelphia`. The recap links to the TopDeck bracket and to the standings
table, which has distinct Swiss points and event win–loss columns beside the reported lineups.

The Seattle Weekend post remains in the event picker and presents one combined set of statistical
tiles covering the Regional and NAOL. Its upper-left
placard uses a compact Regional / NAOL switch so the two event identities, winner summaries, and
submitted deck links stay distinct. The source JSON remains separate. NAOL battleground and
cataclysm fields are excluded from aggregation because those source fields were not reliably reported;
the combined Battlegrounds caption explicitly limits its coverage to the 32 Regional decks, while
Cataclysms reports its reliable selection count against all 68 weekend decks.
The reusable **12-column Tournament Data dashboard** has a post selector. Seattle’s **Event recap**
contains the combined collage plus separate Regional and NAOL deck-list tabs. **Season 1 totals** is a
peer page tab containing the sortable season tally through Philadelphia. Legacy Seattle event URLs
resolve to the combined post.
Shell uses **shadcn/ui `Card`** via [`DashboardTile`](frontend/src/components/dashboard/DashboardTile.tsx) with **`.deck-tile` outer parity** (`--color-bg-panel`, `1px solid var(--color-border)`, `--radius-lg`, no default shadow). See
[`SHADCN_UI.md`](docs/current/SHADCN_UI.md), [`DashboardGrid.md`](frontend/src/components/dashboard/DashboardGrid.md),
and [`TournamentCharts.md`](frontend/src/components/TournamentCharts/TournamentCharts.md).

Components: [`TournamentStatsRail.tsx`](frontend/src/features/home/TournamentStatsRail.tsx),
[`TournamentCharts/`](frontend/src/components/TournamentCharts/), [`dashboard/`](frontend/src/components/dashboard/).

### Sizing contract

| Surface | Layout | Tile shell |
|---|---|---|
| Home rail | `DashboardRail` — `clamp(230px, 25%, 280px)` columns (deck-tile parity) | `DashboardTile` variant **`rail`**: art `aspect-ratio: 380/280`; body `min-height: 4.875rem` |
| View All dashboard | Shared regional dashboard — **12-column measured masonry** on desktop; dense placement fills the earliest compatible opening while preserving every tile's configured width and intrinsic height. The event placard is the only fixed position: upper left. Layout configuration remains in [`columbusDashboardLayout.ts`](frontend/src/lib/tournaments/columbusDashboardLayout.ts) | Variants `sm`–`wide`: fluid art `min-height` (280–480px); charts scale `maxRows` / pie radius |

### Desktop masonry map (View All — 12-column reference)

`ColumbusDashboardGrid` measures each rendered tile and assigns it the required number of small grid rows. `grid-auto-flow: dense` then places every tile in the earliest opening that can hold its configured width. This minimizes empty space without stretching, shrinking, cropping, or otherwise changing the tiles themselves. Hidden or unsupported tiles close up automatically for that event.

The event metadata tile is always anchored at column 1, row 1. All other tiles are deliberately free to move as their content and the available source categories change. Their widths and presentation variants remain stable:

| Tile ID | Label | Width | Variant |
|---|---|---|---|
| `meta` | Event metadata (includes reported deck links on View All) | 3 columns | `sm` |
| `characterAppearances` | Character Appearances | 5 columns | `wide` |
| `top8Characters` | Top 8 Characters | 4 columns | `tall` |
| `highestTop8Rate` | Highest Top 8 Conversion spotlight | 3 columns | `sm` |
| `topReservist` | Top Reservist spotlight with reserve appearances and Top 8 finishes | 3 columns | `sm` |
| `topReservists` | Top Reservists | 5 columns | `md` |
| `topCataclysms` | Top Cataclysms | 4 columns | `md` |
| `topHomebases` | Top Homebases | 3 columns | `md` |
| `newTop8Characters` | New Top 8 Characters | 3 columns | `sm` |
| `topBattlegrounds` | Battlegrounds, including Unreported | 3 columns | `md` |
| `mostPlaysWithoutTop8` | Most Plays w/o Top 8 | 2 columns | `sm` |
| `newWinningCharacters` | New Winning Characters | 2 columns | `sm` |

Desktop gaps remain **`gap-y-3`** (`12px` / `var(--space-3)`) and **`gap-x-4`** (`16px` / `var(--space-4)`). Tile order is a packing preference, not a fixed visual position; arrange new event collages to produce the most even distribution after the upper-left placard constraint.

Chart tiles must present missing source coverage explicitly. A supported event with no cataclysm
selection uses the centered `.tournament-chart-empty` state instead of rendering an empty Recharts
surface. In the combined Seattle presentation, NAOL battleground and cataclysm values are excluded;
the Battlegrounds tile says **Regional only · 32 of 68 decks**, and Top Cataclysms says how many of
the 68 weekend decks supplied a reliable selection.

### Mobile View All tile order (`layout-mobile`, `/home/regionals`)

On mobile, `ColumbusDashboardGrid` uses `COLUMBUS_MOBILE_BANDS` — a single full-width column. Stacked tiles use **`gap-y-3`** (`12px` / `var(--space-3)`) so each tile is separated by a small buffer. Order:

1. `meta` — event placard with date, players, winner, and **reported deck link rows** in the placard footer (normally podium placements; Seattle also includes 6th/8th where supplied); badges `.tournament-podium-tile__badge`; 44px+ tap targets; navigates to `/users/{tournamentDecksUserId}/decks/{id}?readonly=true`.
2. `results` when standings are available
3. `top8Characters`
4. `topHomebases`
5. `topBattlegrounds`
6. `characterAppearances` (wide splash)
7. `topReservist`
8. `topReservists`
9. `topCataclysms`
10. `highestTop8Rate`
11. `mostPlaysWithoutTop8`
12. `newWinningCharacters`
13. `newTop8Characters`

The Home horizontal stats rail uses the complete dashboard tile order. Seattle renders that order
once for the combined weekend totals. Its metadata placard switches between Regional and NAOL and
shows each event's **Winner Name**; Home does not fetch or display the submitted deck links.

**Placard footer classes:** `.preview-text-tile__footer` wraps `.tournament-podium-tile__list` inside `.tournament-placard-tile` on View All (desktop + mobile). `.preview-text-tile__content`, footer, and list all use **`width: 100%`** so percentage row widths resolve against the full placard (DashboardTile text layout uses `items-start`, which otherwise shrink-wraps the list). Podium rows use a **stair-step width** (left-aligned via `align-items: flex-start`): `--podium-row-width-1st` **calc(100% - var(--space-1))**, `--podium-row-width-2nd` **75%**, `--podium-row-width-3rd` **60%**; row buttons fill each item (`width: 100%`).

**Podium deck resolution:** the regional registry supplies podium names, optional production-stable deck
IDs, and the tournament label used for title-prefix fallback. Columbus retains its three stable IDs from
[`V309__Seed_columbus_podium_decks.sql`](migrations/V309__Seed_columbus_podium_decks.sql). Niagara has
stable links for 1st and 2nd place; its 3rd-place row remains visible and disabled until that deck is supplied.
Seattle resolves the submitted Regional decks at 1st, 2nd, and 6th and the NAOL decks at 1st, 2nd,
and 8th through the same title-prefix convention.

Below the event dashboard, a bordered deck-list surface keeps the Regional and NAOL fields in separate
sub-tabs. Each list is shown in placement order, and submitted deck links remain attached to the correct
event. The peer **Season 1 totals** page tab shows appearances, combined game record and win rate, Top 8/Top 3
conversions, and event wins; a compact selector sorts by appearances, game win rate, or character name.
Table headers remain sticky inside a bounded vertical scroll region, including on mobile.

**Tile chrome (match `DeckTile`):** `.dashboard-tile` — `background: var(--color-bg-panel)`; `border: 1px solid var(--color-border)`; `border-radius: var(--radius-lg)`; `box-shadow: none`. Art zone `.stats-chart-tile__art` uses `--color-bg-elevated` with **no** art/body divider. Body inherits panel background (same as `.deck-tile__body`).

**Home rail height:** `.home__rail--stats` uses `align-items: stretch`; `.home__rail-item--stats` is a flex column; child tiles `height: 100%` with chart body `flex: 1` and `stats-chart-tile__body--center` (`justify-content: flex-end`) so captions stay bottom-aligned when a row stretches to the tallest tile.

### Preview tile types

| Type | Component | Art zone | Body caption |
|---|---|---|---|
| Event metadata | `TournamentPlacardTile` / `TournamentPlacardCarouselTile` / `PreviewTextTile` | Title hierarchy: H1 name, H2 season, then Location / Date / Players / Winner; multi-event posts switch between event slides; View All adds the selected event's submitted deck links in `.preview-text-tile__footer` | Fluid `clamp()` type; unified content (no art/body split) |
| Bar chart | `StatsChartTile` + `TournamentBarChart` | Exact counts between the category labels and horizontal bars, one shade lighter than the labels. Names wrap onto two lines. `fillContainer` shows up to 5 rows on the rail | Title + subtitle + footnote, **bottom-center** |
| Results | `TournamentResultsTile` | Ranked buttons with Swiss points, an active-row outline, and a persistent detail panel. Three finishers on Home and eight in the expanded recap. The detail panel sits alongside the list when the tile is wide enough | Title, field size, and Swiss cut score in the header |
| Pie chart | `StatsChartTile` + `TournamentPieChart` | Consistent slice colors across interactive and static donuts. Donut fills art (42% outer when labeled). Preview labels use straight radial leader lines to tile edge (~2.12× slice radius) and radius-scaled type. Two-slice pies stagger labels top-right and bottom-left (~22° off vertical) | Title + subtitle, **bottom-center** |
| Card spotlight | `TournamentHighlightTile` | Card full-bleed (no text overlay) | Label (caps) + detail + name, **bottom-center**. The conversion caption includes the character name and how many decks made Top 8. Long titles and captions wrap |
| Character newcomers | `TournamentCharacterListTile` | A single newcomer uses spotlight art. Multiple newcomers cycle on the Home rail and form a clickable mosaic on View All | Title + newcomer count **bottom-center** |

The newcomer tiles (`New Winning Characters` and `New Top 8 Characters`) use the spotlight format
for a single character. With multiple entries, the constrained Home rail mirrors `DeckTile`: the visible character advances after a
1s desktop hover or 750ms touch hold, then every 1.5s; a quick click/tap opens the currently visible
card. The expanded Regionals dashboard replaces the cycle with an artwork mosaic. It uses two columns
for 2–8 entries and three columns above eight entries.
Multi-card vertical slices crop from each card's left edge and retain that anchor during hover zoom so
the character art is not clipped from the leading side. Every card remains clickable.

### Shared caption typography

| Class | Use |
|---|---|
| `.preview-tile__title` | `clamp(1rem, 9cqw, 1.35rem)`, bold |
| `.preview-tile__subtitle` | `clamp(0.75rem, 6.5cqw, 1rem)`, `--color-accent-bright` |
| `.preview-tile__detail` | Stat values, `clamp(0.875rem, 7cqw, 1.125rem)`, `--font-sans`, semibold |
| `.preview-tile__footnote` | `+N more…`, `--font-size-xs` dim |
| `.preview-tile__caption` | Body wrapper; `--center` or `--start` via `stats-chart-tile__body--*` |

### Text placard typography (`PreviewTextTile`)

| Class | Use |
|---|---|
| `.preview-text-tile__h1` | Tournament name — `clamp(1.125rem, 10cqw, 1.5rem)` |
| `.preview-text-tile__h2` | Season subtitle — `clamp(0.8125rem, 7cqw, 1.0625rem)` accent |
| `.preview-text-tile__section-label` | Field label (Location, Date, …) — uppercase dim |
| `.preview-text-tile__section-value` | Field value — `clamp(0.8125rem, 7.5cqw, 1rem)`; `--accent` for winner; `--wrap` for multi-line location |
| Section spacing | `0.5em` margin between each labeled section block |

### Chart styling

| Element | Tokens / values |
|---|---|
| Bar colors | `#00e5ff`, `#3aa0ff`, `#4bd07b`, `#f6a623`, `#b06bff`, `#ef4d5a`, `#1c7d92` |
| Axis tick labels | Bar chart names wrap to two lines before truncating |
| Chart tooltip | `--color-bg-elevated`, `--color-border-strong`, `--shadow-panel` |
| View All dashboard | `DashboardGrid` 12-col; layout in `columbusDashboardLayout.ts` | Section icon `IconTrophy` in `.home__section-icon` |

### Admin user analytics (`/admin/user-analytics`)

- The route remains inside `AppShell`, preserving the desktop header and mobile bottom navigation, but is linked only from the ADMIN profile menu.
- User Analytics contains account and engagement reporting only.
- The analytics panel uses the standard deep navy surfaces, cyan accent, stat-value type, rounded bordered KPI cards, and the textless Excelsior emblem.
- Desktop layout: six KPI cards in a three-column grid, then a wide rolling 12-month acquisition chart beside login-recency bars. Below 1050px KPI cards become two columns and chart sections stack; below 640px KPI cards become one column.
- A second full-width analytics band pairs two equal bordered cards: cumulative site-section API request-share bars for Home, Database, Decks, and Collection, and a 24-point Pacific-time login radar chart. The usage card must say it is request share rather than time, page views, or unique users. The radar shows all known tracked history and clearly states that the series is incomplete before telemetry began.
- The login radar is arranged as a clock: midnight starts at the top, hours progress clockwise, and major labels appear every three hours while all 24 hourly points remain plotted. Tracked history uses a single darker-blue line with a subtle translucent fill and no legend; hover details show the exact tracked count for the selected hour. Backend grouping uses the DST-aware `America/Los_Angeles` timezone.
- A strong full-width divider separates the user/account analytics from the final **Decks & collections** section. That section uses three deck-count KPI cards followed by two-up average-stat cards for deck depth and collection adoption; all cards stack on mobile.
- The deck section shows total, legal, and Limited deck counts; all-deck and legal-only averages per standard user that exclude signup starter-deck copies; users with positive collection quantities; and average summed card quantities across those active collectors only.
- The new-standard-accounts KPI and acquisition summary show the calculated start date of a rolling 30-day window relative to the snapshot time. Acquisition bars use intelligence blue for earlier months and cyan for months overlapping that rolling window. The y-axis scales to the observed maximum rounded to five, keeping low-volume months readable.
- The page displays aggregate data only. Utility USER accounts are excluded by the backend and no identifiers are exposed to the browser. Deck legality uses `decks.is_valid`; collection size sums quantities rather than unique card rows.

### Admin Biz Ops Dashboard (`/admin/biz-ops`)

- The ADMIN-only route stays inside `AppShell` and is linked from the ADMIN profile menu immediately after User Analytics. `AdminRoute` hides it from non-admin clients, while the `/api/v1/admin/biz-ops-dashboard` endpoint independently enforces authenticated ADMIN access.
- The page mirrors the AWS cost dashboard concept: deep navy background, cyan title icon, thin bordered shadcn `Card` surfaces without default shadows, three compact KPI cards, a finalized-versus-estimated cost trend, a ranked service-cost panel, and eight rolling twelve-month service-row trend cards arranged four per row on wide desktops.
- Final invoice data is cyan. The current incomplete month is always labeled estimated and uses the warning color plus a dashed trend segment. Finalized and estimated values must never be visually blended or summed twice.
- Desktop uses a wide trend panel beside the service breakdown, followed by a four-column service-trend grid. Below 1100px the main panels stack and service trends use two columns; below 760px the KPIs and service trends stack and the year-to-date card becomes a compact two-column summary.
- The monthly Recharts tooltip shows invoice status, amount, and month-over-month change. All monetary figures use two decimal places, including chart axes, KPI values, service rows, and hover details. Service bars expose keyboard- and pointer-accessible hover details with the full AWS service name, cost, and current-month share. Each service line chart tracks the dollar value of that individual invoice row across the current month and previous eleven finalized months; its pointer tooltip identifies the month and finalized-versus-estimated status. The rolling window advances with newly ingested months, and the trend cards do not display service-share percentages.
- The API response contains only chart-ready aggregates. Source record keys, hashes, email identifiers, and the raw ledger are never sent to the browser.

**Interaction:** Bar/pie segment or card click opens `CardDetailPanel`. Home rail bar charts show top 5 rows with `+N more` footnote when truncated.

### Route load error

- A failed lazy page load shows a centered deep navy card with a concise explanation and a primary **Refresh page** button. Other route rendering errors use the same card with a general message.
- The fallback works without the app shell or an authenticated session so a missing page bundle can still be recovered on desktop and mobile.

### Deck evaluation state

The editor keeps settled card totals, grids, icons, and threat mounted while a changed draft evaluates, replacing values in place when the matching result arrives. Only the initial load without settled metrics shows “Evaluating…”. The legality badge keeps its last evaluated label and colors during a refresh; its busy state and hover text identify it as the previous evaluation. This is display continuity, not confirmation of the current draft. Draw Hand keeps its last eligible appearance without fading while its current eligibility is checked; drawing is still disabled until the exact current result arrives. A confirmed eligibility/legality change updates the controls once. Initial loading still uses “Checking…”. The Save control reserves at least 90px across Saved/Save/Saving labels, and the card-count chip reserves 90px with centered tabular numerals, so updated labels/counts do not shift neighboring controls. An unavailable refresh preserves the previous totals, labels them explicitly as previous, shows “Unchecked,” and offers “Retry evaluation”; it never discards the local draft. Desktop/mobile share this state. No new theme/tokens are introduced. Named screen examples cover initial pending/unavailable and refresh pending/unavailable responses.

Deck evaluation timing (M3): load/save responses carry exact-input server metrics, avoiding a separate preview request for unchanged returned cards/settings. Unsaved edits evaluate immediately without the former one-second wait. Presentation continuity is scoped to the current deck and never supplies current legality or action eligibility. No evaluation cache is added. Newer edits made during a save retain the Save action.

### M4 Database → Deck continuity

A successful Database Add to Deck must appear on normal navigation into that deck without requiring a page refresh. Publish the returned deck snapshot before showing success; preserve existing card art, controls, stats and layout. No new loading animation or evaluating placeholder is introduced by this flow.

Add Cards uses server eligibility metadata and retains the draft on unavailable evaluation, with an explicit Retry card eligibility action. Existing card filtering and tile quantity ceiling meanings remain compatible. No new visual component or theme is introduced.

Adding/removing cards keeps the Add Cards results and pagination mounted during an eligibility refresh, preserving the results pane's scroll position on desktop and mobile. The last settled response for the same catalog may retain the displayed Hide Unusables results, while additions remain disabled until the current response arrives. A failed refresh leaves the cards visible and shows a retry message below the results. Initial evaluation and a changed catalog retain the existing loading/error states.

## Independent module development host (M5)

Existing page appearance and controls remain in the production modules. Excelsior supplies branded Deck Builder navigation as host slots; the standalone module omits those slots and uses a single-column layout (`deck-editor--module`). The development harness has a compact sticky wrapped selector/input area with explicit pressed selection states, module borders and an explicit identity/read-only indicator. It uses existing dark theme tokens and shared appStyles; it is not a production page. Per-host theme, overlay/container and CSS isolation remain M6. Catalog/deck load failures provide local Retry; an unavailable deck still offers the host's Home callback. Named standalone/together/Guest/host loading/error examples appear in Independent host stories.

### M6 host overlay fixture

Default Excelsior panel styling/placement is preserved. An explicit module host overlay root receives the same panels with host-bounded geometry; this is a fixture configuration, not a site reskin. Development-harness checkbox labels use compact inline controls and the mobile sticky control area is capped at45vh to prevent covering centered module targets. Production layout/theme defaults are unchanged. Global CSS/container/theme/brand isolation remains open M6 work.

### M6 container-layout fixture

Native container mode uses the measured host width and local mobile/desktop classes; ordinary Excelsior viewport defaults retain their current DOM/styles. The harness adds a compact width selector and explicit container checkbox.390px native fixtures use existing mobile arrangements even in a1280px browser. Host mobile Draw Hand panels stay bounded; pagination wraps inside configured narrow surfaces to prevent overflow while preserving every action. This is local responsive preparation; global reset/theme/ancestor CSS containment and branding remain open.


### M6 opt-in host appearance fixture

`ModuleHost.appearance` scopes reviewed visual tokens to a module wrapper and explicitly applies its font, base text size, line-height, foreground and background. Ordinary Excelsior omits this option and keeps the existing dark visual defaults and DOM. Updating an existing appearance map preserves module state; resetting to an empty map removes overrides. Portal roots placed inside that surface inherit the same appearance.

The development harness exposes Excelsior defaults, Paper fixture (warm pale surfaces, dark text, Georgia,16px base,20px spacing token) and High contrast fixture (charcoal surfaces, white text, yellow accent, Arial,18px base,24px spacing token). These are fictional host fixtures, not a production light switch, accessibility certification or exact LRG match. Named Independent host stories cover each and two differently styled instances. Hard-coded component colors, global reset/ancestor selectors and root-relative sizing remain explicit M6 work; this visual port does not claim complete style isolation.

The fixture control header stays in normal document flow and is capped at40vh (45vh on mobile) with its own vertical scrolling. Keeping it nonsticky prevents host configuration controls from covering centered Database/Collection click targets after page scrolling. This affects only the development harness.


### M6 host-action fixture

The local harness optionally replaces the card-detail action row with **Host card action**, **Sign in through host** (Guest only), and **Close through host**. These use existing ghost-button/row styling and demonstrate callbacks without signing in, navigating or changing records. Ordinary Excelsior omits this configuration and keeps its current detail buttons, labels, quantity controls, printing/pre-placement controls and branding. No new component, global style import, production sign-in screen or live rebrand is introduced. Named Independent host stories show Database Guest/account, Collection and read-only Deck states.

### Optional host brand and decorative icons

Independent module hosts may supply `chrome.brand` and `icons.render`. The brand is host-owned content outside the module appearance boundary. Decorative control icons may be replaced by semantic name with inert host nodes; a `.module-ui-icon` wrapper preserves caller class/style and hides decoration from assistive technology. Surrounding button labels/actions stay authoritative. `undefined` retains the original SVG and `null` deliberately suppresses only decoration. Omitted options preserve the ordinary Excelsior interface. No document or global icon configuration is written. Card art, printed stat symbols and Google's identity artwork are separate assets. This is optional integration preparation, with fictional harness examples; it changes no Excelsior branding or production defaults.

Host save-feedback preparation: optional trusted presentation follows the existing mobile save group and desktop result location. Omission retains Excelsior labels, controls and the 2.5-second saved-result lifetime; configured host pending/error/success decoration is fictional and does not change persistence or permissions. See `frontend/src/modules/saveFeedback.md`.

M6 native route preparation adds development-only fictional host links, current-path and detail-history feedback. Reuses module styles and fixed dark appearance; ordinary Excelsior navigation/branding/styles stay the compatibility baseline. Native-route fixture styles are scoped under `.module-route-harness`; broader CSS containment remains open.

The fictional module host may opt into an unsaved-return prompt. Reuse SlideOutPanel, existing secondary/danger buttons and its separate host overlay root; Stay/Escape retains edits, discard requires a completed save. Ordinary Excelsior host styling and behavior remain the baseline.

## M6 native style boundary (preparation only)

Ordinary Excelsior keeps its existing default host, routes, branding and stylesheet entry. Shared module component CSS remains beside components and is loaded through `frontend/src/styles/appStyles.ts` for the site and Storybook. The opt-in native host mounts the same modules in a ShadowRoot with local defaults, typography/root units, container sizing and internal overlay roots; host/page CSS is contained in both directions. Its height is host configured, default680px. Fictional Paper/High contrast, host root-font stress, brand/icon/action and two-instance examples are local preparation fixtures, not a product theme switch or rebrand. Named `IsolatedNativeSurface`, `IsolatedReadonlyDeck` and `IsolatedCollection` stories exercise the boundary and its private children. Preserve default Excelsior screenshots and behavior when moving style imports.

M7 preserves ordinary Excelsior layout, typography, icons and branding. Stat/icon assets are declared frontend build inputs; ordinary card-art URLs retain the application adapter. Draw Hand and Export now request server results without remounting editor totals. Export has Loading and Unavailable/Retry states; Copy remains disabled until a valid response. Save retains its label but is disabled while the matching authoritative evaluation is pending or unavailable. Existing named stories exercise these states; fictional compiled-host styling is preparation only.


## Collection evaluation states (M8)

Collection totals show an em dash while the current snapshot is unavailable or a saved write is pending, with `aria-busy` during requests. Quantity controls wait for server capability. Once Guest evaluation has succeeded, edits preserve the mounted grid while the new snapshot is evaluated. Failure uses Collection unavailable plus an explicit retry and retained-quantities message. Existing dark visual tokens, card layouts, icons and branding stay the source of truth. Named Storybook variants cover pending, unavailable and disabled quantity controls.


## Home section loading (performance follow-up)

Home keeps Hero, Recent Updates, tournament statistics, Community Decks, Tournament
Winning Decks and Preconstructed Decks in that order. Lower sections reserve space
with their existing heading style, muted "Loads as you scroll" text and a ghost
"Load [section]" button until within 120px of the viewport. Each section mounts once
and remains mounted when scrolled away. Deck feed requests start with their own
section; shared preview catalogs start when the first deck section is approached.
The tournament chart chunk loads with its section. Loading placeholders reserve
320px for deck sections and 400px for statistics; feed loading states retain room
for content. Browsers without IntersectionObserver load every section immediately.
The named Home `DeferredSections` story exercises every new section wrapper.


Progressive artwork session hits apply to each visible image element. A URL loaded
by Draw Hand must also reveal on an already mounted grid copy when scrolled into
view. Other offscreen copies remain at thumbnail quality until approached. The
Card Image `CachedElsewhereBeforeScroll` story demonstrates this shared-session case.
