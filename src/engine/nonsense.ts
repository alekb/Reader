/**
 * "Alien words": pronounceable nonsense words built from taught GPCs. They make
 * guessing impossible and prove the child is really decoding (Toe by Toe uses
 * the same trick).
 *
 * The words are a fixed, hand-checked list rather than made up on the spot:
 * - `npm run audio` records each one from its exact sounds. A device voice
 *   cannot read a made-up word (it guesses an English word, spells it out or
 *   says nothing), so a word without a recording could not be read aloud.
 * - Random letter combinations kept producing real words (call, son, yarn),
 *   sound-alikes (tawk) and worse, which no blocklist caught.
 * Each line holds the words a GPC unlocks, in teaching order. Every entry is
 * its GPC ids separated by spaces; the tests check none of them is a word the
 * app teaches and that each follows the spelling rules the child is taught.
 */
import { GPC_BY_ID } from '../content/gpcs'
import type { DecodableWord } from '../content/words'

const BANK = [
  't a s',
  'p a s',
  'n i s',
  'm i p', 'n i m', 'p i m', 'n a m',
  'p i d', 'n i d', 'd a t', 'd a s', 't i d',
  'p a g', 's i g', 'g a n', 't i g',
  't o s', 's o g', 'g o m',
  'p o c', 'c a s', 'd a c', 's o c',
  'k o t', 'k i g', 'k a d', 'k o g', 'k o m',
  'd a ck', 'n a ck', 'g a ck', 'g o ck',
  'd e p', 'k e m', 't e p', 'k e p', 's e ck',
  'p u d', 'n u p', 'k u p', 's u d', 'n u s',
  'r i n', 'r u d', 'r e t',
  'h u s', 'h e c', 'h u ck',
  'h a b', 'p o b', 't i b', 'k o b',
  'n e f', 'm i f', 's i f', 'k e f', 'f u p', 't a f',
  'r o ff', 'k a ff', 'p i ff', 's u ff', 'h i ff', 'b a ff',
  'l u d', 'n e l', 'l e c', 'l u b', 'l o ff',
  'k u ll', 'h o ll', 's u ll', 'k a ll',
  't u ss', 'g o ss', 'k u ss', 'g u ss', 'k o ss',
  'j u c', 'j a t', 'j o m', 'j u ll',
  'v o ck', 'v e p', 'v u c', 'v o t', 'v u g', 'v a f',
  'w e c', 'w e m', 'w e p', 'w o c', 'w o l',
  'g o x', 'l i x', 'g u x', 'h u x', 'k a x',
  'y o d', 'y u f', 'y i x', 'y e m', 'y e ck', 'y a b',
  'z u b', 'z e f', 'z o m', 'z e l', 'z i c', 'z u l',
  'g a zz', 't e zz', 't o zz', 'w e zz', 'p a zz', 's o zz',
  'qu a p', 'qu o p', 'qu e n', 'qu e m', 'qu o g', 'qu i s',
  'ch u ll', 'ch o g', 'l a ch', 'n e ch', 'ch i g', 'ch o z',
  'l o sh', 'sh e t', 'l i sh', 'k i sh', 'sh u ss',
  'n o th', 'th u b', 'y o th', 'th a p', 'b i th', 'th e ck',
  'sh u ng', 'g u ng', 'w e ng', 'z a ng', 'd e ng', 'j o ng',
  'j ai k', 'r ai m', 'th ai f', 'ch ai p', 'b ai p', 'k ai d',
  'y ee l', 'v ee g', 't ee p', 'v ee m', 'z ee p', 'th ee sh',
  'z oa sh', 'm oa f', 'b oa g', 'w oa k', 'sh oa f', 'y oa p',
  'ch ar n', 'v ar n', 'f ar ch', 'th ar g', 'v ar f', 'r ar sh',
  't or d', 'z or sh', 'd or th', 'h or t', 'th or k', 'p or b',
  'l ur b', 'sh ur g', 'v ur sh', 'n ur p', 'g ur p', 'ch ur b',
  'b ow f', 't ow sh', 'z ow b', 'ch ow l', 'v ow t', 'y ow g',
  'w oi f', 'z oi l', 'h oi p', 't oi b', 'r oi k', 'sh oi t',
  's er n', 'ch er m', 'b er ch', 'l er m', 't er g', 'm er b',
  'h ou m', 'ch ou b', 'd ou p', 'g ou ch', 'h ou th', 'th ou ch',
  'h ea b', 't ea th', 'k ea b', 'y ea f', 't ea g', 'd ea b',
  'v ir m', 'j ir g', 'qu ir n', 'm ir f', 'y ir m', 'v ir p',
  'k aw l', 'v aw sh', 'd aw l', 't aw g', 'z aw p', 'n aw p',
  'wh ee n', 'wh ai b', 'wh u ch', 'wh oi p', 'wh ea ch', 'wh ow t',
  'ph a c', 'm a ph', 'b o ph', 'ph oa b', 'ph ai d', 'sh a ph',
]

/** Every alien word the app can show. `npm run audio` records each one. */
export const ALIEN_WORDS: DecodableWord[] = BANK.map((ids) => {
  const gpcs = ids.split(' ')
  return { word: gpcs.map((id) => GPC_BY_ID[id].grapheme).join(''), gpcs, group: 0, blends: false }
})

/** Pick an alien word the child can decode with the given GPCs, or null if none fits yet. */
export function makeNonsenseWord(knownGpcIds: string[], rnd: () => number = Math.random): DecodableWord | null {
  const known = new Set(knownGpcIds)
  const fits = ALIEN_WORDS.filter((w) => w.gpcs.every((id) => known.has(id)))
  if (!fits.length) return null
  const w = fits[Math.floor(rnd() * fits.length)]
  return { ...w, gpcs: [...w.gpcs] }
}
