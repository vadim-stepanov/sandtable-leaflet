import { STYLE_COLOR_PALETTE } from '../constants'

export function ColorSwatches({
  value,
  onChange,
  label = 'Color',
}: {
  value: string
  onChange: (color: string) => void
  label?: string
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {STYLE_COLOR_PALETTE.map((color) => (
        <button
          key={color}
          type="button"
          title={color}
          aria-label={`${label} ${color}`}
          aria-pressed={value === color}
          onClick={() => onChange(color)}
          className={`h-6 w-6 rounded-full border-2 ${
            value === color ? 'border-neutral-800' : 'border-transparent'
          }`}
          style={{ backgroundColor: color }}
        />
      ))}
      <input
        type="color"
        aria-label={`Custom ${label.toLowerCase()}`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-6 w-6 cursor-pointer rounded-full border-2 border-transparent bg-transparent p-0"
      />
    </div>
  )
}
