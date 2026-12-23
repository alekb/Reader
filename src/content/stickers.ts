/**
 * What can hatch for Buddy World (called stickers in the code and in saved
 * progress). Ids are saved, so they stay even where the picture changed to
 * something that fits the scene: 'abc' is a drum now.
 *
 * A random one hatches from the daily surprise egg (the
 * first completed session each day). Stickers are grouped by island theme so
 * the collection fills in alongside the journey. They live in the
 * scene (stickerWorld.ts), where each one does something.
 */
export interface Sticker {
  id: string
  emoji: string
  name: string
  /** What it does in Buddy World. */
  play: Play
  /** Height in percent of the scene. The buddy is 41, so a castle towers over it. */
  size: number
  /** Rarity weight: lower is rarer. */
  weight: number
}
/**
 * fly: loops through the air · sky: changes the weather · place: scenery that stirs ·
 * hop: an animal that greets the buddy · drive: gives the buddy a ride · eat: a snack ·
 * dance: dances along · treasure: the buddy shows it off · party: confetti · swim: leaps from the pond
 */
export type Play = 'fly' | 'sky' | 'place' | 'hop' | 'drive' | 'eat' | 'dance' | 'treasure' | 'party' | 'swim'

const s = (id: string, emoji: string, name: string, play: Play, size: number, weight = 3): Sticker => ({ id, emoji, name, play, size, weight })

export const STICKERS: Sticker[] = [
  s('cat', '🐈', 'Cat', 'hop', 12), s('dog', '🐕', 'Dog', 'hop', 15), s('pig', '🐖', 'Pig', 'hop', 15), s('duck', '🦆', 'Duck', 'hop', 9), s('goat', '🐐', 'Goat', 'hop', 17), s('fox', '🐿️', 'Squirrel', 'hop', 9),
  s('frog', '🐧', 'Penguin', 'hop', 13), s('owl', '🦉', 'Owl', 'fly', 11), s('bee', '🐝', 'Bee', 'fly', 7), s('fish', '🐟', 'Fish', 'swim', 9), s('whale', '🐳', 'Whale', 'swim', 24), s('dolphin', '🐬', 'Dolphin', 'swim', 18),
  s('lion', '🐅', 'Tiger', 'hop', 20), s('zebra', '🦓', 'Zebra', 'hop', 24), s('turtle', '🐢', 'Turtle', 'hop', 10), s('rabbit', '🐇', 'Rabbit', 'hop', 10), s('snake', '🐍', 'Snake', 'hop', 10), s('octopus', '🐙', 'Octopus', 'swim', 13),
  s('sun', '☀️', 'Sun', 'sky', 21), s('moon', '🌙', 'Moon', 'sky', 17), s('rainbow', '🌈', 'Rainbow', 'sky', 25), s('cloud', '☁️', 'Cloud', 'sky', 21), s('star', '⭐', 'Star', 'fly', 12), s('bolt', '⚡', 'Lightning', 'sky', 17),
  s('rocket', '🚀', 'Rocket', 'fly', 26), s('ship', '🚢', 'Ship', 'drive', 28), s('train', '🚂', 'Train', 'drive', 28), s('bike', '🚲', 'Bike', 'drive', 19), s('car', '🚗', 'Car', 'drive', 23), s('jet', '✈️', 'Jet', 'fly', 24),
  s('cake', '🎂', 'Cake', 'eat', 13), s('pie', '🥧', 'Pie', 'eat', 10), s('apple', '🍎', 'Apple', 'eat', 7), s('icecream', '🍦', 'Ice cream', 'eat', 10), s('cookie', '🍪', 'Cookie', 'eat', 8), s('pizza', '🍕', 'Pizza', 'eat', 10),
  s('castle', '🏰', 'Castle', 'place', 47), s('volcano', '🌋', 'Volcano', 'place', 48), s('island', '⛺', 'Tent', 'place', 28), s('mountain', '⛰️', 'Mountain', 'place', 50), s('tree', '🌳', 'Tree', 'place', 38), s('flower', '🌸', 'Flower', 'place', 10),
  s('robot', '🐘', 'Elephant', 'hop', 34), s('dragon', '🐉', 'Dragon', 'dance', 36), s('alien', '🛸', 'Spaceship', 'fly', 20), s('ghost', '👻', 'Ghost', 'dance', 17), s('wizard', '🧙', 'Wizard', 'dance', 25), s('unicorn', '🦕', 'Dinosaur', 'dance', 44, 1),
  s('crown', '👑', 'Crown', 'treasure', 11, 1), s('gem', '💎', 'Gem', 'treasure', 9, 1), s('trophy', '⛲', 'Fountain', 'place', 26, 1), s('medal', '🎈', 'Balloon', 'fly', 17, 2), s('key', '⛄', 'Snowman', 'dance', 22, 1), s('phoenix', '🔥', 'Campfire', 'place', 15, 1),
  s('book', '📖', 'Book', 'treasure', 10), s('pencil', '🎸', 'Guitar', 'treasure', 17), s('abc', '🥁', 'Drum', 'treasure', 13), s('heart', '🦋', 'Butterfly', 'fly', 8), s('party', '🎪', 'Circus', 'place', 39), s('gift', '🎁', 'Gift', 'party', 12, 2),
]

export const STICKER_BY_ID: Record<string, Sticker> = Object.fromEntries(STICKERS.map((x) => [x.id, x]))

/** Pick a sticker, preferring ones the child does not have yet. */
export function pickSticker(owned: string[], rnd: () => number = Math.random): Sticker {
  const ownedSet = new Set(owned)
  const pool = STICKERS.filter((x) => !ownedSet.has(x.id))
  const candidates = pool.length ? pool : STICKERS
  const total = candidates.reduce((a, x) => a + x.weight, 0)
  let r = rnd() * total
  for (const x of candidates) {
    r -= x.weight
    if (r <= 0) return x
  }
  return candidates[candidates.length - 1]
}
