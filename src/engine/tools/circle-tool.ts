import { MIN_DRAG_PX } from '../../constants'
import { haversineMeters } from '../geo'
import { createId } from '../id'
import type { LatLng, Marker, MarkerStyle, Point } from '../types'
import type { Tool, ToolContext } from './tool'

/** Circle: center + radius in meters; scales with zoom. */
export class CircleTool implements Tool {
  private center: LatLng | null = null
  private radiusMeters = 0
  private style: MarkerStyle | null = null

  onPointerDown(p: Point, ctx: ToolContext): void {
    this.style = { ...ctx.style }
    this.center = ctx.adapter.unproject(p)
    this.radiusMeters = 0
  }

  onPointerMove(p: Point, ctx: ToolContext): void {
    if (!this.center) return
    this.radiusMeters = haversineMeters(this.center, ctx.adapter.unproject(p))
  }

  onPointerUp(p: Point, ctx: ToolContext): Marker | null {
    const center = this.center
    const style = this.style
    if (!center || !style) {
      this.cancel()
      return null
    }
    const a = ctx.adapter.project(center)
    const tooSmall = Math.hypot(a.x - p.x, a.y - p.y) < MIN_DRAG_PX
    const radiusMeters = haversineMeters(center, ctx.adapter.unproject(p))
    this.cancel()
    if (tooSmall) return null
    return { type: 'circle', id: createId(), center, radiusMeters, style }
  }

  getPreview(): Marker | null {
    if (!this.center || !this.style) return null
    return {
      type: 'circle',
      id: 'preview',
      center: this.center,
      radiusMeters: this.radiusMeters,
      style: this.style,
    }
  }

  cancel(): void {
    this.center = null
    this.radiusMeters = 0
    this.style = null
  }
}
