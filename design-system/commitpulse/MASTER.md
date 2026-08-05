# Design System Master File: CommitPulse

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** CommitPulse
**Generated:** 2026-08-05
**Theme:** Developer-centric Real-time Dashboard (Linear, Vercel, GitHub, Apple styling)

---

## Global Rules

### Color Palette

| Role | Hex | CSS Variable / Tailwind | Description |
|------|-----|--------------|-------------|
| Primary Background | `#09090b` | `bg-zinc-950` / `--background` | Near black |
| Secondary Background | `#18181b` | `bg-zinc-900` / `--card` | Very dark gray |
| Accent (GitHub Green) | `#22c55e` | `text-green-500` / `--accent-green` | GitHub green for active status & primary highlights |
| Supporting Blue | `#3b82f6` | `text-blue-500` / `--accent-blue` | Minor highlights, synced badges |
| Supporting Purple | `#a855f7` | `text-purple-500` / `--accent-purple` | Special highlights |
| Borders | `#27272a` | `border-zinc-800` / `--border` | Very subtle borders |
| Text Primary | `#f4f4f5` | `text-zinc-100` / `--foreground` | Crisp off-white |
| Text Muted | `#a1a1aa` | `text-zinc-400` / `--muted-foreground` | Muted gray |

**Status Colors:**
- **Active:** Green (`#22c55e`)
- **Idle:** Yellow (`#eab308`)
- **Inactive:** Red (`#ef4444`)

### Typography

- **Heading Font:** Geist Sans / Inter / SF Pro
- **Body Font:** Geist Sans / Inter
- **Code Font:** Geist Mono / JetBrains Mono
- **Mood:** Minimal, engineering-focused, high precision, developer-centric, clean, spacious.

### Spacing Variables (8px Grid System)

| Token | Value | Usage |
|-------|-------|-------|
| `--space-xs` | `4px` / `0.125rem` | Fine adjustments, micro-spacing |
| `--space-sm` | `8px` / `0.5rem` | Inner padding, element gaps |
| `--space-md` | `16px` / `1rem` | Component padding, moderate gaps |
| `--space-lg` | `24px` / `1.5rem` | Section padding, container gaps |
| `--space-xl` | `32px` / `2rem` | Page margins, main section gaps |
| `--space-2xl` | `48px` / `3rem` | Hero spacing |
| `--space-3xl` | `64px` / `4rem` | Extreme spacing |

### Effects & Glassmorphism

- **Borders:** Single-pixel solid borders in `#27272a` (`border-zinc-800`).
- **Gradients:** Extremely restrained. Use subtle radial background gradients to give depth, but no bright or saturated cards.
- **Glassmorphism:** Navigation bar uses a very subtle backdrop blur: `bg-zinc-950/70 backdrop-blur-md border-b border-zinc-800/80`.
- **Transitions:** Smooth CSS transitions for states: `transition-all duration-200 ease-out`.

---

## Component Specs

### Table & Grids
- **Header:** Sticky headers with a dark zinc background and subtle borders.
- **Rows:** Alternating subtle hover states (`hover:bg-zinc-900/50`). No aggressive borders between cells; only single horizontal separators.
- **Status Indicator:** Glowing badges with standard pulse animations for Active.

### Cards
- **Stats Cards:** Minimalist. Zero shadow or very soft shadow. Thin borders. Animated numbers during count-up or changes.

---

## Anti-Patterns (Do NOT Use)

- ❌ **No emojis as icons** — Use SVG icons (Lucide React)
- ❌ **No bright gradients** — Stick to solid near-black and muted grays
- ❌ **No layout shifts** — Keep tables and feeds stable when updates stream in
- ❌ **No heavy drop shadows** — Keep cards flat and borders thin
- ❌ **No text labels without contrast** — Text on dark background must be highly readable (zinc-100/zinc-400)
- ❌ **No navigation clutter** — Maintain clean navbar with title, time, connection indicator, and last-sync badge

---

## Pre-Delivery Checklist

- [x] Correct colors used: background `#09090b`, card `#18181b`, green `#22c55e`
- [ ] Responsive at 375px, 768px, 1024px, 1440px
- [ ] No content hidden behind fixed navbars
- [ ] No horizontal scroll on mobile
- [ ] Keyboard navigation focus styles are clean and visible
- [ ] Smooth micro-animations for numbers and active status indicators
