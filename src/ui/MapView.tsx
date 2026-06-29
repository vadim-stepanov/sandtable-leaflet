import { useEffect, useRef, useState } from 'react'
import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  MessageSquareOff,
  Palette,
} from 'lucide-react'
import {
  DrawingEngine,
  type LatLng,
  type MarkerStyle,
  type TextStyle,
  type ToolKind,
} from '../engine'
import { LeafletAdapter } from '../adapters/leaflet-adapter'
import {
  DEFAULT_CENTER,
  DEFAULT_ZOOM,
  GEOLOCATION_TIMEOUT_MS,
  MOBILE_BREAKPOINT_PX,
} from '../constants'
import { Toolbar } from './Toolbar'
import { StylePanel } from './StylePanel'
import { TextStylePanel } from './TextStylePanel'
import { CommentsSidebar } from './CommentsSidebar'
import { TextInputDialog } from './TextInputDialog'
import { useEngineState } from './useEngineState'
import { useComments } from './useComments'

export function MapView() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [engine, setEngine] = useState<DrawingEngine | null>(null)
  const {
    tool,
    style,
    textStyle,
    canUndo,
    canRedo,
    activeMarkerCount,
    replayActive,
    replayIndex,
    replayTotal,
  } = useEngineState(engine)
  const { comments, addComment, deleteComment } = useComments()
  // Below the `md` breakpoint the comments sidebar is a fullscreen drawer
  // (288px sidebar would cover most of a ~360px viewport) — hidden by
  // default, opened via the toggle button. At `md` and up it's always
  // visible (desktop behavior unchanged), this state is unused there.
  const [commentsOpen, setCommentsOpen] = useState(false)
  // Below `md`, the style panel is a flyout next to its toggle button —
  // hidden by default, opened/closed by tapping the same button. Unused at
  // `md` and up, where the panel is always visible as before.
  const [stylePanelOpen, setStylePanelOpen] = useState(false)
  // Replay is read-only — derived rather than stored, so the flyout can't
  // be left open (even via stale state) once replay starts.
  const stylePanelVisible = stylePanelOpen && !replayActive
  // Set while the text tool waits for its dialog (replaces the old native
  // window.prompt) — null means no dialog is open. `key` increments per
  // request so TextInputDialog remounts (fresh draft) instead of carrying
  // over a previous marker's leftover text.
  const [pendingText, setPendingText] = useState<{
    anchor: LatLng
    style: TextStyle
    key: number
  } | null>(null)
  const textDialogKeyRef = useRef(0)

  useEffect(() => {
    if (!engine) return
    return engine.on('textInputRequested', ({ anchor, style }) => {
      textDialogKeyRef.current += 1
      setPendingText({ anchor, style, key: textDialogKeyRef.current })
    })
  }, [engine])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const map = L.map(container, {
      center: [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng],
      zoom: DEFAULT_ZOOM,
      // Zoom via the +/- buttons only. Wheel/trackpad zoom on raster tiles streams
      // dozens of tiny discrete zooms per gesture (each a full setView), which
      // jitters; buttons give one clean discrete step. (Revisit per library in #2/#3.)
      scrollWheelZoom: false,
      // Instant zoom: no CSS-scaled zoom animation, so the overlay redraws at the
      // correct projection in one step — no lag and no "breathing" of pixel sizes.
      zoomAnimation: false,
    })
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map)

    const adapter = new LeafletAdapter(map)
    const surface = adapter.createOverlay()
    const newEngine = new DrawingEngine(adapter, surface)
    setEngine(newEngine)

    // Start on the Kyiv fallback (already set above) and recenter on the
    // user's location once/if geolocation resolves — denial, timeout, or an
    // unavailable API are all normal fallback paths, not errors.
    let cancelled = false
    navigator.geolocation?.getCurrentPosition(
      (pos) => {
        if (cancelled || newEngine.isReplayActive()) return
        adapter.setView(
          { lat: pos.coords.latitude, lng: pos.coords.longitude },
          DEFAULT_ZOOM,
        )
      },
      () => {},
      { timeout: GEOLOCATION_TIMEOUT_MS },
    )

    return () => {
      cancelled = true
      newEngine.destroy()
      surface.destroy()
      map.remove()
      setEngine(null)
    }
  }, [])

  const selectTool = (next: ToolKind) => engine?.setTool(next)
  const updateStyle = (patch: Partial<MarkerStyle>) => engine?.setStyle(patch)
  const updateTextStyle = (patch: Partial<TextStyle>) =>
    engine?.setTextStyle(patch)
  const saveComment = (text: string) => {
    const result = addComment(text, engine?.getActiveMarkers() ?? [])
    if (result.ok) engine?.clearActive()
    return result
  }

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />
      {/* Mobile: vertical rail at the left, below Leaflet's zoom control
          (same top-[105px] clearance the style panel used to use alone).
          Desktop (md+): unchanged — full-width row, pointer-events-none so
          the empty space doesn't shadow the zoom control; only the inner
          wrapper (sized to the pill) re-enables clicks. */}
      <div className="absolute left-2 top-[105px] z-[1000] flex flex-col items-start gap-2 md:inset-x-0 md:top-2 md:flex-row md:justify-center md:pointer-events-none">
        {/* Stays visible during replay (read-only view), just inert —
            switching tools would re-enable drawing, which replay forbids. */}
        <div
          className={
            replayActive
              ? 'pointer-events-none opacity-40'
              : 'pointer-events-auto'
          }
        >
          <Toolbar
            tool={tool}
            onSelect={selectTool}
            canUndo={canUndo}
            canRedo={canRedo}
            onUndo={() => engine?.undo()}
            onRedo={() => engine?.redo()}
          />
        </div>
        {/* Mobile-only — anchors the style flyout to its own position so it
            slides out right next to the button, regardless of how tall the
            toolbar above happens to be. At md and up the panel is always
            visible instead (see below), so this whole wrapper stays
            hidden. */}
        <div className="relative md:hidden">
          <button
            type="button"
            aria-label="Styles"
            title="Styles"
            aria-pressed={stylePanelVisible}
            disabled={replayActive}
            onClick={() => setStylePanelOpen((open) => !open)}
            className={`pointer-events-auto flex h-11 w-11 items-center justify-center rounded-md shadow disabled:opacity-30 ${
              stylePanelVisible
                ? 'bg-neutral-800 text-white'
                : 'bg-white/90 text-neutral-700'
            }`}
          >
            <Palette size={20} />
          </button>
          {/* Slides out to the right of the button, not down/up — the
              user explicitly didn't want a bottom sheet here. Translucent
              like the other floating panels (not solid white), and no
              "Styles" label — the button itself is the only affordance
              needed; tapping it again closes the flyout. */}
          <div
            className={`absolute left-full top-0 ml-2 origin-left transition-[transform,opacity] duration-200 ${
              stylePanelVisible
                ? 'translate-x-0 opacity-100'
                : 'pointer-events-none -translate-x-2 opacity-0'
            }`}
          >
            {tool === 'text' ? (
              <TextStylePanel style={textStyle} onChange={updateTextStyle} />
            ) : (
              <StylePanel style={style} onChange={updateStyle} />
            )}
          </div>
        </div>
      </div>
      {/* Desktop-only style panel — top offset clears the zoom control. */}
      <div
        className={`absolute left-2 top-[105px] z-[1000] hidden md:block ${
          replayActive ? 'pointer-events-none opacity-40' : ''
        }`}
      >
        {tool === 'text' ? (
          <TextStylePanel style={textStyle} onChange={updateTextStyle} />
        ) : (
          <StylePanel style={style} onChange={updateStyle} />
        )}
      </div>
      {/* Mobile-only top-right cluster: comments toggle, plus — while a
          comment is being replayed — a compact nav strip to its left (the
          full drawer auto-closes on play so it doesn't block the view of
          the focused marker; see onPlay below). Desktop keeps nav inline in
          the sidebar card instead, so this whole cluster stays hidden. */}
      <div className="absolute right-2 top-2 z-[1000] flex items-center gap-2 md:hidden">
        {replayActive && (
          <div className="flex items-center gap-1 rounded-md bg-white/90 px-2 py-1.5 text-sm text-neutral-700 shadow">
            <button
              type="button"
              aria-label="Previous marker"
              disabled={replayIndex <= 0}
              onClick={() => engine?.focusPrev()}
              className="flex h-7 w-7 items-center justify-center rounded hover:bg-neutral-200 disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              {replayIndex + 1}/{replayTotal}
            </span>
            <button
              type="button"
              aria-label="Next marker"
              disabled={replayIndex >= replayTotal - 1}
              onClick={() => engine?.focusNext()}
              className="flex h-7 w-7 items-center justify-center rounded hover:bg-neutral-200 disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <ChevronRight size={16} />
            </button>
            <button
              type="button"
              aria-label="Stop viewing this comment"
              title="Stop"
              onClick={() => engine?.exitReplay()}
              className="flex h-7 w-7 items-center justify-center rounded hover:bg-neutral-200"
            >
              <MessageSquareOff size={16} />
            </button>
          </div>
        )}
        <button
          type="button"
          aria-label="Comments"
          title="Comments"
          onClick={() => setCommentsOpen(true)}
          className="flex h-11 w-11 items-center justify-center rounded-md bg-white/90 text-neutral-700 shadow"
        >
          <MessageSquare size={20} />
        </button>
      </div>
      {/* Backdrop — mobile drawer only, only rendered while open. */}
      {commentsOpen && (
        <div
          className="absolute inset-0 z-[1099] bg-black/30 md:hidden"
          onClick={() => setCommentsOpen(false)}
        />
      )}
      {/* Single instance, slides in as a drawer on mobile; static sidebar
          on desktop (md+) — kept as one element so its draft text/replay
          selection state isn't duplicated across breakpoints. */}
      <div
        className={`absolute right-0 top-0 z-[1100] m-2 h-[calc(100%-1rem)] w-[85vw] max-w-sm transform transition-transform duration-300 ${
          commentsOpen
            ? 'translate-x-0 pointer-events-auto'
            : 'translate-x-full pointer-events-none'
        } md:right-2 md:top-2 md:z-[1000] md:m-0 md:h-[calc(100%-1rem)] md:w-72 md:max-w-none md:translate-x-0 md:pointer-events-auto`}
      >
        <CommentsSidebar
          comments={comments}
          canSave={activeMarkerCount > 0}
          onSave={saveComment}
          onDelete={deleteComment}
          replayActive={replayActive}
          replayIndex={replayIndex}
          replayTotal={replayTotal}
          onPlay={(markers) => {
            // Checked once per tap, not reactively — a resize mid-replay
            // is an edge case not worth a listener for.
            const isMobile = window.innerWidth < MOBILE_BREAKPOINT_PX
            engine?.loadReplay(markers, { keepZoom: isMobile })
            // Closing the drawer is mobile only in effect — on desktop the
            // sidebar ignores this (always visible), see CommentsSidebar's
            // md:translate override.
            setCommentsOpen(false)
          }}
          onExitReplay={() => engine?.exitReplay()}
          onFocusNext={() => engine?.focusNext()}
          onFocusPrev={() => engine?.focusPrev()}
          onClose={() => setCommentsOpen(false)}
        />
      </div>
      <TextInputDialog
        key={pendingText?.key ?? 'closed'}
        open={pendingText !== null}
        onOpenChange={(open) => {
          if (!open) setPendingText(null)
        }}
        onSubmit={(text) => {
          if (pendingText) {
            engine?.addTextMarker(pendingText.anchor, text, pendingText.style)
          }
          setPendingText(null)
        }}
      />
    </div>
  )
}
