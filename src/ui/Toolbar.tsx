import {
  Hand,
  Square,
  Circle,
  Pencil,
  MapPin,
  Type,
  ArrowUpRight,
  Undo2,
  Redo2,
  type LucideIcon,
} from 'lucide-react'
import type { ToolKind } from '../engine'

const TOOLS: { kind: ToolKind; label: string; icon: LucideIcon }[] = [
  { kind: 'pan', label: 'Pan', icon: Hand },
  { kind: 'rect', label: 'Rectangle', icon: Square },
  { kind: 'circle', label: 'Circle', icon: Circle },
  { kind: 'freehand', label: 'Freehand', icon: Pencil },
  { kind: 'pin', label: 'Pin', icon: MapPin },
  { kind: 'text', label: 'Text', icon: Type },
  { kind: 'arrow', label: 'Arrow', icon: ArrowUpRight },
]

export function Toolbar({
  tool,
  onSelect,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}: {
  tool: ToolKind
  onSelect: (kind: ToolKind) => void
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
}) {
  return (
    <div
      role="toolbar"
      aria-label="Drawing tools"
      className="flex flex-col gap-1 rounded-md bg-white/90 p-1 shadow md:flex-row"
    >
      {TOOLS.map(({ kind, label, icon: Icon }) => (
        <button
          key={kind}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={tool === kind}
          onClick={() => onSelect(kind)}
          className={`flex h-11 w-11 items-center justify-center rounded md:h-9 md:w-9 ${
            tool === kind
              ? 'bg-neutral-800 text-white'
              : 'bg-transparent text-neutral-700 hover:bg-neutral-200'
          }`}
        >
          <Icon size={18} />
        </button>
      ))}
      <div className="my-1 h-px w-full bg-neutral-300 md:my-0 md:mx-1 md:h-auto md:w-px md:self-stretch" />
      <button
        type="button"
        title="Undo"
        aria-label="Undo"
        disabled={!canUndo}
        onClick={onUndo}
        className="flex h-11 w-11 items-center justify-center rounded text-neutral-700 hover:bg-neutral-200 disabled:opacity-30 disabled:hover:bg-transparent md:h-9 md:w-9"
      >
        <Undo2 size={18} />
      </button>
      <button
        type="button"
        title="Redo"
        aria-label="Redo"
        disabled={!canRedo}
        onClick={onRedo}
        className="flex h-11 w-11 items-center justify-center rounded text-neutral-700 hover:bg-neutral-200 disabled:opacity-30 disabled:hover:bg-transparent md:h-9 md:w-9"
      >
        <Redo2 size={18} />
      </button>
    </div>
  )
}
