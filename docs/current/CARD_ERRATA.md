# Card errata maintenance

The official current source is [OverPower errata](https://overpower.game/resources/errata/).
Its December 2, 2026 release takes precedence over the September 1, 2026 rulings.
The older 2025 material on that page predates this update; V387 imports the four
new December rulings, alongside the 23 September entries already in Excelsior.

`errata` stores the full official wording once. `card_errata` links it to exact
catalog printings and can supply card-specific display text. `source_published_on`
and `source_section` uniquely identify an entry within a dated release. Dates are
publication dates, not migration execution dates. Source URLs remain unique.

Catalog responses include `source_published_on` as an ISO date string and sort
newer releases first, then section number. The December display text explicitly
states that the newer ruling takes precedence; older entries remain available.
Interpretive clarifications do not rewrite printed catalog wording. An official
wording erratum, such as Allen's first-KO limitation, updates the catalog too.

## December 2, 2026 coverage

| Official section | Card identities | Catalog action |
| --- | --- | --- |
| [1](https://overpower.game/resources/errata/#rc1) | The Flaxans — Portal To Dimensional Home (SKY 057) | Link clarification that either mode moves them into Reserve for the battle. |
| [2](https://overpower.game/resources/errata/#rc2) | Carson of Venus — Sometimes Piracy is the Best Option (ERB 039); Dejah Thoris — Protector of Barsoom (ERB 060); Omni-Man — I'm Here to Help (SKY 009); Black Samson — The Soul of a Hero (SKY 124); Hershel Greene Aspect (SKY 378) | Link defensive end-turn clarification to every printing. |
| [3](https://overpower.game/resources/errata/#rc3) | Michonne — Post-Apocalyptic Lawyer (SKY 146) | Link restriction to effects using the word DISCARD. |
| [4](https://overpower.game/resources/errata/#rc4) | Allen The Alien — Near Death Experience (SKY 048) | Link erratum and replace “When” with “The first time” in the resurrection condition. |

All five section-2 card faces were checked, including the Aspect, which has no
defensive-shield column. Special-card defensive icons and catalog text provide
an additional coverage audit. V387 fails if a matching current Special or Aspect
is unlinked, or any expected canonical target is absent. Identity-based joins
include normal, foil, and alternate printings present when the migration runs.
Future printing imports must carry forward applicable links.

V388 separately fixes two approved transcriptions, verified directly against:

- [Network of Thieves, ERB 045](../../src/resources/cards/images/erb/specials/045_network_of_thieves.png): Intelligence attack; cards “placed to target or in hand.”
- [Distracting Intervention, ERB 051](../../src/resources/cards/images/erb/specials/051_distracting_intervention.png): target protected “until this card is attacked.”

Both normal and foil rows are corrected, and the ERB source-description table
matches the faces. These are transcription repairs, so they do not create
purported official errata entries. Historical Flyway migrations are unchanged.

## Adding a release

1. Read the current official page and verify its section anchors.
2. Add a new Flyway migration with the actual publication date and source-local
   section numbers. Preserve the complete source wording; follow
   [migration display-text rules](../../migrations/.cursorrules) for scoping and
   removing non-rules material from display text.
3. Link every applicable printing, including non-Special card types. Inspect
   conditional defensive wording rather than searching only for “end the turn.”
4. Add migration guards for missing targets and integration assertions for
   association coverage, catalog text, precedence, and source links.
5. Apply through Docker Flyway, restart both dev servers to clear catalog caches,
   and check card details at `http://localhost:5173`.

V387's approved constraint replacement has a manual inverse at
[`migrations/reversible/V387__December_2026_errata.sql.disabled`](../../migrations/reversible/V387__December_2026_errata.sql.disabled).
Its suffix prevents Flyway discovery. It is for a disposable migration rehearsal;
shared databases require a new forward compensation migration, preserving history.
