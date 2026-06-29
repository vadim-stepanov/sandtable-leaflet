import { createId } from '../id'
import type { LatLng, Marker, MarkerStyle, Point } from '../types'
import type { Tool, ToolContext } from './tool'

type PinStyle = Pick<MarkerStyle, 'color' | 'opacity'>

/** Pin: a single click drops an anchor (the drop's tip); fixed pixel size. */
export class PinTool implements Tool {
  private anchor: LatLng | null = null
  private style: PinStyle | null = null

  onPointerDown(p: Point, ctx: ToolContext): void {
    this.style = { color: ctx.style.color, opacity: ctx.style.opacity }
    this.anchor = ctx.adapter.unproject(p)
  }

  onPointerMove(p: Point, ctx: ToolContext): void {
    if (this.anchor) this.anchor = ctx.adapter.unproject(p)
  }

  onPointerUp(p: Point, ctx: ToolContext): Marker | null {
    const style = this.style
    if (!style) {
      this.cancel()
      return null
    }
    const anchor = ctx.adapter.unproject(p)
    this.cancel()
    return { type: 'pin', id: createId(), anchor, style }
  }

  getPreview(): Marker | null {
    if (!this.anchor || !this.style) return null
    return {
      type: 'pin',
      id: 'preview',
      anchor: this.anchor,
      style: this.style,
    }
  }

  cancel(): void {
    this.anchor = null
    this.style = null
  }
}
