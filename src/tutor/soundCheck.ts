/**
 * The second part of the starting check: which sounds does the child know already?
 * It goes on from the sounds asked in the first part, island by island, so that
 * children who read are not taught sounds they know.
 */
import { pickSoundDistractors } from '../components/activities/common'
import { GPC_BY_ID, GROUPS } from '../content/gpcs'
import { payLesson } from '../engine/coins'
import { advanceGroups } from '../engine/curriculum'
import { DAY_MS, newItem } from '../engine/scheduler'
import type { Progress } from '../engine/types'
import type { Card } from './cards'

/** Fewer sounds than this in the first part: a beginner, who is done. */
export const ENOUGH = 4
/** The check ends when this many of the last RECENT answers were wrong: one slip should not end it. */
const MISSES = 3
const RECENT = 8
/** Sounds to bring back on each of the following days. */
const PER_DAY = 8

export interface Answered {
  id: string
  right: boolean
}

/** Sounds the app has seen the child know: no need to ask. */
const settled = (p: Progress, id: string) => (p.gpcs[id]?.box ?? 0) >= 2

/**
 * The next sound to ask, or null at the end. Each sound is asked once. On an island with a miss,
 * the others are asked again, because one of three or four right answers is a lucky guess.
 */
export function nextSound(p: Progress, first: Answered[], answers: Answered[]): string | null {
  if (answers.slice(-RECENT).filter((a) => !a.right).length >= MISSES) return null
  const all = [...first, ...answers]
  for (const g of GROUPS) {
    const ids = g.gpcIds.filter((id) => !settled(p, id))
    const given = (id: string) => all.filter((a) => a.id === id)
    const fresh = ids.find((id) => !given(id).length)
    if (fresh) return fresh
    if (!ids.some((id) => given(id).some((a) => !a.right))) continue
    const again = ids.find((id) => given(id).length === 1 && given(id)[0].right)
    if (again) return again
  }
  return null
}

/** The sounds these answers show the child knows. */
export function soundsKnown(answers: Answered[]): string[] {
  return GROUPS.flatMap((g) => {
    const own = answers.filter((a) => g.gpcIds.includes(a.id))
    const needed = own.some((a) => !a.right) ? 2 : 1
    return g.gpcIds.filter((id) => {
      const given = own.filter((a) => a.id === id)
      return given.length >= needed && given.every((a) => a.right)
    })
  })
}

export function soundCard(id: string): Card {
  const taught = GROUPS.filter((g) => g.id <= GPC_BY_ID[id].group).flatMap((g) => g.gpcIds)
  return { skill: 'gpc', prompt: 'Which spelling makes this sound?', choices: [id, ...pickSoundDistractors(id, taught)], why: '', sound: id }
}

/**
 * Count these sounds as known, and open the islands they finish. They come back for review over the
 * next days, so a lucky guess is found out. Islands known before any lesson there earn no coins.
 */
export function placeSounds(p: Progress, known: string[], now: number): Progress {
  const fresh = known.filter((id) => !settled(p, id))
  if (!fresh.length) return p
  const gpcs = { ...p.gpcs }
  fresh.forEach((id, i) => {
    const was = gpcs[id] ?? newItem(now)
    const due = new Date(now)
    due.setHours(4, 0, 0, 0)
    gpcs[id] = { ...was, box: 2, due: due.getTime() + (1 + Math.floor(i / PER_DAY)) * DAY_MS, lastSeen: now, seen: Math.max(1, was.seen), correct: Math.max(1, was.correct) }
  })
  const next = advanceGroups({ ...p, gpcs, updatedAt: now })
  // More than the one answer given here: the child has worked on it in lessons.
  const worked = (g: number) => GROUPS.find((x) => x.id === g)!.gpcIds.some((id) => (p.gpcs[id]?.seen ?? 0) > 1)
  return payLesson(next, now, false, 0, 0, next.completedGroups.filter((g) => !p.completedGroups.includes(g) && worked(g)))
}
