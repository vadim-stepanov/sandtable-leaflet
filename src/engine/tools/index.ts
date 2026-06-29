import type { ToolKind } from '../types'
import { ArrowTool } from './arrow-tool'
import { CircleTool } from './circle-tool'
import { FreehandTool } from './freehand-tool'
import { PinTool } from './pin-tool'
import { RectTool } from './rect-tool'
import { TextTool } from './text-tool'
import type { Tool } from './tool'

export type { Tool, ToolContext } from './tool'

/** Build the tool for a kind, or null for `pan` (the map handles gestures itself). */
export function createTool(kind: ToolKind): Tool | null {
  switch (kind) {
    case 'rect':
      return new RectTool()
    case 'circle':
      return new CircleTool()
    case 'freehand':
      return new FreehandTool()
    case 'pin':
      return new PinTool()
    case 'text':
      return new TextTool()
    case 'arrow':
      return new ArrowTool()
    default:
      return null
  }
}
