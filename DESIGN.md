# Techsoul — Design Specification (`DESIGN.md`)

Structured visual rules for human contributors and AI coding agents (inspired by `styles.refero.design`).

## 1. Identity & Direction
- **Editorial Obsidian Studio (Dark-First):** Calm matte obsidian canvas (`#08090a`), lifted slate panels (`#0e1012` / `#14171a`), crisp hairline 1px borders (`#202428`), **square corners (`rounded-none`)**, monospace bracketed section labels (`[SECTION]`), soft white ink (`#f2f4f5`), and luminous sage green (`#7fbf8c`) used sparingly for meaningful focus/verified states.
- **No generic SaaS clichés:** Avoid purple/blue gradients, floating soft-shadow blobs, glassmorphism overload, or rounded pill soup.
- **Motion budget:** Idle pages must stay near 0% CPU. Continuous animation is reserved strictly for `/space`, the landing hero constellation, and scroll-driven interactions. Respect `prefers-reduced-motion` everywhere.

## 2. Color Tokens (Defined in `src/app/globals.css`)
- **Surface / Canvas:** `bg-background`, `bg-panel`, `bg-surface`
- **Ink / Text:** `text-foreground` (primary), `text-muted` (secondary, `#5f5f5f` WCAG AA), `text-subtle` (labels, `#737373` WCAG AA)
- **Borders:** `border-border` (hairlines), `border-border-strong` (interactive/emphasis)
- **Accent:** `text-accent` / `bg-accent` (Techsoul green `#527d5b` on light, `#3f7650` success, `#7fbf8c` inside `.theme-night`)
- **Dark bands:** `.theme-night` is used deliberately for high-contrast conversion moments, Space teaser, and auth starfield panel.
- **Rule:** Never hardcode raw hex values in components — always use semantic Tailwind design tokens.

## 3. Typography
- **Display & Body:** Geist Sans — tight tracking on headings (`tracking-[-0.045em]` to `-0.05em`), comfortable `leading-relaxed` on body copy (`15px`).
- **Labels & Meta:** Geist Mono — uppercase, tracked (`text-[11px]`–`12px`, `tracking-[0.08em]`–`0.16em`) for eyebrows, nav items, counts, codenames, and verification levels.
- **Numbers:** Always use `tabular-nums` for metrics, counters, and scores.

## 4. Layout & Components
- **Max width:** `max-w-content` / `max-w-[88rem]` framed with consistent horizontal padding (`px-6 sm:px-10`).
- **Grids:** Prefer collapsed 1px hairline grids (`border-t border-l` wrapper with `border-r border-b` cells) over scattered floating cards.
- **CTAs:** Use `<BracketLink>` (bordered mono label cell + joined arrow cell) for primary public actions. Pair one `tone="solid"` primary action with at most one `tone="line"` secondary action.
- **Navigation:** Keep the top header compact (`h-14`), single-row, glass-backed on scroll, with clear active-route indication and mobile drawer (`<PublicMobileMenu>`).

## 5. Verification & Accessibility
- Every interactive control must have visible focus rings and an accessible name.
- All images/SVGs must carry descriptive `alt` text or `aria-hidden` when decorative.
- Ensure small text passes WCAG AA (`>= 4.5:1`) on both light and `.theme-night` surfaces.
