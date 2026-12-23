/**
 * The sticker world: the scene where a child's stickers live with their buddy.
 * Positions are percentages of the scene, so they fit any screen. `y` is where a
 * thing stands (its base), so whatever stands lower is nearer and drawn in front.
 */
import type { Progress } from '../engine/types'
import { STICKER_BY_ID, type Play } from './stickers'

export interface Placed {
  id: string
  x: number
  y: number
}
export interface StickerWorld {
  /** Oldest first: the last ones were placed or played with most recently. */
  items: Placed[]
  night: boolean
  changedAt: number
}

/** More than this and small fingers cannot pick one out. */
export const WORLD_MAX = 12
const STARTERS = 5
const COLUMNS = [80, 20, 62, 92, 8, 71, 30, 52, 41]
const SKY = [80, 20, 50, 65, 35]
const POND = [50, 30, 70, 40, 60]
/** Where each kind of sticker stands: sky, hills, grass or pond. */
const HOME: Record<Play, number> = { fly: 34, sky: 27, place: 61, hop: 74, drive: 86, eat: 80, dance: 70, treasure: 84, party: 80, swim: 96 }
/** Scenery smaller than this (a campfire, a flower) belongs on the grass, not on the hills. */
const SCENERY = 20
/** Where the buddy waits. New stickers keep a little clear of it. */
export const BUDDY_HOME = 40
const sizeOf = (id: string) => STICKER_BY_ID[id]?.size ?? 10
const clamp = (v: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, v)) * 10) / 10

export function moveTo(items: Placed[], id: string, x: number, y: number): Placed[] {
  const size = sizeOf(id)
  // Wide enough to stay in view; big scenery may lean out of the picture a little.
  const side = Math.min(16, Math.max(8, size * 0.65))
  return [...items.filter((i) => i.id !== id), { id, x: clamp(x, side, 100 - side), y: clamp(y, Math.max(12, size + 2), 97) }]
}

/** The emptiest place where a sticker belongs, so that none lands on another and cannot be tapped. */
export function freeSpot(items: Placed[], id: string, fits: (x: number) => boolean = () => true): { x: number; y: number } {
  const { play, size } = STICKER_BY_ID[id]
  const wet = play === 'swim' || id === 'ship'
  const home = wet ? HOME.swim : play === 'place' && size < SCENERY ? HOME.eat : HOME[play]
  const high = home < 40
  const spots = (wet ? [0, -4] : high ? [0, 9, 16] : [0, -6, 3])
    .flatMap((dy) => (wet ? POND : high ? SKY : COLUMNS).map((x) => ({ x, y: home + dy })))
    .filter((s) => fits(s.x))
    .map((s) => moveTo([], id, s.x, s.y)[0])
  const room = ({ x, y }: { x: number; y: number }) => {
    // Between middles, less what the two take up. Small things may stand in front of scenery.
    const nearest = Math.min(
      40,
      ...items
        .filter((i) => i.id !== id)
        .map((i) => {
          const other = sizeOf(i.id)
          if (!high && Math.max(size, other) > 2 * Math.min(size, other)) return Math.hypot(i.x - x, i.y - y)
          return Math.hypot(i.x - x, i.y - other / 2 - (y - size / 2)) - (other + size) * 0.4
        }),
    )
    return !wet && !high && size < 25 && Math.abs(x - BUDDY_HOME) < 15 ? nearest - 12 : nearest
  }
  const taken = (s: Placed) => items.some((i) => i.id !== id && Math.hypot(i.x - s.x, i.y - s.y) < 3)
  const open = spots.filter((s) => !taken(s))
  return (open.length ? open : spots).reduce((best, s) => (room(s) > room(best) ? s : best))
}

/** Put a sticker in the world where it belongs. When it is full, the one left alone longest goes back to the book. */
export function addTo(items: Placed[], id: string): Placed[] {
  if (!STICKER_BY_ID[id] || items.some((i) => i.id === id)) return items
  const { x, y } = freeSpot(items, id)
  return moveTo(items, id, x, y).slice(-WORLD_MAX)
}

/** Children who never arranged anything find their newest stickers already there. */
export function worldOf(p: Pick<Progress, 'stickers' | 'stickerWorld'>): StickerWorld {
  if (p.stickerWorld) return p.stickerWorld
  const newest = [...new Set(p.stickers)].slice(-STARTERS)
  return { items: newest.reduce(addTo, []), night: false, changedAt: 0 }
}

/** The stickers that come along to lessons: the ones the child touched last. */
export function companions(p: Pick<Progress, 'stickers' | 'stickerWorld'>) {
  return worldOf(p)
    .items.slice(-3)
    .map((i) => STICKER_BY_ID[i.id])
    .filter(Boolean)
}
