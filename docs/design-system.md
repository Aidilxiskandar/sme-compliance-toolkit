# Design system (sticker style, domain colours)

Shared visual language for Aidil's cybersecurity projects. Every project uses
the same **sticker style** and the same **layout**. Only the **colour family**
changes, and it is chosen by the project's cybersecurity domain.

**This repo uses the green "Govern" theme** (governance, risk and compliance).
The tokens live at the top of [`app/styles.css`](../app/styles.css) (the app)
and [`home.css`](../home.css) (the homepage).

## Domain colours

| Domain | Theme | Projects |
| --- | --- | --- |
| Blue team (defend, detect, respond) | Blue "Defend" | Home SOC Lab |
| Governance, risk and compliance (GRC) | **Green "Govern"** | **SME Compliance Toolkit**, Berkira |
| Red team (attack, offensive, simulation) | Red "Attack" | PhishGuard |

| Token | Use | Blue | **Green (this repo)** | Red |
| --- | --- | --- | --- | --- |
| `--ink` | text, 3px outlines, hard shadows, top bar, sidebar | `#14213D` | **`#0F2E22`** | `#2B1114` |
| `--accent` | primary buttons, links, active nav, key chart series | `#2F5BEA` | **`#15803D`** | `#C81E1E` |
| `--accent-deep` | accent-coloured text on light backgrounds, hover | `#1E3FAE` | **`#166534`** | `#991B1B` |
| `--accent-tint` | eyebrow chips, selected rows, soft panels | `#E8EEFF` | **`#E6F4EA`** | `#FDEBEB` |
| `--page` | page background (shared) | `#F7F8FA` | `#F7F8FA` | `#F7F8FA` |
| `--card` | cards (shared) | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` |

To switch a project to another domain, change only these six values. The other
tokens are derived from them (sidebar text on ink, `--ink-2` for dividers on the
sidebar) or shared by every theme (neutrals, status colours, print colours).

Contrast for the green theme (WCAG AA needs 4.5:1 for text): white on accent
5.0, deep on page 6.7, deep on tint 6.3, ink on page 13.8, sidebar text
`#CDE3D6` on ink 10.9, sidebar muted `#8FB5A0` on ink 6.5.

## Status colours (the same in every theme)

| Token | Fill / text | Use |
| --- | --- | --- |
| `--ok-fill` / `--ok` | `#0F8A6A` / `#0B6B53` | compliant or good |
| `--warn-fill` / `--warn` | `#B7791F` / `#8A5A0B` | partly |
| `--gap-fill` / `--bad` | `#C2410C` / `#A8370A` | gap or risk |

Fills (bars, rings, dots) may be bright. Text always uses the deeper variant.
**Status is never shown by colour alone**, so it can't be confused with a green
or red theme accent: "ok" pills carry a tick, and the readiness ring and progress
bars show a word ("good", "partly", "low") next to the number.

## Sticker style

- **Type:** Sigmar One for headings and big numbers (uppercase), Space Mono for
  everything else. Both are self-hosted in `app/fonts/` (SIL OFL), with no
  third-party font requests.
- **Shape:** 3px ink outline (2px on small controls), 14px radius, hard offset
  shadow `6px 6px 0` ink (`3px` on small elements), pill buttons that lift on
  hover and press flat on click, outlined status pills, dashed dividers. Motion
  respects `prefers-reduced-motion`.

## Layout

- **Homepage** (`index.html` + `home.css`, the reference for every project):
  top bar → hero with a primary "Explore …" button and a secondary "How it
  works" button → What it is → How to use it (numbered sticker cards that link
  into the tool) → The goal, with an amber "An honest note" box → closing
  "Explore …" call to action.
- **App:** a left sidebar on ink, grouped as Overview / Inventory / Risk &
  controls / PDPA (the pattern Vanta and Drata use), with the business switcher
  and file actions under the logo. A dashboard is led by a readiness ring,
  progress per area and a short "next steps" list. On screens under 900px the
  sidebar becomes a swipeable strip.

## Rules

- Colours come only from the `:root` tokens. Components never hard-code hex
  values.
- Contrast-check any new colour.
- Values for rings and bars are set through the CSSOM, never inline `style=""`
  (the CSP forbids it).
- Check phones with real mobile emulation at 375px (a narrow desktop window
  can't go below about 500px).
