/**
 * "Learn it first" for reading: a few short animated scenes before a new kind of
 * question, drawn by ReadingArt.tsx and read aloud. [s] is a pure sound (a GPC id).
 *
 * A lesson opens by itself the first time, unless the questions explain themselves
 * (`easy`). It can always be skipped, and opened again from a question.
 */
import { GPC_BY_ID } from '../content/gpcs'
import type { Progress } from '../engine/types'

export type ReadingLesson = { title: string; lines: string[]; easy?: boolean }
const make = (title: string, ...lines: string[]): ReadingLesson => ({ title, lines })
const easy = (title: string, ...lines: string[]): ReadingLesson => ({ title, lines, easy: true })

export const lessons = {
  // Sound Garden and Sound Train: for children who cannot read yet
  rhyme: make('Words that rhyme', 'Cat. Hat. Listen to how they end.', 'They end the same way, so they rhyme!', 'Cat and dog end in different ways. They do not rhyme.'),
  first: make('The first sound', 'Say sun slowly. [s] comes first.', 'Sock starts with [s] too.', 'Sun and sock start the same. Ball does not.'),
  last: make('The last sound', 'Say bus slowly. Listen to the end.', 'The last sound is [s].', 'Dress ends with [s] too.'),
  middle: make('The middle sound', 'Pig has three sounds. [p] [i] [g]', 'The one in the middle is [i].', 'Fish has [i] in the middle too.'),
  drop: make('Take a sound away', 'Say clock. The first sound is [c].', 'Now take that sound away.', 'What is left? Lock!'),
  swap: make('Swap a sound', 'Here is cat. The first sound is [c].', 'Hen starts with [h]. Swap the sounds.', 'Now the word is hat!'),
  train: make('One car for each sound', 'Here is a word. Shop.', 'Say it slowly. [sh] [o] [p]', 'Three sounds, so the train gets three cars.'),

  // Letter Islands
  magic: make('Magic e', 'Here is pin. The i says [i].', 'Put an e on the end. The e makes no sound.', 'But now the i says its name. Pine!'),
  edsounds: make('Three sounds of -ed', 'Jumped. The ending says [ed_t].', 'Rained. The ending says [ed_d].', 'Painted. The ending says [ed_id].', 'They look the same. They all tell you it already happened.'),
  double: make('Double the last letter', 'Run has a short vowel and one last letter.', 'Double that last letter first.', 'Then add the ending. Running!'),

  // Knowledge Galaxy
  syllables: make('Beats in a word', 'Say pumpkin. Clap once for each beat.', 'Pump, kin. Two claps, so two beats.', 'Every beat has one vowel sound.'),
  beats: make('Open and closed beats', 'Look at he. The vowel comes last. The beat is open.', 'In an open beat, the vowel says its name.', 'Hen ends with a consonant. The beat is closed, so the vowel is short.', 'Tulip starts with an open beat. Magnet starts with a closed one.'),
  teams: make('Vowel teams', 'Two vowels can work as a team.', 'In leaf, the team makes one sound. [ea]', 'Pie has a team too. [ie]'),
  bossyr: make('Bossy r', 'Here is bun. The vowel says [u].', 'Put an r after the vowel. Burn!', 'The r changes the sound. Together they say [ur].'),
  le: make('Words that end in -le', 'Look at the end of apple.', 'The last beat takes the letter before it too.', 'Turtle splits the same way.'),
  compound: easy('Two words make one', 'Star is a word. Fish is a word.', 'Push them together. Starfish!', 'Both parts help you with the meaning.'),
  prefix: make('Word starters', 'A prefix goes at the start of a word.', 'Unhappy means not happy. The prefix changed the meaning.', 'Redo means do it again. This prefix means again.'),
  suffix: make('Word endings with a meaning', 'A suffix goes at the end of a word.', 'Careful means full of care.', 'Careless means without care.'),
  roots: make('Word roots', 'Many words can grow from one old root.', 'The root spect means look.', 'Spectacles help you look. A spectator looks on.'),
  endings: make('Endings that tell you when', 'Today I help. Yesterday I helped.', 'Right now, I am helping.', 'Some words double the last letter first. Swim, swimming.', 'Some words drop the e first. Ride, riding.'),
  heart: make('Words to learn by heart', 'Here is the word what. Most of it sounds just right.', 'One letter is tricky. Learn that part by heart.', 'Say it, spell it, then write it.'),
  vocab: make('Be a word detective', 'Is a word new to you? Look at the words around it.', 'The enormous dog filled the whole sofa.', 'It filled the sofa, so enormous means very big.'),
  clues: make('Find the clues', 'A story does not tell you everything.', 'Leo shivered and put on a coat.', 'It never says so, but Leo is cold. The clues tell you.'),
  predict: easy('What happens next?', 'Good readers guess what comes next.', 'Dark clouds roll in. The wind blows.', 'It will probably rain. Read on and check!'),
  bigidea: make('The big idea', 'Facts belong together around one big idea.', 'Bees help plants grow. That is the big idea.', 'Bees carry pollen to flowers. That detail tells you how.'),
  order: easy('First, next, last', 'Stories happen in order.', 'First you crack an egg. Next you cook it. Last, you eat it.', 'Words like first, next and last show you the order.'),
} satisfies Record<string, ReadingLesson>
export type ReadingTopic = keyof typeof lessons

const bySkill: Record<string, ReadingTopic> = {
  Rhyme: 'rhyme',
  'Initial sound': 'first',
  'Final sound': 'last',
  'Medial vowel': 'middle',
  Deletion: 'drop',
  Substitution: 'swap',
  Segmentation: 'train',
  Syllables: 'syllables',
  'Closed syllables': 'beats',
  'Open syllables': 'beats',
  'Silent e': 'magic',
  'Vowel teams': 'teams',
  'R-controlled vowels': 'bossyr',
  'Consonant le': 'le',
  Compounds: 'compound',
  Prefixes: 'prefix',
  Suffixes: 'suffix',
  Roots: 'roots',
  Endings: 'endings',
  'Irregular spelling': 'heart',
  Vocabulary: 'vocab',
  Inference: 'clues',
  Prediction: 'predict',
  Nonfiction: 'bigidea',
  Sequencing: 'order',
}
export const lessonForSkill = (skill: string): ReadingTopic | undefined => bySkill[skill]

/** The few new sounds in Letter Islands that come with a rule. */
const byRule: [ReadingTopic, string[]][] = [
  ['magic', ['a_e', 'i_e', 'o_e', 'u_e', 'e_e']],
  ['double', ['ing']],
  ['edsounds', ['ed_t', 'ed_d', 'ed_id']],
]
export const lessonForSound = (id: string): ReadingTopic | undefined => byRule.find(([, ids]) => ids.includes(id))?.[0]

/** True until a child has watched or skipped the lesson, or shown that they know it already. */
export function firstTime(p: Progress, topic: ReadingTopic): boolean {
  if ((lessons[topic] as ReadingLesson).easy || p.tutor?.learned?.includes(topic)) return false
  if (byRule.some(([t, ids]) => t === topic && ids.some((id) => p.gpcs[id]))) return false
  return !p.tutor?.events.some((e) => e.correct && !e.hints && bySkill[e.skill] === topic)
}

/** A line cut into what the voice says and the pure sounds in between. */
export function pieces(line: string): { text?: string; sound?: string }[] {
  return line
    .split(/\[(\w+)\]/)
    .map((part, i) => (i % 2 ? { sound: part } : { text: part.replace(/^[\s.,!?]+/, '').trim() }))
    .filter((part) => part.sound || /\w/.test(part.text ?? ''))
}
/** How a sound looks in a line: its spelling, or for -ed what it says. */
export const soundLabel = (id: string) => (id.startsWith('ed_') ? GPC_BY_ID[id].sound.replaceAll('/', '') : GPC_BY_ID[id].grapheme)
