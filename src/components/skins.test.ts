import { describe, it, expect } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Character } from './Character'
import { skinArt } from './skins'
import { CHARACTERS } from '../content/characters'
import { PARTS, PART_BY_ID, SKIN_HIDES_HAT, defaultLook, defaultPartIds, kindOf, partsForSlot } from '../content/parts'
import { createProgress, migrateProgress } from '../engine/progress'

const SKINS = PARTS.filter((p) => p.slot === 'skin')
const ids = { head: 'h', torso: 't' }

describe('skins', () => {
  it('every buddy can wear every skin', () => {
    expect(SKINS.length).toBe(8)
    for (const c of CHARACTERS) {
      expect(partsForSlot('skin', c.base).length).toBe(SKINS.length)
      for (const s of SKINS) expect(skinArt(kindOf(s.id)!, c.base, '#60a5fa', '#dbeafe', ids), `${s.id} on ${c.base}`).not.toBeNull()
    }
  })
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
  })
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
  it('Ninja is free, for new children and for children saved before skins existed', () => {
    expect(defaultPartIds()).toContain('skin-ninja')
    expect(SKINS.filter((s) => s.unlock.type === 'default').map((s) => s.id)).toEqual(['skin-ninja'])
    const p = createProgress('Kid', 'robot', Date.now())
    const { skin: _skin, ...oldLook } = p.look
    const old = { ...p, look: oldLook, unlockedParts: p.unlockedParts.filter((id) => !id.startsWith('skin-')) }
    const migrated = migrateProgress(JSON.parse(JSON.stringify(old)))!
    expect(migrated.unlockedParts).toContain('skin-ninja')
    expect(migrated.look.skin ?? null).toBeNull()
  })
})
