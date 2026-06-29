import { useState } from 'react'
import { ChevronLeft, ChevronRight, Trash2, X } from 'lucide-react'
import { MAX_COMMENT_TEXT, MAX_COMMENTS } from '../constants'
import type { Comment, CommentId, Marker } from '../engine/types'
import { formatCommentDate } from '../format'
import { ConfirmDialog } from './ConfirmDialog'
import type { AddCommentResult } from './useComments'

export function CommentsSidebar({
  comments,
  canSave,
  onSave,
  onDelete,
  replayActive,
  replayIndex,
  replayTotal,
  onPlay,
  onExitReplay,
  onFocusNext,
  onFocusPrev,
  onClose,
}: {
  comments: Comment[]
  canSave: boolean
  onSave: (text: string) => AddCommentResult
  onDelete: (id: CommentId) => void
  replayActive: boolean
  replayIndex: number
  replayTotal: number
  onPlay: (markers: Marker[]) => void
  onExitReplay: () => void
  onFocusNext: () => void
  onFocusPrev: () => void
  onClose?: () => void
}) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  // Which card *asked* to play — only meaningful while replay is actually
  // active. Exit can also be triggered from outside (e.g. the mobile nav
  // strip's stop button), so gating on replayActive here (a derived read,
  // not a synced copy) keeps the highlight correct without an effect.
  const [replayingId, setReplayingId] = useState<CommentId | null>(null)
  const activeId = replayActive ? replayingId : null
  const [pendingReplay, setPendingReplay] = useState<Comment | null>(null)
  const atLimit = comments.length >= MAX_COMMENTS

  const handleSave = (): void => {
    const trimmed = text.trim()
    if (!trimmed) return
    const result = onSave(trimmed)
    if (result.ok) {
      setText('')
      setError(null)
      return
    }
    setError(
      result.reason === 'limit'
        ? `Limit reached: max ${MAX_COMMENTS} saved comments`
        : 'Browser storage is full — delete an old comment to free space',
    )
  }

  // Click a comment to play it; click it again to stop — a toggle, not a
  // separate exit button (works the same on touch and mouse). Replaying
  // discards the active session, so unsaved markers need a confirm first.
  const handleSelect = (c: Comment): void => {
    if (activeId === c.id) {
      onExitReplay()
      setReplayingId(null)
      return
    }
    if (canSave) {
      setPendingReplay(c)
      return
    }
    onPlay(c.markers)
    setReplayingId(c.id)
  }

  const confirmReplay = (): void => {
    if (!pendingReplay) return
    onPlay(pendingReplay.markers)
    setReplayingId(pendingReplay.id)
    setPendingReplay(null)
  }

  return (
    <div className="flex h-full w-full flex-col gap-2 overflow-hidden rounded-md bg-white/90 p-2 shadow md:w-72">
      {onClose && (
        <div className="flex items-center justify-between md:hidden">
          <span className="text-sm font-medium text-neutral-700">Comments</span>
          <button
            type="button"
            aria-label="Close comments"
            title="Close"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded text-neutral-600 hover:bg-neutral-200"
          >
            <X size={18} />
          </button>
        </div>
      )}
      <div className="flex flex-col gap-1">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX_COMMENT_TEXT))}
          disabled={!canSave || atLimit}
          placeholder={
            canSave ? 'Comment on these markers…' : 'Draw a marker to save'
          }
          maxLength={MAX_COMMENT_TEXT}
          rows={3}
          className="resize-none rounded border border-neutral-300 p-1.5 text-sm disabled:bg-neutral-100"
        />
        <div className="flex items-center justify-between">
          <span className="text-xs text-neutral-400">
            {text.length}/{MAX_COMMENT_TEXT}
          </span>
          <button
            type="button"
            disabled={!canSave || atLimit || !text.trim()}
            onClick={handleSave}
            className="rounded bg-neutral-800 px-3 py-1 text-sm text-white disabled:opacity-30"
          >
            Save
          </button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
      <ul className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {comments.length === 0 && (
          <li className="text-sm text-neutral-400">No comments yet</li>
        )}
        {comments.map((c) => {
          const isPlaying = activeId === c.id
          return (
            <li
              key={c.id}
              onClick={() => handleSelect(c)}
              // Fixed border width on both states — only the color changes —
              // so toggling never shifts layout ("breathing").
              className={`flex cursor-pointer flex-col gap-1 rounded border p-1.5 text-sm ${
                isPlaying
                  ? 'border-neutral-800 bg-neutral-50'
                  : 'border-neutral-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className="line-clamp-2 min-w-0 flex-1 break-words">
                  {c.text}
                </p>
                <div onClick={(e) => e.stopPropagation()}>
                  <ConfirmDialog
                    trigger={
                      <button
                        type="button"
                        disabled={activeId !== null}
                        aria-label="Delete comment"
                        title="Delete"
                        className="shrink-0 rounded p-1 text-neutral-500 hover:bg-neutral-200 hover:text-red-600 disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        <Trash2 size={16} />
                      </button>
                    }
                    title="Delete this comment?"
                    description="This cannot be undone — the comment and its markers will be removed."
                    confirmLabel="Delete"
                    onConfirm={() => onDelete(c.id)}
                  />
                </div>
              </div>
              {/* Fixed row height in both states — a date and a nav strip
                  render at slightly different natural heights otherwise,
                  which made the card "breathe" when toggling. */}
              <div className="flex h-4 items-center justify-between text-xs text-neutral-400">
                <span>{c.markers.length} markers</span>
                {isPlaying ? (
                  <span
                    className="flex items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      aria-label="Previous marker"
                      disabled={replayIndex <= 0}
                      onClick={onFocusPrev}
                      className="flex h-4 w-4 items-center justify-center rounded hover:bg-neutral-200 disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <ChevronLeft size={14} />
                    </button>
                    <span>
                      {replayIndex + 1}/{replayTotal}
                    </span>
                    <button
                      type="button"
                      aria-label="Next marker"
                      disabled={replayIndex >= replayTotal - 1}
                      onClick={onFocusNext}
                      className="flex h-4 w-4 items-center justify-center rounded hover:bg-neutral-200 disabled:opacity-30 disabled:hover:bg-transparent"
                    >
                      <ChevronRight size={14} />
                    </button>
                  </span>
                ) : (
                  <span>{formatCommentDate(c.createdAt)}</span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <ConfirmDialog
        open={pendingReplay !== null}
        onOpenChange={(open) => {
          if (!open) setPendingReplay(null)
        }}
        title="Discard the current drawing?"
        description="Viewing a saved comment clears the markers you haven't saved yet."
        confirmLabel="Discard & view"
        onConfirm={confirmReplay}
      />
    </div>
  )
}
