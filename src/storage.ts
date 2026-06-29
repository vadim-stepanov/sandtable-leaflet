import { SCHEMA_VERSION, STORAGE_KEY } from './constants'
import type { Comment, PersistedState } from './engine/types'

/**
 * Reads saved comments from localStorage. A missing key, malformed JSON, or a
 * schema version mismatch (no migrations exist yet) all fall back to an empty
 * list rather than throwing — the active session is more valuable than a
 * corrupt/unreadable save.
 */
export function loadComments(): Comment[] {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as PersistedState
    if (
      parsed.schemaVersion !== SCHEMA_VERSION ||
      !Array.isArray(parsed.comments)
    ) {
      console.warn(
        'sandtable: stored state has an incompatible schema, resetting',
      )
      return []
    }
    return parsed.comments
  } catch {
    console.warn('sandtable: stored state is corrupt JSON, resetting')
    return []
  }
}

export type SaveResult = { ok: true } | { ok: false; reason: 'quota' }

/** Persists the full comment list. Reports storage-full instead of throwing. */
export function saveComments(comments: Comment[]): SaveResult {
  const state: PersistedState = { schemaVersion: SCHEMA_VERSION, comments }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return { ok: true }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      return { ok: false, reason: 'quota' }
    }
    throw err
  }
}
