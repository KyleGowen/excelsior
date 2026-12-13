# StatIconBadge

Reusable badge: power-type or threat PNG with a **bold black number** centered on top (character-card style).

## Props

| Prop | Type | Default | Notes |
|---|---|---|---|
| `type` | `StatIconType` | – | `energy`, `combat`, `brute_force`, `intelligence`, `threat_level` |
| `value` | `number \| string` | – | Displayed on the icon (e.g. `6`, `74`) — always a single number for threat |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | `sm` = 18×18 (meta bar threat); `md` = 32×32 (deck tile stat row); `lg` = 40×40 (deck editor header) |
| `title` | `string` | – | Tooltip and `aria-label`; defaults to `{label}: {value}`. Threat uses `formatThreatTooltip()` for `74/76` when over cap |
| `className` | `string` | – | Extra class on root `.stat-icon-badge` |

## CSS

- Root: `.stat-icon-badge`, size modifiers
- Icon: `.stat-icon-badge__icon` renders the PNG at **130%** of the badge box.
- Value: `.stat-icon-badge__value` draws black Poppins 800 using the measured edges of the digits. The canvas center sits at the number position for the icon's artwork. Longer values compress horizontally to fit the available space.
- `--stat-icon-value-size` scales the overlay (`8px` for `sm`, `13px` for `md`, and `16px` for `lg`). Responsive layouts can override the size on the badge and keep the same artwork-relative placement.

## Usage

- **Deck tiles** (`DeckTile`): threat in meta bar (`sm`); character max primaries in stats row (`md`)
- **Deck editor header** (`DeckEditorPage`): threat, character max, and icon totals — all `StatIconBadge` `lg` (40×40, 2× `sm`)
- Icon paths from [`statIconTypes.ts`](../../lib/icons/statIconTypes.ts) via `assetUrl()`

## Helpers

- `buildStatIconBadgeLabel(type, value)` — `{label}: {value}` for `aria-label` / tests (exported from `statIconTypes.ts`)
