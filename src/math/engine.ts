import { byGrade, currentId, gradeOf } from './course'
import { generate, skills, worlds, world, transfer } from './curriculum'
const day = 86400000
// Each ladder is assessed independently. Placement provides a starting suggestion,
// never a mastery award. Every curriculum skill belongs to exactly one ladder.
export const tracks = [
  ['Number sense', 'garden count number'],
  ['Arithmetic', 'add sub place times divide'],
  ['Reasoning', 'real algebra logic'],
  ['Space', 'geometry measure'],
  ['Daily life', 'time money'],
  ['Patterns and data', 'pattern data'],
  ['Proportions', 'fraction decimal ratio'],
].map(([name, ids]) => ({
  name,
  list: ids
    .split(' ')
    .flatMap((id) => worlds.find((w) => w.id === id)!.skills)
    .sort(byGrade),
}))
export type Mode = 'quick' | 'full' | 'lesson' | 'challenge'
export type Run = {
  key: string
  mode: Mode
  start: number
  focus: string
  limit: number
  assisted?: string
  closed: boolean
  updated: number
}
export type Answer = {
  key: string
  at: number
  id: string
  seed: number
  mode: Mode
  run: string
  right: boolean
  help: boolean
  trap: boolean
  ms: number
  form: string
  xp: number
}
export type MathData = {
  archive?: Record<string, string>
  events: Answer[]
  crystals: string[]
  /** Topics whose short lesson was watched or skipped (see lessons.ts). */
  learned?: string[]
  run: Run | null
  placement: Record<string, { id: string; at: number }>
  assessed: number
  goal: number
  changed: number
}
export const initial: MathData = { events: [], crystals: [], run: null, placement: {}, assessed: 0, goal: 6, changed: 0 }
export const testing = (mode: Mode) => mode === 'quick' || mode === 'full'
// Retain compact evidence when answers age out of the activity feed.
// Keep exact question keys to deduplicate offline merges. Archive stores no voice or text.
function compact(events: Answer[], left: MathData['archive'] = {}, right: MathData['archive'] = {}) {
  const archive = { ...left }
  for (const id of Object.keys(right)) {
    const existing = archive[id]
    if (!existing || existing === right[id]) archive[id] = right[id]
    else archive[id] = combine(existing, right[id])
  }
  for (const e of events.slice(0, -1100)) {
    const entry = [
      e.at.toString(36),
      e.key,
      Number(e.right) + 2 * Number(e.help) + 4 * Number(testing(e.mode)) + 8 * Number(e.trap),
      e.form === 'Symbols' ? 'Y' : e.form[0],
    ].join(':')
    archive[e.id] = combine(archive[e.id] ?? '', entry)
  }
  return { events: events.slice(-1100), archive }
}
function combine(a: string, b: string) {
  return [...new Set((a + '|' + b).split('|').filter(Boolean))]
    .sort((x, y) => parseInt(x, 36) - parseInt(y, 36) || x.localeCompare(y))
    .slice(-16)
    .join('|')
}
function evidence(m: MathData, id: string) {
  const recent = m.events.filter((e) => e.id === id).slice(-16)
  if (!m.archive?.[id] || recent.length === 16) return recent
  const older = m.archive[id].split('|').map((row) => {
    const [time, key, bits, kind] = row.split(':')
    const form = ({ S: 'Story', R: 'Reasoning', O: 'Objects', D: 'Diagram', Y: 'Symbols' } as Record<string, string>)[kind]
    return {
      key,
      at: parseInt(time, 36),
      run: key.slice(0, key.lastIndexOf('-')),
      right: !!(+bits & 1),
      help: !!(+bits & 2),
      trap: !!(+bits & 8),
      mode: (+bits & 4 ? 'full' : 'lesson') as Mode,
      form,
    }
  })
  return [...new Map([...older, ...recent].map((e) => [e.key, e])).values()]
    .sort((a, b) => a.at - b.at || a.key.localeCompare(b.key))
    .slice(-16)
}
const known = new Set(skills)
/**
 * Move work saved under a goal that was merged into another. A mission or starting point for a goal
 * this version does not have (another device may be newer) is left out: it could not be shown.
 * Returns the same object when there is nothing to change.
 */
export function upgradeMath(m: MathData): MathData {
  const old = (id: string) => currentId(id) !== id
  const missing = (id: string) => !known.has(currentId(id))
  // A check has no goal of its own.
  const lost = !!m.run?.focus && missing(m.run.focus)
  if (
    !m.events.some((e) => old(e.id)) &&
    !Object.keys(m.archive ?? {}).some(old) &&
    m.placement &&
    !Object.values(m.placement).some((v) => old(v.id) || missing(v.id)) &&
    !old(m.run?.focus ?? '') &&
    !lost
  )
    return m
  const archive: Record<string, string> = {}
  for (const [id, rows] of Object.entries(m.archive ?? {})) archive[currentId(id)] = combine(archive[currentId(id)] ?? '', rows)
  return {
    ...m,
    ...(m.archive ? { archive } : {}),
    events: m.events.map((e) => (old(e.id) ? { ...e, id: currentId(e.id) } : e)),
    placement: Object.fromEntries(
      Object.entries(m.placement ?? {})
        .filter(([, v]) => !missing(v.id))
        .map(([name, v]) => [name, { ...v, id: currentId(v.id) }]),
    ),
    run: lost ? null : m.run && { ...m.run, focus: currentId(m.run.focus) },
  }
}
export function mergeMath(a = initial, b = initial): MathData {
  const x = upgradeMath(a),
    y = upgradeMath(b)
  const events = [...new Map([...x.events, ...y.events].map((e) => [e.key, e])).values()].sort(
    (a, b) => a.at - b.at || a.key.localeCompare(b.key),
  )

  const placement = { ...x.placement }
  for (const [name, v] of Object.entries(y.placement)) if (!placement[name] || v.at > placement[name].at) placement[name] = v
  const run = [x.run, y.run].sort((a, b) => (b?.updated ?? 0) - (a?.updated ?? 0))[0]
  return {
    ...compact(events, x.archive, y.archive),
    crystals: [...new Set([...x.crystals, ...y.crystals])],
    ...(x.learned || y.learned ? { learned: [...new Set([...(x.learned ?? []), ...(y.learned ?? [])])] } : {}),
    run,
    placement,
    assessed: Math.max(x.assessed, y.assessed),
    goal: x.changed >= y.changed ? x.goal : y.goal,
    changed: Math.max(x.changed, y.changed),
  }
}
export function status(m: MathData, id: string) {
  const samples = evidence(m, id)
  const independent = samples.filter((e) => !e.help)
  const wins = independent.filter((e) => e.right)
  const practice = wins.filter((e) => !testing(e.mode))
  const rate = wins.length / Math.max(1, independent.length)
  const sessions = new Set(practice.map((e) => e.run)).size
  const varied =
    new Set(practice.map((e) => e.form)).size >= 2 && practice.some((e) => e.form === 'Story' || e.form === 'Reasoning')
  const retained = practice.length > 1 && practice.at(-1)!.at - practice[0].at >= 7 * day
  const last = samples.at(-1)
  const miss = !!last && (!last.right || last.help)
  const proficient = rate >= 0.85 && practice.length >= 5 && sessions >= 2 && !miss
  const mastered = proficient && rate >= 0.9 && practice.length >= 8 && retained && varied
  const label = !last
    ? 'Unassessed'
    : miss && wins.length >= 4
      ? 'Review'
      : mastered
        ? 'Mastered'
        : proficient
          ? 'Proficient'
          : wins.length >= 2
            ? 'Developing'
            : 'Exploring'
  return {
    label,
    miss,
    mastered,
    proficient,
    rate,
    total: independent.length,
    hits: wins.length,
    help: samples.length - independent.length,
    practice: practice.length,
    trap: samples.slice(-4).filter((e) => e.trap).length >= 2,
    due: last ? last.at + (miss ? 0 : mastered ? 14 : proficient ? 7 : wins.length >= 2 ? 3 : 1) * day : Infinity,
  }
}
/** Skills the child can do alone, out of these or all of them. */
export const skillsDone = (m: MathData, among?: string[]) => {
  const tried = new Set([...m.events.map((e) => e.id), ...Object.keys(m.archive ?? {}), ...Object.values(m.placement).map((v) => v.id)])
  return (among ?? tracks.flatMap((t) => t.list)).filter((id) => tried.has(id) && status(m, id).proficient)
}
export function begin(m: MathData, mode: Mode, focus = '', at = Date.now()): MathData {
  const limit = mode === 'quick' ? 12 : mode === 'full' ? 35 : mode === 'challenge' ? 4 : m.goal
  return {
    ...m,
    run: { mode, key: at + '-' + Math.random().toString(36).slice(2, 9), start: at, focus, limit, closed: false, updated: at },
  }
}
export function answers(m: MathData) {
  return m.events.filter((e) => e.run === m.run?.key)
}
export function probe(list: string[], events: Answer[]) {
  let low = 0,
    high = list.length - 1
  // Open with something easy, then climb in big steps: a four-year-old should not meet Grade 4 first.
  const easy = list.filter((id) => gradeOf(id) === 0).length + list.filter((id) => gradeOf(id) === 1).length / 2
  let i = Math.floor(easy)
  let misses = 0
  let grade = -1
  for (const e of events) {
    const index = list.indexOf(e.id)
    if (index < 0) continue
    if (e.right && !e.help) {
      low = Math.max(low, index + 1)
      grade = Math.max(grade, gradeOf(e.id))
    } else {
      high = Math.min(high, index)
      misses++
    }
    i = Math.floor((low + high) / 2)
  }
  // Half of a long list can be five grades up. Climb two at a time.
  if (grade >= 0) i = Math.max(low, Math.min(i, list.filter((id) => gradeOf(id) <= grade + 2).length - 1))
  return list[low === 0 && misses >= 3 ? 0 : Math.min(high, i)]
}
/** Days a skill rests after many misses, while the child works on an easier one. */
const REST = 3
/** Missed again and again: more of the same does not help right now. */
function resting(m: MathData, id: string, now: number) {
  const s = status(m, id)
  return s.miss && s.total + s.help >= 6 && s.hits / (s.total + s.help) < 0.6 && now - s.due < REST * day
}
export function starting(m: MathData, list: string[], name: string, now: number) {
  const base = m.placement[name]
  const i = base ? Math.max(0, list.indexOf(base.id)) : 0
  const remaining = list.slice(i)
  const trouble = list.find(
    (id) => status(m, id).miss && !resting(m, id, now) && evidence(m,id).some((e) => !testing(e.mode) && e.at >= (base?.at ?? 0)),
  )
  const goal = trouble ?? remaining.find((id) => !status(m, id).proficient) ?? remaining.at(-1)!
  if (!resting(m, goal, now)) return goal
  // Go back to the nearest easier skill that is not learned yet. With none left, keep trying.
  const easier = list.slice(0, list.indexOf(goal)).reverse()
  return easier.find((id) => !status(m, id).proficient && !resting(m, id, now)) ?? goal
}
export function recommend(m: MathData, now: number) {
  const due = skills
    .filter((id) => status(m, id).due <= now && !resting(m, id, now) && evidence(m,id).some((e) => !testing(e.mode)))
    .sort((a, b) => status(m, a).due - status(m, b).due)
  if (due.length) return due[0]
  const available = tracks.filter(
    (t, i) => m.placement[t.name] || i < 3 || m.events.some((e) => t.list.includes(e.id) && !testing(e.mode)),
  )
  const target = available.sort(
    (a, b) =>
      m.events.filter((e) => a.list.includes(e.id) && !testing(e.mode)).length -
      m.events.filter((e) => b.list.includes(e.id) && !testing(e.mode)).length,
  )[0]
  return starting(m, target.list, target.name, now)
}
export function next(m: MathData) {
  const run = m.run!
  const done = answers(m)
  const index = done.length
  const test = testing(run.mode)
  const track = tracks[index % (run.mode === 'quick' ? 3 : tracks.length)]
  const last = done.at(-1)
  let id = run.focus
  if (test) id = probe(track.list, done)
  else if (run.mode === 'challenge') {
    const group = worlds.find((w) => w.skills.includes(id))!.skills
    const pool = group.filter((skill) => gradeOf(skill) === gradeOf(run.focus))
    id = pool[(index + run.start) % pool.length]
  } else if (last && (!last.right || last.help) && last.id === run.focus) {
    // Try a simpler prerequisite, then return to a fresh example of the original.
    const prior = world(id).skills.filter((skill) => gradeOf(skill) < gradeOf(id))
    id = prior.at(-1) ?? id
  } else if (index % 3 === 2) {
    const review = skills.find(
      (skill) =>
        skill !== run.focus && status(m, skill).due <= run.start && evidence(m,skill).some((e) => !testing(e.mode)),
    )
    if (review) id = review
  }
  const seed = (Math.imul(run.start, 2654435761) + index * 7919) >>> 0
  const story =
    run.mode === 'challenge' ||
    (test ? Math.floor(index / (run.mode === 'quick' ? 3 : tracks.length)) % 2 === 1 : index % 3 === 1)
  const apply = !test && run.mode === 'lesson' && index % 4 === 3 && id === run.focus
  const question = apply ? transfer(id, seed) : generate(id, seed, story)
  if (apply) {
    const choices = [...question.choices]
    question.choices = choices.slice(seed % choices.length).concat(choices.slice(0, seed % choices.length))
  }
  const diagram =
    !!question.model &&
    (!!question.action ||
      ![
        'sum',
        'make',
        'doubles',
        'near',
        'take',
        'cross',
        'gap',
        'regroup',
        'borrow',
        'missing',
        'array',
        'total',
        'story',
        'change',
        'order',
        'skip',
        'negative',
        'product',
        'balance',
        'ratio',
        'equivalent',
        'fracsum',
        'tenths',
      ].includes(id) ||
      index % 3 === 0)
  const form = apply
    ? 'Reasoning'
    : question.action
      ? 'Objects'
      : diagram
        ? 'Diagram'
        : story && question.text !== generate(id, seed, false).text
          ? 'Story'
          : 'Symbols'
  return { question, id, index, seed, form, diagram, key: run.key + '-' + index }
}
export function respond(m: MathData, key: string, value: string, help: boolean, ms: number, at = Date.now()): MathData {
  const run = m.run
  if (!run || run.closed || next(m).key !== key) return m
  const { question: q, id, index, seed, form } = next(m)
  help = help || run.assisted === key
  const right = q.answer === value
  const test = testing(run.mode)
  const e: Answer = {
    key,
    at,
    id,
    seed,
    form,
    run: run.key,
    mode: run.mode,
    right,
    help,
    trap: !!q.trap && q.trap === value,
    ms: Math.max(0, ms),
    xp: test || !value ? 0 : right && !help ? 4 : 1,
  }
  const feed = compact([...m.events, e], m.archive)
  const closed = index + 1 >= run.limit
  const result = { ...m, ...feed, run: { ...run, updated: at, closed } }
  if (run.mode === 'challenge' && right && !help) result.crystals = [...new Set([...m.crystals, world(id).id])]
  if (test && closed) {
    result.assessed = at
    result.placement = { ...m.placement }
    for (const tr of tracks.slice(0, run.mode === 'quick' ? 3 : tracks.length))
      result.placement[tr.name] = { id: probe(tr.list, answers(result)), at }
  }
  return result
}
export function correction(id: string) {
  return (
    {
      borrow: 'Exchange one ten for ten ones before subtracting. Keep the top and bottom numbers in order.',
      product: 'Make equal rows. Adding the two numbers counts neither the rows nor their contents correctly.',
      inverse: 'Keep taking away equal groups. Count how many groups you made.',
      perimeter: 'Perimeter goes all the way around the edge. Multiplying gives the space inside.',
      balance: 'The equal sign means both sides have the same value. Leave room for the known part.',
      unit: 'Cut two identical circles into different numbers of equal pieces. Compare one piece of each.',
    } as Record<string, string>
  )[id]
}
