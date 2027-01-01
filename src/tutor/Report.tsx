import {MathReport} from '../math/MathReport'
import { useState } from 'react'
import { GPC_BY_ID } from '../content/gpcs'
import { graphemeLabel } from '../content/graphemes'
import { useNavigate } from 'react-router-dom'
import { useProgress } from '../store/progressStore'
import { empty, evidence, labels, type Check } from './learning'
import { native, voice, profileKey } from './speech'
import { useConsent } from './useConsent'
const day = 86400000

function StartingCheck({ checks, placement }: { checks: Check[]; placement?: string }) {
  const last = checks.at(-1)
  const score = (c: Check) => c.answers.filter((a) => a.right).length + '/' + c.answers.length + ' right'
  const missed = last?.answers.filter((a) => !a.right) ?? []
  const again = last?.answers.filter((a) => a.right && a.again) ?? []
  return (
    <section aria-label="Starting island check">
      <h3>🧭 Starting island check</h3>
      {!last ? (
        <p>{placement ? 'Suggested start: ' + placement + '. The answers were not saved for that check. Repeat it to see them here.' : 'Not taken yet.'}</p>
      ) : (
        <>
          <p>
            <strong>Suggested start: {last.start}</strong>
            <br />
            {new Date(last.at).toLocaleDateString()} · {score(last)}
            {!last.known && missed.length >= 3 && ' · stopped after 3 misses'}
            {last.known && (
              <>
                <br />
                {last.known.length} sounds known: {last.known.map((id) => graphemeLabel(id, GPC_BY_ID[id]?.grapheme ?? id)).join(', ')}. Lessons review these and do not teach them as new.
              </>
            )}
          </p>
          {missed.length ? (
            <ul className="my-2">
              {missed.map((a, i) => (
                <li key={i} className="my-1 rounded-xl p-2" style={{ background: '#fff0c4' }}>
                  {a.ask}
                  <br />
                  Chose <strong>{a.gave}</strong>, answer <strong>{a.want}</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p>Nothing missed.</p>
          )}
          {again.length > 0 && <p>Right after hearing it again: {again.map((a) => a.want).join(', ')}</p>}
          <details>
            <summary>All answers</summary>
            {last.answers.map((a, i) => (
              <div key={i}>
                {a.right ? '✓' : '✗'} {a.ask} <strong>{a.want}</strong>
              </div>
            ))}
          </details>
          {checks.length > 1 && (
            <p>
              Earlier:{' '}
              {checks
                .slice(0, -1)
                .reverse()
                .map((c) => new Date(c.at).toLocaleDateString() + ' ' + c.start + ' (' + score(c) + ')')
                .join(' · ')}
            </p>
          )}
        </>
      )}
    </section>
  )
}

export function Report() {
  const p = useProgress((s) => s.progress)!
  const sessions = useProgress((s) => s.sessions)
  const update = useProgress((s) => s.tutorUpdate)
  const [now] = useState(Date.now)
  const consent = useConsent(profileKey(p))
  const [printError, error] = useState(false)
  const nav = useNavigate()
  const t = p.tutor ?? empty
  const week = t.events.filter((e) => e.at >= now - 7 * day)
  const rows = [...new Set(t.events.map((e) => e.skill))]
    .map((skill) => {
      const events = t.events.filter((e) => e.skill === skill).slice(-20)
      const ms = events.filter((e) => e.ms > 0 && e.correct && !e.hints && skill !== 'fluency').map((e) => e.ms)
      return { skill, ...evidence(events), time: ms.length ? (ms.reduce((a, b) => a + b) / ms.length / 1000).toFixed(1) : null }
    })
    .sort((a, b) => a.rate - b.rate)
  const need = [...t.events]
    .reverse()
    .find(
      (e) => (!e.correct || e.hints) && !t.events.some((x) => x.skill === e.skill && x.item === e.item && x.at > e.at && x.correct && !x.hints),
    )
  const minutes = Math.round(sessions.filter((s) => s.endedAt >= now - day * 7).reduce((n, s) => n + s.durationSec, 0) / 60)
  return (
    <section className="report rounded-3xl bg-white p-4">
      <h2>{p.childName} · Reading report</h2>
      <p>Last 7 days ending {new Date(now).toLocaleDateString()}</p>
      <p>
        {minutes} lesson minutes · {week.length} responses · {week.reduce((n, e) => n + e.hints, 0)} help uses
      </p>
      <p>
        {t.books.length} books finished overall
      </p>
      <div className="flex h-28 items-end gap-2">
        {Array.from({ length: 7 }, (_, i) => {
          const end = now - (6 - i) * day
          const r = evidence(week.filter((e) => e.at <= end && e.at > end - day))
          return (
            <div key={i} className="flex-1 text-center text-xs">
              {r.n ? r.hits + '/' + r.n : '–'}
              <div className="rounded-t bg-grape" style={{ height: Math.round(r.rate * 64) + 'px' }} />
              {i === 6 ? 'Now' : '−' + (6 - i) + 'd'}
            </div>
          )
        })}
      </div>
      <p>
        Daily unassisted hits / attempts, in 24-hour windows. Each skill shows its latest 20 responses from up to 900 saved. Mean time covers
        timed unassisted correct responses.
      </p>
      {rows.map((r) => (
        <div className="my-2 rounded-xl p-2" key={r.skill} style={{ background: r.secure ? '#cff4dd' : r.n < 5 ? '#edf2ff' : '#fff0c4' }}>
          <strong>{labels[r.skill] ?? r.skill}</strong> · {r.secure ? 'Consistent' : r.n < 5 ? 'Gathering evidence' : 'Review'}
          <br />
          {r.hits}/{r.n} unassisted · {r.assisted} assisted {r.time && ' · ' + r.time + 's'}
          {r.retained && ' · 7-day recall'}
        </div>
      ))}
      <p>
        Consistent means ≥85% over at least five unassisted attempts with success on two days. These are practice indicators, not grade levels or
        a diagnosis.
      </p>
      <h3>Practice at home</h3>
      {need ? (
        <p>
          {labels[need.skill] ?? need.skill} · {need.item}. {need.error || 'Model one example, do one together, then let your child try alone.'}
        </p>
      ) : (
        <p>Take turns reading a familiar story. Ask what happened and why.</p>
      )}
      <StartingCheck checks={t.checks ?? []} placement={t.placement} />
      <MathReport/>
      <div className="no-print flex flex-col gap-3">
        <button className="tile" onClick={() => (native ? voice.printReport().catch(() => error(true)) : window.print())}>
          Print / Save as PDF
        </button>
        {printError && <p>Printing is unavailable on this device.</p>}
        <label>
          Lesson target{' '}
          <select value={t.goal ?? 12} onChange={(e) => update({ goal: Number(e.target.value) })}>
            {[5, 7, 10, 12, 15].map((n) => (
              <option key={n} value={n}>
                {n} minutes
              </option>
            ))}
          </select>
        </label>
        <button className="tile" onClick={() => nav('/learn/placement')}>
          Repeat placement
        </button>
        {native && (
          <label>
            <input
              type="checkbox"
              checked={consent.allowed}
              disabled={consent.disabled}
              onChange={(e) => void consent.change(e.target.checked)}
            />{' '}
            I allow on-device reading practice for this child on this device. Android 12+ with English recognition required. Reader saves no
            audio or transcript from reading practice. Turn off here at any time.
          </label>
        )}
        {consent.failed && <p>Could not update microphone settings. Check device storage or turn off microphone access in Android settings.</p>}
      </div>
    </section>
  )
}
