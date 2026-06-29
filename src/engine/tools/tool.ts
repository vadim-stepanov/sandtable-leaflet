import type { MapAdapter } from '../MapAdapter'
import type { LatLng, Marker, MarkerStyle, Point, TextStyle } from '../types'

/** What a tool needs while handling a gesture. */
export interface ToolContext {
  adapter: MapAdapter
  style: MarkerStyle
  textStyle: TextStyle
  /** Defer text-marker creation to the UI (text tool only) — emits
   * `textInputRequested` instead of finishing the marker synchronously. */
  requestTextInput: (anchor: LatLng, style: TextStyle) => void
}

/**
 * A drawing tool: turns a press-drag-release gesture into one Marker. Points are
 * container pixels; the tool converts to world coords via `ctx.adapter`.
 */
export interface Tool {
  onPointerDown(p: Point, ctx: ToolContext): void
  onPointerMove(p: Point, ctx: ToolContext): void
  /** Finalize the gesture; return the marker, or null to discard it. */
  onPointerUp(p: Point, ctx: ToolContext): Marker | null
  /** In-progress marker to render while drawing (null when idle). */
  getPreview(): Marker | null
  /** Abort the current gesture without producing a marker. */
  cancel(): void
}
