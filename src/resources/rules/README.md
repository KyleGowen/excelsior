# OverPower rulebook assets

Current card rulings are maintained from the [official errata page](https://overpower.game/resources/errata/).
See [card errata maintenance](../../../docs/current/CARD_ERRATA.md) for dated releases,
card-printing coverage, precedence, and the December 2, 2026 update.

Place **official March 2025 PDFs** here so docs and agents can cite stable paths:

| File | Description |
|------|-------------|
| `Overpower_Rule-Book_Learn-to-Play_March_2025.pdf` | Learn to Play |
| `Overpower_Rule-Book_Comprehensive_March_2025.pdf` | Comprehensive rules |
| `Overpower_Rule-Book_Tournament-Guide_March_2025.pdf` | Tournament guide |
| `OverPower_Season_1_Card_Clarifications_Rulings_and_Errata_September_2026.pdf` | Official Season 1 card clarifications, rulings, and errata, updated September 1, 2026 |

**In repo today:** [`overpower-learn-to-play-rules.txt`](overpower-learn-to-play-rules.txt) — text export used for quick grep and for [deck legality catalog](../../../docs/current/DECK_LEGALITY_RULES.md) until PDFs are committed.

Do not replace the `.txt` with binary PDFs in git without a deliberate decision (size, LFS). Prefer adding PDFs alongside the `.txt` or documenting that PDFs live only on maintainer machines.
