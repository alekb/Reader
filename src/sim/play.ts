/**
 * Simulated children who learn by playing. Not part of the app.
 *
 * They go through the app's own store, lesson planner, scheduler and math engine. Only what
 * lives in React components is repeated here: the order of questions within an activity
 * (src/components/activities) and the early endings of a lesson (src/screens/Lesson.tsx).
 */
import { makeQueue, requeue } from '../components/activities/common'
import { GPCS, groupOf } from '../content/gpcs'
import { usableGpcs } from '../engine/curriculum'
import { totalEarned } from '../engine/coins'
import { buildLesson, sentenceWords, wordGpcs, type Lesson, type Step } from '../engine/lessonBuilder'
import { createProgress } from '../engine/progress'
import type { ActivityResult } from '../engine/types'
import { gradeOf } from '../math/course'
import { begin, next, recommend, respond, skillsDone, status, tracks, initial, type Mode } from '../math/engine'
import { firstTime, learn, lessonFor } from '../math/lessons'
import { useProgress } from '../store/progressStore'
import { placement } from '../tutor/cards'
import { ENOUGH, nextSound, soundCard, soundsKnown, type Answered } from '../tutor/soundCheck'
import { Mind, normal, random, type Traits } from './mind'

const DAY = 86400000
const START = Date.UTC(2027, 0, 4, 17)
/** Sounds whose group the child had finished before starting; 'letters' is a scattering of single ones. */
export const READING = { 'no letters': 0, 'some letters': -1, 'short words (cat)': 7, 'reads rain, farm': 12 } as const
export const MATH = { 'Pre-K': -0.5, 'mid Kindergarten': 0.5, 'mid Grade 1': 1.5, 'mid Grade 2': 2.5, 'mid Grade 4': 4.5 } as const
export const LEARNS = { slow: 0.5, typical: 1, fast: 1.7 } as const
export const PACE = { quick: 1400, typical: 2200, deliberate: 3400 } as const
export const DAYS = { '3 days': 3, '5 days': 5 } as const
const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]
const BLENDING = { 'no letters': 0.25, 'some letters': 0.4, 'short words (cat)': 0.75, 'reads rain, farm': 0.9 } as const

/** Every mix of starting points in turn: all 360 in a row, and close to balanced in any 180. */
export function kind(seed: number) {
  const at = <T extends object>(o: T, step: number) => keys(o)[Math.floor(seed / step) % keys(o).length]
  return { reading: at(READING, 1), learns: at(LEARNS, 4), pace: at(PACE, 12), days: at(DAYS, 36), math: at(MATH, 1) }
}

export function play(seed: number, weeks: number, memory = 1) {
  const who = kind(seed)
  const rnd = random(seed + 1)
  let now = START
  // The app asks for the time and for chance in many places: give it ours.
  const real = { now: Date.now, random: Math.random }
  Date.now = () => now
  Math.random = rnd
  try {
    return live()
  } finally {
    Date.now = real.now
    Math.random = real.random
  }

  function live() {
    const traits: Traits = {
      learns: LEARNS[who.learns] * Math.exp(0.15 * normal(rnd)),
      pace: PACE[who.pace] * Math.exp(0.1 * normal(rnd)),
      slips: 0.02 + 0.06 * rnd(),
      blending: BLENDING[who.reading],
      memory,
    }
    const mind = new Mind(traits, rnd)
    const level = READING[who.reading]
    for (const g of GPCS) if (g.group <= level || (level < 0 && g.grapheme.length === 1 && rnd() < 0.45)) mind.already(g.id, now)
    const before = new Set(Object.keys(mind.traces))
    // Saving after every answer would take most of the time.
    useProgress.persist.setOptions({ storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } })
    useProgress.setState({ progress: createProgress('Sim', 'robot', now, 'sim' + seed), sessions: [], others: {}, active: null, lastSummary: null })
    const S = useProgress.getState
    const P = () => S().progress!

    const read = {
      sessions: 0, finished: 0, tired: 0, late: 0, dropped: 0, right: 0, tries: 0, minutes: 0, asksKnown: 0,
      noNew: {} as Record<string, number>, weekly: [] as number[], islands: [] as number[],
      overdue: 0, firstNew: null as number | null, longestStall: 0,
    }
    let stall = 0

    // ---- reading ----
    function readingCheck() {
      let misses = 0
      const first: Answered[] = []
      let recommendation = ''
      for (const [i, c] of placement.entries()) {
        now += 9000
        const good = c.choices[0]
        const spelled = c.sound ? [c.sound] : (wordGpcs(good) ?? [good])
        const known = c.skill === 'oral' || c.skill === 'Rhyme' ? mind.blending : c.skill === 'sentence' || c.skill === 'Inference' ? 0.3 + 0.6 * mind.blending : spelled.reduce((n, id) => n * mind.knows(id, now), c.sound || good.length === 1 ? 1 : mind.blending)
        const { right } = mind.answers(known, 3)
        S().study(c.skill, c.sound ?? good, right)
        if (c.sound) first.push({ id: c.sound, right })
        if (!right) misses++
        if (misses >= 3 || i === placement.length - 1) break
      }
      const passed = first.filter((a) => a.right).map((a) => a.id)
      recommendation = passed.length < 4 ? 'Sound Garden' : passed.length < 8 ? 'Letter Islands' : misses >= 3 ? 'Word Kingdom' : 'Story Forest'
      const more: Answered[] = []
      if (passed.length >= ENOUGH)
        for (let id = nextSound(P(), first, more); id; id = nextSound(P(), first, more)) {
          const { right } = mind.answers(mind.knows(id, now), soundCard(id).choices.length)
          now += 4000 + mind.takes(id, right)
          S().study('gpc', id, right)
          more.push({ id, right })
        }
      const known = passed.length >= ENOUGH ? soundsKnown([...first, ...more]) : undefined
      S().tutorUpdate({ placement: recommendation }, passed, known)
      return { recommendation, asked: more.length, lucky: (known ?? []).filter((id) => !before.has(id)).length, missedKnown: known ? [...before].filter((id) => !known.includes(id)).length : 0 }
    }

    function lesson() {
      let plan: Lesson = buildLesson(P(), { now })
      S().startSession(plan.group)
      const id = S().active!.id
      const began = now
      let row = 0
      let asked = 0
      let wins = 0
      const known = usableGpcs(P())
      const give = (r: ActivityResult, step: Step) => {
        now += r.ms + (r.correct ? 1500 : 8000)
        row = r.correct ? 0 : row + 1
        read.tries++
        if (r.correct) read.right++
        S().recordResult(r, step.kind, id)
      }
      const sound = (gpc: string, step: Step, scheduled: boolean, options = 4, kind: 'gpc' | 'tricky' = 'gpc') => {
        now += 3000
        const key = kind === 'gpc' ? gpc : 'word:' + gpc
        if (before.has(gpc) && kind === 'gpc') read.asksKnown++
        const p = mind.knows(key, now)
        const { right, recalled } = mind.answers(p, options)
        const ms = mind.takes(key, recalled)
        mind.practiced(key, now, recalled)
        give({ kind, id: gpc, correct: right, ms, scheduled, hints: 0 }, step)
        return right
      }
      const spell = (gpcs: string[]) => gpcs.reduce((n, g) => n * mind.knows(g, now), 1)
      const practiceAll = (gpcs: string[], right: boolean) => gpcs.forEach((g) => mind.traces[g] && mind.practiced(g, now, right, 0.3))
      const run = (step: Step) => {
        switch (step.kind) {
          case 'speedSounds': {
            let q = makeQueue(step.items)
            for (let i = 0; i < q.items.length; i++) {
              const item = q.items[i]
              asked++
              if (sound(item.id, step, !q.retests.has(i), item.type === 'gpc' ? 4 : 3, item.type)) wins++
              else q = requeue(q, i)
            }
            return
          }
          case 'oralBlend':
            for (const w of step.words) {
              now += 6000
              const { right } = mind.answers(mind.blending, 3)
              mind.blended()
              give({ kind: 'oral', id: w.word, correct: right, ms: traits.pace * 1.5, group: w.group }, step)
            }
            return
          case 'newSound':
            now += 20000
            S().introduceItem('gpc', step.gpcId)
            mind.taught(step.gpcId, now)
            now += 30000
            give({ kind: 'trace', id: step.gpcId, correct: rnd() < 0.85, ms: 0 }, step)
            S().markWritten(step.gpcId)
            sound(step.gpcId, step, false)
            sound(step.gpcId, step, false)
            if (known.length >= 3) sound(step.gpcId, step, false, 3)
            return
          case 'writeAgain':
            now += 30000
            mind.practiced(step.gpcId, now, true, 0.3)
            give({ kind: 'trace', id: step.gpcId, correct: rnd() < 0.85, ms: 0 }, step)
            S().markWritten(step.gpcId)
            return
          case 'blend':
          case 'build':
            for (const w of step.words) {
              now += step.kind === 'blend' ? 11000 : 20000
              const p = spell(w.gpcs) * (0.4 + 0.6 * mind.blending)
              const { right, recalled } = mind.answers(p, step.kind === 'blend' ? 3 : 10)
              practiceAll(w.gpcs, recalled)
              mind.blended()
              give({ kind: step.kind === 'blend' ? 'word' : 'build', id: w.word, correct: right, ms: traits.pace * 2, group: w.group, nonsense: !wordGpcs(w.word) }, step)
            }
            return
          case 'trickyIntro':
            now += 20000
            S().introduceItem('tricky', step.word.word)
            mind.taught('word:' + step.word.word, now)
            for (let i = 0; i < 2; i++) sound(step.word.word, step, false, 3, 'tricky')
            return
          case 'sentences':
            for (const s of step.sentences) {
              now += 20000
              const words = sentenceWords(s.text)
              const p = words.reduce((n, w) => n + (w in P().tricky ? mind.knows('word:' + w, now) : spell(wordGpcs(w) ?? [])), 0) / words.length
              const { right, recalled } = mind.answers(p * (0.4 + 0.6 * mind.blending), 3)
              for (const w of words) practiceAll(wordGpcs(w) ?? [], recalled)
              give({ kind: 'sentence', id: s.text, correct: right, ms: traits.pace * 2, group: s.group }, step)
            }
        }
      }
      const planned = plan.newGpcIds.length > 0
      let why = planned ? '' : plan.policyReason
      let done = true
      for (let i = 0; plan.steps[i].kind !== 'close'; i++) {
        const step = plan.steps[i]
        run(step)
        const close = plan.steps[i + 1].kind === 'close'
        if (!close && (row >= 3 || now - began >= (P().tutor?.goal ?? 12) * 60000)) {
          if (row >= 3) read.tired++
          else read.late++
          done = false
          break
        }
        if (step.kind === 'speedSounds' && plan.newGpcIds.length && asked >= 4 && wins / asked < 0.85) {
          const rebuilt = buildLesson(P(), { now, forceNoNew: true })
          plan = { ...rebuilt, steps: [step, ...rebuilt.steps.filter((s) => s.kind !== 'speedSounds')] }
          why = 'Review was below 85% today.'
          read.dropped++
          i = 0
        }
      }
      S().endSession(done)
      read.sessions++
      read.minutes += (now - began) / 60000
      if (done) read.finished++
      const met = Object.keys(P().gpcs)
      if (read.firstNew === null && met.some((g) => !before.has(g) && P().gpcs[g].seen > 0)) read.firstNew = read.sessions
      const taught = met.length < GPCS.length
      if (taught && why) {
        read.noNew[why] = (read.noNew[why] ?? 0) + 1
        stall++
        read.longestStall = Math.max(read.longestStall, stall)
      } else stall = 0
    }

    // ---- math ----
    const grade = MATH[who.math]
    /** Every area in order of grade, and where each skill falls within its grade. */
    const areas = tracks.map((t) => {
      const list = [...t.list].sort((a, b) => gradeOf(a) - gradeOf(b))
      const lift = 0.35 * normal(rnd)
      return list.map((id) => {
        const same = list.filter((x) => gradeOf(x) === gradeOf(id))
        return { id, at: gradeOf(id) + (same.indexOf(id) + 0.5) / same.length, lift }
      })
    })
    const order = Object.fromEntries(areas.flatMap((list) => list.map((s, i) => [s.id, { list, i }])))
    const mathKey = (id: string) => 'math:' + id
    for (const list of areas) for (const s of list) if (s.at < grade + s.lift) mind.already(mathKey(s.id), now)
    const mathBefore = new Set(Object.keys(mind.traces).filter((k) => k.startsWith('math:')))
    const math = { missions: 0, tries: 0, right: 0, known: 0, hard: 0, sameFocus: 0, focus: {} as Record<string, number>, placed: [] as number[] }
    /** How well the child knows what comes just before this. */
    const ready = (id: string) => {
      const { list, i } = order[id]
      const prior = list.slice(Math.max(0, i - 4), i)
      return prior.length ? prior.reduce((n, s) => n + mind.knows(mathKey(s.id), now), 0) / prior.length : 1
    }
    const grasp = (id: string, chance: number) => {
      if (!mind.traces[mathKey(id)] && rnd() < chance * traits.learns * (0.15 + 0.85 * ready(id) ** 2)) {
        mind.taught(mathKey(id), now)
        mind.traces[mathKey(id)].stability *= 3
      }
    }
    function mission(mode: Mode) {
      const focus = mode === 'lesson' ? recommend(P().math ?? initial, now) : ''
      if (focus) math.focus[focus] = (math.focus[focus] ?? 0) + 1
      S().updateMath((m) => begin(m, mode, focus, now))
      while (!P().math!.run!.closed) {
        const m = P().math!
        const { question: q, id, key } = next(m)
        const skill = mathKey(id)
        if (mode === 'lesson' && firstTime(m, id)) {
          now += 25000
          S().updateMath((x) => learn(x, lessonFor(id)))
          grasp(id, 0.35)
        }
        now += 12000
        const known = mind.knows(skill, now)
        const help = mode === 'lesson' && rnd() > known && rnd() < 0.3
        const { right, recalled } = mind.answers(Math.max(known, 0.2 * ready(id), help ? 0.5 * ready(id) : 0), Math.max(2, q.choices?.length || 8))
        if (mode === 'lesson') {
          math.tries++
          if (right) math.right++
          if (mathBefore.has(skill)) math.known++
          if (!mind.traces[skill] && ready(id) < 0.5) math.hard++
        }
        const wrong = q.choices?.find((c) => c !== q.answer) ?? '?'
        S().updateMath((x) => respond(x, key, right ? q.answer : wrong, help, 9000, now))
        if (mode === 'lesson') {
          if (mind.traces[skill]) mind.practiced(skill, now, recalled)
          else grasp(id, 0.25)
        }
      }
      math.missions++
    }

    // ---- the weeks go by ----
    const check = readingCheck()
    mission('full')
    for (const [i, t] of tracks.entries()) {
      const placed = P().math!.placement[t.name]
      const list = areas[i]
      const frontier = list.find((s) => !mathBefore.has(mathKey(s.id))) ?? list.at(-1)!
      math.placed.push(gradeOf(placed.id) - gradeOf(frontier.id))
    }
    const coins: number[] = []
    for (let week = 0; week < weeks; week++) {
      for (let day = 0; day < 7; day++) {
        now = START + (week * 7 + day) * DAY + Math.floor(rnd() * 3600000)
        if (rnd() * 7 >= DAYS[who.days]) continue
        lesson()
        mission('lesson')
      }
      now = START + (week * 7 + 7) * DAY
      read.weekly.push(GPCS.filter((g) => mind.knows(g.id, now) >= 0.8).length)
      read.islands.push(P().completedGroups.length)
      coins.push(totalEarned(P()))
    }
    const p = P()
    const secure = Object.keys(p.gpcs).filter((g) => p.gpcs[g].box >= 2)
    const shaky = secure.filter((g) => mind.knows(g, now) < 0.7)
    const held = Object.keys(p.gpcs).filter((g) => p.gpcs[g].box < 2 && mind.traces[g]?.stability > 14 && mind.knows(g, now) > 0.85)
    const proficient = skillsDone(p.math!)
    const mathNew = Object.keys(mind.traces).filter((k) => k.startsWith('math:') && !mathBefore.has(k) && mind.knows(k, now) >= 0.7)
    return {
      seed, start: who.reading, level: who.math, learns: who.learns, pace: who.pace, days: who.days,
      reading: {
        ...read, check, startSounds: before.size, sounds: read.weekly.at(-1)!, met: Object.keys(p.gpcs).length, secure: secure.length, shaky: shaky.length, held: held.length,
        group: p.currentGroup, top: groupOf(Object.keys(p.gpcs).at(-1) ?? 's')?.id ?? 0, blending: mind.blending,
      },
      math: {
        ...math, focus: undefined, skills: Object.keys(math.focus).length, most: Math.max(0, ...Object.values(math.focus)), proficient: proficient.length,
        credited: proficient.filter((id) => mind.knows(mathKey(id), now) < 0.5).length, learned: mathNew.length, unproven: mathNew.filter((k) => !status(p.math!, k.slice(5)).proficient).length,
      },
      coins,
    }
  }
}
export type Life = ReturnType<typeof play>
