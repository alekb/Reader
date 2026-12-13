/**
 * Mix-and-match character parts. A look is one part per slot:
 * colour (per character), skin (a whole costume, drawn in skins.tsx), hat,
 * face, outfit and aura. Every part is its own
 * unlock, so the child gets a new reward moment every session or two.
 *
 * Character levels (the buddy itself growing) are also defined here.
 */
import { CHARACTERS, CHARACTER_BY_BASE } from './characters'
import type { CharacterBase } from './characters'
import { GROUPS } from './gpcs'

export type Slot = 'color' | 'skin' | 'hat' | 'face' | 'outfit' | 'aura'
export const SLOTS: Slot[] = ['color', 'skin', 'hat', 'face', 'outfit', 'aura']
export const SLOT_LABEL: Record<Slot, string> = { color: 'Color', skin: 'Skin', hat: 'Hat', face: 'Face', outfit: 'Outfit', aura: 'Aura' }

export type Unlock =
  | { type: 'default' }
  | { type: 'xp'; xp: number }
  | { type: 'group'; group: number }
  | { type: 'streak'; days: number }
  | { type: 'words'; count: number }
  | { type: 'sessions'; count: number }
  | { type: 'sounds'; count: number }

export interface Part {
  id: string
  slot: Slot
  name: string
  /** Colour parts belong to one character; everything else fits all five. */
  base?: CharacterBase
  /** For colour parts. */
  body?: string
  accent?: string
  unlock: Unlock
  /** Emoji shown in the wardrobe tile for non-colour parts. */
  icon: string
}

const colorPart = (base: CharacterBase, id: string, name: string, body: string, accent: string, unlock: Unlock): Part => ({
  id: `color-${base}-${id}`,
  slot: 'color',
  name,
  base,
  body,
  accent,
  unlock,
  icon: '🎨',
})
const part = (slot: Slot, id: string, name: string, icon: string, unlock: Unlock): Part => ({ id: `${slot}-${id}`, slot, name, icon, unlock })

const BASES: CharacterBase[] = CHARACTERS.map((c) => c.base)

const COLOR_TIERS: { id: string; name: string; unlock: Unlock; colors: Record<CharacterBase, [string, string]> }[] = [
  { id: 'classic', name: 'Classic', unlock: { type: 'default' }, colors: { robot: ['#60a5fa', '#dbeafe'], dragon: ['#f44531', '#ffbf46'], monster: ['#a855f7', '#f3e8ff'], monkey: ['#934021', '#ffca86'], croc: ['#16a34a', '#d9f99d'] } },
  { id: 'lime', name: 'Lime', unlock: { type: 'xp', xp: 40 }, colors: { robot: ['#a3e635', '#ecfccb'], dragon: ['#fb923c', '#ffedd5'], monster: ['#84cc16', '#ecfccb'], monkey: ['#65a30d', '#ecfccb'], croc: ['#84cc16', '#ecfccb'] } },
  { id: 'berry', name: 'Berry', unlock: { type: 'xp', xp: 120 }, colors: { robot: ['#e879f9', '#fae8ff'], dragon: ['#f472b6', '#fce7f3'], monster: ['#f43f5e', '#ffe4e6'], monkey: ['#be185d', '#fbcfe8'], croc: ['#c026d3', '#fae8ff'] } },
  { id: 'sky', name: 'Sky', unlock: { type: 'xp', xp: 250 }, colors: { robot: ['#0369a1', '#bae6fd'], dragon: ['#38bdf8', '#e0f2fe'], monster: ['#06b6d4', '#cffafe'], monkey: ['#0284c7', '#bae6fd'], croc: ['#0891b2', '#cffafe'] } },
  { id: 'sunset', name: 'Sunset', unlock: { type: 'xp', xp: 450 }, colors: { robot: ['#f97316', '#ffedd5'], dragon: ['#ef4444', '#fee2e2'], monster: ['#fb923c', '#fff7ed'], monkey: ['#ea580c', '#fed7aa'], croc: ['#d97706', '#fef3c7'] } },
  { id: 'mint', name: 'Mint', unlock: { type: 'group', group: 3 }, colors: { robot: ['#2dd4bf', '#ccfbf1'], dragon: ['#84cc16', '#ecfccb'], monster: ['#14b8a6', '#ccfbf1'], monkey: ['#0d9488', '#99f6e4'], croc: ['#2dd4bf', '#ccfbf1'] } },
  { id: 'midnight', name: 'Midnight', unlock: { type: 'xp', xp: 800 }, colors: { robot: ['#1e293b', '#94a3b8'], dragon: ['#312e81', '#a5b4fc'], monster: ['#4c1d95', '#c4b5fd'], monkey: ['#27272a', '#a1a1aa'], croc: ['#134e4a', '#5eead4'] } },
  { id: 'rose', name: 'Rose', unlock: { type: 'group', group: 9 }, colors: { robot: ['#f9a8d4', '#fdf2f8'], dragon: ['#c084fc', '#f3e8ff'], monster: ['#fda4af', '#fff1f2'], monkey: ['#e879a8', '#ffe4e6'], croc: ['#fb7185', '#ffe4e6'] } },
  { id: 'golden', name: 'Golden', unlock: { type: 'xp', xp: 1500 }, colors: { robot: ['#fbbf24', '#fef3c7'], dragon: ['#f59e0b', '#fde68a'], monster: ['#eab308', '#fef9c3'], monkey: ['#facc15', '#fef9c3'], croc: ['#eab308', '#fef9c3'] } },
]

export const PARTS: Part[] = [
  // ---- colours (9 per character) ----
  ...BASES.flatMap((b) => COLOR_TIERS.map((t) => colorPart(b, t.id, `${t.name} ${CHARACTER_BY_BASE[b].name}`, t.colors[b][0], t.colors[b][1], t.unlock))),
  // ---- skins: whole costumes; every buddy can wear every one, in any colour ----
  // The first one is won on the skin wheel (engine/spins.ts); Astro, Viking and Vampire are never on it.
  part('skin', 'ninja', 'Ninja', '🥷', { type: 'sessions', count: 3 }),
  part('skin', 'pirate', 'Pirate', '🏴‍☠️', { type: 'group', group: 2 }),
  part('skin', 'dino', 'Dino', '🦖', { type: 'xp', xp: 200 }),
  part('skin', 'knight', 'Knight', '⚔️', { type: 'words', count: 40 }),
  part('skin', 'hero', 'Super', '🦸', { type: 'sessions', count: 6 }),
  part('skin', 'racer', 'Racer', '🏁', { type: 'streak', days: 3 }),
  part('skin', 'viking', 'Viking', '🪓', { type: 'group', group: 6 }),
  part('skin', 'astro', 'Astro', '🧑‍🚀', { type: 'sounds', count: 20 }),
  // The hardest skin to get: the whole journey, every island.
  part('skin', 'vampire', 'Vampire', '🧛', { type: 'group', group: GROUPS.length }),
  // ---- hats ----
  part('hat', 'cap', 'Beach Cap', '🧢', { type: 'group', group: 1 }),
  part('hat', 'party', 'Party Hat', '🎉', { type: 'streak', days: 2 }),
  part('hat', 'flower', 'Flower', '🌸', { type: 'group', group: 5 }),
  part('hat', 'bandana', 'Bandana', '🔴', { type: 'group', group: 6 }),
  part('hat', 'astro', 'Space Helmet', '🚀', { type: 'group', group: 7 }),
  part('hat', 'pirate', 'Pirate Hat', '🏴‍☠️', { type: 'group', group: 8 }),
  part('hat', 'halo', 'Halo', '😇', { type: 'words', count: 250 }),
  part('hat', 'bow', 'Bow', '🎀', { type: 'streak', days: 7 }),
  part('hat', 'wizard', 'Wizard Hat', '🧙', { type: 'group', group: 14 }),
  part('hat', 'crown', 'Crown', '👑', { type: 'group', group: 16 }),
  // ---- faces ----
  part('face', 'glasses', 'Glasses', '👓', { type: 'group', group: 2 }),
  part('face', 'sunglasses', 'Sunglasses', '🕶️', { type: 'group', group: 11 }),
  part('face', 'headphones', 'Headphones', '🎧', { type: 'group', group: 4 }),
  part('face', 'stars', 'Star Glasses', '⭐', { type: 'sounds', count: 10 }),
  part('face', 'monocle', 'Monocle', '🧐', { type: 'words', count: 60 }),
  // ---- outfits ----
  part('outfit', 'scarf', 'Scarf', '🧣', { type: 'xp', xp: 80 }),
  part('outfit', 'bowtie', 'Bow Tie', '🎀', { type: 'sessions', count: 5 }),
  part('outfit', 'badge', 'Reader Badge', '📛', { type: 'words', count: 30 }),
  part('outfit', 'medal', 'Gold Medal', '🥇', { type: 'words', count: 100 }),
  part('outfit', 'shield', 'Shield', '🛡️', { type: 'group', group: 10 }),
  part('outfit', 'backpack', 'Backpack', '🎒', { type: 'group', group: 13 }),
  part('outfit', 'cape', 'Hero Cape', '🦸', { type: 'group', group: 12 }),
  part('outfit', 'wings', 'Fairy Wings', '🧚', { type: 'sounds', count: 25 }),
  // ---- auras ----
  part('aura', 'sparkles', 'Sparkles', '✨', { type: 'xp', xp: 180 }),
  part('aura', 'bubbles', 'Bubbles', '🫧', { type: 'sessions', count: 10 }),
  part('aura', 'fire', 'Fire', '🔥', { type: 'xp', xp: 600 }),
  part('aura', 'lightning', 'Lightning', '⚡', { type: 'streak', days: 14 }),
  part('aura', 'rainbow', 'Rainbow', '🌈', { type: 'group', group: 15 }),
  part('aura', 'ring', 'Star Ring', '💫', { type: 'sounds', count: 44 }),
]

export const PART_BY_ID: Record<string, Part> = Object.fromEntries(PARTS.map((p) => [p.id, p]))

/** Skins with their own headgear: the hat is not drawn while one is worn. */
export const SKIN_HIDES_HAT = new Set(['skin-knight', 'skin-astro', 'skin-pirate', 'skin-dino', 'skin-viking', 'skin-vampire'])

/** Paint colours for hats and outfits. */
export interface Paint {
  id: string
  name: string
  fill: string
  stroke: string
  unlock: Unlock
}
const paint = (id: string, name: string, fill: string, stroke: string, unlock: Unlock): Paint => ({ id: `paint-${id}`, name, fill, stroke, unlock })
export const PAINTS: Paint[] = [
  paint('red', 'Red', '#ef4444', '#7f1d1d', { type: 'default' }),
  paint('blue', 'Blue', '#3b82f6', '#1e3a8a', { type: 'default' }),
  paint('green', 'Green', '#22c55e', '#14532d', { type: 'default' }),
  paint('pink', 'Pink', '#ec4899', '#9d174d', { type: 'xp', xp: 60 }),
  paint('orange', 'Orange', '#f97316', '#7c2d12', { type: 'xp', xp: 150 }),
  paint('purple', 'Purple', '#8b5cf6', '#4c1d95', { type: 'xp', xp: 220 }),
  paint('teal', 'Teal', '#14b8a6', '#134e4a', { type: 'xp', xp: 350 }),
  paint('yellow', 'Yellow', '#facc15', '#854d0e', { type: 'xp', xp: 500 }),
  paint('black', 'Black', '#1f2937', '#000000', { type: 'xp', xp: 700 }),
  paint('white', 'White', '#f8fafc', '#475569', { type: 'xp', xp: 900 }),
  paint('gold', 'Gold', '#fbbf24', '#92400e', { type: 'xp', xp: 1200 }),
  paint('rainbow', 'Rainbow', 'url(#rq-rainbow)', '#1e1b4b', { type: 'xp', xp: 2000 }),
]
export const PAINT_BY_ID: Record<string, Paint> = Object.fromEntries(PAINTS.map((p) => [p.id, p]))
/** Everything that can be unlocked and shows up in `Progress.unlockedParts`. */
export const UNLOCKABLES: { id: string; unlock: Unlock }[] = [...PARTS, ...PAINTS]

/** What the child is wearing: a part id per slot (null = nothing), plus paint for the hat and outfit. */
export interface Look extends Record<Slot, string | null> {
  /** Paint id ("paint-red") applied to the hat (null = the hat's own colour). */
  hatPaint?: string | null
  /** Paint id applied to the outfit. */
  outfitPaint?: string | null
}

export function defaultLook(base: CharacterBase): Look {
  return { color: `color-${base}-classic`, skin: null, hat: null, face: null, outfit: null, aura: null, hatPaint: null, outfitPaint: null }
}

export function partsForSlot(slot: Slot, base: CharacterBase): Part[] {
  return PARTS.filter((p) => p.slot === slot && (!p.base || p.base === base))
}

export function defaultPartIds(): string[] {
  return UNLOCKABLES.filter((p) => p.unlock.type === 'default').map((p) => p.id)
}

const tierOf = (p: Part | undefined) => (p?.slot === 'color' && p.base ? p.id.slice(`color-${p.base}-`.length) : null)

/**
 * A colour tier unlocks for every buddy at once, so a tier owned for one buddy is owned
 * for all of them. Returns the colour part ids of every buddy for the tiers in `unlocked`,
 * which also covers buddies added after those tiers were earned.
 */
export function colorTierIds(unlocked: string[]): string[] {
  const tiers = new Set(unlocked.map((id) => tierOf(PART_BY_ID[id])).filter((t) => t !== null))
  return PARTS.filter((p) => {
    const t = tierOf(p)
    return t !== null && tiers.has(t)
  }).map((p) => p.id)
}

export function colorOf(look: Look, base: CharacterBase): { body: string; accent: string } {
  const p = (look.color && PART_BY_ID[look.color]) || PART_BY_ID[`color-${base}-classic`] || PART_BY_ID['color-robot-classic']
  return { body: p.body!, accent: p.accent! }
}

/** The bare id of a part ("hat-cap" -> "cap") for the renderer. */
export function kindOf(partId: string | null): string | null {
  if (!partId) return null
  const i = partId.indexOf('-')
  return i < 0 ? partId : partId.slice(i + 1)
}

export function unlockDescription(u: Unlock): string {
  switch (u.type) {
    case 'default': return 'Yours from the start'
    case 'xp': return `Earn ${u.xp} stars`
    case 'group': return `Finish ${GROUPS.find((g) => g.id === u.group)?.title ?? `island ${u.group}`}`
    case 'streak': return `Practice ${u.days} days in a row`
    case 'words': return `Read ${u.count} words`
    case 'sessions': return `Finish ${u.count} sessions`
    case 'sounds': return `Master ${u.count} sounds`
  }
}

// ---------------------------------------------------------------- levels
/** The buddy's look grows up to this level; later levels bring a new title. */
export const BUDDY_MAX_LEVEL = 30
export function evolution(level:number){
  return level>=30?'Legendary':level>=20?'Champion':level>=10?'Adventurer':level>=5?'Young explorer':'Baby companion'
}
const LEVEL_NAMES = ['Hatchling', 'Sparky', 'Grown', 'Charged', 'Legendary', 'Super', 'Mega', 'Ultra', 'Cosmic', 'Galactic']

/** Stars from level n-1 to level n: 100, 150, 200 … growing gently, then 400 a level for ever. */
function levelStep(n: number): number {
  return Math.min(100 + 50 * (n - 2), 400)
}

/** Stars needed to reach a level (level 1 at 0). */
export function levelXp(level: number): number {
  let xp = 0
  for (let n = 2; n <= level; n++) xp += levelStep(n)
  return xp
}

export function levelFor(xp: number): number {
  let level = 1
  let need = levelStep(2)
  while (xp >= need) {
    level++
    need += levelStep(level + 1)
  }
  return level
}

/** "Legendary", then "Super" … "Galactic", "Galactic 2", "Galactic 3" … */
export function levelName(level: number): string {
  return level <= LEVEL_NAMES.length ? LEVEL_NAMES[level - 1] : `${LEVEL_NAMES[LEVEL_NAMES.length - 1]} ${level - LEVEL_NAMES.length + 1}`
}

/** Progress towards the next level, 0..1. There is always a next level. */
export function levelProgress(xp: number): { level: number; next: number; fraction: number } {
  const level = levelFor(xp)
  const lo = levelXp(level)
  const hi = levelXp(level + 1)
  return { level, next: hi, fraction: Math.max(0, Math.min(1, (xp - lo) / (hi - lo))) }
}

// ---------------------------------------------------------------- tricks
/** Idle tricks the buddy can do when tapped; unlocked by mastered/secure sounds. */
export interface Trick {
  id: string
  name: string
  /** CSS animation class. */
  anim: string
  /** Sounds (secure or mastered) needed. */
  sounds: number
  /** What the buddy says. */
  line: string
}

export const TRICKS: Trick[] = [
  { id: 'wave', name: 'Wave', anim: 'animate-wiggle', sounds: 0, line: 'Hi there!' },
  { id: 'jump', name: 'Jump', anim: 'animate-jump', sounds: 3, line: 'Boing!' },
  { id: 'spin', name: 'Spin', anim: 'animate-spin-once', sounds: 6, line: 'Wheee!' },
  { id: 'dance', name: 'Dance', anim: 'animate-dance', sounds: 10, line: 'Dance party!' },
  { id: 'flip', name: 'Flip', anim: 'animate-flip', sounds: 15, line: 'Flip!' },
  { id: 'zoom', name: 'Zoom', anim: 'animate-zoom', sounds: 20, line: 'Zoom zoom!' },
  { id: 'grow', name: 'Giant', anim: 'animate-grow', sounds: 30, line: 'I am huge!' },
]

export function unlockedTricks(soundsKnown: number): Trick[] {
  return TRICKS.filter((t) => soundsKnown >= t.sounds)
}
