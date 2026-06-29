import type { LatLng, LatLngBounds, Point } from './types'

/**
 * The drawing surface covering the map container. The adapter creates it and
 * reports its current size (DPR-aware); the engine draws on it and repaints on
 * every {@link MapAdapter.onViewChange}. The surface is viewport-fixed — the
 * overlay stays glued because we reproject from world coords each redraw, so
 * pixel sizes (stroke width, anchored symbols) never distort during zoom.
 */
export interface OverlaySurface {
  readonly canvas: HTMLCanvasElement
  /** Logical drawing size (CSS px) and the DPR the backing store is scaled by. */
  getSize(): { width: number; height: number; dpr: number }
  destroy(): void
}

/**
 * Thin abstraction over the underlying map library. The drawing engine depends
 * only on this interface; each map library (Leaflet / MapLibre / OpenLayers)
 * ships its own implementation. This contract is frozen across the series.
 */
export interface MapAdapter {
  /** Project a geo coordinate to a container pixel in the current view. */
  project(p: LatLng): Point
  /** Inverse of {@link project}. */
  unproject(p: Point): LatLng

  /** Pixel length of `meters` on the ground at a given location (for circles). */
  metersToPixels(meters: number, at: LatLng): number

  /**
   * Subscribe to view changes that require an overlay redraw (settled pan/zoom,
   * reset, resize). Continuous pan/zoom stay glued via the overlay surface, not
   * by redrawing every frame. Returns an unsubscribe function.
   */
  onViewChange(handler: () => void): () => void

  /** Create the glued drawing surface (see {@link OverlaySurface}). */
  createOverlay(): OverlaySurface

  /** DOM element to attach the drawing layer's Pointer Events to. */
  getEventElement(): HTMLElement

  /** Toggle the map's own gestures (drag / scroll-zoom) while drawing. */
  setMapInteractive(enabled: boolean): void

  /** Animate the view to fit the given bounds (comment navigation). */
  flyToBounds(
    bounds: LatLngBounds,
    opts?: { padding?: number; duration?: number; maxZoom?: number },
  ): Promise<void>

  /** Initialize the view (geolocation / fallback). */
  setView(center: LatLng, zoom: number): void
  getCenter(): LatLng
  getZoom(): number
}
