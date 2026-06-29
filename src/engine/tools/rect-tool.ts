import { MIN_DRAG_PX } from '../../constants'
import { createId } from '../id'
import type { LatLng, Marker, MarkerStyle, Point } from '../types'
import type { Tool, ToolContext } from './tool'

/** Rectangle: two opposite corners stored in geo coords; scales with zoom. */
export class RectTool implements Tool {
  private c1: LatLng | null = null
  private c2: LatLng | null = null
  private style: MarkerStyle | null = null

  onPointerDown(p: Point, ctx: ToolContext): void {
    this.style = { ...ctx.style }
    this.c1 = ctx.adapter.unproject(p)
    this.c2 = this.c1
  }

  onPointerMove(p: Point, ctx: ToolContext): void {
    if (this.c1) this.c2 = ctx.adapter.unproject(p)
  }

  onPointerUp(p: Point, ctx: ToolContext): Marker | null {
    const c1 = this.c1
    const style = this.style
    if (!c1 || !style) {
      this.cancel()
      return null
    }
    const c2 = ctx.adapter.unproject(p)
    const a = ctx.adapter.project(c1)
    const b = ctx.adapter.project(c2)
    this.cancel()
    const tooSmall =
      Math.abs(a.x - b.x) < MIN_DRAG_PX && Math.abs(a.y - b.y) < MIN_DRAG_PX
    if (tooSmall) return null
    return { type: 'rect', id: createId(), corners: [c1, c2], style }
  }

  getPreview(): Marker | null {
    if (!this.c1 || !this.c2 || !this.style) return null
    return {
      type: 'rect',
      id: 'preview',
      corners: [this.c1, this.c2],
      style: this.style,
    }
  }

  cancel(): void {
    this.c1 = null
    this.c2 = null
    this.style = null
  }
}
