import { useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useProgress } from '../store/progressStore'
import { initial, recommend, status, tracks, testing } from './engine'
import { title, world, worlds } from './curriculum'
export function MathReport() {
  const m = useProgress((s) => s.progress?.math) ?? initial
  const update = useProgress((s) => s.updateMath)
  const nav = useNavigate()
  const [now] = useState(Date.now)
  const week = m.events.filter((e) => now - e.at <= 7 * 86400000)
  const attempts = week.filter((e) => !testing(e.mode))
  const own = attempts.filter((e) => !e.help)
  const target = recommend(m, now)
  return (
    <section className="math-report border-t-2 pt-4 mt-5">
      <h2>Math Kingdom</h2>
      <p>
        This week · {week.length - attempts.length} placement questions · {own.filter((e) => e.right).length}/{own.length} independent practice
        answers correct · {attempts.length - own.length} assisted.
      </p>
      <p>
        {Math.round(attempts.reduce((n, e) => n + Math.min(180000, e.ms), 0) / 60000)} estimated active minutes ·{' '}
        {attempts.reduce((n, e) => n + e.xp, 0)} stars
      </p>
      <h3>Next · {title(target)}</h3>
      <p>{world(target).tip} Try it at home with coins, toys or paper.</p>
      <h3>Placement</h3>
      {!m.assessed ? (
        <p>No completed discovery yet.</p>
      ) : (
        tracks.map((t) => {
          const r = m.placement[t.name]
          return (
            r && (
              <p key={t.name}>
                {t.name} · {title(r.id)} · {new Date(r.at).toLocaleDateString()}
              </p>
            )
          )
        })
      )}
      <h3>Skills tried</h3>
      {worlds.flatMap((w) =>
        w.skills.map((id) => {
          const st = status(m, id)
          if (st.label === 'Unassessed') return null
          return (
            <div key={id} className="my-2 rounded-xl p-2" style={{ background: st.miss ? '#fff0c4' : st.proficient ? '#cff4dd' : '#edf2ff' }}>
              <b>{title(id)}</b> · {st.label}
              <br />
              {st.hits}/{st.total} independent · {st.help} assisted ·{' '}
              {st.total < 5 ? 'Limited evidence' : st.total < 10 ? 'Growing evidence' : 'More evidence'}
              {st.trap ? ' · Repeated error pattern' : ''}
            </div>
          )
        }),
      )}
      <p>
        Placement is provisional. Each skill uses up to 16 recent responses including the check. Proficiency needs 85% independent accuracy with
        five practice successes over two sessions. Mastery needs 90%, eight successes, varied tasks and a week of retention. These are learning
        indicators, not school grades.
      </p>
      <div className="no-print grid gap-3">
        <label>
          Math questions per lesson{' '}
          <select
            value={m.goal}
            onChange={(e) => {
              const goal = Number(e.target.value)
              update((data) => ({ ...data, goal, changed: Date.now() }))
            }}
          >
            {[4, 6, 8, 10, 12].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        <button className="tile" onClick={() => nav('/math')}>
          Open Math Kingdom · reassess
        </button>
      </div>
    </section>
  )
}
