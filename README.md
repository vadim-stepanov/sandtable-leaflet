# Sandtable

**Draw annotations on real maps, anchored to coordinates.** Sandtable is a frontend-only web
app for sketching markers — rectangles, circles, vector arrows, teardrop pins, freehand and
text — directly on a live map, in the spirit of tldraw / excalidraw. Every marker is pinned to
a place on the ground: it moves (and, for shapes, scales) together with the map. Sets of
markers are saved as **comments** and replayed with point-by-point navigation. No backend —
data lives in the browser; the app deploys as static files.

The name comes from the commander's **sand table** — a surface for laying out the situation
with marks and arrows.

**Live demo:** https://vadim-stepanov.github.io/sandtable-leaflet/

> `sandtable-leaflet` is project #1 of a three-project series — the same app on three map
> providers. The drawing engine and the `MapAdapter` contract are defined here and ported
> forward; only the map adapter changes between projects.

```mermaid
flowchart LR
  A["#1 · sandtable-leaflet<br/>Leaflet"]
  B["#2 · sandtable-maplibre<br/>MapLibre GL"]
  C["#3 · sandtable-openlayers<br/>OpenLayers"]
  A --> B --> C
```

## Screenshots

| Drawing markers | Replaying a comment |
| --- | --- |
| ![Rectangle, circle, arrow, pin, and text markers drawn on the map](screenshots/hero.png) | ![Replay focused on the first marker of a saved comment, with 1/5 navigation in the sidebar](screenshots/replay.png) |

## What it demonstrates

- Custom **Canvas 2D** drawing engine — six marker types, dynamic arrows, freehand
  simplification, geo↔pixel reprojection on every frame.
- **Library-agnostic architecture** — the engine depends only on a thin `MapAdapter`
  interface, with an event-emitter boundary between the engine and the React UI.
- **TypeScript** with `strict: true`, a constants module for every hard limit, no `any`.
- **DOM / UI / state** — toolbar, style panels, comments sidebar, replay navigation, all
  driven by engine events.
- Unified **Pointer Events** for mouse/touch/pen, a responsive mobile layout, and a
  drawing/navigation mode toggle to avoid gesture conflicts.
- Offline **persistence** — localStorage with a versioned schema and hard limits.
- Static **CI/CD**: GitHub Actions builds, tests, and deploys to GitHub Pages on every push.

## Architecture

```mermaid
flowchart TB
  subgraph UI["UI shell — React + Tailwind"]
    direction LR
    Toolbar["Toolbar"]
    Style["Style panels"]
    Sidebar["Comments sidebar"]
  end

  Engine["DrawingEngine — vanilla TS, Canvas 2D<br/>tools · active session · undo/redo · render loop"]
  Adapter["MapAdapter<br/>project / unproject / onViewChange / flyToBounds"]
  Map["Map — Leaflet + OpenStreetMap tiles<br/>pan / zoom, tile rendering"]
  Storage[("localStorage<br/>versioned schema")]

  UI -- "events" --> Engine
  Engine -- "commands" --> UI
  Engine <--> Adapter
  Adapter <--> Map
  Engine --> Storage
```

The map renders itself; the app never touches its internals. Annotations live on one
transparent `<canvas>` laid over the map container, drawn by the engine and positioned by the
**reproject-from-world** model:

```mermaid
flowchart LR
  A["Marker stored in world coords<br/>(lat/lng, or anchor + pixel offset)"] --> B["Map view changes<br/>(pan / zoom)"]
  B --> C["adapter.project(latLng)"]
  C --> D["Pixel coordinates for this frame"]
  D --> E["Canvas overlay redraws"]
  E -.-> B
```

Storing the absolute world coordinate (instead of accumulating a pixel delta on every move)
means there's no drift, and fractional or animated zoom is handled for free — the next view
change just reprojects again.

## Notable design decisions

- **Reproject-from-world coordinate model.** See above — the project's architectural core.
- **Library-agnostic engine via `MapAdapter`.** The engine only knows
  `project`/`unproject`/`onViewChange`/`setMapInteractive`/`flyToBounds`/… — swapping map
  libraries means writing a new adapter, not touching the engine. Proven by porting the same
  engine forward to the sibling projects below.
- **Hybrid scaling by marker type.** Shapes drawn "on the ground" (rectangle, circle,
  freehand) scale with zoom; pointer-like symbols (pin, text, arrow) keep a fixed pixel size
  and only pan.
- **Two-triangle dynamic arrows.** One press-drag-release gesture builds a tactical-style
  arrow: head and tail share a single vertex at the tip, the tail keeps a fixed "neck" near
  the head so it stays readable at any length, with a concave notch at the tail's back edge.
- **No editing, ever.** A placed marker is immutable; the only way to change an active
  session is undo/redo (whole-marker steps), and a saved comment can only be replayed or
  deleted. This keeps the engine free of hit-testing, selection, and transform handles.
- **No API keys.** Leaflet renders no-key OpenStreetMap raster tiles — the repo is public and
  has no backend to hide a key in.
- **React + Tailwind as UI shell only.** The drawing engine is plain TypeScript with no
  framework dependency; React owns the toolbar/panels/sidebar and talks to the engine only
  through an event emitter.
- **Pointer Events + a drawing/navigation mode toggle.** One code path for mouse, touch, and
  pen; while a tool is active the map briefly stops being interactive so a draw gesture can't
  fight a pan/pinch-zoom gesture.
- **Discrete, instant zoom on Leaflet's raster tiles.** Fractional/animated zoom made
  fixed-size symbols visibly "breathe" for a couple hundred milliseconds — an artifact of
  CSS-scaling a raster canvas. Button-only, instant zoom redraws once at the correct
  projection instead; the MapLibre sibling project gets smooth continuous zoom for free,
  since its `render` event already redraws every frame.

## Marker types

| Marker | Geometry | Scales with zoom |
| --- | --- | --- |
| Rectangle | two corners (geo) | yes |
| Circle | center (geo) + radius (meters) | yes |
| Freehand | point list (geo), RDP-simplified | yes |
| Pin | anchor point | no — fixed pixel size |
| Text | anchor point + text | no — fixed pixel size |
| Arrow | anchor + drag vector | no — fixed pixel size |

## Tech stack

TypeScript · Vite · React + Tailwind (UI shell) · vanilla Canvas 2D engine · Leaflet ·
Vitest · ESLint + Prettier. No backend, no state library — the engine emits events, React
subscribes.

## Running locally

```bash
npm install
npm run dev      # http://localhost:5173/sandtable-leaflet/
npm run build
npm run test
npm run lint
```

## The series

This is **#1** of three self-contained projects, each deployed separately to GitHub Pages.
The engine and the `MapAdapter` contract defined here are ported forward unchanged — only the
adapter (and the map's zoom/projection quirks) differ:

- **#1 `sandtable-leaflet`** (this repo) — raster tiles, button-only instant zoom.
- **#2 [`sandtable-maplibre`](https://github.com/vadim-stepanov/sandtable-maplibre)** — vector
  tiles, smooth continuous zoom. *Coming next.*
- **#3 [`sandtable-openlayers`](https://github.com/vadim-stepanov/sandtable-openlayers)** —
  last in the chain. *Planned.*

## Author

Vadim Stepanov — fullstack engineer.

- GitHub: [@vadim-stepanov](https://github.com/vadim-stepanov)
- LinkedIn: [linkedin.com/in/vadim-stepanov-98936150/](https://linkedin.com/in/vadim-stepanov-98936150/)
- Email: [vadim.stepanov.mailbox@gmail.com](mailto:vadim.stepanov.mailbox@gmail.com)

## License

MIT — see [LICENSE](LICENSE).
