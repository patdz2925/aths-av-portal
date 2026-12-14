---
name: ATHS AV Technician Portal
description: Flat, practical school-utility surfaces with crisp 1px borders for rapid classroom AV requests and technician dispatch.
colors:
  aths-royal: "#2557f6"
  aths-royal-dark: "#1942cc"
  royal-soft: "#e7eeff"
  royal-tint: "#cbd9ff"
  surface-canvas: "#f8fafc"
  surface-subtle: "#f1f5f9"
  pure-canvas: "#ffffff"
  border-subtle: "#e2e8f0"
  midnight-ink: "#0f172a"
  slate-muted: "#64748b"
  emerald-ok: "#10b981"
  amber-warn: "#f59e0b"
  coral-danger: "#ef4444"
typography:
  display:
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "36px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
    fontSize: "18px"
    fontWeight: 700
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
  input: "8px"
  card: "10px"
  badge: "999px"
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
    rounded: "{rounded.input}"
    padding: "12px 20px"
  button-primary-hover:
    backgroundColor: "{colors.aths-royal-dark}"
  button-secondary:
    backgroundColor: "{colors.pure-canvas}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.input}"
    padding: "12px 20px"
  utility-card:
    backgroundColor: "{colors.pure-canvas}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.card}"
    padding: "20px"
  request-card:
    backgroundColor: "{colors.pure-canvas}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  text-input:
    backgroundColor: "{colors.pure-canvas}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.input}"
    padding: "11px 14px"
---

# Design System: ATHS AV Technician Portal

## Overview
**Creative North Star: "The Campus Utility Desk"**

The ATHS AV Technician Portal is a flat, practical school-utility tool built for speed between classes. Plain white cards sit on a clean slate-tinted canvas (`#f8fafc`), separated by crisp `1px` borders (`#e2e8f0`) with zero backdrop blur, zero gradient sky, zero blurred orbs, and zero tinted shadows.

Every surface prioritizes fast reading and reliable tapping on a phone screen: consistent `10px` card corners, `8px` inputs and buttons, and pill-shaped (`999px`) status badges that stand out at a glance. The ATHS × ATecHS Society logos anchor the header and printable QR poster without decorative clutter.

**Key Characteristics:**
- Flat, plain `#f8fafc` canvas with solid `#ffffff` cards and `1px solid #e2e8f0` structural borders
- Zero backdrop blur, zero background gradients, zero ambient orbs, and zero drop shadows
- High-contrast ATHS Royal Blue (`#2557f6`) reserved for primary CTAs, active navigation, and ticket codes
- Restrained geometry: `10px` cards, `8px` inputs and buttons, and `999px` pills reserved exclusively for status badges

## Colors
A clean, high-clarity school-utility palette anchored by ATHS Royal Blue on plain neutral surfaces.

### Primary
- **ATHS Royal Blue** (`#2557f6`): Primary buttons, active navigation tabs, ticket codes, focus borders, and primary icon accents.
- **ATHS Royal Dark** (`#1942cc`): Hover state for primary buttons and high-contrast text on `royal-soft` containers.
- **Royal Soft** (`#e7eeff`): Tinted info callouts, segmented control tracks, and soft icon backgrounds.
- **Royal Tint** (`#cbd9ff`): Print-poster borders and subtle selection borders.

### Neutral
- **Surface Canvas** (`#f8fafc`): Plain flat viewport background (no gradient sky or orbs).
- **Surface Subtle** (`#f1f5f9`): Secondary table headers, muted detail boxes, and inactive track surfaces.
- **Pure Canvas** (`#ffffff`): Cards, secondary buttons, form inputs, and printable QR poster.
- **Border Subtle** (`#e2e8f0`): Standard `1px` structural border for cards, dividers, and inputs.
- **Midnight Ink** (`#0f172a`): Primary headings, body copy, form labels, and active mobile bottom navigation item.
- **Slate Muted** (`#64748b`): Subtitles, helper copy, inactive navigation text, and metadata labels.

### Semantic Status
- **Emerald OK** (`#10b981`): Completed/returned/resolved actions and healthy availability indicators.
- **Amber Warn** (`#f59e0b`): Low-stock inventory counts and pending queue states.
- **Coral Danger** (`#ef4444`): Required field asterisks, out-of-stock counts, urgent badges, and decline actions.

### Named Rules
**The Royal Action Rule.** Reserve solid ATHS Royal Blue (`#2557f6`) strictly for primary actions, active tab/chip states, and ticket identifiers so the eye immediately finds what to tap next.

## Typography
**Display / Body / Label Fonts:** `Plus Jakarta Sans`, falling back to `-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif`. One geometric sans-serif family handles the entire portal, using only weights `400`, `500`, and `700` (no `800`).

### Hierarchy
- **Display** (`700`, `30px` mobile / `36px` ≥640px, `1.15` line-height, `-0.02em` tracking): Home hero headline only.
- **Headline** (`700`, `22px`, `1.2` line-height): Form headers, Admin top bar, Admin login title, and QR poster heading.
- **Title** (`700`, `16px`–`18px`, `1.25` line-height): Header app title (`16px`) and section/feature card headings (`18px`).
- **Body** (`400`–`500`, `14px`–`15px`, `1.55` line-height): Hero subtitle (`15px`), form inputs (`14px`), and ticket/description copy (`13px`–`14px`).
- **Label** (`700`, `11px`–`12px`, `1.2` line-height, `0.02em`–`0.03em` tracking): Uppercase school kicker (`11px`), field labels (`12px`), status badges (`11px`), and metadata keys (`11px`).

## Layout
Single-column mobile-first flow centered inside a `1120px` max-width `.app-shell` (`14px 16px 106px` padding on mobile to clear the floating bottom bar; `20px 24px 48px` at `≥960px`). Forms cap at `720px` width.

- **Breakpoints:** `640px` expands hero headings (`36px`), 2-column form fields, 2-column action/equipment grids, and 4-column admin stats; `960px` swaps the mobile bottom nav for the inline desktop nav and enables 2-column hero and QR layouts.
- **Admin Queue Density:** The Admin queue may use compact rows or tables for rapid scanning of tickets, rooms, and return times.
- **Spacing Rhythm:** `10px`–`14px` gaps inside grids and forms, `18px`–`20px` vertical spacing between major sections, and `16px`–`20px` internal card padding.

## Elevation & Depth
Flat tonal layering with **no shadows** and **no backdrop blur**. Hierarchy comes from `#ffffff` cards resting on `#f8fafc` canvas, separated by `1px solid #e2e8f0` borders.

### Named Rules
**The Flat Boundary Rule.** Rely on `1px solid #e2e8f0` borders and surface contrast (`#ffffff` on `#f8fafc`) instead of drop shadows or blur effects.

## Shapes
Clean, restrained corners differentiate containers, controls, and status indicators:
- **Cards (`10px`):** Top header, metric cards, feature cards, form/section cards, ticket cards, and QR poster container.
- **Inputs & Interactive Controls (`8px`):** Text inputs, selects, textareas, buttons, nav items, segmented controls, role/urgency/filter chips, and equipment selector rows.
- **Status Badges (`999px`):** Pills are reserved exclusively for status badges (`PENDING`, `READY`, `BORROWED`, `RETURNED`, `DECLINED`, `URGENT`).

## Components

- **Primary & Secondary Buttons:** Rectangular `8px`-radius action buttons (`12px 20px` padding, `14px` `700` text; `8px 14px` for `.btn-sm`). Primary uses `#2557f6` with `#ffffff` text and shifts to `#1942cc` on hover; Secondary uses `#ffffff` with `1px solid #e2e8f0` and `#f1f5f9` hover.
- **Utility Card:** Plain `#ffffff` container (`1px solid #e2e8f0`, `10px` radius, `20px` padding, no blur, no shadow).
- **Navigation (Desktop & Mobile Bar):** Desktop shows an `8px`-radius `#f1f5f9` nav bar with `#2557f6` active tab; mobile (`<960px`) docks a flat `#ffffff` bar (`1px solid #e2e8f0`, `10px` radius) at `bottom: 16px` whose active button switches to `#0f172a` with `#ffffff` text and reveals its label.
- **Form Inputs & Segmented Controls:** Inputs use `#ffffff`, `8px` radius, `11px 14px` padding, `1px solid #e2e8f0`, focusing with `#2557f6` border and a `0 0 0 2px rgba(37, 87, 246, 0.15)` ring. Segmented controls sit in a `#f1f5f9` `8px`-radius track (`4px` padding).
- **Request Ticket Card:** Crisp `#ffffff` card (`10px` radius, `16px` padding, `1px solid #e2e8f0`) pairing a `#2557f6` `AV-xxxx` code, pill status badge, compact metadata grid, `#f8fafc` detail box, and `8px`-radius action buttons. Admin queue views may render these as compact rows or tables.
- **Status Badges (Pills Only):** Compact `999px` pill indicators (`4px 10px`, `11px` `700` uppercase text) using soft semantic tints (`#fef3c7`/`#b45309` pending, `#ede9fe`/`#6d28d9` ready, `#dbeafe`/`#1d4ed8` active, `#d1fae5`/`#047857` resolved, `#fee2e2`/`#b91c1c` declined).

## Do's and Don'ts

### Do:
- **Do** use `10px` radius for cards, `8px` radius for inputs and buttons, and reserve `999px` pills strictly for status badges.
- **Do** use `Plus Jakarta Sans` exclusively with weights `400`, `500`, and `700` (never `800`).
- **Do** test mobile bottom-nav clearance (`106px` bottom padding on `.app-shell` below `960px`) whenever adding new page-bottom actions.
- **Do** preserve the ATHS × ATecHS Society logos in the header and printable QR poster.
- **Do** allow the Admin queue to use compact rows or tables for scanning speed.

### Don't:
- **Don't** introduce dark-mode surfaces, backdrop blur, gradient skies, blurred background orbs, or tinted shadows.
- **Don't** use pure black (`rgba(0, 0, 0, ...)`) or royal-tinted drop shadows on cards or buttons.
- **Don't** use solid `#2557f6` for decorative backgrounds on secondary elements; keep it for primary CTAs, active states, and ticket codes.
