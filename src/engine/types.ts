// Domain types — the frozen contract carried forward to projects #2/#3.
// Geometry primitives, marker union, and the persisted data model.

/** Geographic coordinate (WGS84). */
export interface LatLng {
  lat: number
  lng: number
}

/** Pixel point in the map container's coordinate space. */
export interface Point {
  x: number
  y: number
}

/** Geographic bounding box (south-west / north-east corners). */
export interface LatLngBounds {
  sw: LatLng
  ne: LatLng
}

export type MarkerId = string
export type CommentId = string

export type ToolKind =
  | 'rect'
  | 'circle'
  | 'arrow'
  | 'pin'
  | 'text'
  | 'freehand'
  | 'pan'

export interface MarkerStyle {
  color: string
  opacity: number // 0..1
  fill: boolean // shapes / arrow
  strokeWidth: number // px
}

export interface TextStyle {
  color: string
  opacity: number // 0..1
  fontSize: number // px
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  backgroundColor: string | null // null = no background
}

// Geographic markers — geometry stored in geo coords, scales with zoom.
export interface RectMarker {
  type: 'rect'
  id: MarkerId
  corners: [LatLng, LatLng]
  style: MarkerStyle
}
export interface CircleMarker {
  type: 'circle'
  id: MarkerId
  center: LatLng
  radiusMeters: number
  style: MarkerStyle
}
export interface FreehandMarker {
  type: 'freehand'
  id: MarkerId
  path: LatLng[]
  style: MarkerStyle
}

// Anchored markers — one geo anchor + pixel geometry, fixed pixel size.
export interface PinMarker {
  type: 'pin'
  id: MarkerId
  anchor: LatLng
  style: Pick<MarkerStyle, 'color' | 'opacity'>
}
export interface TextMarker {
  type: 'text'
  id: MarkerId
  anchor: LatLng
  text: string
  style: TextStyle
}
export interface ArrowMarker {
  type: 'arrow'
  id: MarkerId
  tip: LatLng // head (where the arrow points) — the geo anchor
  tailOffset: Point // pixels from the head back to the tail
  baseHalfWidth: number // pixels — half-width at the tail's blunt base
  style: MarkerStyle
}

export type Marker =
  | RectMarker
  | CircleMarker
  | FreehandMarker
  | PinMarker
  | TextMarker
  | ArrowMarker

export interface Comment {
  id: CommentId
  text: string
  createdAt: number // epoch ms
  markers: Marker[]
}

export interface PersistedState {
  schemaVersion: number
  comments: Comment[]
}
