import { describe, expect, it } from 'vitest'
import { clipList } from './clipList'
import { readable, spokenWords } from './spoken'

describe('reading questions aloud', () => {
  it.each([
    ['How many dots? ● ●', 'How many dots?'],
    ['Which group has more? A: ●   B: ● ●', 'Which group has more?'],
    ['3 + 2 = ?', '3 plus 2 equals which number'],
    ['1 + ? = 3', '1 plus which number equals 3'],
    ['? − 2 = 2', 'which number minus 2 equals 2'],
    ['5 dimes = ? cents', '5 dimes equals how many cents'],
    ['35 ÷ 7', '35 divided by 7'],
  ])('%s', (shown, said) => expect(readable(shown)).toBe(said))

  it.each([
    ['How many beads?', 'how many beads'],
    ['342 + 15', 'three hundred forty two plus fifteen'],
    ['10,452', 'ten thousand four hundred fifty two'],
    ['8.05', 'eight point zero five'],
    ['Is it 3:00 or 4:25?', "is it three o'clock or four twenty five"],
    ['Let’s go', "let's go"],
  ])('spells out %s', (shown, words) => expect(spokenWords(shown).join(' ')).toBe(words))

  it('lists recordings for the youngest questions and every math word', () => {
    const { phrases, words } = clipList()
    expect(phrases).toContain('How many beads?')
    expect(words).toEqual(expect.arrayContaining(['how', 'many', 'beads', 'plus', 'equals', 'seventeen']))
    expect(phrases.length).toBeLessThan(900)
  })
})
