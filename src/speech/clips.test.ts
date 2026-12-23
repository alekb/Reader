import { expect, it } from 'vitest'
import female from '../../public/audio/manifest.json'
import male from '../../public/audio/male/manifest.json'
import { STICKERS } from '../content/stickers'

// Tablets without a voice of their own stay silent for a name that was never recorded.
it.each([
  ['female', female.words],
  ['male', male.words],
])('has a %s recording of everything in Buddy World', (_, words) => {
  expect(STICKERS.map((s) => s.name.toLowerCase()).filter((name) => !(name in words))).toEqual([])
})
