import type { LatLng, Marker, Point, TextStyle } from '../types'
import type { Tool, ToolContext } from './tool'

/** Text: click = anchor, then the UI's own dialog collects the text (async —
 * see `requestTextInput`/`textInputRequested`/`addTextMarker`). Fixed pixel size. */
export class TextTool implements Tool {
  private anchor: LatLng | null = null
  private style: TextStyle | null = null

  onPointerDown(p: Point, ctx: ToolContext): void {
    this.style = { ...ctx.textStyle }
    this.anchor = ctx.adapter.unproject(p)
  }

  onPointerMove(p: Point, ctx: ToolContext): void {
    if (this.anchor) this.anchor = ctx.adapter.unproject(p)
  }

  // Never produces a marker directly — the dialog finishes it later via
  // `DrawingEngine.addTextMarker()`, once the user submits or cancels.
  onPointerUp(p: Point, ctx: ToolContext): Marker | null {
    const style = this.style
    if (!style) {
      this.cancel()
      return null
    }
    const anchor = ctx.adapter.unproject(p)
    this.cancel()
    ctx.requestTextInput(anchor, style)
    return null
  }

  // Nothing to preview while the gesture is in progress — the text itself
  // only exists after the (now async, dialog-driven) input step.
  getPreview(): Marker | null {
    return null
  }

  cancel(): void {
    this.anchor = null
    this.style = null
  }
}
