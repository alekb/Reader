import type { Step } from '../engine/lessonBuilder'
import { GPC_BY_ID } from '../content/gpcs'

export function Adventure({ step, wins, last }: { step: Step; wins: number; last: string }) {
  const mode =
    step.kind === 'blend'
      ? 'Word Bridge'
      : step.kind === 'sentences'
        ? 'Story Rescue'
        : step.kind === 'build'
          ? 'Castle Challenge'
          : step.kind === 'oralBlend' || step.kind === 'writeAgain'
            ? 'Crystal Cave'
            : 'Sound Safari'
  const count =
    step.kind === 'newSound'
      ? 2
      : 'words' in step
        ? step.words.length
        : 'items' in step
          ? step.items.length
          : 'sentences' in step
            ? step.sentences.length
            : 1
  const total = Math.max(1, count)
  const reached = Math.min(wins, total)
  const safari = ['🐇', '🦊', '🦉', '🐝', '🦋', '🐢']
  const guide = step.kind === 'newSound' ? GPC_BY_ID[step.gpcId]?.emoji : GPC_BY_ID[last]?.emoji
  return (
    <div className="adventure" aria-label={mode}>
      <div className="flex justify-between">
        <strong>{mode}</strong>
        <span>{step.kind === 'newSound' ? wins + ' finds' : reached === total ? '✓' : reached + ' / ' + total}</span>
      </div>
      <div className="trail" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => {
          const lit = i < reached
          if (mode === 'Word Bridge') return <i key={i} className={lit ? 'bridge-built' : 'bridge-gap'} />
          if (mode === 'Story Rescue') return <i key={i}>{lit ? '🛟' : '🐥'}</i>
          if (mode === 'Castle Challenge') return <i key={i}>{lit ? '🏰' : '🔐'}</i>
          if (mode === 'Crystal Cave')
            return (
              <i key={i} style={{ filter: lit ? 'drop-shadow(0 0 6px cyan)' : 'brightness(.35)' }}>
                💎
              </i>
            )
          return <i key={i}>{lit ? (i === reached - 1 && guide) || safari[i % safari.length] : '🌿'}</i>
        })}
        <b style={{ left: (reached / total) * 90 + '%' }}>
          {mode === 'Story Rescue' ? '⛵' : mode === 'Word Bridge' ? '🐾' : mode === 'Castle Challenge' ? '🗝️' : ''}
        </b>
      </div>
    </div>
  )
}
