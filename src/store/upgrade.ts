import type { ChildRecord, Progress } from '../engine/types'
import { migrateProgress } from '../engine/progress'

export const progressKey = 'reader-quest-progress'
const snapshot = 'reader-quest-before-academy-2'

// Zustand reads before migration. Preserve the original envelope on this device
// only. Never make a second copy at the expense of saving new work.
export const upgradeStorage = {
  getItem(key: string) {
    let raw: string | null = null
    try {
      raw = localStorage.getItem(key)
      if (raw && key === progressKey && JSON.parse(raw).version === 4 && !localStorage.getItem(snapshot))
        localStorage.setItem(snapshot, raw)
    } catch {
      /* storage may be blocked or at quota */
    }
    return raw
  },
  setItem(key: string, value: string) {
    try {
      localStorage.setItem(key, value)
    } catch {
      try {
        if (localStorage.getItem(snapshot)) {
          discardBackup()
          localStorage.setItem(key, value)
        }
      } catch {
        /* keep running in memory */
      }
    }
  },
  removeItem(key: string) {
    discardBackup()
    try {
      localStorage.removeItem(key)
    } catch {
      /* blocked storage */
    }
  },
}
export function discardBackup() {
  try {
    localStorage.removeItem(snapshot)
  } catch {
    /* blocked storage */
  }
}
export function forgetLearnerBackup(id: string) {
  try {
    const raw = localStorage.getItem(snapshot)
    if (!raw) return
    const envelope = JSON.parse(raw)
    const state = envelope.state
    if (state.progress?.id === id) {
      state.progress = null
      state.sessions = []
      state.lastSummary = null
    }
    if (state.others) delete state.others[id]
    if (!state.progress && !Object.keys(state.others ?? {}).length) discardBackup()
    else localStorage.setItem(snapshot, JSON.stringify(envelope))
  } catch {
    discardBackup()
  }
}
export function previousReading(p: Progress): ChildRecord | null {
  try {
    const raw = localStorage.getItem(snapshot)
    if (!raw) return null
    const { state } = JSON.parse(raw)
    for (const c of [state, ...Object.values(state.others ?? {})] as ChildRecord[]) {
      const old = migrateProgress(c.progress)
      if (old && old.id === p.id && old.createdAt === p.createdAt && !old.math)
        return { progress: old, sessions: c.sessions ?? [] }
    }
  } catch {
    /* malformed backup */
  }
  return null
}
