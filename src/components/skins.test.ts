import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Character } from './Character'
import { skinArt } from './skins'
import { CHARACTERS } from '../content/characters'
import { PARTS, PART_BY_ID, SKIN_HIDES_HAT, defaultLook, defaultPartIds, kindOf, partsForSlot } from '../content/parts'
import { createProgress, migrateProgress } from '../engine/progress'
import { EARN_ONLY_SKINS, earnedSpinIds, islandsToNextSpin, nextSpin, wheelSkins } from '../engine/spins'
import { mergeProgress } from '../firebase/sync'
import { newlyUnlockedIds } from '../engine/curriculum'
import { GROUPS } from '../content/gpcs'

const SKINS = PARTS.filter((p) => p.slot === 'skin')
const ids = { head: 'h', torso: 't' }

describe('skins', () => {
  it('every buddy can wear every skin', () => {
    expect(SKINS.length).toBe(9)
    for (const c of CHARACTERS) {
      expect(partsForSlot('skin', c.base).length).toBe(SKINS.length)
      for (const s of SKINS) expect(skinArt(kindOf(s.id)!, c.base, '#60a5fa', '#dbeafe', ids), `${s.id} on ${c.base}`).not.toBeNull()
    }
  })
  // Draws about a thousand buddies, so it gets more time than the default on a slow CI machine.
  it('a skin changes the drawing, in every colour, level and mood', () => {
    for (const c of CHARACTERS) {
      const plain = renderToStaticMarkup(createElement(Character, { base: c.base, look: defaultLook(c.base) }))
      for (const s of SKINS)
        for (const color of partsForSlot('color', c.base))
          for (const [level, mood] of [[1, 'idle'], [5, 'happy'], [3, 'sad']] as const) {
            const svg = renderToStaticMarkup(createElement(Character, { base: c.base, look: { ...defaultLook(c.base), color: color.id, skin: s.id }, level, mood }))
            expect(svg.length, `${s.id} on ${c.base}`).toBeGreaterThan(plain.length)
            expect(svg).not.toMatch(/NaN|undefined/)
          }
    }
  }, 30_000)
  it('an unknown skin (from a newer version of the app) is drawn as the plain buddy', () => {
    const plain = renderToStaticMarkup(createElement(Character, { base: 'robot', look: defaultLook('robot') }))
    expect(renderToStaticMarkup(createElement(Character, { base: 'robot', look: { ...defaultLook('robot'), skin: 'skin-from-the-future' } }))).toBe(plain)
  })
  it('skins with their own headgear hide the hat', () => {
    for (const id of SKIN_HIDES_HAT) expect(PART_BY_ID[id]?.slot, id).toBe('skin')
    const look = { ...defaultLook('dragon'), hat: 'hat-crown' }
    const withHat = renderToStaticMarkup(createElement(Character, { base: 'dragon', look: { ...look, skin: 'skin-ninja' } }))
    const noHat = renderToStaticMarkup(createElement(Character, { base: 'dragon', look: { ...look, hat: null, skin: 'skin-ninja' } }))
    expect(withHat).not.toBe(noHat)
    const hidden = renderToStaticMarkup(createElement(Character, { base: 'dragon', look: { ...look, skin: 'skin-viking' } }))
    expect(hidden).toBe(renderToStaticMarkup(createElement(Character, { base: 'dragon', look: { ...look, hat: null, skin: 'skin-viking' } })))
  })
  it('no skin is free: the first one is won on the wheel', () => {
    expect(defaultPartIds().filter((id) => id.startsWith('skin-'))).toEqual([])
    expect(SKINS.every((s) => s.unlock.type !== 'default')).toBe(true)
    const p = createProgress('Kid', 'robot', Date.now())
    expect(p.spinsUsed).toEqual([])
    expect(nextSpin(p)).toBe('first')
  })
  it('children saved before skins existed get an empty spin list and no skin on', () => {
    const p = createProgress('Kid', 'robot', Date.now())
    const { skin: _skin, ...oldLook } = p.look
    const { spinsUsed: _spins, ...old } = { ...p, look: oldLook }
    const migrated = migrateProgress(JSON.parse(JSON.stringify(old)))!
    expect(migrated.spinsUsed).toEqual([])
    expect(migrated.look.skin ?? null).toBeNull()
    expect(nextSpin(migrated)).toBe('first')
  })
})

describe('skin wheel', () => {
  const kid = () => createProgress('Kid', 'robot', Date.now())
  it('earns one spin to start and one per three islands', () => {
    expect(earnedSpinIds({ completedGroups: [] })).toEqual(['first'])
    expect(earnedSpinIds({ completedGroups: [1, 2] })).toEqual(['first'])
    expect(earnedSpinIds({ completedGroups: [1, 2, 3] })).toEqual(['first', 'islands-3'])
    expect(earnedSpinIds({ completedGroups: Array.from({ length: 16 }, (_, i) => i + 1) })).toEqual(['first', 'islands-3', 'islands-6', 'islands-9', 'islands-12', 'islands-15'])
    expect(islandsToNextSpin({ completedGroups: [1] })).toBe(2)
    expect(islandsToNextSpin({ completedGroups: Array.from({ length: 15 }, (_, i) => i + 1) })).toBeNull()
  })
  it('never offers earn-only skins or skins the child has', () => {
    const p = { ...kid(), unlockedParts: [...kid().unlockedParts, 'skin-ninja'] }
    const ids = wheelSkins(p).map((s) => s.id)
    expect(ids).not.toContain('skin-ninja')
    for (const id of EARN_ONLY_SKINS) expect(ids).not.toContain(id)
    expect(ids.length).toBe(SKINS.length - EARN_ONLY_SKINS.size - 1)
  })
  it('the vampire is the hardest skin: only for finishing the last island, never on the wheel', () => {
    const last = GROUPS[GROUPS.length - 1].id
    expect(PART_BY_ID['skin-vampire'].unlock).toEqual({ type: 'group', group: last })
    expect(EARN_ONLY_SKINS.has('skin-vampire')).toBe(true)
    const now = Date.now()
    const nearly = { ...kid(), spinsUsed: ['first'], xp: 99999, sessionsCompleted: 999, completedGroups: GROUPS.slice(0, -1).map((g) => g.id) }
    expect(newlyUnlockedIds(nearly, now)).not.toContain('skin-vampire')
    expect(newlyUnlockedIds({ ...nearly, completedGroups: GROUPS.map((g) => g.id) }, now)).toContain('skin-vampire')
  })
  it('a used spin is gone, and no spin waits when nothing is left to win', () => {
    const p = { ...kid(), spinsUsed: ['first'] }
    expect(nextSpin(p)).toBeNull()
    expect(nextSpin({ ...p, completedGroups: [1, 2, 3] })).toBe('islands-3')
    const allWon = { ...p, completedGroups: [1, 2, 3], unlockedParts: [...p.unlockedParts, ...SKINS.map((s) => s.id).filter((id) => !EARN_ONLY_SKINS.has(id))] }
    expect(nextSpin(allWon)).toBeNull()
  })
  it('earned skins wait until the first spin is used, so the first skin always comes from the wheel', () => {
    const now = Date.now()
    const p = { ...kid(), sessionsCompleted: 10, xp: 500 }
    expect(newlyUnlockedIds(p, now).filter((id) => id.startsWith('skin-'))).toEqual([])
    expect(newlyUnlockedIds({ ...p, spinsUsed: ['first'] }, now)).toEqual(expect.arrayContaining(['skin-ninja', 'skin-dino', 'skin-hero']))
  })
  it('sync keeps a spin used on either device used', () => {
    const a = { ...kid(), spinsUsed: ['first'], unlockedParts: [...kid().unlockedParts, 'skin-dino'] }
    const b = { ...a, spinsUsed: [], unlockedParts: kid().unlockedParts, updatedAt: a.updatedAt + 1000 }
    const m = mergeProgress(a, b)!
    expect(m.spinsUsed).toEqual(['first'])
    expect(m.unlockedParts).toContain('skin-dino')
    expect(nextSpin(m)).toBeNull()
  })
})
