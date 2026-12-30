# Rubber — Visual UI & UX Design System

> Reusable reference for Rubber's visual tokens, glassmorphic surfaces, typography, spatial canvas patterns, and UX principles.

---

## 1. Design Philosophy
Rubber combines **Warm Ambient Glassmorphism** (frosted macOS / Linear-inspired floating chrome) with **High-Contrast Spatial Precision** for technical documentation and system architecture diagrams.

- **Document-first prose**: The document editor flows naturally inside its pane without heavy nested card wrappers.
- **Floating glass chrome**: Toolbars, inspectors, and drawers float above the ambient canvas as translucent `rounded-2xl` glass panels.
- **Solid readability for overlays**: Dropdowns, context menus, and modals use high-opacity or solid backgrounds (`#18181b` / `#1c1c21` / `#ffffff`) so text never bleeds into underlying diagrams.
- **Contextual minimalism**: Only show controls that meaningfully affect the current selection.

---

## 2. Color & Surface Tokens

### Ambient Shell Backgrounds (`src/index.css`)
- **Dark Mode (`.rubber-ambient-dark`)**: Base `#0d0d10` with subtle radial glows:
  - Top-left warm orange: `rgba(249, 115, 22, 0.10)`
  - Bottom-left indigo: `rgba(99, 102, 241, 0.14)`
  - Top-right purple: `rgba(168, 85, 247, 0.10)`
- **Light Mode (`.rubber-ambient-light`)**: Linear gradient `#f7f4f9 → #f4f6fb → #f8f7fa` with soft radial washes (`rgba(251, 146, 60, 0.22)`, `rgba(99, 102, 241, 0.22)`, `rgba(244, 114, 182, 0.14)`).

### Glass Panels & Surfaces
| Token / Class | Dark Mode | Light Mode | Usage |
| :--- | :--- | :--- | :--- |
| `.glass-panel-dark` / `.glass-panel-light` | `rgba(22, 22, 26, 0.78)` + `blur(28px) saturate(150%)`, border `rgba(255,255,255,0.09)` | `rgba(255, 255, 255, 0.72)` + `blur(28px) saturate(160%)`, border `rgba(255,255,255,0.75)` | Floating toolbars, `PropertiesPanel`, `CanvasSearch`, `TopBar` pills |
| Card / Node Surface | `#18181b` (header `#242429`) | `#ffffff` (header `#f4f4f5`) | `ui-erm-table`, `ui-seq-actor`, `ui-api-card`, `ui-adr-card`, `ui-mini-node` |
| Solid Popover / Modal | `#141418` / `#18181b` / `#1c1c21` | `#ffffff` | Modals, dropdowns, context menus, `SettingsModal` |
| Hairline Dividers | `#27272a` / `rgba(255,255,255,0.10)` | `#e4e4e7` / `rgba(0,0,0,0.08)` | Split-pane `1px` divider, table row dividers, header separators |

### Semantic & Diagram Accents
- **Primary / Selection**: `#3b82f6` (Blue 500) — active focus rings, selection boxes, resize handles, primary actions.
- **Secondary / AI / Async**: `#6366f1` (Indigo 500), `#7c3aed` / `#a855f7` (Violet/Purple) — AI chat, async sequence arrows, VPC nodes.
- **Semantic Badges**:
  - `Accepted` / `GET` / `UQ` / `Page Link`: Emerald (`#34d399` dark / `#059669` light)
  - `Proposed` / `PUT` / `PK`: Amber/Orange (`#fb923c` / `#fbbf24` dark, `#ea580c` / `#b45309` light)
  - `FK` / `POST` / `Canvas Link`: Blue (`#60a5fa` dark / `#2563eb` light)
  - `Deprecated` / `DELETE`: Red (`#f87171` dark / `#b91c1c` light)

---

## 3. Typography
- **Primary UI & Prose**: `"Inter", -apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, sans-serif` (weights `400`, `500`, `600`, `700`, antialiased).
- **Monospace (Code, Schemas, Shortcuts, Coordinates)**: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`.
- **Document Prose Scale (`.rubber-prose`)**:
  - `h1`: `1.85rem`, `700`, `-0.02em` tracking, `1.25` line-height
  - `h2`: `1.35rem`, `600`, `1.3` line-height
  - `h3`: `1.1rem`, `600`
  - `p`: `0.94rem`, `1.65` line-height
- **Micro Labels**: `10px`–`11px` uppercase `tracking-wider font-semibold` in `text-zinc-500` for inspector section headers and menu group labels.

---

## 4. Layout, Radii & Elevation
- **Shell**: `h-screen w-screen flex flex-col overflow-hidden` with a `48px`-class `TopBar` and a draggable `1px` split-pane divider (`DocumentPane` ↔ `CanvasPane`).
- **Corner Radii**:
  - Floating toolbars & drawers: `rounded-2xl` (`16px`)
  - Cards, popovers, & modals: `rounded-xl` (`12px`) or `rounded-lg` (`8px`)
  - Diagram cards: `6px` (`ui-erm-table`), `8px` (`ui-seq-actor`, `ui-api-card`, `ui-adr-card`, `ui-mini-node`), `10px` (`ui-section-box`, `ui-arch-card`)
  - Pills & floating status bars: `rounded-full` (`9999px`)

---

## 5. UX & Interaction Principles

### Spatial Canvas Mechanics (`CanvasPane.tsx`, `CanvasToolbar.tsx`)
1. **8-Way Smart Resizing**:
   - **Corner handles (`nw`, `ne`, `sw`, `se`)** scale UI components and icons proportionally (`baseWidth` / `baseHeight` context scaling) so typography, badges, and padding scale cleanly without distortion.
   - **Edge handles (`n`, `e`, `s`, `w`)** reflow width/height independently without stretching text.
2. **Obstacle-Avoiding Connectors**:
   - `straight`, `zigzag` (orthogonal), and `curved` (Bezier) styles with automatic obstacle detour routing, `1:1` / `1:N` / `N:M` Crow's Foot ERM cardinality, and double-click inline labels.
   - Connection anchors start at 4 edge midpoints and expand gradually as connectors attach.
3. **Auto-Nesting Containers**:
   - Dragging a `Figure`, `Container Box`, `Mini Container`, or `Swimlane` recursively moves all nested child elements and internal connectors together.
4. **Clean Tool Separation**:
   - **UI Kit (`WireframeDrawer`)** holds UI/wireframe atoms and page blocks.
   - **Main Toolbar `More` (`•••`)** holds architecture & tech-doc elements (`Arch Card`, `DB Table (ERM)`, `Sequence Actor`, `Swimlane`, `ADR Card`, `API Card`, `Legend Box`, `Flow Node`, `Container Box`, `Mini Container`).
   - **Properties Panel (`PropertiesPanel`)** scopes controls to each component's actual capabilities (`supportsFill`, `supportsRadius`, `supportsFullTypography`, etc.) and stays hidden for basic shapes (which use the bottom mini-toolbar).

### Document ↔ Canvas Connectivity (`DocumentPane.tsx`, `RefCardView.tsx`)
- **Inline Linking (`[[` / `/link`)**: Inserts compact `RefCard` mini cards linking to any canvas figure, diagram node, or another document page.
- **One-Click Jump & Return**: Clicking a canvas link card opens split view if needed, selects the target, and pans to it; clicking a page link card switches documents and pushes onto the pinned **Navigation Breadcrumb** (`← Original Doc > Linked Doc`).
- **Clear Outside-Click**: Clicking outside the document editor unselects text/nodes and dismisses open popovers.

### Keyboard-First & Performance
- **Fast Navigation**: `Ctrl+K` Command Palette, `Ctrl+F` Canvas Jump-to-Node, `Ctrl+J` AI Chat, `?` Hotkeys overlay, and bottom-center `Scroll back to content` pill when panned away.
- **Lazy Loading & Pre-hydration**: Secondary modals/drawers (`React.lazy` + `Suspense`), `elkjs` (`import()`), and extended icon catalogs (`simple-icons`, `iconoir`) load on demand; `WorkspaceLoader` pre-decodes active scene assets on startup and workspace switches.
