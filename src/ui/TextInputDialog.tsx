import { useState } from 'react'
import { MAX_TEXT_MARKER } from '../constants'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '../components/ui/alert-dialog'

/**
 * Collects the text for a new text marker — replaces the native
 * `window.prompt()` the text tool used to call directly (engine-side dialogs
 * aren't an option: the engine never imports React). Controlled only; the
 * caller owns `open` (closing on Cancel/Escape discards the pending marker).
 *
 * Render with a fresh `key` per anchor (see MapView) — that's how the draft
 * text resets between markers, instead of a setState-in-effect.
 */
export function TextInputDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (text: string) => void
}) {
  const [text, setText] = useState('')
  const trimmed = text.trim()

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogTitle>Add text</AlertDialogTitle>
        <AlertDialogDescription>
          Text for this marker, shown on the map.
        </AlertDialogDescription>
        <textarea
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_TEXT_MARKER))}
          maxLength={MAX_TEXT_MARKER}
          rows={3}
          className="mt-2 w-full resize-none rounded border border-neutral-300 p-1.5 text-sm"
        />
        <div className="mt-1 text-right text-xs text-neutral-400">
          {text.length}/{MAX_TEXT_MARKER}
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={!trimmed}
            onClick={() => onSubmit(trimmed)}
            className="bg-neutral-800 hover:bg-neutral-900 disabled:opacity-30"
          >
            Add
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
