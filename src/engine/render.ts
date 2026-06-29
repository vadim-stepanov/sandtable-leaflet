import type { MapAdapter } from './MapAdapter'
import type {
  ArrowMarker,
  CircleMarker,
  FreehandMarker,
  Marker,
  PinMarker,
  Point,
  RectMarker,
  TextMarker,
} from './types'

/** Pin silhouette: fixed pixel teardrop, tip-to-circle-top distance. */
const PIN_HEIGHT_PX = 31
const PIN_RADIUS_PX = 9

/** Padding around the text glyphs for the optional text background box. */
const TEXT_BACKGROUND_PADDING_PX = 4

const SQRT3 = Math.sqrt(3)

/** Axis-aligned pixel rectangle from two opposite corner points. */
export function pixelRect(
  a: Point,
  b: Point,
): { x: number; y: number; w: number; h: number } {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  }
}

/** Draw a single marker by reprojecting its world geometry to the current view. */
export function renderMarker(
  ctx: CanvasRenderingContext2D,
  marker: Marker,
  adapter: MapAdapter,
): void {
  switch (marker.type) {
    case 'rect':
      renderRect(ctx, marker, adapter)
      break
    case 'circle':
      renderCircle(ctx, marker, adapter)
      break
    case 'freehand':
      renderFreehand(ctx, marker, adapter)
      break
    case 'pin':
      renderPin(ctx, marker, adapter)
      break
    case 'text':
      renderText(ctx, marker, adapter)
      break
    case 'arrow':
      renderArrow(ctx, marker, adapter)
      break
    default:
      break
  }
}

function renderRect(
  ctx: CanvasRenderingContext2D,
  m: RectMarker,
  adapter: MapAdapter,
): void {
  const { x, y, w, h } = pixelRect(
    adapter.project(m.corners[0]),
    adapter.project(m.corners[1]),
  )
  ctx.save()
  if (m.style.fill) {
    ctx.globalAlpha = m.style.opacity * 0.2
    ctx.fillStyle = m.style.color
    ctx.fillRect(x, y, w, h)
  }
  ctx.globalAlpha = m.style.opacity
  ctx.lineWidth = m.style.strokeWidth
  ctx.strokeStyle = m.style.color
  ctx.strokeRect(x, y, w, h)
  ctx.restore()
}

function renderCircle(
  ctx: CanvasRenderingContext2D,
  m: CircleMarker,
  adapter: MapAdapter,
): void {
  const center = adapter.project(m.center)
  const radius = adapter.metersToPixels(m.radiusMeters, m.center)
  ctx.save()
  if (m.style.fill) {
    ctx.globalAlpha = m.style.opacity * 0.2
    ctx.fillStyle = m.style.color
    ctx.beginPath()
    ctx.arc(center.x, center.y, radius, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = m.style.opacity
  ctx.lineWidth = m.style.strokeWidth
  ctx.strokeStyle = m.style.color
  ctx.beginPath()
  ctx.arc(center.x, center.y, radius, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function renderFreehand(
  ctx: CanvasRenderingContext2D,
  m: FreehandMarker,
  adapter: MapAdapter,
): void {
  if (m.path.length < 2) return
  const points = m.path.map((p) => adapter.project(p))
  ctx.save()
  ctx.globalAlpha = m.style.opacity
  ctx.lineWidth = m.style.strokeWidth
  ctx.strokeStyle = m.style.color
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y)
  ctx.stroke()
  ctx.restore()
}

/**
 * Where the pin's tail meets its head circle: the two points, as seen from
 * the tip, where a line is tangent to the circle (so the tail meets the
 * circle smoothly instead of overlapping it).
 */
export function pinTangent(
  tip: Point,
  radius: number,
  height: number,
): { center: Point; angle1: number; angle2: number } {
  const centerDist = height - radius
  const center = { x: tip.x, y: tip.y - centerDist }
  const theta = Math.acos(radius / centerDist)
  return { center, angle1: Math.PI / 2 - theta, angle2: Math.PI / 2 + theta }
}

function renderPin(
  ctx: CanvasRenderingContext2D,
  m: PinMarker,
  adapter: MapAdapter,
): void {
  const tip = adapter.project(m.anchor)
  const r = PIN_RADIUS_PX
  const { center, angle1, angle2 } = pinTangent(tip, r, PIN_HEIGHT_PX)
  const t1 = {
    x: center.x + r * Math.cos(angle1),
    y: center.y + r * Math.sin(angle1),
  }

  ctx.save()
  ctx.globalAlpha = m.style.opacity
  ctx.fillStyle = m.style.color
  ctx.beginPath()
  ctx.moveTo(tip.x, tip.y)
  ctx.lineTo(t1.x, t1.y)
  // Long way around the circle (over the top), back to the tip via closePath.
  ctx.arc(center.x, center.y, r, angle1, angle2, true)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

function renderText(
  ctx: CanvasRenderingContext2D,
  m: TextMarker,
  adapter: MapAdapter,
): void {
  const pos = adapter.project(m.anchor)
  ctx.save()
  ctx.font = `${m.style.fontStyle} ${m.style.fontWeight} ${m.style.fontSize}px sans-serif`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'

  if (m.style.backgroundColor) {
    const width = ctx.measureText(m.text).width
    const pad = TEXT_BACKGROUND_PADDING_PX
    ctx.globalAlpha = m.style.opacity
    ctx.fillStyle = m.style.backgroundColor
    ctx.fillRect(
      pos.x - pad,
      pos.y - m.style.fontSize / 2 - pad,
      width + pad * 2,
      m.style.fontSize + pad * 2,
    )
  }

  ctx.globalAlpha = m.style.opacity
  ctx.fillStyle = m.style.color
  ctx.fillText(m.text, pos.x, pos.y)
  ctx.restore()
}

/** How much of the head's half-width the tail keeps at the head's base line. */
const ARROW_TAIL_NECK_RATIO = 0.35
/** Notch depth as a fraction of the head's own (equilateral) length. */
const ARROW_NOTCH_DEPTH_RATIO = 0.7

/**
 * Arrow silhouette: an elongated tail (wide blunt base at `base`, tapering
 * the rest of the way) and an equilateral head sharing the tail's apex at
 * `tip` (100% penetration), plus a triangular notch cut into the tail's
 * back edge (military-map style), sized like the head. The tail keeps a
 * "neck" width at the head's base line instead of tapering uniformly over
 * the whole length — otherwise, on long arrows, it would already be a
 * sliver by the time it reaches the head and the flare would be
 * imperceptible. Drawing the tail and head as overlapping sub-paths in one
 * fill (nonzero winding) gives the visual union with no seam — no need to
 * compute the triangles' intersection point.
 */
export function arrowGeometry(
  base: Point,
  tip: Point,
  headHalfWidth: number,
): {
  headLeft: Point
  headRight: Point
  tailBaseLeft: Point
  tailBaseRight: Point
  tailNeckLeft: Point
  tailNeckRight: Point
  tailNotch: Point
} {
  const axis = { x: tip.x - base.x, y: tip.y - base.y }
  const length = Math.hypot(axis.x, axis.y)
  const u =
    length === 0 ? { x: 1, y: 0 } : { x: axis.x / length, y: axis.y / length }
  const n = { x: -u.y, y: u.x }

  // Shrink the head to fit very short drags instead of overshooting the base.
  const w = Math.min(headHalfWidth, length / SQRT3)
  const headLength = w * SQRT3
  const head = { x: tip.x - u.x * headLength, y: tip.y - u.y * headLength }
  const neckWidth = w * ARROW_TAIL_NECK_RATIO
  // Equilateral proportions of the head, cut into the back edge.
  const notchDepth = Math.min(
    headLength * ARROW_NOTCH_DEPTH_RATIO,
    length - headLength,
  )
  const notch = { x: base.x + u.x * notchDepth, y: base.y + u.y * notchDepth }

  const offset = (p: Point, width: number, sign: 1 | -1): Point => ({
    x: p.x + sign * n.x * width,
    y: p.y + sign * n.y * width,
  })

  return {
    headLeft: offset(head, w, 1),
    headRight: offset(head, w, -1),
    tailBaseLeft: offset(base, w, 1),
    tailBaseRight: offset(base, w, -1),
    tailNeckLeft: offset(head, neckWidth, 1),
    tailNeckRight: offset(head, neckWidth, -1),
    tailNotch: notch,
  }
}

function renderArrow(
  ctx: CanvasRenderingContext2D,
  m: ArrowMarker,
  adapter: MapAdapter,
): void {
  const tipPx = adapter.project(m.tip)
  const basePx = { x: tipPx.x + m.tailOffset.x, y: tipPx.y + m.tailOffset.y }
  const g = arrowGeometry(basePx, tipPx, m.baseHalfWidth)

  ctx.save()
  ctx.globalAlpha = m.style.opacity
  ctx.fillStyle = m.style.color
  ctx.beginPath()
  ctx.moveTo(g.tailBaseLeft.x, g.tailBaseLeft.y)
  ctx.lineTo(g.tailNeckLeft.x, g.tailNeckLeft.y)
  ctx.lineTo(tipPx.x, tipPx.y)
  ctx.lineTo(g.tailNeckRight.x, g.tailNeckRight.y)
  ctx.lineTo(g.tailBaseRight.x, g.tailBaseRight.y)
  ctx.lineTo(g.tailNotch.x, g.tailNotch.y)
  ctx.closePath()
  ctx.moveTo(g.headLeft.x, g.headLeft.y)
  ctx.lineTo(tipPx.x, tipPx.y)
  ctx.lineTo(g.headRight.x, g.headRight.y)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}
