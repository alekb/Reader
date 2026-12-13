import { useEffect } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useProgress } from '../store/progressStore'
import { Screen, TopBar } from '../components/ui'
import { Library } from './Library'
import { Practice, SoundTrain } from './Practice'
import { Writing } from './Writing'
import { stopSpeaking } from '../speech/tts'
import { empty } from './learning'

const worlds = [
  ['sounds', '🌱 Sound Garden', 'Listen for rhymes and change sounds'],
  ['train', '🚂 Sound Train', 'Build words one sound at a time'],
  ['play', '🏝 Letter Islands', 'Your daily phonics lesson'],
  ['writing', '🏰 Word Kingdom', 'Spell and write from memory'],
  ['books', '🌲 Story Forest', '100 books · comprehension and fluency'],
  ['advanced', '🌌 Knowledge Galaxy', 'Syllables, word parts and meaning'],
  ['placement', '🧭 Find your starting island', 'Optional skill check'],
]
export function Tutor() {
  const nav = useNavigate()
  const daily = useSearchParams()[0].get('daily') === '1'
  const { area } = useParams()
  const p = useProgress((s) => s.progress)!
  const t = p.tutor ?? empty
  const leave = () => nav(area ? '/learn' : '/')
  useEffect(() => () => stopSpeaking(), [area])
  const suggestion = t.placement ?? (p.sessionsCompleted ? 'Story Forest' : 'Sound Garden')
  return (
    <Screen className="pb-12">
      <TopBar title="Learning worlds" onBack={leave} />
      <div key={area ?? 'hub'} className="tutor flex flex-col gap-4 px-4 pt-4">
        {area === 'books' ? (
          <Library leave={leave} />
        ) : area === 'train' ? (
          <SoundTrain daily={daily} leave={daily ? () => nav('/play') : leave} />
        ) : area === 'writing' ? (
          <Writing />
        ) : area === 'sounds' || area === 'placement' || area === 'advanced' ? (
          <Practice mode={area} leave={leave} />
        ) : (
          <>
            <h2>Today with {p.childName}</h2>
            <p>Start with {suggestion}. Try a short lesson, then read together.</p>
            <button className="btn btn-primary" onClick={() => nav('/learn/train?daily=1')}>
              Daily quest · Start with two sound puzzles
            </button>
            {worlds.map(([path, title, detail]) => (
              <button key={path} className="tile flex-col" onClick={() => nav(path === 'play' ? '/play' : '/learn/' + path)}>
                <strong className="text-xl">{title}</strong>
                <small>{detail}</small>
              </button>
            ))}
            <h2>My achievements</h2>
            <p>
              📚 {t.books.length} books · {p.treasures.length} island crystals
            </p>
            {t.awards.map((a) => (
              <div key={a} className="rounded-2xl bg-sun p-2">
                {a}
              </div>
            ))}
          </>
        )}
      </div>
    </Screen>
  )
}
