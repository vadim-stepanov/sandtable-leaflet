import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadComments, saveComments } from './storage'
import type { Comment } from './engine/types'
import { SCHEMA_VERSION, STORAGE_KEY } from './constants'

/** Minimal in-memory localStorage — the vitest `node` env has no real one. */
class FakeStorage implements Storage {
  private map = new Map<string, string>()
  get length() {
    return this.map.size
  }
  clear = () => this.map.clear()
  getItem = (key: string) => this.map.get(key) ?? null
  key = (index: number) => [...this.map.keys()][index] ?? null
  removeItem = (key: string) => void this.map.delete(key)
  setItem = (key: string, value: string) => {
    this.map.set(key, value)
  }
}

const comment: Comment = {
  id: 'c1',
  text: 'hello',
  createdAt: 0,
  markers: [],
}

beforeEach(() => {
  vi.stubGlobal('localStorage', new FakeStorage())
})

describe('loadComments', () => {
  it('returns [] when nothing is stored', () => {
    expect(loadComments()).toEqual([])
  })

  it('round-trips what saveComments wrote', () => {
    saveComments([comment])
    expect(loadComments()).toEqual([comment])
  })

  it('resets to [] on a schema version mismatch', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        schemaVersion: SCHEMA_VERSION + 1,
        comments: [comment],
      }),
    )
    expect(loadComments()).toEqual([])
  })

  it('resets to [] on corrupt JSON', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(loadComments()).toEqual([])
  })
})

describe('saveComments', () => {
  it('reports quota errors instead of throwing', () => {
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    expect(saveComments([comment])).toEqual({ ok: false, reason: 'quota' })
  })
})
