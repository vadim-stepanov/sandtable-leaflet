import { ARROW_HEAD_HALF_WIDTH_PX, MIN_DRAG_PX } from '../../constants'
import { createId } from '../id'
import type { LatLng, Marker, MarkerStyle, Point } from '../types'
import type { Tool, ToolContext } from './tool'

/**
 * Arrow: press = tail (blunt end), release = tip (head). The head is the geo
 * anchor (`tip`) — it's what the arrow points at, so it stays glued to that
 * ground spot. The tail is kept as a pixel offset from the head, so the arrow
 * keeps its on-screen size while panning/zooming (anchored, not geographic).
 * The in-progress `tip`/`tailOffset` are recomputed on every move so the
 * arg-less preview needs no projection.
 */
export class ArrowTool implements Tool {
  private tailGeo: LatLng | null = null // press point (tail), to reproject
  private tip: LatLng | null = null // current head (release side), geo
  private tailOffset: Point | null = null // pixels from head back to tail
  private style: MarkerStyle | null = null

  onPointerDown(p: Point, ctx: ToolContext): void {
    this.style = { ...ctx.style }
    this.tailGeo = ctx.adapter.unproject(p)
    this.tip = this.tailGeo
    this.tailOffset = { x: 0, y: 0 }
  }

  onPointerMove(p: Point, ctx: ToolContext): void {
    if (!this.tailGeo) return
    const tailPx = ctx.adapter.project(this.tailGeo)
    this.tip = ctx.adapter.unproject(p)
    this.tailOffset = { x: tailPx.x - p.x, y: tailPx.y - p.y }
  }

  onPointerUp(p: Point, ctx: ToolContext): Marker | null {
    if (this.tailGeo) this.onPointerMove(p, ctx)
    const marker = this.getPreview()
    this.cancel()
    if (!marker) return null
    return { ...marker, id: createId() }
  }

  getPreview(): Marker | null {
    if (!this.tip || !this.tailOffset || !this.style) return null
    if (Math.hypot(this.tailOffset.x, this.tailOffset.y) < MIN_DRAG_PX) {
      return null
    }
    return {
      type: 'arrow',
      id: 'preview',
      tip: this.tip,
      tailOffset: this.tailOffset,
      baseHalfWidth: ARROW_HEAD_HALF_WIDTH_PX,
      style: this.style,
    }
  }

  cancel(): void {
    this.tailGeo = null
    this.tip = null
    this.tailOffset = null
    this.style = null
  }
}
