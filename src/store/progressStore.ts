import { payLesson, payMath, spend, startCoins, totalEarned, unspend } from '../engine/coins'
import {progressKey,upgradeStorage,discardBackup,forgetLearnerBackup,previousReading} from './upgrade'
import {mergeProgress,mergeSessions} from '../firebase/sync'
import {initial, type MathData} from '../math/engine'
import {forgetApproval} from '../tutor/speech'
import {empty,track,hintFor,type Tutor} from '../tutor/learning'
import { placeSounds } from '../tutor/soundCheck'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { CharacterBase } from '../content/characters'
import { PAINT_BY_ID, PART_BY_ID, levelFor } from '../content/parts'
import type { Slot } from '../content/parts'
import { pickSticker } from '../content/stickers'
import { addTo, worldOf, type StickerWorld } from '../content/stickerWorld'
import type { ActivityResult, ChildRecord, Progress, SessionLog, StepLog } from '../engine/types'
import { applyResult, createProgress, introduce, markWritten, migrateProgress, xpFor } from '../engine/progress'
import { advanceGroups, newlyUnlockedIds } from '../engine/curriculum'
import { AWAY_MS } from '../engine/pace'
import { nextSpin, wheelSkins } from '../engine/spins'
import { bumpStreak, dayKey } from '../engine/scheduler'
import { setSfxEnabled } from '../speech/sfx'
import { setVoiceGender, setVoiceRate } from '../speech/tts'

interface ActiveSession {
  id: string
  startedAt: number
  group: number
  attempts: number
  correct: number
  wrong: number
  newGpcs: string[]
  newTricky: string[]
  wordsRead: number
  xpEarned: number
  steps: Record<string, Omit<StepLog, 'kind'>>
  /** When the last answer came, to time the steps. */
  lastAt?: number
}

export interface SessionSummary {
  /** Gold coins earned. */
  coins?: number
  log: SessionLog
  unlockedPartIds: string[]
  completedGroups: number[]
  accuracy: number
  /** New level reached this session, if any. */
  levelUp: number | null
  /** True when the daily surprise egg is waiting to be hatched. */
  eggAvailable: boolean
  /** True when the weekly shield kept the streak going this session. */
  shieldUsed?: boolean
}

export type { ChildRecord }

/** Most children one account can hold. */
export const MAX_CHILDREN = 8

interface ProgressState {
  /** The child playing now (null: setting up a new child, or none yet). */
  progress: Progress | null
  sessions: SessionLog[]
  /** Every other child on this device, by id. */
  others: Record<string, ChildRecord>
  active: ActiveSession | null
  lastSummary: SessionSummary | null
  /** Bumped on every local change, used by the sync layer. */
  dirty: number

  /** Create a child (from the welcome screen) and make it the one playing. */
  setup: (name: string, character: CharacterBase) => void
  /** Make another child the one playing. */
  switchChild: (id: string) => void
  /** Put the current child aside so the welcome screen can set up a new one. */
  addChild: () => void
  /** Start one child over (keeps the name, buddy and settings). */
  resetChild: (id: string) => void
  /** Remove one child from this device. */
  removeChild: (id: string) => void
  startSession: (group: number) => void
  recordResult: (r: ActivityResult, stepKind: string, sessionId?: string) => void
  introduceItem: (kind: 'gpc' | 'tricky', id: string) => void
  /** The child wrote this sound with the stroke guide. */
  markWritten: (gpcId: string) => void
  endSession: (completed: boolean) => SessionSummary | null
  /** Wear a part (null = take the slot off). Only unlocked parts can be worn. */
  equip: (slot: Slot, partId: string | null) => void
  /** Paint the hat or outfit with an unlocked paint (null = the part's own colour). */
  setPaint: (target: 'hat' | 'outfit', paintId: string | null) => void
  setCharacter: (base: CharacterBase) => void
  /** Hatch today's surprise egg; returns the sticker id or null if none is available. */
  decorate: (patch:Partial<NonNullable<Progress['haven']>>)=>void
  arrangeStickers: (patch: Partial<Pick<StickerWorld, 'items' | 'night'>>) => void
  updateMath: (change:(m:MathData)=>MathData)=>void
  study: (skill:string,item:string,correct:boolean,hints?:number,ms?:number,error?:string)=>void
  tutorUpdate: (patch:Partial<Tutor>,placed?:string[],known?:string[])=>void
  /** A short reading lesson was watched or skipped. */
  lessonLearned: (topic: string) => void
  collectTreasure: (id: number) => boolean
  hatchEgg: () => string | null
  /** A parent gave a real reward for this many coins, or takes that back. */
  spendCoins: (n: number) => void
  unspendCoins: (id: string) => void
  /** Use a waiting skin-wheel spin: picks and unlocks the prize, or returns null if no spin is waiting. */
  spinSkinWheel: () => string | null
  setChildName: (name: string) => void
  setSettings: (s: Partial<Progress['settings']>) => void
  setDailyGoal: (min: number) => void
  /** Remove every child from this device. */
  clearDevice: () => void
  recoverReading: () => void
  /** Replace every child with this set (after merging with the cloud). Keeps the same child playing when it is still there. */
  setChildren: (children: Record<string, ChildRecord>) => void
}

/** Every child on this device, the one playing included. */
export function allChildren(s: Pick<ProgressState, 'progress' | 'sessions' | 'others'>): Record<string, ChildRecord> {
  return s.progress ? { ...s.others, [s.progress.id]: { progress: s.progress, sessions: s.sessions } } : { ...s.others }
}

/** Children in the order they were added. */
export function childList(s: Pick<ProgressState, 'progress' | 'others'>): Progress[] {
  const list = [...Object.values(s.others).map((c) => c.progress), ...(s.progress ? [s.progress] : [])]
  return list.sort((a, b) => a.createdAt - b.createdAt)
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

export const useProgress = create<ProgressState>()(
  persist(
    (set, get) => ({
      progress: null,
      sessions: [],
      others: {},
      active: null,
      lastSummary: null,
      dirty: 0,

      setup: (name, character) => {
        const now = Date.now()
        set({ progress: createProgress(name.trim() || 'Explorer', character, now), sessions: [], active: null, lastSummary: null, dirty: get().dirty + 1 })
      },

      switchChild: (id) => {
        const s = get()
        const next = s.others[id]
        if (!next) return
        const others = { ...allChildren(s) }
        delete others[id]
        set({ progress: next.progress, sessions: next.sessions, others, active: null, lastSummary: null })
      },

      addChild: () => {
        const s = get()
        if (!s.progress || childList(s).length >= MAX_CHILDREN) return
        set({ progress: null, sessions: [], others: allChildren(s), active: null, lastSummary: null })
      },

      resetChild: (id) => {
        const s = get()
        const cur = allChildren(s)[id]
        if (!cur) return
        const p = cur.progress
        forgetLearnerBackup(id)
        forgetApproval(p)
        const fresh = { ...createProgress(p.childName, p.character, Date.now(), id), settings: p.settings, dailyGoalMin: p.dailyGoalMin }
        if (s.progress?.id === id) set({ progress: fresh, sessions: [], active: null, lastSummary: null, dirty: s.dirty + 1 })
        else set({ others: { ...s.others, [id]: { progress: fresh, sessions: [] } }, dirty: s.dirty + 1 })
      },

      removeChild: (id) => {
        const s = get()
        const removed = allChildren(s)[id]
        if(removed) forgetLearnerBackup(id)
        if(removed) forgetApproval(removed.progress)
        const others = { ...s.others }
        delete others[id]
        if (s.progress?.id !== id) return set({ others, dirty: s.dirty + 1 })
        // The child playing was removed: hand over to the next one, or back to the welcome screen.
        const next = childList({ progress: null, others })[0]
        if (next) delete others[next.id]
        set({ progress: next ?? null, sessions: next ? s.others[next.id].sessions : [], others, active: null, lastSummary: null, dirty: s.dirty + 1 })
      },

      startSession: (group) => {
        set({
          active: { id: uid(), startedAt: Date.now(), group, attempts: 0, correct: 0, wrong: 0, newGpcs: [], newTricky: [], wordsRead: 0, xpEarned: 0, steps: {} },
        })
      },

      recordResult: (r, stepKind, sessionId) => {
        const { progress, active } = get()
        if (!progress || !active || (sessionId && sessionId !== active.id)) return
        const now = Date.now()
        const next = track(applyResult(progress,r,now),r.nonsense?'transfer':r.kind,r.id,r.correct,r.hints,r.ms,hintFor(r.id,r.picked??''),now)
        let a = active
        if (a) {
          const step: Omit<StepLog, 'kind'> = a.steps[stepKind] ?? { attempts: 0, correct: 0 }
          a = {
            ...a,
            attempts: a.attempts + 1,
            correct: a.correct + (r.correct ? 1 : 0),
            wrong: a.wrong + (r.correct ? 0 : 1),
            wordsRead: a.wordsRead + ((r.kind === 'word' || r.kind === 'oral' || r.kind === 'build') && r.correct ? 1 : 0),
            xpEarned: a.xpEarned + xpFor(r),
            steps: {
              ...a.steps,
              [stepKind]: {
                attempts: step.attempts + 1,
                correct: step.correct + (r.correct ? 1 : 0),
                right: [...(step.right ?? []), ...(r.correct && r.ms > 0 ? [Math.round(r.ms)] : [])],
                wrong: [...(step.wrong ?? []), ...(!r.correct && r.ms > 0 ? [Math.round(r.ms)] : [])],
                seconds: (step.seconds ?? 0) + Math.round(Math.min(AWAY_MS, Math.max(0, now - (a.lastAt ?? a.startedAt))) / 1000),
              },
            },
            lastAt: now,
          }
        }
        set({ progress: next, active: a, dirty: get().dirty + 1 })
      },

      introduceItem: (kind, id) => {
        const { progress, active } = get()
        if (!progress) return
        const next = introduce(progress, kind, id, Date.now())
        let a = active
        if (a && !progress[kind === 'gpc' ? 'gpcs' : 'tricky'][id]) {
          a = kind === 'gpc' ? { ...a, newGpcs: [...a.newGpcs, id] } : { ...a, newTricky: [...a.newTricky, id] }
        }
        set({ progress: next, active: a, dirty: get().dirty + 1 })
      },

      markWritten: (gpcId) => {
        const { progress } = get()
        if (!progress) return
        const next = markWritten(progress, gpcId, Date.now())
        if (next !== progress) set({ progress: next, dirty: get().dirty + 1 })
      },

      endSession: (completed) => {
        const { progress, active, sessions } = get()
        if (!progress || !active) return null
        const now = Date.now()
        const accuracy = active.attempts > 0 ? active.correct / active.attempts : 1
        let next: Progress = { ...progress, updatedAt: now }
        if (completed) {
          next.sessionsCompleted += 1
          next.lastSessionAccuracy = accuracy
          next.xp += 20
          next.streak = bumpStreak(next.streak, now)
        }
        const before = new Set(next.completedGroups)
        next = advanceGroups(next)
        const newGroups = next.completedGroups.filter((g) => !before.has(g))
        next.xp += newGroups.length * 50
        next = payLesson(next, now, completed, active.attempts, accuracy, newGroups)
        const levelBefore = levelFor(progress.xp)
        const unlocked = newlyUnlockedIds(next, now)
        next.unlockedParts = [...next.unlockedParts, ...unlocked]
        const levelAfter = levelFor(next.xp)
        const eggAvailable = completed && next.lastEggDay !== dayKey(now)
        const log: SessionLog = {
          id: active.id,
          startedAt: active.startedAt,
          endedAt: now,
          durationSec: Math.round((now - active.startedAt) / 1000),
          group: active.group,
          attempts: active.attempts,
          correct: active.correct,
          wrong: active.wrong,
          newGpcs: active.newGpcs,
          newTricky: active.newTricky,
          wordsRead: active.wordsRead,
          xpEarned: active.xpEarned + (completed ? 20 : 0) + newGroups.length * 50,
          completed,
          steps: Object.entries(active.steps).map(([kind, v]) => ({ kind, ...v })),
        }
        const shieldUsed = next.streak.shieldDay !== progress.streak.shieldDay
        const summary: SessionSummary = { log, unlockedPartIds: unlocked, completedGroups: newGroups, accuracy, levelUp: levelAfter > levelBefore ? levelAfter : null, eggAvailable, shieldUsed, coins: totalEarned(next) - totalEarned(progress) }
        // Keep the newest 400 sessions locally; the cloud keeps everything.
        const nextSessions = [...sessions, log].slice(-400)
        set({ progress: next, sessions: nextSessions, active: null, lastSummary: summary, dirty: get().dirty + 1 })
        return summary
      },

      equip: (slot, partId) => {
        const p = get().progress
        if (!p) return
        if (partId) {
          const part = PART_BY_ID[partId]
          if (!part || part.slot !== slot || !p.unlockedParts.includes(partId)) return
          if (part.base && part.base !== p.character) return
        } else if (slot === 'color') return
        set({ progress: { ...p, look: { ...p.look, [slot]: partId }, updatedAt: Date.now() }, dirty: get().dirty + 1 })
      },

      setPaint: (target, paintId) => {
        const p = get().progress
        if (!p) return
        if (paintId && (!PAINT_BY_ID[paintId] || !p.unlockedParts.includes(paintId))) return
        const key = target === 'hat' ? 'hatPaint' : 'outfitPaint'
        set({ progress: { ...p, look: { ...p.look, [key]: paintId }, updatedAt: Date.now() }, dirty: get().dirty + 1 })
      },

      setCharacter: (base) => {
        const p = get().progress
        if (!p) return
        // Keep the same colour tier if it is unlocked for the new buddy, else classic.
        const tier = p.look.color?.split('-').pop() ?? 'classic'
        const wanted = `color-${base}-${tier}`
        const color = p.unlockedParts.includes(wanted) ? wanted : `color-${base}-classic`
        set({ progress: { ...p, character: base, look: { ...p.look, color }, updatedAt: Date.now() }, dirty: get().dirty + 1 })
      },

      decorate: (patch) => {
        const p=get().progress
        if(!p)return
        const haven={roof:0,trees:0,pet:-1,...p.haven,...patch,changedAt:Date.now()}
        set({progress:{...p,haven,updatedAt:Date.now()},dirty:get().dirty+1})
      },
      spendCoins: (n) => {
        const p = get().progress
        const now = Date.now()
        const next = p && spend(p, uid(), n, now)
        if (next && next !== p) set({ progress: { ...next, updatedAt: now }, dirty: get().dirty + 1 })
      },
      unspendCoins: (id) => {
        const p = get().progress
        const next = p && unspend(p, id)
        if (next && next !== p) set({ progress: { ...next, updatedAt: Date.now() }, dirty: get().dirty + 1 })
      },
      arrangeStickers: (patch) => {
        const p = get().progress
        if (!p) return
        const now = Date.now()
        set({ progress: { ...p, stickerWorld: { ...worldOf(p), ...patch, changedAt: now }, updatedAt: now }, dirty: get().dirty + 1 })
      },
      updateMath: (change) => {
        const p=get().progress
        if(!p)return
        const current=p.math??initial
        const math=change(current)
        if(math===current)return
        const last=math.events.at(-1)
        const answered=!!last&&last.key!==current.events.at(-1)?.key
        const xp=answered?last.xp:0
        const now=Date.now()
        const next={...(answered?payMath(p,math,now):p),math,xp:p.xp+xp,updatedAt:now}
        if(xp)next.unlockedParts=[...next.unlockedParts,...newlyUnlockedIds(next,now)]
        set({progress:next,dirty:get().dirty+1})
      },
      study: (...args)=>{
        const p=get().progress
        if(p)set({progress:track(p,...args),dirty:get().dirty+1})
      },
      tutorUpdate:(patch,placed=[],known=[])=>{
        let p=get().progress
        if(!p)return
        const now=Date.now()
        for(const id of placed)if(!p.gpcs[id])p=introduce(p,'gpc',id,now)
        p=placeSounds(p,known,now)
        set({progress:{...p,tutor:{...(p.tutor??empty),...patch,changed:now},updatedAt:now},dirty:get().dirty+1})
      },
      lessonLearned: (topic) => {
        const p = get().progress
        const tutor = p?.tutor ?? empty
        if (!p || tutor.learned?.includes(topic)) return
        set({ progress: { ...p, tutor: { ...tutor, learned: [...(tutor.learned ?? []), topic] }, updatedAt: Date.now() }, dirty: get().dirty + 1 })
      },
      collectTreasure: (id) => {
        const p = get().progress
        if (!p || !p.completedGroups.includes(id) || p.treasures.includes(id)) return false
        set({ progress: { ...p, treasures: [...p.treasures, id], updatedAt: Date.now() }, dirty: get().dirty + 1 })
        return true
      },

      hatchEgg: () => {
        const p = get().progress
        if (!p) return null
        const today = dayKey(Date.now())
        if (p.lastEggDay === today) return null
        const sticker = pickSticker(p.stickers)
        const now = Date.now()
        // It moves straight into the sticker world.
        const world = worldOf(p)
        const stickerWorld = { ...world, items: addTo(world.items, sticker.id), changedAt: now }
        set({ progress: { ...p, stickers: [...p.stickers, sticker.id], stickerWorld, lastEggDay: today, xp: p.xp + 5, updatedAt: now }, dirty: get().dirty + 1 })
        return sticker.id
      },

      spinSkinWheel: () => {
        const p = get().progress
        if (!p) return null
        const spin = nextSpin(p)
        const prizes = wheelSkins(p)
        if (!spin || !prizes.length) return null
        const prize = prizes[Math.floor(Math.random() * prizes.length)].id
        // Saved before the wheel even starts turning, so leaving mid-spin still keeps the prize.
        set({ progress: { ...p, unlockedParts: [...p.unlockedParts, prize], spinsUsed: [...p.spinsUsed, spin], updatedAt: Date.now() }, dirty: get().dirty + 1 })
        return prize
      },

      setChildName: (name) => {
        const p = get().progress
        if (!p) return
        set({ progress: { ...p, childName: name.trim() || p.childName, updatedAt: Date.now() }, dirty: get().dirty + 1 })
      },

      setSettings: (s) => {
        const p = get().progress
        if (!p) return
        const settings = { ...p.settings, ...s, changedAt: Date.now() }
        set({ progress: { ...p, settings, updatedAt: Date.now() }, dirty: get().dirty + 1 })
      },

      setDailyGoal: (min) => {
        const p = get().progress
        if (!p) return
        set({ progress: { ...p, dailyGoalMin: Math.max(5, Math.min(30, min)), updatedAt: Date.now() }, dirty: get().dirty + 1 })
      },

      recoverReading: () => {
        const s=get()
        const saved=s.progress && previousReading(s.progress)
        if(!saved || !s.progress)return
        const progress=mergeProgress(s.progress,saved.progress)!
        set({progress:{...progress,updatedAt:Date.now()},sessions:mergeSessions(s.sessions,saved.sessions).slice(-400),dirty:s.dirty+1})
      },
      clearDevice: () => {
        discardBackup()
        for(const child of Object.values(allChildren(get()))) forgetApproval(child.progress)
        set({ progress: null, sessions: [], others: {}, active: null, lastSummary: null, dirty: get().dirty + 1 })
      },

      setChildren: (children) => {
        const s = get()
        for(const p of childList(s))if(children[p.id]?.progress.createdAt!==p.createdAt)forgetLearnerBackup(p.id)
        // Cap every child's local history like the one playing (the cloud keeps everything).
        const others = Object.fromEntries(Object.entries(children).map(([id, c]) => [id, { ...c, progress: startCoins(c.progress), sessions: c.sessions.slice(-400) }]))
        // A parent in the middle of adding a child stays on the welcome screen.
        const adding = !s.progress && Object.keys(s.others).length > 0
        // Keep the same child playing; otherwise the oldest one (the picker lets them change).
        const keepId = adding ? undefined : s.progress && others[s.progress.id] ? s.progress.id : childList({ progress: null, others })[0]?.id
        const active = keepId ? others[keepId] : null
        if (keepId) delete others[keepId]
        const same = active && s.progress?.id === active.progress.id && s.progress.createdAt === active.progress.createdAt
        set({
          progress: active?.progress ?? null,
          sessions: active?.sessions ?? [],
          others,
          active: same ? s.active : null,
          lastSummary: same ? s.lastSummary : null,
        })
      },
    }),
    {
      name: progressKey,
      version: 5,
      storage: createJSONStorage(() => upgradeStorage),
      partialize: (s) => ({ progress: s.progress, sessions: s.sessions, others: s.others, lastSummary: s.lastSummary }),
      migrate: (persisted) => {
        const st = persisted as { progress?: unknown; sessions?: SessionLog[]; others?: Record<string, ChildRecord>; lastSummary?: SessionSummary | null }
        return { ...st, progress: migrateProgress(st.progress), others: st.others ?? {}, lastSummary: null } as unknown as ProgressState
      },
      // Always run the migration, also for saves already at this version: it is cheap and
      // back-fills new default unlocks and fields. (It runs here rather than after hydration,
      // which happens while the store is still being created.)
      merge: (persisted, current) => {
        const st = (persisted ?? {}) as Partial<ProgressState>
        const saved = st.progress ? migrateProgress(st.progress) : null
        const progress = saved && startCoins(saved)
        const others: Record<string, ChildRecord> = {}
        for (const c of Object.values(st.others ?? {})) {
          const p = migrateProgress(c.progress)
          if (p) others[p.id] = { progress: startCoins(p), sessions: c.sessions ?? [] }
        }
        return { ...current, ...st, progress, others }
      },
      onRehydrateStorage: () => (state) => {
        if (state?.progress) applyAudioSettings(state.progress)
      },
    },
  ),
)

/** Point the speech engine at the saved audio settings. */
function applyAudioSettings(p: Progress) {
  setSfxEnabled(p.settings.sfx)
  setVoiceRate(p.settings.voiceRate)
  setVoiceGender(p.settings.voice)
}

// Re-apply on every change, so a cloud restore or sign-in picks up the parent's choices too.
useProgress.subscribe((s, prev) => {
  if (s.progress && s.progress.settings !== prev.progress?.settings) applyAudioSettings(s.progress)
})
