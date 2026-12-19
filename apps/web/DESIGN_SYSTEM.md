# Strativu Community design system (web)

Tokens live in [`src/app/globals.css`](src/app/globals.css) under `@theme` (Tailwind v4).
Use the utilities they generate (`bg-canvas`, `text-fg-muted`, `border-field`, …), never raw hex values in components.

## Color

| Token           | Value     | Use                                                 | Contrast                          |
| --------------- | --------- | --------------------------------------------------- | --------------------------------- |
| `canvas`        | `#05080F` | Page background                                     | —                                 |
| `surface`       | `#0A1A33` | Panels, selected choices                            | —                                 |
| `primary`       | `#0B62D6` | Fill of primary buttons, checked boxes              | `fg` on it: 5.0:1                 |
| `primary-hover` | `#0A56BD` | Primary button hover                                | `fg` on it: 6.1:1                 |
| `accent`        | `#22C5FF` | Links, focus ring, selected-pill border, highlights | 10.0:1 on canvas                  |
| `fg`            | `#EAF2FF` | Body text and headings                              | 17.8:1 on canvas                  |
| `fg-muted`      | `#9DB2D3` | Secondary text, hints                               | 9.3:1 on canvas, 8.1:1 on surface |
| `field`         | `#4A6A9C` | Borders of inputs and choice pills                  | 3.2:1 on surface (WCAG 1.4.11)    |
| `line`          | `#17325C` | Decorative dividers only                            | —                                 |
| `danger`        | `#FF8F8F` | Error text and borders                              | 7.9:1 on surface                  |
| `success`       | `#5BE3A6` | Reserved for success states                         | 12.4:1 on canvas                  |

Rules:

- **Never use `primary` as text** on the dark background (3.6:1). Links use `accent`.
- **The brand gradient (accent → primary) never sits behind text.** Light text fails contrast on its cyan end. Use it for strokes, edges, nodes and the value path. Primary buttons show it as a cyan top edge on a solid `primary` fill.
- `line` is too faint for control boundaries. Inputs and pills use `field`.

## Type

One family, Noto Sans (`next/font`, latin + latin-ext for ə ğ ı ö ş ç ü).

| Role                        | Utility                     | Size                                    |
| --------------------------- | --------------------------- | --------------------------------------- |
| Display (hero h1)           | `font-display text-display` | 40 → 72px, condensed width (87.5%), 600 |
| Title (page h1, section h2) | `font-display text-title`   | 36 → 48px                               |
| Heading                     | `text-heading`              | 24px                                    |
| Lead                        | `text-lead`                 | 21px                                    |
| Body                        | (default)                   | 16px / 1.6                              |
| Small                       | `text-sm`                   | 14px                                    |

Keep measure under ~60ch (`max-w-[56ch]` etc.). No all-caps labels. Language codes (AZ/EN) are the only exception.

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
