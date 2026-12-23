import { expect, it } from 'vitest'
import { Box3 } from 'three'
import { CHARACTERS } from '../content/characters'
import { defaultLook, PARTS } from '../content/parts'
import { buddyModel } from './buddyModel'
import { ACTS, friendOf, type Act } from './cast'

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

it.each(CHARACTERS)('acts, looks and talks as $name, then returns to rest', ({ base }) => {
  const model = buddyModel(base, defaultLook(base), 5, 'idle')
  const stance = () => {
    model.root.rotation.set(0, 0, 0)
    model.root.position.set(0, 0, 0)
    model.root.scale.setScalar(1)
    const at: number[] = []
    return (pose: () => void) => {
      pose()
      model.root.traverse((o) => at.push(...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z))
      return at.map((n) => n.toFixed(4)).join()
    }
  }
  const rest = stance()(() => model.pose(1))
  for (const act of Object.keys(ACTS) as Act[]) {
    expect(stance()(() => model.pose(1, { act, u: 0.4 })), act).not.toBe(rest)
    expect(stance()(() => model.pose(1)), act).toBe(rest)
  }
  expect(stance()(() => model.pose(1, { look: [1, -1] }))).not.toBe(rest)
  model.express('happy')
  model.express('idle')
  expect(stance()(() => model.pose(1))).toBe(rest)
  model.dispose()
})

it('never brings the child’s own buddy along as the friend', () => {
  for (const { base } of CHARACTERS) {
    const friends = Array.from({ length: 16 }, (_, i) => friendOf(base, i + 1).base)
    expect(friends).not.toContain(base)
    expect(new Set(friends).size).toBe(4)
  }
})
