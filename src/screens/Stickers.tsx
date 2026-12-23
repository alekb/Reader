import { useNavigate } from 'react-router-dom'
import { StickerWorld } from '../components/StickerWorld'
import { Screen, TopBar } from '../components/ui'
import { STICKERS } from '../content/stickers'
import { addTo, worldOf } from '../content/stickerWorld'
import { useProgress } from '../store/progressStore'
import { speakWord } from '../speech/phonics'
import { sfx } from '../speech/sfx'
import { stopSpeaking } from '../speech/tts'

/** Buddy World, and everything the child can collect for it. One surprise egg hatches after the first session each day. */
export function Stickers() {
  const nav = useNavigate()
  const progress = useProgress((s) => s.progress)!
  const arrange = useProgress((s) => s.arrangeStickers)
  const owned = new Set(progress.stickers)
  const { items } = worldOf(progress)
  const out = new Set(items.map((i) => i.id))
  return (
    <Screen className="gap-3 px-4 pb-10">
      <TopBar title="Buddy World" onBack={() => nav('/')} right={<div className="text-sm font-extrabold text-ink/60">{owned.size} / {STICKERS.length}</div>} />
      <StickerWorld />
      <p className="text-center text-sm font-bold text-ink/60">
        {items.length ? 'Tap anything to play. Drag it anywhere! The last three come along to lessons.' : '🥚 Finish your first session each day to hatch a surprise egg!'}
      </p>
      <h2 className="text-xl font-extrabold text-grape">🎒 My collection</h2>
      <div className="grid grid-cols-5 gap-2">
        {STICKERS.map((st) => {
          const has = owned.has(st.id)
          const placed = out.has(st.id)
          return (
            <button
              key={st.id}
              disabled={!has}
              aria-pressed={has ? placed : undefined}
              onClick={() => {
                sfx.pop()
                stopSpeaking()
                if (!placed) void speakWord(st.name)
                arrange({ items: placed ? items.filter((i) => i.id !== st.id) : addTo(items, st.id) })
              }}
              className={`tile relative aspect-square flex-col ${has ? '' : 'bg-white/50'} ${placed ? 'bg-sun ring-4 ring-grape' : ''}`}
              title={has ? st.name : '?'}
            >
              <span className="text-4xl">{has ? st.emoji : '❓'}</span>
              {st.weight === 1 && has && <span className="text-[9px] font-extrabold text-amber-600">RARE</span>}
            </button>
          )
        })}
      </div>
    </Screen>
  )
}
