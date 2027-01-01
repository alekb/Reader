import { GPC_BY_ID } from '../content/gpcs'
import type { Progress } from '../engine/types'
import { shuffle } from '../engine/lessonBuilder'
import { WORD_BY_TEXT } from '../content/words'

/** Pictures for answers that are not in the word bank. */
const PICTURES: Record<string, string> = { ball: '⚽', shoe: '👟', mouse: '🐭', key: '🔑', giraffe: '🦒', ice: '🧊', rice: '🍚', mug: '☕' }
/** Spoken answers are chosen by picture, so pick words that a child can name from one. */
export const pictureOf = (word: string): string | undefined => PICTURES[word] ?? WORD_BY_TEXT[word]?.emoji

/** The first choice is the right one. Progress is saved under skill and prompt: do not reword a prompt. [s] in `why` is a pure sound. */
export type Card = { skill: string; prompt: string; choices: string[]; why: string; sound?: string; audio?: boolean }
function card(skill: string, prompt: string, choices: string, why: string, audio = false): Card {
  return { skill, prompt, choices: choices.split('|'), why, audio }
}
const sound = (id: string, a: string, b: string): Card => ({
  ...card('gpc', 'Which spelling makes this sound?', id + '|' + a + '|' + b, 'Listen to the first sound in ' + GPC_BY_ID[id].keyword + '.'),
  sound: id,
})
const heard = (skill: string, ...rows: [prompt: string, choices: string, why: string][]) => rows.map((row) => card(skill, ...row, true))
const read = (skill: string, ...rows: [prompt: string, choices: string, why: string][]) => rows.map((row) => card(skill, ...row))

export const ears = [
  ...heard(
    'Rhyme',
    ['Which rhymes with sun?', 'run|sock|cup', 'Sun and run end in the same sounds.'],
    ['Which rhymes with boat?', 'goat|ball|bat', 'Boat and goat end in the same sounds.'],
    ['Which rhymes with cake?', 'snake|cup|kite', 'Cake and snake end in the same sounds.'],
    ['Which rhymes with tree?', 'bee|tent|train', 'Tree and bee end in the same sound.'],
  ),
  ...heard(
    'Initial sound',
    ['Which starts like fish?', 'fox|cat|dish', 'Fish and fox both start with [f].'],
    ['Which starts like ship?', 'shoe|sock|chair', 'Ship and shoe both start with [sh].'],
    ['Which starts like moon?', 'mouse|nose|spoon', 'Moon and mouse both start with [m].'],
    ['Which starts like cake?', 'key|nose|snake', 'Cake and key both start with [k].'],
  ),
  ...heard(
    'Final sound',
    ['Which ends like dog?', 'pig|duck|dot', 'Dog and pig both end with [g].'],
    ['Which ends like leaf?', 'giraffe|leg|sheep', 'Leaf and giraffe both end with [f].'],
    ['Which ends like cup?', 'soap|duck|pen', 'Cup and soap both end with [p].'],
    ['Which ends like bed?', 'road|bell|bag', 'Bed and road both end with [d].'],
  ),
  ...heard(
    'Medial vowel',
    ['Which has the middle sound of cat?', 'map|dog|cup', 'Cat and map both have [a] in the middle.'],
    ['Which has the middle sound of pin?', 'pig|pan|pot', 'Pin and pig both have [i] in the middle.'],
    ['Which has the middle sound of feet?', 'sheep|foot|fish', 'Feet and sheep both have [ee] in the middle.'],
    ['Which has the middle sound of cup?', 'bus|cap|pot', 'Cup and bus both have [u] in the middle.'],
  ),
  ...heard(
    'Deletion',
    ['Say snail without the first sound.', 'nail|snake|train', 'Snail starts with [s]. Leave it out, and snail becomes nail.'],
    ['Take the first sound away from train.', 'rain|tree|ring', 'Train starts with [t]. Leave it out, and train becomes rain.'],
    ['Say farm without the first sound.', 'arm|car|leg', 'Farm starts with [f]. Leave it out, and farm becomes arm.'],
    ['Take the first sound away from mice.', 'ice|mouse|rice', 'Mice starts with [m]. Leave it out, and mice becomes ice.'],
  ),
  ...heard(
    'Substitution',
    ['Change the first sound in cat to the first sound in ball.', 'bat|hat|bug', 'Ball starts with [b]. Put it in front, and cat becomes bat.'],
    ['Change the last sound in cat to the last sound in cup.', 'cap|cup|bat', 'Cup ends with [p]. Put it at the end, and cat becomes cap.'],
    ['Change the first sound in rug to the first sound in moon.', 'mug|run|hug', 'Moon starts with [m]. Put it in front, and rug becomes mug.'],
    ['Change the last sound in bus to the last sound in dog.', 'bug|bag|bat', 'Dog ends with [g]. Put it at the end, and bus becomes bug.'],
  ),
]
export const placement = [
  card('letterName', 'Find the letter S.', 's|c|z', 'Look for the curved letter.'),
  sound('s', 'm', 'p'),
  sound('a', 'o', 'i'),
  ears[0],
  sound('t', 'n', 'f'),
  sound('p', 'd', 'b'),
  card('oral', 'Which word do these sounds make?', 'cat|cap|sun', 'Slide the sounds together to say cat.', true),
  card('word', 'Find the word tap.', 'tap|pat|tip', 'Look at the first and last sounds.'),
  ...['i', 'n', 'm', 'd'].map((id, i) => sound(id, ['a', 'm', 'n', 'b'][i], ['e', 't', 'p', 'p'][i])),
  card('transfer', 'Find the pretend word mip.', 'mip|map|nip', 'Blend each letter from left to right.'),
  card('tricky', 'Find the word the.', 'the|to|then', 'Remember the whole word the.'),
  card('sentence', 'Sam sat on a mat. Where did he sit?', 'On a mat|On a bus|In a bed', 'Listen for the word after on.'),
  sound('sh', 's', 'ch'),
  sound('ai', 'ee', 'oa'),
  card('word', 'Find the word sheep.', 'sheep|ship|sheet', 'Check the middle vowel and the end.'),
  card('transfer', 'Find the pretend word flome.', 'flome|flame|flop', 'The final e makes the o say its name.'),
  card(
    'Inference',
    'The path was wet and Dad folded his umbrella. What probably just ended?',
    'Rain|Lunch|A race',
    'A wet path and umbrella are clues.',
  ),
]
export const advanced = [
  ...read(
    'Syllables',
    ['Clap the beats in rabbit.', '2|1|3', 'Say rab, bit. There are two beats.'],
    ['Clap the beats in elephant.', '3|2|4', 'Say it slowly and clap. There are three beats.'],
    ['Which word has one beat?', 'shoe|tiger|monkey', 'Shoe has one vowel sound, so it has one beat.'],
    ['Which word has three beats?', 'dinosaur|pencil|cat', 'Dinosaur has three beats. Pencil has two, and cat has one.'],
  ),
  ...read(
    'Closed syllables',
    ['What vowel sound starts the word insect?', 'Short i|Long i|Long e', 'The first syllable in ends with a consonant.'],
    ['Which word is one closed beat?', 'met|me|we', 'Met ends with a consonant, so the vowel is short.'],
    ['Where does the word basket split?', 'bas-ket|ba-sket|bask-et', 'Split between the two consonants. Both beats are closed.'],
    ['Which word begins with a closed beat?', 'napkin|tiger|music', 'The first beat in napkin is nap. It ends with a consonant.'],
  ),
  ...read(
    'Open syllables',
    ['Which begins with an open syllable?', 'robot|rabbit|picnic', 'The first beat in robot ends in a vowel saying its name.'],
    ['Which word is one open beat?', 'go|got|gum', 'Go ends with its vowel, so the vowel says its name.'],
    ['Where does the word tiger split?', 'ti-ger|tig-er|t-iger', 'The first beat ends in a vowel saying its name.'],
    ['Which word starts with an open beat?', 'baby|basket|button', 'The first beat in baby ends in a vowel saying its name.'],
  ),
  ...read(
    'Silent e',
    ['Which word has a long vowel?', 'kite|kit|kid', 'Silent e changes the sound in kit.'],
    ['Put an e on the end of cap. What word is it now?', 'cape|cap|cup', 'The e is silent. It makes the vowel say its name.'],
    ['Take the e away from hope. What word is left?', 'hop|hope|hoop', 'Without the silent e, the vowel is short again.'],
    ['You can eat ice cream from it. Which spelling is right?', 'cone|con|conn', 'The silent e makes the vowel say its name.'],
  ),
  ...read(
    'Vowel teams',
    ['Which letters make the vowel sound in train?', 'ai|tr|in', 'The letters a and i work together.'],
    ['Which letters make the vowel sound in boat?', 'oa|bo|at', 'The two vowels in the middle work together.'],
    ['Which has the same vowel sound as rain?', 'play|ran|ride', 'Rain and play have the same sound, with different teams.'],
    ['Which word has a vowel team?', 'seed|sled|send', 'The two vowels in seed make one sound.'],
  ),
  ...read(
    'R-controlled vowels',
    ['Which has the same vowel sound as star?', 'farm|hat|rain', 'The r changes the sound of a.'],
    ['Which has the same vowel sound as bird?', 'turn|bread|ride', 'Bird and turn have the same sound with different spellings.'],
    ['Which has the same vowel sound as corn?', 'storm|car|cone', 'The r changes the vowel in corn and storm the same way.'],
    ['Put an r after the vowel in cat. What word is it now?', 'cart|chat|coat', 'The r goes after the vowel and changes its sound.'],
  ),
  ...read(
    'Consonant le',
    ['What is the final syllable in candle?', 'dle|can|and', 'Split it into can and dle.'],
    ['What is the final syllable in table?', 'ble|tab|able', 'The last beat takes the consonant before the ending.'],
    ['Where does the word purple split?', 'pur-ple|purp-le|pu-rple', 'The last beat takes the consonant before the ending.'],
    ['It means not big. Which spelling is right?', 'little|littel|littil', 'The last beat in little is spelled like the one in bottle.'],
  ),
  ...read(
    'Compounds',
    ['Put sun and flower together.', 'sunflower|sunlight|flowers', 'Two complete words can make one new word.'],
    ['Put tooth and brush together.', 'toothbrush|toothpaste|hairbrush', 'Say the first word, then the second word.'],
    ['Which one is made of two words?', 'snowman|winter|scarf', 'Snow and man are both complete words.'],
    ['Which word means a room with a bed?', 'bedroom|bathroom|bedtime', 'Both parts help you with the meaning.'],
  ),
  ...read(
    'Prefixes',
    ['What does reread mean?', 'Read again|Stop reading|Read loudly', 'The prefix re means again.'],
    ['Which word means not fair?', 'unfair|fairly|repair', 'The prefix un can mean not.'],
    ['What does preheat mean?', 'Heat before|Heat again|Do not heat', 'The prefix pre means before.'],
    ['What does unlock mean?', 'Open a lock|Lock again|Lock tightly', 'Here the prefix un means do the opposite.'],
  ),
  ...read(
    'Suffixes',
    ['What does helpful mean?', 'Ready to help|Without help|Help again', 'The ending ful adds the idea of being full of something.'],
    ['What does fearless mean?', 'Without fear|Full of fear|Afraid again', 'The ending less means without.'],
    ['Which word means a person who teaches?', 'teacher|teaching|teaches', 'The ending can turn an action into a person who does it.'],
    ['Which word means in a slow way?', 'slowly|slower|slowest', 'The ending tells how something is done.'],
  ),
  ...read(
    'Roots',
    ['What meaning do transport and portable share?', 'Carry|Write|Light', 'The Latin root port means carry.'],
    ['What meaning do telescope and television share?', 'Far away|Very small|Very loud', 'The Greek root tele means far.'],
    ['What meaning do bicycle and tricycle share?', 'Wheel|Two|Fast', 'The root cycle means wheel.'],
    ['Which word grows from the root that means look?', 'inspect|insect|object', 'The root spect means look. Inspect means look closely.'],
  ),
  ...read(
    'Endings',
    ['Which tells about yesterday?', 'jumped|jumps|jumping', 'The ending ed marks past time here.'],
    ['What happens when you add ing to run?', 'running|runing|runeing', 'Double the final consonant after one short vowel here.'],
    ['What happens when you add ed to stop?', 'stopped|stoped|stopt', 'Double the last letter after one short vowel.'],
    ['What happens when you add ing to bake?', 'baking|bakeing|bakking', 'Drop the silent e before the ending.'],
  ),
  ...read(
    'Irregular spelling',
    ['Find the word said.', 'said|sad|seed', 'Remember the unusual vowel spelling in said.'],
    ['Find the word was.', 'was|saw|wish', 'Remember the unusual vowel in was.'],
    ['Find the word could.', 'could|cold|cloud', 'Remember the silent letter in could.'],
    ['Find the word people.', 'people|purple|pebble', 'Remember the unusual vowel spelling in people.'],
  ),
  ...read(
    'Vocabulary',
    ['The tiny seedling had just two leaves. What is a seedling?', 'A young plant|A large tree|A tool', 'Look for clues in tiny and leaves.'],
    ['Max was famished. He ate three plates of food. What does famished mean?', 'Very hungry|Very tired|Very late', 'He ate a lot of food. That is the clue.'],
    ['The soup was scalding, so Mia let it cool. What does scalding mean?', 'Very hot|Very salty|Very old', 'She let it cool. That is the clue.'],
    ['The glass was fragile, so we carried it with care. What does fragile mean?', 'Easy to break|Very heavy|Brand new', 'They carried it with care. That is the clue.'],
  ),
  ...read(
    'Inference',
    ['The bus was gone. Ana stared at her watch and sighed. Why?', 'She missed it|She was swimming|She was asleep', 'The watch and sigh are clues.'],
    ['Ben had crumbs on his chin. The cookie jar was empty. What did Ben do?', 'Ate the cookies|Baked a cake|Washed the jar', 'The crumbs and the empty jar are clues.'],
    ['Everyone sang, and Zoe blew out six candles. What day was it?', 'Her birthday|Her first day at school|A snow day', 'The song and the candles are clues.'],
    ['Nora felt her heart pound as she walked onto the stage. How did she feel?', 'Nervous|Bored|Sleepy', 'A pounding heart is a clue.'],
  ),
  ...read(
    'Prediction',
    ['A glass is wobbling at the edge of a table. What might happen next?', 'It may fall|It will grow|It will sing', 'Use what you know about gravity.'],
    ['Tom left his ice cream in the hot sun. What might happen next?', 'It will melt|It will freeze|It will grow', 'Use what you know about heat and ice.'],
    ['The sky turns black and thunder rumbles. What might happen next?', 'It will rain|It will get sunny|It will be quiet', 'Thunder and a dark sky are clues.'],
    ['A puppy sees an open gate. What might happen next?', 'It may run out|It may read a book|It may fly away', 'Use what you know about puppies.'],
  ),
  ...read(
    'Nonfiction',
    ['A bat is a mammal. It has fur and feeds milk to its young. Which detail supports the main idea?', 'It feeds milk|It can fly|It lives in caves', 'Milk is a defining feature of mammals.'],
    ['Ants work as a team. Some find food. Some guard the nest. What is the big idea?', 'Ants work together|Ants are small|Ants eat leaves', 'Every fact tells about ants helping each other.'],
    ['A camel can live in dry places. It can go for days without water. Which detail tells how?', 'It can go without water|It has long legs|It can carry people', 'Dry places have little water, so that detail fits.'],
    ['Penguins cannot fly. They use their wings to swim. How do penguins use their wings?', 'To swim|To fly|To dig', 'Look back at the second fact.'],
  ),
  ...read(
    'Sequencing',
    ['We dug a hole, planted a seed, then watered it. What came second?', 'Planting|Watering|Digging', 'Follow the actions in order.'],
    ['First we mixed the batter. Then we baked it. Last, we ate the cake. What came last?', 'Eating|Baking|Mixing', 'Look for the word last.'],
    ['Eli looked at a book after he brushed his teeth. What did Eli do first?', 'Brushed his teeth|Looked at a book|Went to sleep', 'The word after tells you the book came later.'],
    ['Put on your socks before your shoes. What goes on first?', 'Socks|Shoes|A hat', 'The word before tells you what goes first.'],
  ),
]

const asked = (c: Card, skill: string, item: string) => skill === c.skill && (item === c.prompt || item === c.choices[0])
/** Whether an answer came from one of these decks. Books and other games save under some of the same skills. */
export const inDeck = (skill: string, item: string) => [...ears, ...advanced].some((c) => asked(c, skill, item))

/**
 * One sitting: a few skills, with their questions side by side so each can start
 * with its lesson. Up to two skills with a question missed last time, taking turns,
 * then the ones not practiced for longest. Hearing a question again does not make it hard.
 */
export function sitting(p: Progress, cards: Card[], skills = 4, each = 3): Card[] {
  const done = new Map(
    cards.map((c) => {
      const own = p.tutor?.events.filter((e) => asked(c, e.skill, e.item)) ?? []
      const last = own.at(-1)
      return [c, { times: own.length, at: last?.at ?? 0, missed: !!last && !last.correct }]
    }),
  )
  const all = [...new Set(cards.map((c) => c.skill))].map((skill) => {
    const own = cards.filter((c) => c.skill === skill)
    const past = own.map((c) => done.get(c)!)
    return { own, missed: past.some((d) => d.missed), at: Math.max(p.tutor?.last?.[skill] ?? 0, ...past.map((d) => d.at)) }
  })
  const hard = all.filter((s) => s.missed).sort((a, b) => a.at - b.at).slice(0, 2)
  const rest = all.filter((s) => !hard.includes(s)).sort((a, b) => a.at - b.at)
  return [...hard, ...rest].slice(0, skills).flatMap(({ own }) =>
    shuffle(own)
      .sort((a, b) => Number(done.get(b)!.missed) - Number(done.get(a)!.missed) || done.get(a)!.times - done.get(b)!.times)
      .slice(0, each),
  )
}
