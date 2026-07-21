# Playlist Video Generator Design System

## 0. Research Log

- Embedded refs: shortlisted Linear, Figma, Spotify -> picked taste-skill + Linear because this is an operational media editor that needs precise dark panels, dense controls, and restrained status color.
- Lazyweb: skipped — no network/browser research needed for a local tool surface.
- Imagen drafts: skipped — the task is functional editor completion, not a marketing visual concept.
- Skipped lanes: browser design research and image drafts — implementation speed and local workflow fidelity are higher priority than a bespoke visual concept.

## 1. Atmosphere & Identity

A quiet media workbench for assembling playlist videos. The signature is a dark preview canvas beside a precise track stack: users should feel they are arranging real media, not filling a form.

## 2. Color

| Role | Token | Value | Usage |
| --- | --- | --- | --- |
| Surface/base | `--surface-base` | `#08090a` | App background |
| Surface/panel | `--surface-panel` | `#0f1011` | Side panels |
| Surface/elevated | `--surface-elevated` | `#191a1b` | Cards, controls |
| Surface/hover | `--surface-hover` | `#28282c` | Hover states |
| Text/primary | `--text-primary` | `#f7f8f8` | Main text |
| Text/secondary | `--text-secondary` | `#d0d6e0` | Supporting text |
| Text/muted | `--text-muted` | `#8a8f98` | Metadata |
| Text/faint | `--text-faint` | `#62666d` | Disabled text |
| Border/subtle | `--border-subtle` | `rgba(255,255,255,0.05)` | Soft separators |
| Border/default | `--border-default` | `rgba(255,255,255,0.08)` | Panels, inputs |
| Accent | `--accent` | `#7170ff` | Selected and primary actions |
| Accent/hover | `--accent-hover` | `#828fff` | Primary hover |
| Success | `--success` | `#10b981` | Ready state |
| Warning | `--warning` | `#f59e0b` | Missing media |
| Error | `--error` | `#ef4444` | Invalid state |

Accent color is only used for interaction, selection, and focus. New colors must be added here first.

## 3. Typography

| Level | Size | Weight | Line Height | Usage |
| --- | --- | --- | --- | --- |
| Display | 32px | 590 | 1.1 | App title |
| H1 | 24px | 590 | 1.2 | Major panel titles |
| H2 | 20px | 590 | 1.3 | Section titles |
| Body | 15px | 400 | 1.5 | Default UI text |
| Body/medium | 15px | 510 | 1.5 | Buttons, labels |
| Small | 13px | 400 | 1.45 | Metadata |
| Caption | 12px | 510 | 1.35 | Control labels |
| Mono | 12px | 400 | 1.4 | Timestamps |

Primary font stack: `Inter Variable, SF Pro Display, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif`.
Mono font stack: `Berkeley Mono, ui-monospace, SFMono-Regular, Menlo, monospace`.

## 4. Spacing & Layout

Base unit is 4px. Primary rhythm uses 8px, 12px, 16px, 24px, 32px.

- Shell: bounded `100dvh` grid, header fixed, body owns scroll.
- Desktop: three columns, playlist/sidebar left, preview center, inspector right.
- Mobile/tablet: single column with preview first, then controls.
- Maximum content width: none; the editor fills the viewport.
- Fixed format elements use stable aspect ratios.

## 5. Components

### App Shell
- Structure: header, main editor grid, scrollable panels.
- States: loaded, empty, analyzing.
- Accessibility: landmark header/main, visible focus.
- Layout: scroll-body-shell.

### Media Import Panel
- Structure: folder input, background input, summary, error/empty state.
- States: empty, loading, ready, error.
- Accessibility: native file inputs, keyboard reachable labels.

### Track Row
- Structure: drag handle, index, title, duration, start time, thumbnail.
- States: default, selected, dragging, hover, focus.
- Accessibility: native draggable plus up/down buttons for keyboard order changes.

### Preview Stage
- Structure: aspect-ratio video frame, thumbnail/background layer, overlay, positioned subtitle box.
- States: no media, active song, background image, solid background.
- Accessibility: labels are controls outside the canvas; canvas is a visual preview.

### Inspector Control
- Structure: label, numeric/range/color/text input.
- States: default, focus, disabled.
- Accessibility: every input has a visible label.

## 6. Motion & Interaction

- Micro interactions: 120ms ease-out for hover and selected states.
- Drag state uses transform/opacity only.
- Preview subtitle fade uses opacity and translate.
- Respect reduced motion by disabling decorative transitions.

## 7. Depth & Surface

Strategy: mixed tonal-shift and subtle borders. Panels use translucent dark surfaces with `--border-default`; no heavy shadows.

## 8. Accessibility Constraints & Accepted Debt

- Target: WCAG 2.2 AA, visible focus on every interactive control.
- Keyboard ordering supported through up/down buttons in addition to DnD.
- Accepted debt: browser folder import cannot receive an arbitrary absolute folder path; users choose a folder through the native directory picker for security.
