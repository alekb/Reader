import { useCallback, useEffect, useRef, useState } from 'react'
import { useProgress } from '../store/progressStore'
import { GPC_BY_ID } from '../content/gpcs'
import { say, speakSound, speakWord } from '../speech/phonics'
import { stopSpeaking } from '../speech/tts'
import { shuffle } from '../engine/lessonBuilder'
import { hintFor, priority } from './learning'
import { sfx } from '../speech/sfx'

import { Stage } from '../components/Stage'
import { cue } from '../components/cast'
import { ride } from './train'
import { graphemeLabel } from '../content/graphemes'
type Card = { skill: string; prompt: string; choices: string[]; why: string; sound?: string; audio?: boolean }
function card(skill: string, prompt: string, choices: string, why: string, audio = false): Card {
  return { skill, prompt, choices: choices.split('|'), why, audio }
}
const sound = (id: string, a: string, b: string): Card => ({
  ...card('gpc', 'Which spelling makes this sound?', id + '|' + a + '|' + b, 'Listen to the first sound in ' + GPC_BY_ID[id].keyword + '.'),
  sound: id,
})
const ears = [
  card('Rhyme', 'Which rhymes with sun?', 'run|sock|sit', 'Sun and run end in the same sounds.', true),
  card('Initial sound', 'Which starts like fish?', 'fan|cat|dish', 'Fish and fan both start with fff.', true),
  card('Final sound', 'Which ends like dog?', 'pig|duck|dot', 'Dog and pig both end with the sound at the start of goat.', true),
  card('Medial vowel', 'Which has the middle sound of cat?', 'map|mop|cup', 'Stretch cat and map. Hear the same short vowel.', true),
  card('Rhyme', 'Which rhymes with boat?', 'goat|ball|bat', 'Boat and goat share the ending oat.', true),
  card('Deletion', 'Say smile without the first sound.', 'mile|smell|tile', 'Stretch the s, then leave it out. Smile becomes mile.', true),
  card(
    'Substitution',
    'Change the first sound in cat to the first sound in ball.',
    'bat|mat|cab',
    'Keep the ending at. Put the sound from ball in front.',
    true,
  ),
  card('Deletion', 'Take the first sound away from stop.', 'top|pot|hop', 'Leave off the hiss at the start. Stop becomes top.', true),
  card(
    'Substitution',
    'Change the last sound in map to the last sound in cat.',
    'mat|tap|man',
    'Keep the first two sounds. Finish with the last sound in cat.',
    true,
  ),
  card('Initial sound', 'Which starts like ship?', 'shoe|sock|chair', 'Ship and shoe start with the same quiet sound.', true),
  card('Medial vowel', 'Which has the middle sound of pin?', 'sit|pan|pot', 'Pin and sit share the short i sound.', true),
  card('Final sound', 'Which ends like leaf?', 'roof|lake|feet', 'Leaf and roof both finish with fff.', true),
]
const placement = [
  card('letterName', 'Find the letter S.', 's|c|z', 'Look for the curved letter.'),
  sound('s', 'm', 'p'),
  sound('a', 'o', 'i'),
  ears[0],
  sound('t', 'n', 'f'),
  sound('p', 'd', 'b'),
  card('oral', 'Blend the sounds.', 'sat|tap|sun', 'Slide the sounds together to say sat.', true),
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
const advanced = [
  card('Syllables', 'Clap the beats in rabbit.', '2|1|3', 'Say rab, bit. There are two beats.'),
  card('Closed syllables', 'What vowel sound starts the word insect?', 'Short i|Long i|Long e', 'The first syllable in ends with a consonant.'),
  card(
    'Open syllables',
    'Which begins with an open syllable?',
    'robot|rabbit|picnic',
    'The first beat in ro-bot ends in a vowel saying its name.',
  ),
  card('Silent e', 'Which word has a long vowel?', 'kite|kit|kid', 'Silent e changes the sound in kit.'),
  card('Vowel teams', 'Which letters make the vowel sound in train?', 'ai|tr|in', 'The letters a and i work together.'),
  card('R-controlled vowels', 'Which has the same vowel sound as star?', 'farm|hat|rain', 'The r changes the sound of a.'),
  card('Consonant le', 'What is the final syllable in candle?', 'dle|can|and', 'Split it into can and dle.'),
  card('Compounds', 'Put sun and flower together.', 'sunflower|sunlight|flowers', 'Two complete words can make one new word.'),
  card('Prefixes', 'What does reread mean?', 'Read again|Stop reading|Read loudly', 'The prefix re means again.'),
  card('Prefixes', 'Which word means not fair?', 'unfair|fairly|repair', 'The prefix un can mean not.'),
  card(
    'Suffixes',
    'What does helpful mean?',
    'Ready to help|Without help|Help again',
    'The ending ful adds the idea of being full of something.',
  ),
  card('Roots', 'What meaning do transport and portable share?', 'Carry|Write|Light', 'The Latin root port means carry.'),
  card('Endings', 'Which tells about yesterday?', 'jumped|jumps|jumping', 'The ending ed marks past time here.'),
  card('Endings', 'What happens when you add ing to run?', 'running|runing|runeing', 'Double the final consonant after one short vowel here.'),
  card('Irregular spelling', 'Find the word said.', 'said|sad|seed', 'Remember the unusual vowel spelling in said.'),
  card(
    'Vocabulary',
    'The tiny seedling had just two leaves. What is a seedling?',
    'A young plant|A large tree|A tool',
    'Look for clues in tiny and leaves.',
  ),
  card(
    'Inference',
    'The bus was gone. Ana stared at her watch and sighed. Why?',
    'She missed it|She was swimming|She was asleep',
    'The watch and sigh are clues.',
  ),
  card(
    'Prediction',
    'A glass is wobbling at the edge of a table. What might happen next?',
    'It may fall|It will grow|It will sing',
    'Use what you know about gravity.',
  ),
  card(
    'Nonfiction',
    'A bat is a mammal. It has fur and feeds milk to its young. Which detail supports the main idea?',
    'It feeds milk|It can fly|It lives in caves',
    'Milk is a defining feature of mammals.',
  ),
  card(
    'Sequencing',
    'We dug a hole, planted a seed, then watered it. What came second?',
    'Planting|Watering|Digging',
    'Follow the actions in order.',
  ),
]
export type PracticeMode = 'placement' | 'sounds' | 'advanced'
export function Practice({ mode, leave }: { mode: PracticeMode; leave: () => void }) {
  const p = useProgress((s) => s.progress)!
  const study = useProgress((s) => s.study)
  const update = useProgress((s) => s.tutorUpdate)
  const test = mode === 'placement'
  const [cards] = useState(() => {
    const source = test ? placement : mode === 'sounds' ? ears : advanced
    const ordered = test ? source : shuffle(source).sort((a, b) => priority(p, b.skill, b.prompt) - priority(p, a.skill, a.prompt))
    return ordered.map((c) => ({ ...c, options: shuffle(c.choices) }))
  })
  const [i, set] = useState(0)
  const [misses, miss] = useState(0)
  const [passed, pass] = useState<string[]>([])
  const [result, show] = useState('')
  const [selected, pick] = useState('')
  const [help, hint] = useState(0)
  const at = useRef(0)
  const c = cards[i]
  const ask = useCallback(() => {
    stopSpeaking()
    if (!c) return
    if (c.sound) {
      void say(c.prompt)
      void speakSound(c.sound)
    } else if (c.skill === 'oral') {
      for (const id of ['s', 'a', 't']) void speakSound(id, { pauseAfter: 300 })
    } else void say(c.prompt)
  }, [c])
  useEffect(() => {
    at.current = Date.now()
    if (!result) ask()
    return () => stopSpeaking()
  }, [ask, result])
  if (result)
    return (
      <>
        <h2>{result}</h2>
        <p>Only sounds identified independently are queued for review. Your island progress stays intact.</p>
        <button className="btn btn-primary" onClick={leave}>
          Continue
        </button>
      </>
    )
  if (!c)
    return (
      <button className="btn btn-success" onClick={leave}>
        Great practice! ✓
      </button>
    )
  const good = c.choices[0]
  const identify = ['letterName', 'word', 'transfer', 'tricky', 'oral', 'Irregular spelling'].includes(c.skill)
  const item = c.sound ?? (identify ? good : c.prompt)
  function choose(choice: string, now: number, from: Element) {
    const right = choice === good
    if (!selected) study(c.skill, item, right, help, now - at.current, hintFor(good, choice))
    if (test) {
      cue('give', from)
      const errors = right ? misses : misses + 1
      const ok = right && !help && c.sound ? [...passed, c.sound] : passed
      pass(ok)
      miss(errors)
      if (errors >= 3 || i === cards.length - 1) {
        const recommendation = ok.length < 4 ? 'Sound Garden' : ok.length < 8 ? 'Letter Islands' : errors >= 3 ? 'Word Kingdom' : 'Story Forest'
        update({ placement: recommendation }, ok)
        show('Start with ' + recommendation)
      } else {
        set(i + 1)
        hint(0)
      }
      return
    }
    pick(choice)
    cue(right ? 'right' : 'wrong', c.audio ? null : from)
    if (right) sfx.correct()
    else {
      stopSpeaking()
      void say(c.why + ' Let’s try it together. Then try it on your own.')
    }
  }
  return (
    <>
      <Stage
        scene={test ? 'rescue' : mode === 'sounds' ? 'safari' : 'cave'}
        title={test ? 'Island search' : mode === 'sounds' ? 'Sound Garden' : 'Knowledge Galaxy'}
        count={i + ' / ' + cards.length}
        total={cards.length}
        reached={selected === good ? i + 1 : i}
        turn={cards.length}
        prop={(_, lit) => (lit ? '🌸' : '🌱')}
        text={test ? 'Show me what you know!' : selected === good ? 'You found it!' : selected ? 'Try with me!' : 'Listen with me!'}
        mood={selected === good ? 'happy' : 'idle'}
        compact
      />
      <h2>
        {test ? 'Find your starting island' : mode === 'sounds' ? 'Listen closely' : 'Knowledge Galaxy'} · {i + 1}/{cards.length}
      </h2>
      {!c.audio && !identify && <p className="text-xl">{c.prompt}</p>}
      <button
        className="tile"
        onClick={() => {
          hint(help + 1)
          cue('help')
          ask()
        }}
      >
        🔊 Hear again
      </button>
      {c.options.map((option, n) =>
        c.audio ? (
          <div key={option} className="flex gap-2">
            <button
              className="tile flex-1"
              onClick={() => {
                stopSpeaking()
                void speakWord(option)
              }}
            >
              🔊 {n + 1}
            </button>
            <button disabled={selected === good} className="tile flex-1" onClick={(e) => choose(option, Date.now(), e.currentTarget)}>
              Pick {n + 1}
            </button>
          </div>
        ) : (
          <button className="tile font-letter text-2xl" disabled={selected === good} key={option} onClick={(e) => choose(option, Date.now(), e.currentTarget)}>
            {GPC_BY_ID[option]?.grapheme ?? option}
          </button>
        ),
      )}
      {selected && (
        <p role="status">
          {selected === good ? '✓ ' : hintFor(good, selected) + ' '}
          {c.why}
        </p>
      )}
      {selected === good && (
        <button
          className="btn btn-success"
          onClick={() => {
            pick('')
            hint(0)
            set(i + 1)
          }}
        >
          Next
        </button>
      )}
      {test && (
        <button className="tile" onClick={leave}>
          Skip assessment
        </button>
      )}
    </>
  )
}
export function SoundTrain({ leave, daily }: { leave: () => void; daily?: boolean }) {
  const study = useProgress((s) => s.study)
  const [deck] = useState(() => ride(useProgress.getState().progress, daily ? 2 : 10))
  const [i, set] = useState(0)
  const [cars, add] = useState(0)
  const [attempts, tries] = useState(0)
  const [done, finish] = useState(false)
  const [word, sounds] = deck[i]
  useEffect(() => {
    void speakWord(word)
    return () => stopSpeaking()
  }, [word])
  return (
    <>
      <Stage
        scene="train"
        title="Sound Train"
        count={i + (done ? 1 : 0) + ' / ' + deck.length}
        total={deck.length}
        reached={i + (done ? 1 : 0)}
        turn={1}
        text={done ? 'All aboard!' : attempts ? 'Count each sound with me!' : 'One car for each sound!'}
        mood={done ? 'happy' : 'idle'}
        compact
        ground={
          <div key={i} className={'train' + (done ? ' departing' : '')}>
            <span>🚂</span>
            {Array.from({ length: cars }, (_, n) => (
              <span key={n}>
                🚃{done && <em>{graphemeLabel(sounds[n], GPC_BY_ID[sounds[n]].grapheme)}</em>}
              </span>
            ))}
          </div>
        }
      />
      <p>Add one carriage for each sound you hear.</p>
      <button className="tile" onClick={() => {
        cue('help')
        void speakWord(word)
      }}>
        🔊 Hear the word
      </button>
      <p role="status">
        {cars} {cars === 1 ? 'carriage' : 'carriages'}
      </p>
      <div className="flex gap-2">
        {[-1, 1].map((d) => (
          <button key={d} className="tile flex-1" disabled={done || cars + d < 0 || cars + d > 6} onClick={() => {
            add(cars + d)
            sfx.pop()
            cue('give')
          }}>
            {d > 0 ? '+ Add' : '− Remove'}
          </button>
        ))}
      </div>
      {done ? (
        <>
          <p>
            {word} · {sounds.map((id) => graphemeLabel(id, GPC_BY_ID[id].grapheme)).join(' · ')}
          </p>
          <button
            className="btn btn-primary"
            onClick={() => {
              if (i === deck.length - 1) return leave()
              set(i + 1)
              finish(false)
              tries(0)
              add(0)
            }}
          >
            {daily && i === 1 ? 'Start phonics →' : 'Next stop →'}
          </button>
        </>
      ) : (
        <button
          className="btn btn-primary"
          disabled={!cars}
          onClick={() => {
            if (!attempts) study('Segmentation', word, cars === sounds.length)
            tries(attempts + 1)
            if (cars === sounds.length) {
              finish(true)
              cue('right')
              sfx.correct()
            } else {
              add(0)
              cue('wrong')
              void say('One car for each sound. Listen.')
              for (const id of sounds) void speakSound(id, { pauseAfter: 380 })
            }
          }}
        >
          Check
        </button>
      )}
    </>
  )
}
