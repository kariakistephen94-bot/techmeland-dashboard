# Techmeland design system — Techmel green

Live reference: run `npm run dev` and open http://localhost:3100/design-system.

## Why these colours

Techmeland sells medical equipment to hospitals, clinics and labs. The palette borrows from the places those
buyers work, and deliberately avoids the blue every healthcare and SaaS product defaults to.

| Role | Colour | Reasoning |
|---|---|---|
| **Primary — Techmel green** `#016E05` (lime `#7ADA3C` in dark, and for the logo mark) | The brand greens | Theatre greens exist because green is the complement of blood red and rests the eye. It reads clinical, calm and trustworthy, and it is ownable. |
| **Secondary — Plum** `#7A4A86` | Pharmaceutical aubergine | Used for AI, information and the assistant "speaking". Replaces blue as the info colour so nothing reads as a generic template. |
| **Neutrals — Linen** `#F7F7F4` → `#13201B` | Warm, faintly green-tinted greys | Pure white/grey feels sterile; a slight warmth reads as premium paper. Text is a deep green-black, not navy. |
| **Status** | Green `#2E8A47`, Iodine amber `#C98A0E`, Arterial red `#C9372C` | Reserved for state. Never used as chart series. Always shown with a word or icon. |

All text tokens pass WCAG AA on their surfaces (checked: muted on canvas 4.6:1, white on primary 6.5:1, every
soft-badge pair ≥ 5:1). `faint` is for placeholders, disabled text and decorative icons only.

### Chart series (fixed order, never cycled)

Green `#016E05` · Ochre `#B8891A` · Rose `#C24F72` · Olive `#6C8A2B` · Plum `#8A5A9A` · Clay `#C8683D`

Validated with the colour-blind separation checker in light and dark mode. Light mode's worst adjacent pair
(olive/rose, deuteranopia) sits in the 6–8 ΔE band, so charts with ≥ 2 series always carry direct labels or a
legend. More than six categories fold into "Other" (grey).

## Tokens

- **Source of truth:** `src/styles/tokens.json` (hex, light and dark).
- Run `npm run tokens` to regenerate `src/app/tokens.css` (HSL triplets, so `bg-primary/15` works).
- Tailwind names: `canvas surface subtle sunken border ink ink-2 muted faint primary plum success warning danger series-1…6 grid axis`,
  each semantic colour with `-soft` (background) and `-ink` (text on that background).

| | |
|---|---|
| Type | Geist (UI), Geist Mono (SKUs, IDs). Scale 11/12/13/14/15/17/20/24/30/38. Body 14px, dense UI 13px. `num` class = tabular figures. |
| Spacing | 4px grid. Page padding 16 / 24 / 32px (phone / tablet / desktop). |
| Radius | 4 badges · 6 controls · 8 · 10 cards · 14 modals. Small on purpose: precise, not bubbly. |
| Elevation | Cards sit on a hairline + `shadow-xs`. Only menus (`md`) and modals/assistant (`lg`) float. |
| Motion | 120ms hover, 180ms enter, 260ms sheets; `cubic-bezier(.2,.8,.2,1)`. All motion off under `prefers-reduced-motion`. |
| Dark mode | Separate stepped values, not an inversion. Toggle in the top bar (desktop) or the More sheet (phone). |

## Components (`src/components/ui`)

Button · Badge / StatusDot · Card / CardHeader / CardBody / CardFooter · Field / Input / Textarea / Select / Checkbox / Switch ·
Table / Th (sortable) / TRow / Td (`label` → mobile card) · Modal (bottom sheet on phones) · Drawer · Menu · Tooltip ·
Segmented · Toast (`useToast`) · Stat (KPI) · Skeleton · EmptyState · Callout · Progress · Avatar · Kbd · PageHeader.
Assistant: `Mascot` (Medi), `AssistantProvider`, `AssistantPanel`, `ChartAnswer` in `src/components/assistant`.

## Rules

1. One primary button per view. Destructive actions use `danger` and a confirmation modal.
2. Colour never carries meaning alone: every status has a word, every chart ≥ 2 series has labels.
3. No invented numbers. A KPI without data shows `—` and why. Demo content is badged **Sample data**.
4. Phones get their own layout: bottom tab bar + More sheet, tables become cards, modals become sheets,
   inputs are 16px and 40px tall, and nothing scrolls sideways.
5. Green = the user's action / listening. Plum = the system's intelligence / speaking.
