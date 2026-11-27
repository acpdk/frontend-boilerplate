# Design: DK

Every screen follows the DK design system from the [`acpdk/diseno-base`](https://github.com/acpdk/diseno-base) repository: its tokens, its web kit and its screen patterns (`docs/DESIGN.md` and `docs/UI.md` there). This repository does not restyle the kit; it renders the kit's markup from React.

## What comes from the design repository

`pnpm design [path]` copies, unchanged, into `src/core/ui/dk/`:

| File | From |
|---|---|
| `tokens.css` | `tokens/tokens.css`: every `--acp-*` variable, light and dark |
| `kit/kit.css` | `web/kit/kit.css`: every component class |
| `fonts/*.woff2`, `fonts/LICENSE.txt` | `web/fonts/`: Hanken Grotesk and IBM Plex Mono (OFL), served from this origin |
| `icons.ts` | generated from `web/kit/js/icons.js` as data, so icons render without `innerHTML` under Trusted Types |
| `design.lock` | the design commit the files come from |

The path defaults to `../diseno-base` (or `DESIGN_DIR`). After a design release: `pnpm design`, `pnpm check`, `pnpm build`, look at the screens in light and dark, commit `src/core/ui/dk/` with its new `design.lock`. Biome ignores that folder; never edit it by hand.

`src/styles.css` loads `tokens.css`, `kit.css`, `src/core/ui/links.css` (removes the underline from kit rows rendered as links) and `src/app/theme.css` (the product's `--app` color, used only by the seal).

## From the kit to React

The kit's JavaScript (`web/kit/js`) is not used: React owns the DOM. Each kit function has one component in `src/core/ui`, and screens use only these:

| Kit | Here |
|---|---|
| `.btn-*`, `.icon-btn`, `withLoading` | `Button` (`variant`, `size`, `block`, `pending`), `IconButton` |
| `.field`, `.check-box`, `.choices` | `TextField`, `TextArea`, `SelectField`, `CheckList` (`Field.tsx`) |
| `.group`, `.setting`, `linkRow`, `switchRow`, `.list` > `.row-item` | `Group`, `Setting`, `LinkRow`, `SwitchRow`, `Row` |
| `.seg` | `Seg` |
| `.banner`, `toast` | `Notice`, `Alert`, `toast`, `copyText` |
| `.empty`, `.qr`, `.code-text` | `Empty`, `QrCode`, `className="code-text"` |
| `confirm`, `prompt`, `choose` | `ConfirmButton`, `Dialog` with a form, `ChooseDialog` / `ChooseButton` |
| `openPage` | `Page` and a route with `staticData: { page: true }` |
| `.bar`, `.nav`, drawer, `openPalette` | `AppLayout`, `OrgSwitcher`, `Palette` |
| lock and first-use screens (`.gate`) | `Gate` (sign-in, sign-up, errors) |
| `.wm`, `.seal` | `Wordmark`: «DK» + the product name, seal letters from `product.seal` |
| `theme.js` | `theme.ts`: same storage key (`acp-theme`), applied before the first render |

If a screen needs something the kit lacks, add it to the design repository first (both platforms, as its rules require), then sync.

## Screen rules

- **Window.** `.bar` (menu on narrow screens, wordmark, commands, settings) over `.nav` and `.view`. The navigation holds the organization switcher and the product's views; below 860 px it is a drawer.
- **Pages, not modals.** Settings is a page from the gear (Ctrl ,). Its subpages, the role editor and two-step setup are pages with Back. Back uses the browser history, so the browser button, Esc in dialogs and the on-screen arrow agree.
- **Five modals only.** Confirmation (`ConfirmButton`), request (create organization, step-up), selector (switch organization, member role), palette (Ctrl K) and notice (Turnstile).
- **One accent per view.** One `primary` button; the rest secondary, `danger` for destructive text actions, `danger-fill` only inside a confirmation.
- **Settings order.** Account, organization, appearance (theme and language, applied at once), security, your data, sign out.
- **Text.** Sentence case, the user addressed directly, verbs that say what happens. Confirmation titles ask the question, the body states the consequence, the button repeats the verb.

## Not yet in this frontend

- The kit shows the command palette as a page on narrow touch screens; here it is always the dialog.
- Overflow menus (`⋯`, context menus) are not needed by any screen yet.
