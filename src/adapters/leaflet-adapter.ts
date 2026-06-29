import * as L from 'leaflet'
import type { MapAdapter, OverlaySurface } from '../engine'
import type { LatLng, LatLngBounds, Point } from '../engine'

/**
 * Viewport-fixed overlay canvas covering the map container. The engine draws in
 * container pixels (via {@link LeafletAdapter.project}) and repaints on every view
 * change; pan stays glued through continuous `move` redraws. Zoom is instant
 * (`zoomAnimation: false`, see MapView) so each redraw is pixel-correct — no
 * CSS scaling of the canvas, hence no "breathing" of stroke widths / fixed-size
 * symbols during zoom.
 */
class LeafletOverlay implements OverlaySurface {
  readonly canvas: HTMLCanvasElement

  constructor(map: L.Map) {
    const canvas = document.createElement('canvas')
    canvas.style.cssText =
      'position:absolute;inset:0;width:100%;height:100%;z-index:450;pointer-events:none'
    map.getContainer().appendChild(canvas)
    this.canvas = canvas
  }

  /** CSS-pixel size from layout; (re)size the DPR backing store lazily to match. */
  getSize(): { width: number; height: number; dpr: number } {
    const dpr = window.devicePixelRatio || 1
    const width = this.canvas.clientWidth
    const height = this.canvas.clientHeight
    const w = Math.round(width * dpr)
    const h = Math.round(height * dpr)
    if (this.canvas.width !== w) this.canvas.width = w
    if (this.canvas.height !== h) this.canvas.height = h
    return { width, height, dpr }
  }

  destroy(): void {
    this.canvas.remove()
  }
}

/** Leaflet implementation of the library-agnostic {@link MapAdapter} contract. */
export class LeafletAdapter implements MapAdapter {
  private readonly map: L.Map
  private readonly viewHandlers = new Set<() => void>()
  private readonly onMapChange: () => void

  constructor(map: L.Map) {
    this.map = map
    this.onMapChange = () => this.viewHandlers.forEach((h) => h())
    // `move` keeps pan glued; the rest cover zoom / reset / resize.
    this.map.on('move zoom zoomend moveend viewreset resize', this.onMapChange)
  }

  project(p: LatLng): Point {
    const pt = this.map.latLngToContainerPoint(L.latLng(p.lat, p.lng))
    return { x: pt.x, y: pt.y }
  }

  unproject(p: Point): LatLng {
    const ll = this.map.containerPointToLatLng(L.point(p.x, p.y))
    return { lat: ll.lat, lng: ll.lng }
  }

  metersToPixels(meters: number, at: LatLng): number {
    // Pixel length of an east-west ground segment of `meters` at this latitude.
    const dLng = meters / (111_320 * Math.cos((at.lat * Math.PI) / 180))
    const a = this.map.latLngToContainerPoint(L.latLng(at.lat, at.lng))
    const b = this.map.latLngToContainerPoint(L.latLng(at.lat, at.lng + dLng))
    return Math.abs(b.x - a.x)
  }

  onViewChange(handler: () => void): () => void {
    this.viewHandlers.add(handler)
    return () => {
      this.viewHandlers.delete(handler)
    }
  }

  createOverlay(): OverlaySurface {
    return new LeafletOverlay(this.map)
  }

  getEventElement(): HTMLElement {
    return this.map.getContainer()
  }

  setMapInteractive(enabled: boolean): void {
    // Toggle only the navigation gestures this app uses. `scrollWheelZoom` is
    // deliberately left out — it stays disabled (map option) for Leaflet, so we
    // must never re-enable it here.
    const handlers = [
      this.map.dragging,
      this.map.doubleClickZoom,
      this.map.boxZoom,
      this.map.keyboard,
      this.map.touchZoom,
    ]
    for (const h of handlers) {
      if (enabled) h.enable()
      else h.disable()
    }
  }

  flyToBounds(
    bounds: LatLngBounds,
    opts?: { padding?: number; duration?: number; maxZoom?: number },
  ): Promise<void> {
    const pad = opts?.padding ?? 0
    const latLngBounds = L.latLngBounds(
      L.latLng(bounds.sw.lat, bounds.sw.lng),
      L.latLng(bounds.ne.lat, bounds.ne.lng),
    )
    return new Promise((resolve) => {
      this.map.once('moveend', () => resolve())
      this.map.flyToBounds(latLngBounds, {
        padding: [pad, pad],
        duration: opts?.duration,
        maxZoom: opts?.maxZoom,
      })
    })
  }

  setView(center: LatLng, zoom: number): void {
    this.map.setView(L.latLng(center.lat, center.lng), zoom)
  }

  getCenter(): LatLng {
    const c = this.map.getCenter()
    return { lat: c.lat, lng: c.lng }
  }

  getZoom(): number {
    return this.map.getZoom()
  }
}
