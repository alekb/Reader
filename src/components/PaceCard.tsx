import { paces } from '../engine/pace'
import { DAY_MS } from '../engine/scheduler'
import type { SessionLog } from '../engine/types'
import { useProgress } from '../store/progressStore'

const DAYS = 30
const sec = (n: number) => n.toFixed(1) + 's'

/** How long the child takes to answer each kind of question. */
export function PaceCard({ sessions, now }: { sessions: SessionLog[]; now: number }) {
  const math = useProgress((s) => s.progress?.math?.events) ?? []
  const since = now - DAYS * DAY_MS
  const rows = paces(sessions, math, since)
  const timed = sessions.filter((s) => s.startedAt >= since && s.completed)
  const lesson = timed.length ? timed.reduce((n, s) => n + s.durationSec, 0) / timed.length / 60 : 0
  return (
    <section className="rounded-3xl bg-white p-4 shadow" aria-label="Answer times">
      <h3 className="mb-2 font-extrabold">⏱️ Answer times, last {DAYS} days</h3>
      {rows.length === 0 ? (
        <p className="text-ink/60">Times show here after the next lesson.</p>
      ) : (
        <>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink/50">
                <th className="py-1">Question</th>
                <th className="pr-2">Usual</th>
                <th className="pr-2">Slow</th>
                <th className="pr-2">Wrong</th>
                <th>Count</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.name} className="border-t border-ink/5">
                  <td className="py-1 pr-2">{r.name}</td>
                  <td>{sec(r.median)}</td>
                  <td>{sec(r.slow)}</td>
                  <td>{r.wrong === null ? '–' : sec(r.wrong)}</td>
                  <td>{r.answers}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-sm text-ink/60">
            Usual: half of the right answers were quicker. Slow: one in four took longer than this. Wrong: the usual time before a wrong answer; very short ones can mean guessing.
            {rows[0].name.startsWith('Sounds') && ` ${Math.round(rows[0].quick * 100)}% of right review answers came within 2.5 seconds.`}
            {lesson > 0 && ` A finished reading lesson takes ${lesson.toFixed(0)} minutes.`}
          </p>
        </>
      )}
    </section>
  )
}
