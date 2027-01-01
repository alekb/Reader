import { useState } from 'react'
import { balance, COINS, totalEarned } from '../engine/coins'
import { GROUPS } from '../content/gpcs'
import { title } from '../math/curriculum'
import { tracks } from '../math/engine'
import { useProgress } from '../store/progressStore'

const date = (at: number) => new Date(at).toLocaleDateString()
function reason(key: string): string {
  if (key === 'stars') return 'Stars collected before gold coins'
  const [kind, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)]
  if (kind === 'lesson') return 'Reading lesson'
  if (kind === 'island') return (GROUPS.find((g) => String(g.id) === id)?.title ?? 'Island') + ' complete'
  return 'Math: ' + title(id)
}

/** For parents: coins earned for progress, and a record of the real rewards they were traded for. */
export function CoinBank() {
  const p = useProgress((s) => s.progress)!
  const spend = useProgress((s) => s.spendCoins)
  const unspend = useProgress((s) => s.unspendCoins)
  const [text, type] = useState('')
  const left = balance(p)
  const amount = Number(text)
  const ok = Number.isInteger(amount) && amount >= 1 && amount <= left
  const paid = Object.entries(p.coins?.spent ?? {})
    .filter(([, e]) => e.n)
    .sort(([, a], [, b]) => b.at - a.at)
  const earned = Object.entries(p.coins?.earned ?? {})
    .filter(([, e]) => e.n)
    .sort(([, a], [, b]) => b.at - a.at)
  const unchecked = tracks.some((t) => !p.math?.placement[t.name])
  return (
    <section className="rounded-3xl bg-white p-4" aria-label="Gold coins">
      <h2 className="text-xl font-extrabold">🪙 Gold coins for {p.childName}</h2>
      <p className="text-3xl font-extrabold text-amber-600">{left} to spend</p>
      <p className="text-sm font-bold text-ink/60">{totalEarned(p)} earned in all</p>
      <form
        className="my-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!ok) return
          spend(amount)
          type('')
        }}
      >
        <input
          className="min-w-0 flex-1 rounded-xl border-2 border-ink/20 px-3 py-2 font-bold"
          type="number"
          inputMode="numeric"
          min={1}
          max={left}
          value={text}
          onChange={(e) => type(e.target.value)}
          placeholder="Coins"
          aria-label="Coins to trade for a reward"
        />
        <button className="rounded-xl bg-grape px-4 py-2 font-extrabold text-white disabled:opacity-40" disabled={!ok}>
          Reward given
        </button>
      </form>
      {amount > left && <p className="text-sm font-bold text-rose-600">There are only {left} coins.</p>}
      {paid.length > 0 && (
        <>
          <h3 className="font-extrabold">Rewards given</h3>
          {paid.slice(0, 10).map(([id, e]) => (
            <div key={id} className="flex items-center justify-between py-1 text-sm">
              <span>
                {date(e.at)} · {e.n} coins
              </span>
              <button className="px-3 py-2 font-bold text-grape" onClick={() => unspend(id)}>
                Undo
              </button>
            </div>
          ))}
        </>
      )}
      {earned.length > 0 && (
        <>
          <h3 className="mt-2 font-extrabold">Latest earned</h3>
          {earned.slice(0, 8).map(([key, e]) => (
            <div key={key} className="flex justify-between gap-3 py-1 text-sm">
              <span>
                {date(e.at)} · {reason(key)}
              </span>
              <strong>+{e.n}</strong>
            </div>
          ))}
        </>
      )}
      <p className="mt-2 text-sm text-ink/70">
        {COINS.lesson} for the first reading lesson each day with at least half the answers right, {COINS.island} for an island, {COINS.skill} for a math
        skill when it becomes proficient. Each pays once. Math from a grade already passed pays nothing.
      </p>
      {unchecked && <p className="mt-2 text-sm font-bold text-ink/70">Tip: do the math check of all 7 areas first. It finds the right grade, so easier skills earn no coins.</p>}
    </section>
  )
}
