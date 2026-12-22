import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Character } from '../components/Character'
import { Screen } from '../components/ui'
import type { Act } from '../components/cast'
import { CHARACTERS } from '../content/characters'
import type { CharacterBase } from '../content/characters'
import { useProgress } from '../store/progressStore'
import { sfx } from '../speech/sfx'
import { say } from '../speech/phonics'
import { warmUp } from '../speech/tts'
import { firebaseEnabled } from '../firebase/config'
import { markPicked, needsPick } from './WhoIsPlaying'

export function Onboarding() {
  const nav = useNavigate()
  const setup = useProgress((s) => s.setup)
  /** Other children on this device: a parent is adding one more. */
  const otherCount = useProgress((s) => Object.keys(s.others).length)
  const [name, setName] = useState('')
  const [hello, setHello] = useState<{ name: Act }>()
  const [base, setBase] = useState<CharacterBase | null>(null)
  // The app was closed while adding a child: back to the children who already play.
  if (needsPick(otherCount + 1)) return <Navigate to="/who" replace />

  return (
    <Screen className="items-center gap-5 px-5 pb-10 pt-10">
      <div className="text-5xl font-extrabold text-grape">Quest Academy</div>
      <div className="text-center text-lg font-bold text-ink/60">Pick your buddy and let's go!</div>
      <div className="buddy-grid grid w-full grid-cols-6 gap-3">
        {CHARACTERS.map((c) => (
          <button
            key={c.base}
            onClick={() => {
              warmUp()
              sfx.pop()
              setBase(c.base)
              setHello({ name: 'wave' })
              say(`I'm ${c.name}! ${c.tagline}`)
            }}
            aria-pressed={base === c.base}
            className={`tile col-span-2 flex-col gap-1 px-0 py-2 ${base === c.base ? 'ring-4 ring-grape bg-sun' : ''}`}
          >
            <Character base={c.base} mood={base === c.base ? 'happy' : 'idle'} size={112} voice={base === c.base} act={base === c.base ? hello : undefined} />
            <div className="text-lg font-extrabold">{c.name}</div>
          </button>
        ))}
      </div>
      <label className="w-full">
        <div className="mb-1 text-lg font-bold text-ink/70">Your name</div>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Type your name"
          maxLength={20}
          className="w-full rounded-2xl border-4 border-grape/30 bg-white px-4 py-3 text-2xl font-bold outline-none focus:border-grape"
        />
      </label>
      <button
        disabled={!base}
        onClick={() => {
          if (!base) return
          setup(name, base)
          markPicked()
          sfx.fanfare()
          nav('/', { replace: true })
        }}
        className="btn btn-primary w-full"
      >
        Start the adventure ➜
      </button>
      <button disabled={!base} className="tile w-full p-3 font-bold" onClick={()=>{
        if(!base)return
        setup(name,base)
        markPicked()
        warmUp()
        nav('/learn/placement',{replace:true})
      }}>🧭 Find your starting island · optional</button>
      <button className="tile w-full p-3 font-bold" disabled={!base} onClick={()=>{
        if(!base)return
        setup(name,base)
        markPicked()
        warmUp()
        nav('/math',{replace:true})
      }}>🏰 Start with math</button>
      {otherCount > 0 && (
        <button onClick={() => nav('/who')} className="text-center text-sm font-bold text-grape underline">
          Back to the other children
        </button>
      )}
      {firebaseEnabled && otherCount === 0 && (
        <button onClick={() => nav('/parent')} className="text-center text-sm font-bold text-grape underline">
          Parents: already have an account? Sign in to restore progress
        </button>
      )}
    </Screen>
  )
}
