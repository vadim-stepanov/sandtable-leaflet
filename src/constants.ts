import type { LatLng, MarkerStyle, TextStyle } from './engine/types'

// Single source of truth for limits and defaults — change them here only.

/** Max saved comments kept in localStorage. */
export const MAX_COMMENTS = 20
/** Max markers in one active session / comment. */
export const MAX_MARKERS_PER_COMMENT = 10
/** Max length of a comment's text. */
export const MAX_COMMENT_TEXT = 300
/** Max length of a single text marker. */
export const MAX_TEXT_MARKER = 120
/** Max points kept in one freehand stroke (after RDP simplification). */
export const MAX_FREEHAND_POINTS = 200
/** RDP simplification tolerance for freehand strokes, in screen pixels. */
export const FREEHAND_SIMPLIFY_EPSILON_PX = 2

/** Map fallback center when geolocation is denied/unavailable — Kyiv. */
export const DEFAULT_CENTER: LatLng = { lat: 50.4501, lng: 30.5234 }
export const DEFAULT_ZOOM = 13
/** How long to wait for navigator.geolocation before falling back, in ms. */
export const GEOLOCATION_TIMEOUT_MS = 8_000

/** localStorage key and schema version for the persisted state. */
export const STORAGE_KEY = 'sandtable:state'
// v2: arrow markers moved their geo anchor from the tail (`base` + pixel
// `tipOffset`) to the head (`tip` + pixel `tailOffset`); old arrows can't be
// converted (their draw-time zoom isn't stored), so a mismatch resets.
export const SCHEMA_VERSION = 2

/** flyToBounds padding when focusing a replayed marker. */
export const REPLAY_FOCUS_PADDING_PX = 60
/** flyToBounds animation duration when focusing a replayed marker, in seconds. */
export const REPLAY_FLY_DURATION_S = 0.5
/**
 * Anchored markers (pin/text/arrow) store a single geo point with no real
 * ground extent — framing just that point makes flyToBounds zoom in to the
 * map's max zoom. This fakes a small ground radius around the anchor so the
 * focus lands at a readable "neighborhood" zoom instead.
 */
export const ANCHOR_FOCUS_RADIUS_METERS = 400
/**
 * Below this width, replay focus keeps the map's current zoom instead of
 * Leaflet's normal fit-to-bounds zoom-in — on small screens that zoom-in
 * felt disorienting between markers. Matches Tailwind's `md` breakpoint
 * used for the rest of the mobile layout (Stage 9).
 */
export const MOBILE_BREAKPOINT_PX = 768

/** Initial style for new shape/arrow markers; the style panel mutates engine state from here. */
export const DEFAULT_MARKER_STYLE: MarkerStyle = {
  color: '#e11d48',
  opacity: 1,
  fill: false,
  strokeWidth: 3,
}

/** Preset color swatches offered by the style panel. */
export const STYLE_COLOR_PALETTE = [
  '#e11d48', // rose
  '#f59e0b', // amber
  '#16a34a', // green
  '#2563eb', // blue
  '#7c3aed', // violet
  '#1f2937', // near-black
] as const

export const STROKE_WIDTH_MIN_PX = 1
export const STROKE_WIDTH_MAX_PX = 10

/** A drag smaller than this (px) is treated as a click, not a marker. */
export const MIN_DRAG_PX = 4

/** Fixed arrowhead half-width for new arrow markers (not user-configurable). */
export const ARROW_HEAD_HALF_WIDTH_PX = 11

/** Initial style for new text markers; the text style panel mutates engine state from here. */
export const DEFAULT_TEXT_STYLE: TextStyle = {
  color: '#1f2937',
  opacity: 1,
  fontSize: 16,
  fontWeight: 'normal',
  fontStyle: 'normal',
  backgroundColor: '#ffffff',
}

export const FONT_SIZE_MIN_PX = 10
export const FONT_SIZE_MAX_PX = 32
