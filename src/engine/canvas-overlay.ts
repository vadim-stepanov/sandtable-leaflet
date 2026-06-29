import type { MapAdapter, OverlaySurface } from './MapAdapter'

/** Draws one frame. Coordinates are CSS pixels (DPR scaling is applied by the overlay). */
export type RenderFn = (
  ctx: CanvasRenderingContext2D,
  adapter: MapAdapter,
) => void

/**
 * Drives drawing on the adapter's glued {@link OverlaySurface}: redraws coalesced
 * via requestAnimationFrame on every view change. The map is the substrate; we
 * reproject geometry from world coords and repaint the whole overlay each time.
 */
export class CanvasOverlay {
  private readonly adapter: MapAdapter
  private readonly surface: OverlaySurface
  private render: RenderFn
  private readonly ctx: CanvasRenderingContext2D
  private readonly unsubscribe: () => void
  private rafId: number | null = null
  private destroyed = false

  constructor(adapter: MapAdapter, surface: OverlaySurface, render: RenderFn) {
    this.adapter = adapter
    this.surface = surface
    this.render = render

    const ctx = surface.canvas.getContext('2d')
    if (!ctx) throw new Error('CanvasOverlay: 2D context unavailable')
    this.ctx = ctx

    this.unsubscribe = adapter.onViewChange(() => this.requestRender())
    this.requestRender() // first paint (surface is already sized by the adapter)
  }

  /** Schedule a redraw on the next animation frame (coalesces bursts of view changes). */
  requestRender(): void {
    if (this.destroyed || this.rafId !== null) return
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null
      this.draw()
    })
  }

  /** Swap the render function (e.g. active session ↔ comment replay) and repaint. */
  setRenderFn(render: RenderFn): void {
    this.render = render
    this.requestRender()
  }

  private draw(): void {
    if (this.destroyed) return
    const { width, height, dpr } = this.surface.getSize()
    // Draw in CSS pixels; the backing store is scaled by DPR for crisp lines.
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.ctx.clearRect(0, 0, width, height)
    this.render(this.ctx, this.adapter)
  }

  destroy(): void {
    this.destroyed = true
    if (this.rafId !== null) cancelAnimationFrame(this.rafId)
    this.unsubscribe()
  }
}
