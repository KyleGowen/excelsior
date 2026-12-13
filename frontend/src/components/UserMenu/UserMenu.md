# UserMenu

Desktop account dropdown shared by the top nav and the deck editor rail. Both variants
use the same initial badge and render `ProfileMenuContent` for the current account.

- **Header** (default) shows the badge, name, and caret and opens below the button.
- **Rail** shows only the initial badge and opens to the right of the rail.

## Behavior
- Closes on outside click and `Escape`. Escape returns focus to the trigger if focus was inside.
- Renders for signed-in accounts and Guest sessions once `useAuth()` supplies the user.

## Notes
- Mobile opens the account sheet from `MobileBottomNav`.
- `aria-haspopup="menu"` / `role="menu"` for accessibility.
