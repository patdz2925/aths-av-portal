---
name: ATHS AV Technician Portal
description: Crisp frosted-glass utility surfaces over an airy royal-blue sky for rapid classroom AV requests and technician dispatch.
colors:
  aths-royal: "#2557f6"
  aths-royal-dark: "#1942cc"
  royal-soft: "#e7eeff"
  royal-tint: "#cbd9ff"
  periwinkle-mist: "#dce6ff"
  ice-wash: "#f2f5ff"
  pure-canvas: "#ffffff"
  midnight-ink: "#0f172a"
  slate-muted: "#64748b"
  glass-surface: "rgba(255, 255, 255, 0.84)"
  glass-border: "rgba(255, 255, 255, 0.9)"
  emerald-ok: "#10b981"
  amber-warn: "#f59e0b"
  coral-danger: "#ef4444"
typography:
  display:
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "40px"
    fontWeight: 800
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.2
  title:
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "18px"
    fontWeight: 800
    lineHeight: 1.25
  body:
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.02em"
rounded:
  md: "14px"
  lg: "20px"
  xl: "26px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "20px"
  xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.aths-royal}"
    textColor: "{colors.pure-canvas}"
    rounded: "{rounded.pill}"
    padding: "13px 22px"
  button-primary-hover:
    backgroundColor: "{colors.aths-royal-dark}"
  button-secondary:
    backgroundColor: "{colors.pure-canvas}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.pill}"
    padding: "13px 22px"
  glass-card:
    backgroundColor: "{colors.glass-surface}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.xl}"
    padding: "20px"
  request-card:
    backgroundColor: "{colors.pure-canvas}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  text-input:
    backgroundColor: "{colors.pure-canvas}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.md}"
    padding: "12px 14px"
---

# Design System: ATHS AV Technician Portal

## Overview
**Creative North Star: "The Glass Tech Desk"**

The ATHS AV Technician Portal feels like a calm, sunlit service counter built for speed between classes. Translucent frosted-glass containers float over a cool Periwinkle Mist sky, keeping focus on clear actions, live gear counts, and scannable ticket cards without visual noise.

Every surface favors immediate legibility on a phone screen: generous rounded corners, soft royal-tinted ambient shadows, and crisp pill controls guide students, teachers, and student technicians through requests in seconds. It explicitly rejects dark-mode clutter and harsh, sharp-edged administrative tables.

**Key Characteristics:**
- Airy three-stop sky gradient (`#dce6ff` to `#f2f5ff` to `#ffffff`) anchored by soft blurred background orbs
- Frosted glass cards (`rgba(255, 255, 255, 0.84)` with `18px` backdrop blur) and crisp white nested ticket cards
- High-contrast ATHS Royal Blue (`#2557f6`) reserved for primary CTAs, active navigation, and ticket codes
- Tactile pill-shaped (`999px`) buttons, segmented controls, filter chips, and status badges

## Colors
An airy, high-clarity palette built around ATHS Royal Blue on cool periwinkle and pure white surfaces.

### Primary
- **ATHS Royal Blue** (`#2557f6`): Primary buttons, active navigation pills, ticket codes, focus borders, and primary icon circles.
- **ATHS Royal Dark** (`#1942cc`): Hover state for primary buttons and high-contrast text on `royal-soft` containers.
- **Royal Soft** (`#e7eeff`): Tinted pill badges, segmented control tracks, and soft icon circle backgrounds.
- **Royal Tint** (`#cbd9ff`): Print-poster borders and subtle royal gradient highlights.

### Neutral
- **Periwinkle Mist** (`#dce6ff`): Top stop of the fixed viewport sky gradient and tinted metric cards.
- **Ice Wash** (`#f2f5ff`): Mid-stop of the fixed viewport background gradient.
- **Pure Canvas** (`#ffffff`): Secondary buttons, ticket cards, inventory chips, form inputs, and printable QR poster.
- **Midnight Ink** (`#0f172a`): Primary headings, body copy, form labels, and active mobile bottom navigation pill.
- **Slate Muted** (`#64748b`): Subtitles, helper copy, inactive navigation text, and metadata labels.
- **Glass Surface** (`rgba(255, 255, 255, 0.84)`): Primary frosted-glass shell cards (header, form cards, section cards).
- **Glass Border** (`rgba(255, 255, 255, 0.9)`): Specular edge highlight around glass and metric cards.

### Semantic Status
- **Emerald OK** (`#10b981`): Completed/returned/resolved actions and healthy availability indicators.
- **Amber Warn** (`#f59e0b`): Low-stock inventory counts and pending queue states.
- **Coral Danger** (`#ef4444`): Required field asterisks, out-of-stock counts, urgent badges, and decline actions.

### Named Rules
**The Royal Action Rule.** Reserve solid ATHS Royal Blue (`#2557f6`) strictly for primary actions, active tab/chip states, and ticket identifiers so the eye immediately finds what to tap next.

## Typography
**Display / Body / Label Fonts:** `Plus Jakarta Sans`, falling back to `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`. One geometric sans-serif family handles the entire portal, relying on bold weight jumps (`700`–`800`) and tight display tracking rather than font mixing.

### Hierarchy
- **Display** (`800`, `32px` mobile / `40px` ≥640px, `1.12` line-height, `-0.02em` tracking): Home hero headline only.
- **Headline** (`800`, `22px`, `1.2` line-height): Form headers, Admin top bar, Admin login title, and QR poster heading.
- **Title** (`800`, `16px`–`18px`, `1.25` line-height): Header app title (`16px`) and section/feature card headings (`18px`).
- **Body** (`400`–`500`, `14px`–`15px`, `1.55` line-height): Hero subtitle (`15px`), form inputs (`14px`), and ticket/description copy (`13px`–`14px`).
- **Label** (`700`–`800`, `11px`–`12px`, `1.2` line-height, `0.02em`–`0.03em` tracking): Uppercase school kicker (`11px`), field labels (`12px`), status badges (`11px`), and metadata keys (`11px`).

## Layout
Single-column mobile-first flow centered inside a `1120px` max-width `.app-shell` (`14px 16px 106px` padding on mobile to clear the floating bottom bar; `20px 24px 48px` at `≥960px`). Forms cap at `720px` width.

- **Breakpoints:** `640px` expands hero headings (`40px`), 2-column form fields, 2-column action/equipment grids, and 4-column admin stats; `960px` swaps the floating mobile bottom nav for the inline desktop pill nav and enables 2-column hero and QR layouts.
- **Spacing Rhythm:** `10px`–`14px` gaps inside grids and forms, `18px`–`20px` vertical spacing between major sections, and `16px`–`22px` internal card padding.

## Elevation & Depth
Frosted glass layering paired with soft royal-blue-tinted ambient shadows (`rgba(37, 87, 246, 0.08)`–`0.28`) creates depth without heavy dark drop shadows.

**Shadow Vocabulary:**
- **Ambient Soft** (`0 14px 36px rgba(37, 87, 246, 0.08)`): Glass cards, metric cards, and feature action cards.
- **Primary Button Lift** (`0 10px 24px rgba(37, 87, 246, 0.28)`): Primary CTA buttons to separate them from the glass plane.
- **Subtle Ticket Lift** (`0 6px 18px rgba(15, 23, 42, 0.04)`): Nested white ticket cards inside glass sections.
- **Floating Nav** (`0 14px 32px rgba(20, 40, 120, 0.18)`): Fixed mobile bottom navigation pill.

### Named Rules
**The Tinted Shadow Rule.** Never use pure black `rgba(0, 0, 0, ...)` drop shadows on portal cards; always tint ambient shadows with royal blue (`rgba(37, 87, 246, ...)` or `rgba(15, 23, 42, 0.04)`) so surfaces feel luminous.

## Shapes
Generous nested radii keep the interface approachable and cohesive across every breakpoint:
- **Outer Shell & Glass Cards (`26px`):** Top header, metric cards, feature cards, and form/section cards.
- **Nested Cards & Poster (`20px`):** Request ticket cards and QR canvas container.
- **Inputs & Chips (`14px`):** Text inputs, selects, textareas, inventory chips, and equipment selector rows.
- **Interactive Controls (`999px`):** Buttons, nav pills, segmented controls, role/urgency/filter chips, and status badges.

## Components

- **Primary & Secondary Buttons:** Pill-shaped (`999px`) action buttons (`13px 22px` padding, `14px` `700` text; `8px 14px` for `.btn-sm`). Primary uses `#2557f6` with `#ffffff` text and shifts to `#1942cc` with `-1px` translateY on hover; Secondary uses `#ffffff` with `1px solid rgba(15, 23, 42, 0.08)` and `#f8faff` hover.
- **Glass Card:** Primary container (`rgba(255, 255, 255, 0.84)`, `backdrop-filter: blur(18px)`, `1px solid rgba(255, 255, 255, 0.9)`, `26px` radius, `20px` padding).
- **Navigation (Desktop & Mobile Pill):** Desktop shows a `999px` pill bar (`rgba(231, 238, 255, 0.7)`) with `#2557f6` active pill; mobile (`<960px`) docks a floating frosted pill (`rgba(214, 226, 255, 0.82)`, `blur(20px)`) at `bottom: 16px` whose active button switches to `#0f172a` with `#ffffff` text and reveals its label.
- **Form Inputs & Segmented Controls:** Inputs use `#ffffff` (`0.94` alpha), `14px` radius, `12px 14px` padding, `1px solid rgba(37, 87, 246, 0.16)`, focusing with `#2557f6` border and a `0 0 0 3px rgba(37, 87, 246, 0.14)` ring. Segmented controls sit in a `#e7eeff` pill track (`4px` padding).
- **Request Ticket Card:** Crisp `#ffffff` card (`20px` radius, `16px` padding, `1px solid rgba(37, 87, 246, 0.12)`) pairing a `#2557f6` `AV-xxxx` code, uppercase pill status badge, auto-fit metadata grid, `#f8faff` detail box, and pill action chips.
- **Pills & Status Badges:** Compact `999px` indicators (`4px 10px`–`5px 12px`, `11px` `700`–`800` text) using soft semantic tints (`#fef3c7`/`#b45309` pending, `#ede9fe`/`#6d28d9` ready, `#dbeafe`/`#1d4ed8` active, `#d1fae5`/`#047857` resolved, `#fee2e2`/`#b91c1c` declined).

## Do's and Don'ts

### Do:
- **Do** keep every interactive button, chip, nav item, and status badge fully pill-shaped (`999px` radius) and outer glass cards at `26px` radius.
- **Do** use `Plus Jakarta Sans` exclusively and rely on weight (`700`–`800`) and size contrast for hierarchy.
- **Do** test mobile bottom-nav clearance (`106px` bottom padding on `.app-shell` below `960px`) whenever adding new page-bottom actions.
- **Do** preserve the `1px solid rgba(255, 255, 255, 0.9)` glass border and royal-tinted ambient shadows on top-level cards.

### Don't:
- **Don't** introduce dark-mode surfaces, sharp `0px`–`4px` corners, or dense spreadsheet-style admin tables.
- **Don't** use pure black (`rgba(0, 0, 0, ...)`) drop shadows on cards or buttons.
- **Don't** use solid `#2557f6` for decorative backgrounds on secondary elements; keep it for primary CTAs, active states, and ticket codes.
