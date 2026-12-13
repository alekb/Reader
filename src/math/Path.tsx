import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useProgress } from '../store/progressStore'
import { say } from '../speech/phonics'
import { stopSpeaking } from '../speech/tts'
import { grades, gradeOf } from './course'
import { worlds, title, skills } from './curriculum'
import { status, type MathData } from './engine'

import {texts} from './passages'

export function Path({
  m,
  grade,
  select,
  start,
}: {
  m: MathData
  grade: number
  select: (v: number) => void
  start: (id: string) => void
}) {
  const nav = useNavigate()
  const list = skills.filter((id) => gradeOf(id) === grade)
  const [query, search] = useState('')
  const [choice, answer] = useState('')
  const [heard, listen] = useState(false)
  const study = useProgress((s) => s.study)
  const [name, story, question, first, second, reason, id, area, correct] = texts[grade]
  const right = [first, second][correct]
  useEffect(() => () => stopSpeaking(), [grade])
  const matches = (skill: string) => title(skill).toLowerCase().includes(query.trim().toLowerCase())
  return (
    <>
      <div className="math-card">
        <h2>Reading &amp; math</h2>
        <select
          className="tile"
          aria-label="Course level"
          value={grade}
          onChange={(e) => {
            select(+e.target.value)
            answer('')
            listen(false)
            search('')
          }}
        >
          {grades.map((level, i) => (
            <option key={level} value={i}>
              {level}
            </option>
          ))}
        </select>
        <small>
          {list.filter((id) => status(m, id).proficient).length} of {list.length} math goals proficient · Change levels anytime
        </small>
        <div className="flex gap-2">
          <button className="tile" onClick={() => nav('/learn')}>
            📖 Reading curriculum
          </button>
          <button className="tile" onClick={() => nav('/learn/' + area)}>
            📚{' '}
            {
              (
                {
                  sounds: 'Sounds',
                  train: 'Sound Train',
                  writing: 'Writing',
                  books: 'Story Forest',
                  advanced: 'Word parts',
                } as Record<string, string>
              )[area]
            }
          </button>
        </div>
      </div>
      <details className="math-card" key={grade}>
        <summary className="cursor-pointer font-black text-lg">Read &amp; solve · {name}</summary>
        <div className="grid gap-3 text-left mt-4">
          <p className="text-lg leading-relaxed">{story}</p>
          <button
            className="tile"
            onClick={() => {
              listen(true)
              stopSpeaking()
              void say(story + ' ' + question)
            }}
          >
            🔊 Listen
          </button>
          <strong>{question}</strong>
          {choice ? (
            <aside role="status" className="math-hint">
              {choice === right ? 'Well spotted! ' : 'Look back. '}
              {reason}
            </aside>
          ) : (
            [first, second].map((v) => (
              <button
                className="tile"
                key={v}
                onClick={() => {
                  answer(v)
                  study(heard ? 'listening' : 'passage', name, v === right)
                }}
              >
                {v}
              </button>
            ))
          )}
          <button className="btn btn-primary" onClick={() => start(id)}>
            Practice · {title(id)}
          </button>
        </div>
      </details>
      <input
        className="tile"
        aria-label="Find a math goal"
        placeholder="Search this level"
        value={query}
        onChange={(e) => search(e.target.value)}
      />
      {!list.some(matches) && <p>No matching goals here. Try a different level or search.</p>}
      {worlds.map((w) => {
        const group = w.skills.filter((skill) => gradeOf(skill) === grade && matches(skill))
        if (!group.length) return null
        return (
          <section key={w.id} className="math-card">
            <h2>
              {w.icon} {w.name}
            </h2>
            {group.map((skill) => (
              <button className="tile" key={skill} onClick={() => start(skill)}>
                {title(skill)}
                <small>{status(m, skill).label}</small>
              </button>
            ))}
          </section>
        )
      })}
    </>
  )
}
