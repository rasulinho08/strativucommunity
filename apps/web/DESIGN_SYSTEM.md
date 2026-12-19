# Strativu Community design system (web)

Tokens live in [`src/app/globals.css`](src/app/globals.css) under `@theme` (Tailwind v4).
Use the utilities they generate (`bg-canvas`, `text-fg-muted`, `border-field`, …), never raw hex values in components.

## Color

Two themes with the same token names, matching strativu.com: light (default, `:root`) and dark
(`html.dark`, set before paint by `ThemeScript` from the saved choice or the OS setting). Raw
values live only in `globals.css`; components use the utilities.

| Token                  | Light     | Dark      | Use                                             |
| ---------------------- | --------- | --------- | ----------------------------------------------- |
| `canvas`               | `#FAFBFD` | `#03060D` | Page background                                 |
| `canvas-2`             | `#F2F5F9` | `#060B16` | Footer, preview backgrounds                     |
| `surface` / `-2/-3`    | `#FFFFFF` | `#0A1120` | Cards, panels; `-2/-3` for hovers and pills     |
| `fg`                   | `#0A0E16` | `#EAEFF6` | Text and headings                               |
| `fg-muted`             | `#4B566A` | `#A0ABBC` | Secondary text                                  |
| `fg-subtle`            | `#646E81` | `#7F8B9D` | Captions, meta (large or non-essential text)    |
| `line` / `line-strong` | `#E2E7EF` | `#1A2740` | Dividers; `line-strong` for outlined buttons    |
| `field`                | `#7B8698` | `#55678A` | Input and checkbox borders (≥ 3:1)              |
| `primary`              | `#0A6FE0` | `#6E97EA` | Primary button fill, chart lines, active states |
| `on-primary`           | `#FFFFFF` | `#04070D` | Text on `primary`                               |
| `primary-soft`         | `#E8F0FE` | `#0E1F37` | Selected pills, active admin nav                |
| `accent`               | `#0159C5` | `#A9C1F2` | Links, eyebrows, focus ring                     |
| `danger` / `-soft`     | `#B4442F` | `#E8927C` | Errors and destructive actions                  |
| `success` / `-soft`    | `#17845C` | `#4FBF8E` | Success, "online" indicators                    |

Rules:

- Text on `primary` always uses `text-on-primary` (it flips between themes).
- Links use `accent`, never `primary`, so they keep AA contrast in both themes.
- `line` is too faint for control boundaries. Inputs use `field`.
- Shadows: `shadow-1` (cards), `shadow-2` (raised panels), `shadow-3` (overlays).

## Type

Manrope (variable, self-hosted via `@fontsource-variable/manrope`, covers ə ğ ı ö ş ç ü) for all
text, JetBrains Mono for small uppercase labels (`eyebrow` utility) and codes, as on strativu.com.
No request goes to Google Fonts.

| Role                        | Utility                     | Size                   |
| --------------------------- | --------------------------- | ---------------------- |
| Display (hero h1)           | `font-display text-display` | 40 → 72px, 600         |
| Title (page h1, section h2) | `font-display text-title`   | 32 → 52px, 600         |
| Heading                     | `text-heading`              | 24px                   |
| Lead                        | `text-lead`                 | 21px                   |
| Eyebrow                     | `eyebrow`                   | 12px mono, uppercase   |
| Body                        | (default)                   | 16px / 1.6, weight 450 |
| Small                       | `text-sm`                   | 14px                   |

Buttons and nav items are pills (`rounded-full`); fields 12px (`rounded-control`); cards 18px
(`rounded-panel`). The header is a floating pill, like strativu.com's.

## Shape and motion

- Radius encodes hierarchy: `rounded-control` (10px) for buttons and inputs, `rounded-panel` (20px) for panels, `rounded-full` for choice pills.
- One orchestrated motion: the value path rail rises on load (`animate-rail-grow`, `animate-node-in`). Do not add entrance animations to other sections.
- `prefers-reduced-motion: reduce` disables all animation globally.

## Components

| Component                                 | File                               | Notes                                                                                                                                                                            |
| ----------------------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Logo`                                    | `components/brand/Logo.tsx`        | The **only** place the logo renders. Transparency is generated from the JPEG for now; swap for the SVG here.                                                                     |
| `PeopleGlyph`                             | `components/brand/PeopleGlyph.tsx` | Three circles from the mark. Decorative list marker.                                                                                                                             |
| `Container`                               | `components/ui/Container.tsx`      | 72rem max width, 16px gutters on phones, 32px from `md`.                                                                                                                         |
| `Button` / `ButtonLink` / `buttonClasses` | `components/ui/Button.tsx`         | Variants `primary` (one per view, for the main action), `secondary` (outlined), `quiet` (link style), `danger` (destructive confirmations only). Sizes `md` (44px), `lg` (48px). |
| `TextField`                               | `components/ui/TextField.tsx`      | Label above, optional hint, error below; `aria-describedby` links both, `aria-invalid` on error.                                                                                 |
| `ChoiceGroup`                             | `components/ui/ChoiceGroup.tsx`    | Fieldset + legend of native radios/checkboxes styled as pills (44px). Native inputs keep keyboard behavior.                                                                      |
| `PasswordField`                           | `components/ui/PasswordField.tsx`  | `TextField` + show/hide toggle (real button, `aria-pressed`, 44px). Use `autoComplete="new-password"` or `"current-password"`.                                                   |
| `SelectField`                             | `components/ui/SelectField.tsx`    | Native `<select>` with the field styling.                                                                                                                                        |
| `Checkbox`                                | `components/ui/Checkbox.tsx`       | 24px native checkbox with label and linked error (consent).                                                                                                                      |
| `SubmitButton`                            | `components/ui/SubmitButton.tsx`   | Submit with spinner + busy label; disabled while busy.                                                                                                                           |
| `FormAlert`                               | `components/ui/FormAlert.tsx`      | Whole-form message: `error` (role=alert) or `success` (role=status). Focus it after showing.                                                                                     |
| `Badge`                                   | `components/ui/Badge.tsx`          | Small status label; `accent` tone for admin.                                                                                                                                     |
| `Panel`                                   | `components/ui/Panel.tsx`          | Surface section for forms/settings.                                                                                                                                              |
| `StatTile`, `BarList`                     | `components/admin/`                | Admin dashboard: headline numbers; single-series bars built as a real table (values printed, share on hover).                                                                    |

States every control must have: default, hover, focus-visible (2px `accent` outline, 3px offset, set globally), error (`danger` border + message), disabled/busy.

## Copy

All user-facing text comes from `messages/{az,en}.json`. Conventions:

- One verb per action across the flow: "Join / Qoşulun" everywhere, confirmed by "Welcome / Xoş gəlmisiniz".
- Errors say what happened and how to fix it; no apologies.
- Mark optional fields with "(optional / istəyə bağlı)", not required ones.
- Azerbaijani uses the respectful "siz" form; "community" is "icma"; brand names stay in English.

## Responsive and text-size rules

- Every page is checked at 390, 768, 1024 and 1440px, and with all text forced to at least 18px (browser "minimum font size" / text zoom): no horizontal scroll, nothing spilling out of its box.
- Anything that contains text and has a fixed shape (avatars, badges, icon tiles, numbered steps) is sized in `em`, never in fixed px/rem, so it grows with its text.
- Data tables become card lists below `md` instead of scrolling sideways.
- Primary actions are full-width on phones (`w-full sm:w-auto`).

## Gotchas

- Don't put `hidden sm:inline-flex` on a `Button`/`ButtonLink`: the button's own `inline-flex` can win over `hidden`. Wrap it in `<div className="hidden sm:block">` instead.
- Links whose visible text is shortened (e.g. the header avatar) must keep the visible text inside their accessible name (WCAG 2.5.3); add context with an `sr-only` span, not `aria-label`.
- An arbitrary `bg-[...]` with gradients must contain only images. Ending it with a colour (e.g. `,var(--color-surface)]`) makes the whole `background-image` invalid and nothing renders. Put the colour in a separate class (`bg-surface`).
