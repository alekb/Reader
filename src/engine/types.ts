import type { CharacterBase } from '../content/characters'
import type { Look } from '../content/parts'

/** Leitner-box state for one learnable item (a GPC or a tricky word). */
export type VoiceGender = 'female' | 'male'

export interface ItemState {
  /** 0 = brand new, 6 = long-term maintenance. */
  box: number
  /** Epoch ms when the item is next due for review. */
  due: number
  /** Consecutive correct answers on different days (mastery criterion). */
  correctStreak: number
  /** Day key (YYYY-MM-DD) of the last correct scheduled review that counted towards the streak. */
  lastStreakDay: string
  /** Epoch ms of first introduction. */
  introduced: number
  lastSeen: number
  seen: number
  correct: number
  wrong: number
}

export interface Progress {
  version: 2
  /**
   * Which child this is. The child saved before multiple children existed is
   * LEGACY_CHILD_ID on every device (cloud: users/{uid}); the rest have random
   * ids (cloud: users/{uid}/children/{id}).
   */
  id: string
  childName: string
  character: CharacterBase
  /** What the buddy is wearing (one part per slot). */
  look: Look
  /** Part ids the child has unlocked. */
  unlockedParts: string[]
  /** Skin-wheel spins already used, by id (see engine/spins.ts). */
  spinsUsed: string[]
  /**
   * Sounds the child has written with the stroke-by-stroke guide, by GPC id. Sounds met
   * before the guide existed are missing, so lessons bring them back to write again.
   */
  writtenGpcs: string[]
  haven?: {roof:number; trees:number; pet:number; hatched?:number[]; changedAt?:number}
  math?: import('../math/engine').MathData
  tutor?: import('../tutor/learning').Tutor
  /** Gold coins for real rewards (absent until the first lesson or puzzle with them). */
  coins?: import('./coins').Coins
  treasures: number[]
  /** Sticker ids collected from the daily surprise egg. */
  stickers: string[]
  /** Where the child put their stickers (absent until first arranged). */
  stickerWorld?: import('../content/stickerWorld').StickerWorld
  /** Day key of the last hatched egg (one per day). */
  lastEggDay: string
  /** Stars earned (effort-based XP). */
  xp: number
  /** Total correct word reads (including repeats). */
  wordsRead: number
  /** Distinct real words read correctly at least once. */
  knownWords: Record<string, number>
  gpcs: Record<string, ItemState>
  tricky: Record<string, ItemState>
  /** Correct blend-word answers per group (used to finish groups with no new GPCs). */
  groupWords: Record<string, number>
  /** Groups whose island is complete. */
  completedGroups: number[]
  currentGroup: number
  sessionsCompleted: number
  /** Accuracy of the last completed session, 0..1 (1 when none). */
  lastSessionAccuracy: number
  /** shieldDay: the missed day the weekly shield last covered (absent until first used). */
  streak: { count: number; lastDay: string; shieldDay?: string }
  /** Minutes per day target shown to the child. */
  dailyGoalMin: number
  /** Audio settings. `changedAt` lets sync keep the latest choice even when another device played since. */
  settings: { sfx: boolean; voiceRate: number; voice: VoiceGender; changedAt: number }
  createdAt: number
  updatedAt: number
}

export interface StepLog {
  kind: string
  attempts: number
  correct: number
  /** Milliseconds to each right and each wrong first answer. Absent in older sessions; untimed answers are left out. */
  right?: number[]
  wrong?: number[]
  /** Seconds spent on the step, explanations included. */
  seconds?: number
}

export interface SessionLog {
  id: string
  startedAt: number
  endedAt: number
  durationSec: number
  group: number
  attempts: number
  correct: number
  wrong: number
  newGpcs: string[]
  newTricky: string[]
  wordsRead: number
  xpEarned: number
  /** Whether the child reached the closing screen. */
  completed: boolean
  /** Per-step accuracy, for the parent dashboard. */
  steps: StepLog[]
}

export type ResultKind = 'gpc' | 'tricky' | 'word' | 'sentence' | 'build' | 'oral' | 'trace' | 'letterName'

export interface ActivityResult {
  hints?: number
  picked?: string
  kind: ResultKind
  /** GPC id, tricky word, or word text. */
  id: string
  correct: boolean
  /** Response time in ms (for the "automatic" criterion). */
  ms: number
  /** Group of the word (for group completion). */
  group?: number
  /** True if this was a scheduled review (counts for mastery streak). */
  scheduled?: boolean
  /** True for nonsense words (not counted as known words). */
  nonsense?: boolean
}

/** One child's saved data. */
export interface ChildRecord {
  progress: Progress
  sessions: SessionLog[]
}
