# Home screen (`/home`)

Landing page after login. Sections, top to bottom:

1. **Hero** — "Welcome to Excelsior" over dedicated landscape character art from `src/resources/images/home/banners/`, loaded via `assetUrl()` / `srcSet`. The active Skybound Immortal banner is mirrored so the character sits on the right, away from the copy; the retained Victory Harben pair remains available for an explicit future switch. Art scales fluidly in the right two-thirds until the hero tile reaches ~2000px wide (≈ 2048px viewport); wider viewports freeze art width and grow the left panel behind copy. Run `npm run generate:home-hero` after editing or adding a non-`-2x` banner master. Banner selection remains explicit—there is no randomization or cycling yet. CTA is a compact accent-outline pill (`btn btn-ghost home__hero-cta`), not a filled primary button.
2. **Recent Updates** — news cards from
   `GET /api/v1/recent-updates` (`useRecentUpdates`; rows in `recent_updates` table).
   Shows the **3 newest** tiles (`HOME_RECENT_UPDATES_LIMIT`). When more than 3 exist,
   a **View All** link in the section header navigates to [`/home/updates`](./HomeUpdatesPage.md).
   The TopDeck profile announcement is a **Feature** using Cecil and the G.D.A.’s Global Coordination Network
   special (`sky/specials/110_global_coordination_network.png`). Its dedicated crop centers the monitors
   and the two foreground figures, excluding the yellow name rail and printed rules. The copy directs users
   to **Add TopDeck Account** in the profile menu and explains that saved handles link to TopDeck
   from both the menu and public profile; unset handles stay hidden.
   The TopDeck export announcement is an **Update** using Battle Beast's Paltry Attempts
   special (`sky/specials/083_paltry_attempts.png`), cropped around Battle Beast. It explains
   how to select TopDeck in a deck's Export panel and copy the Modern OverPower decklist.
   The preconstructed-decks announcement uses a tightly cropped Skybound Training Any Power artwork
   thumbnail and credits Andrew Taylor for the featured Skybound precon upgrade recommendations.
   The Seattle Weekend announcement is an **Update** using Advanced Alien Arsenal collector `#053`
   and links the Skybound release week to the combined Regional + NAOL tournament breakdown.
   The Skybound alternate-art reveal is a distinct `new_cards` announcement using collector
   `#420` Omni-Man and directs users to turn off **Hide Alts** in Skybound Characters.
   The Niagara Regional announcement uses the default Sherlock Holmes character card thumbnail.
   The card-errata feature announcement uses the G.D.A. Any Character Damien Darkblood
   special (`sky/specials/374_damien_darkblood.png`) and explains the card-scoped ruling
   text plus canonical LRG source link. Its thumbnail uses a dedicated zoomed crop centered
   on Damien so the card's yellow frame stays outside the tile image.
   The PAX Unplugged Regional Recap tile uses a prepared, text-free Invincible artwork crop
   and opens the Philadelphia recap.
   The Search Character Stacks feature tile uses a crop of Maggie's character card
   and expands to explain the chain icon and search highlighting in the Card Database.
   Tiles use shared `RecentUpdateTile` / `RecentUpdatesList` (`layout="rail"`). The cards
   use a single-open accordion for announcements without a destination. On desktop the
   cards have a fixed height, so clicking a card expands it **horizontally only** (the flex
   tile grows, siblings shrink) to reveal its full title and summary — no card ever changes
   height. Opening an accordion card collapses any previously open one. On mobile the row stacks
   into a full-width column and expansion is vertical.
3. **Philadelphia Regional** stats rail — horizontally scrolling cards for the PAX Unplugged recap,
   including an interactive podium, a Top Reservist spotlight, and character, reserve, homebase,
   battleground, and cataclysm breakdowns. **View All** → `/home/regionals?event=s1-philadelphia`. The full Top 8 results card
   shows player lineups and the Swiss cut score. The event recap also
   links to TopDeck and shows Swiss points alongside reported deck lineups and event records.
   Earlier events remain in the event picker, including the combined Seattle Weekend recap and its
   separate Regional and NAOL deck lists. **Season 1 totals** tracks character performance through
   Philadelphia.
4. **Community Decks** rail — horizontally scrolling `DeckTile`s backed by
   `GET /api/v1/community/decks` (user-shared public legal decks; first 12 from
   the feed). Same data as the Community page Community tab — see
   [`COMMUNITY_DECKS.md`](./COMMUNITY_DECKS.md). Tiles show the owner's display
   name in the footer lower-left (click → `/users/:userId/decks`); tile body
   click opens the deck readonly in the editor.
5. **Tournament Winning Decks** rail — horizontally scrolling `DeckTile`s backed by
   `GET /api/v1/decks/tournament` (the `tournament_decks` account's decks only; see
   [`TOURNAMENT_DECKS.md`](./TOURNAMENT_DECKS.md)).
6. **Preconstructed Decks** rail — the official decks from
   `GET /api/v1/community/preconstructed-decks`, flattened in the endpoint's newest-first
   release-set order (Skybound before Edgar Rice Burroughs and the World Legends). Featured
   upgrade recommendations are intentionally excluded. **View All** →
   `/community#preconstructed`. Tiles omit owner, updated date, and Limited badges, matching
   the official preconstructed tiles on Community.

## Data
- TanStack Query for recent updates (`useRecentUpdates`), community feed (`fetchCommunityFeed`,
  key `['decks', 'community-feed', '']`), tournament decks (`fetchTournamentDecks`), and
  preconstructed groups (`fetchPreconstructedDecks`, key `['decks', 'preconstructed']`).
- Tournament stats: static JSON registry + `useAllCatalogCards()` for card slideout resolution.
- Deck tiles use `compact` variant in the rail.

## Regenerating tournament stats
The committed datasets cover Columbus, Niagara, Seattle Regional, Seattle NAOL, Philadelphia, and the
Season One character-performance summary. The builder reads the event blocks in `2026 Decks` from the default
Desktop workbook `OP Modern 2026 Results.xlsx`. When the legacy regional workbook is available, its
Season Zero sheets supply the historical comparison baseline:

```bash
npm run build:regional-stats
```

Use `--skip-validation` to skip DB catalog checks. Pass a custom workbook path as the first argument.

To refresh Philadelphia and the season totals from the separate workbook, use
`npm run build:regional-stats -- --philadelphia '/path/to/Philly Data.xlsx'`. The builder takes the
ranked deck rows from `Sheet1` and requires the legacy workbook for newcomer comparisons. The TopDeck
standings source is `s1-philadelphia-standings.json`. Swiss points are keyed by rank and follow the
public standings. The workbook’s event win–loss records and lineup rows drive the deck statistics.
Workbook summary formulas are excluded from the aggregation. Unreported cards stay visible in the
lineups and are excluded from card appearance counts.

## Notes
- Responsive: hero and rails stack into a single column under `.layout-mobile`.
