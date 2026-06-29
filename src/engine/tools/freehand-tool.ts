import {
  FREEHAND_SIMPLIFY_EPSILON_PX,
  MAX_FREEHAND_POINTS,
  MIN_DRAG_PX,
} from '../../constants'
import { createId } from '../id'
import { simplifyRDP } from '../rdp'
import type { LatLng, Marker, MarkerStyle, Point } from '../types'
import type { Tool, ToolContext } from './tool'

/** Evenly thin a path down to `max` points, keeping the first and last. */
function downsample<T>(points: T[], max: number): T[] {
  if (points.length <= max) return points
  const step = (points.length - 1) / (max - 1)
  return Array.from({ length: max }, (_, i) => points[Math.round(i * step)])
}

/** Freehand stroke: points accumulated in geo coords, simplified on release. */
export class FreehandTool implements Tool {
  private path: LatLng[] = []
  private style: MarkerStyle | null = null

  onPointerDown(p: Point, ctx: ToolContext): void {
    this.style = { ...ctx.style }
    this.path = [ctx.adapter.unproject(p)]
  }

  onPointerMove(p: Point, ctx: ToolContext): void {
    if (this.style) this.path.push(ctx.adapter.unproject(p))
  }

  onPointerUp(p: Point, ctx: ToolContext): Marker | null {
    const style = this.style
    if (!style) {
      this.cancel()
      return null
    }
    const path = [...this.path, ctx.adapter.unproject(p)]
    this.cancel()

    const projected = path.map((pt) => ctx.adapter.project(pt))
    const xs = projected.map((pt) => pt.x)
    const ys = projected.map((pt) => pt.y)
    const tooSmall =
      Math.max(...xs) - Math.min(...xs) < MIN_DRAG_PX &&
      Math.max(...ys) - Math.min(...ys) < MIN_DRAG_PX
    if (tooSmall) return null

    const simplified = simplifyRDP(path, FREEHAND_SIMPLIFY_EPSILON_PX, (pt) =>
      ctx.adapter.project(pt),
    )
    return {
      type: 'freehand',
      id: createId(),
      path: downsample(simplified, MAX_FREEHAND_POINTS),
      style,
    }
  }

  getPreview(): Marker | null {
    if (!this.style || this.path.length < 2) return null
    return {
      type: 'freehand',
      id: 'preview',
      path: this.path,
      style: this.style,
    }
  }

  cancel(): void {
    this.path = []
    this.style = null
  }
}
