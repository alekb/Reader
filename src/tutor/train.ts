import { priority } from './learning'
import { WORD_BY_TEXT } from '../content/words'
import { shuffleArr } from '../components/activities/common'
import type { Progress } from '../engine/types'

/**
 * Words for Sound Train, by number of sounds. Left out on purpose: x and qu (two
 * sounds in one spelling) and words where a child could fairly count differently.
 */
export const train: [word: string, sounds: string[]][] = (
  'at up in on see bee pie car cow boy ' +
  'cat dog sun pig bus bed map net cup hen ship fish chip duck sock king ring bath moth shell chick rain nail sheep feet light goat boat soap moon boot book fork corn bird coin leaf tree star cake bike bone nose phone ' +
  'frog stop milk hand jump tent flag crab nest lamp clock truck train spoon sleep cloud snake grape stone clown ' +
  'plant crisp string'
)
  .split(' ')
  .map((word) => [word, WORD_BY_TEXT[word].gpcs])

/** One ride: words missed before come first, then ones not ridden yet. Short words lead, and are all a beginner gets. */
export function ride(p: Progress | null, length: number): typeof train {
  const seen = (word: string) => p?.tutor?.events.filter((e) => e.skill === 'Segmentation' && e.item === word).length ?? 0
  const beginner = (p?.tutor?.events.filter((e) => e.skill === 'Segmentation').length ?? 0) < 10
  const rank = ([word, sounds]: (typeof train)[number]) => (p ? priority(p, 'Segmentation', word) : 0) * 10 - seen(word) - (beginner && sounds.length > 3 ? 0.5 : 0)
  return shuffleArr(train)
    .sort((a, b) => rank(b) - rank(a))
    .slice(0, length)
    .sort((a, b) => a[1].length - b[1].length)
}
