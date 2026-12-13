import { expect, it } from 'vitest'
import { Box3 } from 'three'
import { CHARACTERS } from '../content/characters'
import { defaultLook, PARTS } from '../content/parts'
import { buddyModel } from './buddyModel'

it.each(CHARACTERS)('fits every costume and accessory to $name', ({ base }) => {
  const look = defaultLook(base)
  for (const part of PARTS.filter(p => !p.base || p.base === base)) {
    const model = buddyModel(base, { ...look, [part.slot]: part.id }, 5, 'happy')
    const bounds = new Box3().setFromObject(model.root)
    expect(bounds.min.y, part.id).toBeGreaterThan(-102)
    expect(bounds.max.y, part.id).toBeLessThan(102)
    expect(model.arms).toHaveLength(2)
    expect(model.lids).toHaveLength(2)
    model.dispose()
  }
})
