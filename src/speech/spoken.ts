/**
 * Turns on-screen text into something that can be read aloud: math signs become
 * words, and a sentence can be split into single words so recorded word clips can
 * read it when the device has no voice of its own.
 */

/** Counters drawn in a question. Reading them out would be noise, or give the answer away. */
const COUNTERS = /[●★▲■✿]/g

export function readable(text: string): string {
  return text
    .replace(COUNTERS, ' ')
    .replace(/\$1(?![\d,.]*\d)/g, '1 dollar')
    .replace(/\$(\d[\d,.]*\d|\d)/g, '$1 dollars')
    .replace(/(?:\b[A-Z]:\s*)+$/, '') // "A: ●  B: ● ●" with the counters gone
    .replace(/=\s*\?(?=\s+[a-z])/gi, '= how many')
    .replace(/(^|[\s=])\?(?=\s*[+×=/÷−]|\s|$)/g, '$1which number')
    .replace(/\?(?=\s*[+×=/])/g, 'which number')
    .replaceAll('×', ' times ')
    .replaceAll('÷', ' divided by ')
    .replaceAll('−', ' minus ')
    .replaceAll('+', ' plus ')
    .replaceAll('=', ' equals ')
    .replaceAll('/', ' over ')
    .replace(/\s+/g, ' ')
    .trim()
}

const ONES =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const SCALES = [
  [1e9, 'billion'],
  [1e6, 'million'],
  [1e3, 'thousand'],
  [100, 'hundred'],
] as const
/** Every word a number can need. */
export const NUMBER_WORDS = [...ONES, ...TENS, ...SCALES.map(([, name]) => name), 'point', "o'clock"]

function numberWords(n: number): string[] {
  if (n < 20) return [ONES[n]]
  if (n < 100) return [TENS[Math.floor(n / 10) - 2], ...(n % 10 ? [ONES[n % 10]] : [])]
  const [size, name] = SCALES.find(([s]) => n >= s)!
  return [...numberWords(Math.floor(n / size)), name, ...(n % size ? numberWords(n % size) : [])]
}
const digits = (s: string) => [...s].map((d) => ONES[Number(d)])

/** The words of a sentence in reading order, with numbers spelled out. */
export function spokenWords(text: string): string[] {
  const plain = readable(text).toLowerCase().replaceAll('’', "'").replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
  return [...plain.matchAll(/(\d+):(\d\d)|(\d+)(?:\.(\d+))?|[a-z]+(?:'[a-z]+)*/g)].flatMap(([word, hour, minute, whole, part]) => {
    if (hour) return [...numberWords(+hour), ...(minute === '00' ? ["o'clock"] : minute[0] === '0' ? ['o', ONES[+minute]] : numberWords(+minute))]
    if (whole) return [...(whole.length > 12 ? digits(whole) : numberWords(+whole)), ...(part ? ['point', ...digits(part)] : [])]
    // Recorded under this spelling, which sounds the same.
    return [word.replace(/^((?:centi|milli|kilo)?)meter(s?)$/, '$1metre$2')]
  })
}
