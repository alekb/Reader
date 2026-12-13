import { expect, it } from 'vitest'
import { Box3 } from 'three'
import { CHARACTERS } from '../content/characters'
import { defaultLook, PARTS } from '../content/parts'
import { buddyModel } from './buddyModel'

it.each(CHARACTERS)('fits every costume and accessory to $name', ({ base }) => {
  const look = defaultLook(base)
  for (const part of PARTS.filter((p) => !p.base || p.base === base)) {
    const model = buddyModel(base, { ...look, [part.slot]: part.id }, 5, 'happy')
    const bounds = new Box3().setFromObject(model.root)
    expect(bounds.min.y, part.id).toBeGreaterThan(-102)
    expect(bounds.max.y, part.id).toBeLessThan(102)
    expect(model.arms).toHaveLength(2)
    expect(model.lids).toHaveLength(2)
    model.dispose()
  }
})

it.each(CHARACTERS)('poses all nine costumes through evolution for $name', ({ base }) => {
  for (const skin of PARTS.filter((p) => p.slot === 'skin')) {
    for (const level of [1, 5, 10, 20, 30]) {
      const model = buddyModel(base, { ...defaultLook(base), skin: skin.id }, level, 'happy')
      for (const t of [0, 0.55, 1.2]) {
        model.pose(t)
        const box = new Box3().setFromObject(model.root)
        expect(Number.isFinite(box.max.y)).toBe(true)
        expect(box.isEmpty()).toBe(false)
      }
      model.dispose()
    }
  }
})

it('preserves distinct face and limb proportions in matching costumes', () => {
  for (const skin of [null, ...PARTS.filter((p) => p.slot === 'skin').map((p) => p.id)]) {
    const profiles = CHARACTERS.map(({ base }) => {
      const model = buddyModel(base, { ...defaultLook(base), skin }, 1, 'idle')
      const eye = model.eyes[0]
      const proportions = [eye.position.x, eye.position.y, eye.scale.x, eye.scale.y, model.arms[0].scale.y]
      model.pose(0)
      const box = new Box3().setFromObject(model.root, true)
      expect(Math.max(-box.min.x, box.max.x, -box.min.y, box.max.y), base).toBeLessThan(102)
      model.dispose()
      return proportions.join('/')
    })
    expect(new Set(profiles).size, skin ?? 'classic').toBe(CHARACTERS.length)
  }
})
