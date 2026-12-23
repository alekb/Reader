import { beforeEach, describe, expect, it } from 'vitest'
import { createProgress } from '../engine/progress'
import { mergeProgress } from '../firebase/sync'
import { useProgress } from '../store/progressStore'
import { STICKERS } from './stickers'
import { addTo, companions, freeSpot, moveTo, WORLD_MAX, worldOf } from './stickerWorld'

const child = { ...createProgress('Leo', 'dragon', 0), stickers: ['cat', 'owl', 'cat', 'car', 'sun', 'fish', 'cake'] }

describe('sticker world', () => {
  it('starts with the newest stickers, each once', () => {
    expect(worldOf(child).items.map((i) => i.id)).toEqual(['owl', 'car', 'sun', 'fish', 'cake'])
    expect(worldOf({ stickers: [] }).items).toEqual([])
  })
  it('gives every sticker a home inside the scene', () => {
    for (const s of STICKERS) {
      const [{ x, y }] = addTo([], s.id)
      expect(x >= 8 && x <= 92 && y - s.size > 0 && y < 98).toBe(true)
    }
  })
  it('keeps sizes true to life', () => {
    const size = Object.fromEntries(STICKERS.map((s) => [s.id, s.size]))
    const order = ['bee', 'cat', 'dog', 'car', 'tree', 'castle', 'mountain']
    expect(order.map((id) => size[id])).toEqual(order.map((id) => size[id]).sort((a, b) => a - b))
  })
  it('never drops a sticker on top of another', () => {
    for (let start = 0; start < STICKERS.length; start++) {
      const ids = Array.from({ length: WORLD_MAX }, (_, i) => STICKERS[(start + i * 7) % STICKERS.length].id)
      const items = ids.reduce(addTo, [] as ReturnType<typeof addTo>)
      items.forEach((a, i) => items.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(3)))
    }
  })
  it('keeps small things off the exact spot of big ones, for any mix', () => {
    let seed = 1
    const next = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    for (let round = 0; round < 300; round++) {
      const ids = [...new Set(Array.from({ length: 30 }, () => STICKERS[next(60)].id))].slice(0, WORLD_MAX)
      const spots = ids.reduce(addTo, [] as ReturnType<typeof addTo>).map((i) => i.x + ',' + i.y)
      expect(new Set(spots).size).toBe(ids.length)
    }
  })
  it('parks a ride on the other side, clear of the rest', () => {
    const items = ['cake', 'pie', 'crown', 'gem', 'car'].reduce(addTo, [] as ReturnType<typeof addTo>)
    const spot = freeSpot(items, 'car', (x) => x > 50)
    expect(spot.x).toBeGreaterThan(50)
    for (const i of items) if (i.id !== 'car') expect(Math.hypot(i.x - spot.x, i.y - spot.y)).toBeGreaterThan(5)
  })
  it('sends the one left alone longest back to the book when full', () => {
    const full = STICKERS.slice(0, WORLD_MAX + 1).reduce((items, s) => addTo(items, s.id), [] as ReturnType<typeof addTo>)
    expect(full).toHaveLength(WORLD_MAX)
    expect(full.some((i) => i.id === STICKERS[0].id)).toBe(false)
  })
  it('keeps a dragged sticker in reach', () => {
    expect(moveTo([{ id: 'cat', x: 50, y: 50 }], 'cat', 180, -20)).toEqual([{ id: 'cat', x: 92, y: 14 }])
  })
  it('brings the last three touched along to lessons', () => {
    const items = moveTo(worldOf(child).items, 'owl', 50, 50)
    expect(companions({ ...child, stickerWorld: { items, night: false, changedAt: 1 } }).map((s) => s.id)).toEqual(['fish', 'cake', 'owl'])
    expect(companions({ stickers: ['gone'] })).toEqual([])
  })
})

describe('saving the sticker world', () => {
  beforeEach(() => useProgress.setState({ progress: child }))
  it('moves a hatched sticker straight in', () => {
    const id = useProgress.getState().hatchEgg()!
    const p = useProgress.getState().progress!
    expect(p.stickers.at(-1)).toBe(id)
    expect(p.stickerWorld?.items.map((i) => i.id)).toEqual(['owl', 'car', 'sun', 'fish', 'cake', id])
  })
  it('remembers night and an emptied scene', () => {
    useProgress.getState().arrangeStickers({ night: true })
    useProgress.getState().arrangeStickers({ items: [] })
    expect(useProgress.getState().progress!.stickerWorld).toEqual({ items: [], night: true, changedAt: expect.any(Number) })
  })
  it('syncs the arrangement the child touched last', () => {
    const older = { ...child, updatedAt: 9, stickerWorld: { items: [], night: true, changedAt: 1 } }
    const newer = { ...child, updatedAt: 5, stickerWorld: { items: [{ id: 'cat', x: 1, y: 2 }], night: false, changedAt: 2 } }
    expect(mergeProgress(older, newer)?.stickerWorld).toEqual(newer.stickerWorld)
    expect(mergeProgress(child, older)?.stickerWorld).toEqual(older.stickerWorld)
    expect(mergeProgress(child, child)).not.toHaveProperty('stickerWorld')
  })
})
