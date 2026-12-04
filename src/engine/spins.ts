/**
 * The skin wheel. Spins are earned (one to start, then one per three islands
 * finished) and each one wins a skin the child does not have yet. A few skins
 * are never on the wheel: they can only be earned, so there is always
 * something big to work towards.
 *
 * Used spins are stored by id in `Progress.spinsUsed`, which sync merges as a
 * union, so a spin used on one device is used on all of them.
 */
import { PARTS } from '../content/parts'
import type { Part } from '../content/parts'
import type { Progress } from './types'

/** Skins that can only be earned, never won. */
export const EARN_ONLY_SKINS = new Set(['skin-astro', 'skin-viking', 'skin-vampire'])

/** A spin for finishing this many islands (on top of the first one). */
export const SPIN_ISLANDS = [3, 6, 9, 12, 15]

/** Every spin the child has earned so far, by id. */
export function earnedSpinIds(p: Pick<Progress, 'completedGroups'>): string[] {
  return ['first', ...SPIN_ISLANDS.filter((n) => p.completedGroups.length >= n).map((n) => `islands-${n}`)]
}

/** Skins the wheel can land on for this child. */
export function wheelSkins(p: Pick<Progress, 'unlockedParts'>): Part[] {
  const have = new Set(p.unlockedParts)
  return PARTS.filter((x) => x.slot === 'skin' && !have.has(x.id) && !EARN_ONLY_SKINS.has(x.id))
}

/** The id of a spin waiting to be used, or null (none earned, or nothing left to win). */
export function nextSpin(p: Pick<Progress, 'completedGroups' | 'unlockedParts' | 'spinsUsed'>): string | null {
  if (!wheelSkins(p).length) return null
  const used = new Set(p.spinsUsed ?? [])
  return earnedSpinIds(p).find((id) => !used.has(id)) ?? null
}

/** How many islands until the next spin, or null when no more spins can be earned. */
export function islandsToNextSpin(p: Pick<Progress, 'completedGroups'>): number | null {
  const next = SPIN_ISLANDS.find((n) => p.completedGroups.length < n)
  return next === undefined ? null : next - p.completedGroups.length
}
