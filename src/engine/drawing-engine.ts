import {
  DEFAULT_MARKER_STYLE,
  DEFAULT_TEXT_STYLE,
  MAX_MARKERS_PER_COMMENT,
  MAX_TEXT_MARKER,
  REPLAY_FLY_DURATION_S,
  REPLAY_FOCUS_PADDING_PX,
} from '../constants'
import { CanvasOverlay } from './canvas-overlay'
import { Emitter } from './events'
import type { EngineEvent, EngineEventMap } from './events'
import { markerBounds } from './geo'
import { createId } from './id'
import type { MapAdapter, OverlaySurface } from './MapAdapter'
import { renderMarker } from './render'
import { createTool } from './tools'
import type { Tool, ToolContext } from './tools'
import type {
  LatLng,
  Marker,
  MarkerStyle,
  Point,
  TextStyle,
  ToolKind,
} from './types'

interface ReplayState {
  markers: Marker[]
  index: number
  // Caps focus zoom at whatever the map was already at when replay started —
  // small screens (mobile) make Leaflet's normal fit-to-bounds zoom-in on
  // focus disorienting; decided once per
  // replay session, not re-evaluated per marker.
  keepZoom: boolean
}

/**
 * Owns the active drawing session: current tool, current style, the markers drawn
 * so far, the render loop (via CanvasOverlay) and Pointer Events. Library- and
 * React-agnostic; the UI talks to it through methods and the event emitter.
 */
export class DrawingEngine {
  private readonly adapter: MapAdapter
  private readonly overlay: CanvasOverlay
  private readonly emitter = new Emitter<EngineEventMap>()
  private readonly eventEl: HTMLElement
  private readonly markers: Marker[] = []
  private readonly redoStack: Marker[] = []
  private activeTool: Tool | null = null
  private tool: ToolKind = 'pan'
  private style: MarkerStyle = { ...DEFAULT_MARKER_STYLE }
  private textStyle: TextStyle = { ...DEFAULT_TEXT_STYLE }
  private drawing = false
  // Pins the active gesture to one finger/pointer — a real touchscreen often
  // delivers an incidental second touch mid-gesture (palm, the hand holding
  // the phone). Without this, that second pointer's down/move/up would feed
  // the same tool instance and corrupt or prematurely finish the first
  // finger's marker.
  private activePointerId: number | null = null
  private replay: ReplayState | null = null
  private viewBeforeReplay: { center: LatLng; zoom: number } | null = null

  constructor(adapter: MapAdapter, surface: OverlaySurface) {
    this.adapter = adapter
    this.overlay = new CanvasOverlay(adapter, surface, (ctx) =>
      this.render(ctx),
    )
    this.eventEl = adapter.getEventElement()
    this.eventEl.addEventListener('pointerdown', this.onPointerDown)
    this.eventEl.addEventListener('pointermove', this.onPointerMove)
    this.eventEl.addEventListener('pointerup', this.onPointerUp)
    this.eventEl.addEventListener('pointercancel', this.onPointerCancel)
    this.adapter.setMapInteractive(true) // start in pan mode
  }

  setTool(tool: ToolKind): void {
    // Replay is a read-only view — no tool switch escapes it; exitReplay()
    // first.
    if (this.replay) return
    if (this.drawing) this.finishDrawing(null)
    this.tool = tool
    this.activeTool = createTool(tool)
    // No tool (pan / not-yet-implemented) → the map handles gestures itself.
    this.adapter.setMapInteractive(this.activeTool === null)
    this.eventEl.style.touchAction = this.activeTool ? 'none' : ''
    this.overlay.requestRender()
    this.emitter.emit('toolChanged', { tool })
  }

  getTool(): ToolKind {
    return this.tool
  }

  setStyle(patch: Partial<MarkerStyle>): void {
    this.style = { ...this.style, ...patch }
    this.emitter.emit('styleChanged', { style: this.style })
  }

  getStyle(): MarkerStyle {
    return { ...this.style }
  }

  setTextStyle(patch: Partial<TextStyle>): void {
    this.textStyle = { ...this.textStyle, ...patch }
    this.emitter.emit('styleChanged', { style: this.textStyle })
  }

  getTextStyle(): TextStyle {
    return { ...this.textStyle }
  }

  getActiveMarkers(): Marker[] {
    return [...this.markers]
  }

  isReplayActive(): boolean {
    return this.replay !== null
  }

  undo(): void {
    const marker = this.markers.pop()
    if (!marker) return
    this.redoStack.push(marker)
    this.emitActiveMarkersChanged()
    this.emitHistoryChanged()
    this.overlay.requestRender()
  }

  redo(): void {
    const marker = this.redoStack.pop()
    if (!marker) return
    this.markers.push(marker)
    this.emitActiveMarkersChanged()
    this.emitHistoryChanged()
    this.overlay.requestRender()
  }

  /** Drops the active session and its undo/redo history — used on comment save/load. */
  clearActive(): void {
    if (this.drawing) this.finishDrawing(null)
    this.markers.length = 0
    this.redoStack.length = 0
    this.emitActiveMarkersChanged()
    this.emitHistoryChanged()
    this.overlay.requestRender()
  }

  /**
   * Enters replay: clears the active session (no editing during replay),
   * draws `markers` instead, and focuses the first one.
   * Switching directly to another comment while already replaying keeps the
   * originally saved pre-replay view (so exitReplay returns there, not to
   * whichever comment was on screen just before).
   */
  loadReplay(markers: Marker[], opts?: { keepZoom?: boolean }): void {
    if (!this.replay) {
      this.viewBeforeReplay = {
        center: this.adapter.getCenter(),
        zoom: this.adapter.getZoom(),
      }
    }
    this.clearActive()
    this.setTool('pan') // disables drawing input while `this.replay` is still unset
    this.replay = { markers, index: 0, keepZoom: opts?.keepZoom ?? false }
    this.focusReplayMarker(0)
    this.emitReplayChanged()
    this.overlay.requestRender()
  }

  focusNext(): void {
    if (!this.replay || this.replay.index >= this.replay.markers.length - 1) {
      return
    }
    this.replay.index += 1
    this.focusReplayMarker(this.replay.index)
    this.emitReplayChanged()
  }

  focusPrev(): void {
    if (!this.replay || this.replay.index <= 0) return
    this.replay.index -= 1
    this.focusReplayMarker(this.replay.index)
    this.emitReplayChanged()
  }

  exitReplay(): void {
    if (!this.replay) return
    this.replay = null
    if (this.viewBeforeReplay) {
      this.adapter.setView(
        this.viewBeforeReplay.center,
        this.viewBeforeReplay.zoom,
      )
      this.viewBeforeReplay = null
    }
    this.emitReplayChanged()
    this.overlay.requestRender()
  }

  on<K extends EngineEvent>(
    event: K,
    handler: (payload: EngineEventMap[K]) => void,
  ): () => void {
    return this.emitter.on(event, handler)
  }

  destroy(): void {
    this.eventEl.removeEventListener('pointerdown', this.onPointerDown)
    this.eventEl.removeEventListener('pointermove', this.onPointerMove)
    this.eventEl.removeEventListener('pointerup', this.onPointerUp)
    this.eventEl.removeEventListener('pointercancel', this.onPointerCancel)
    this.eventEl.style.touchAction = ''
    this.overlay.destroy()
    this.emitter.clear()
  }

  private context(): ToolContext {
    return {
      adapter: this.adapter,
      style: this.style,
      textStyle: this.textStyle,
      requestTextInput: (anchor, style) =>
        this.emitter.emit('textInputRequested', { anchor, style }),
    }
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (!this.activeTool || e.button !== 0) return
    // Already mid-gesture with another pointer (e.g. a real touchscreen's
    // incidental second touch) — ignore it; only the pointer that started
    // the gesture drives it.
    if (this.drawing) return
    // Clicks on map UI controls (e.g. Leaflet's zoom buttons) live inside the
    // same event element; let them through instead of starting a draw gesture.
    if (e.target instanceof Element && e.target.closest('a, button')) return
    e.preventDefault()
    this.drawing = true
    this.activePointerId = e.pointerId
    this.eventEl.setPointerCapture(e.pointerId)
    this.activeTool.onPointerDown(this.point(e), this.context())
    this.overlay.requestRender()
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.drawing || !this.activeTool) return
    if (e.pointerId !== this.activePointerId) return
    this.activeTool.onPointerMove(this.point(e), this.context())
    this.overlay.requestRender()
  }

  private onPointerUp = (e: PointerEvent): void => {
    if (!this.drawing || !this.activeTool) return
    if (e.pointerId !== this.activePointerId) return
    const marker = this.activeTool.onPointerUp(this.point(e), this.context())
    if (this.eventEl.hasPointerCapture(e.pointerId)) {
      this.eventEl.releasePointerCapture(e.pointerId)
    }
    this.finishDrawing(marker)
  }

  private onPointerCancel = (e: PointerEvent): void => {
    if (!this.drawing) return
    if (e.pointerId !== this.activePointerId) return
    this.activeTool?.cancel()
    this.finishDrawing(null)
  }

  private finishDrawing(marker: Marker | null): void {
    this.drawing = false
    this.activePointerId = null
    if (marker) this.addMarkerToSession(marker)
    this.overlay.requestRender()
  }

  private addMarkerToSession(marker: Marker): void {
    if (this.markers.length >= MAX_MARKERS_PER_COMMENT) return
    this.markers.push(marker)
    // A new marker starts a fresh branch of history — the old redo stack no
    // longer applies.
    this.redoStack.length = 0
    this.emitActiveMarkersChanged()
    this.emitHistoryChanged()
  }

  /**
   * Finishes a text marker collected asynchronously by the UI's own dialog
   * (see `textInputRequested`) instead of through the normal press-drag-
   * release gesture. No-op during replay (no editing) or if the text is
   * empty after trimming.
   */
  addTextMarker(anchor: LatLng, text: string, style: TextStyle): void {
    if (this.replay) return
    const trimmed = text.trim().slice(0, MAX_TEXT_MARKER)
    if (!trimmed) return
    this.addMarkerToSession({
      type: 'text',
      id: createId(),
      anchor,
      text: trimmed,
      style,
    })
    this.overlay.requestRender()
  }

  private emitActiveMarkersChanged(): void {
    this.emitter.emit('activeMarkersChanged', {
      markers: [...this.markers],
      count: this.markers.length,
    })
  }

  private emitHistoryChanged(): void {
    this.emitter.emit('historyChanged', {
      canUndo: this.markers.length > 0,
      canRedo: this.redoStack.length > 0,
    })
  }

  private focusReplayMarker(index: number): void {
    const marker = this.replay?.markers[index]
    if (!marker) return
    void this.adapter.flyToBounds(markerBounds(marker), {
      padding: REPLAY_FOCUS_PADDING_PX,
      duration: REPLAY_FLY_DURATION_S,
      maxZoom: this.replay?.keepZoom ? this.adapter.getZoom() : undefined,
    })
  }

  private emitReplayChanged(): void {
    this.emitter.emit('replayChanged', {
      active: this.replay !== null,
      index: this.replay?.index ?? 0,
      total: this.replay?.markers.length ?? 0,
    })
  }

  private render(ctx: CanvasRenderingContext2D): void {
    const markers = this.replay?.markers ?? this.markers
    for (const m of markers) renderMarker(ctx, m, this.adapter)
    if (!this.replay) {
      const preview = this.activeTool?.getPreview()
      if (preview) renderMarker(ctx, preview, this.adapter)
    }
  }

  private point(e: PointerEvent): Point {
    const r = this.eventEl.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
}
