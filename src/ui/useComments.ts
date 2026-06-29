import { useState } from 'react'
import { MAX_COMMENTS } from '../constants'
import { createId } from '../engine/id'
import type { Comment, CommentId, Marker } from '../engine/types'
import { loadComments, saveComments } from '../storage'

export type AddCommentResult =
  | { ok: true }
  | { ok: false; reason: 'limit' | 'quota' }

/**
 * Owns the saved comment list: loads it once on mount, persists on every
 * mutation. Comments are immutable once saved (no editing, only delete).
 */
export function useComments(): {
  comments: Comment[]
  addComment: (text: string, markers: Marker[]) => AddCommentResult
  deleteComment: (id: CommentId) => void
} {
  const [comments, setComments] = useState<Comment[]>(() => loadComments())

  const addComment = (text: string, markers: Marker[]): AddCommentResult => {
    if (comments.length >= MAX_COMMENTS) return { ok: false, reason: 'limit' }
    const next = [
      ...comments,
      { id: createId(), text, createdAt: Date.now(), markers },
    ]
    const result = saveComments(next)
    if (!result.ok) return result
    setComments(next)
    return { ok: true }
  }

  const deleteComment = (id: CommentId): void => {
    const next = comments.filter((c) => c.id !== id)
    if (saveComments(next).ok) setComments(next)
  }

  return { comments, addComment, deleteComment }
}
