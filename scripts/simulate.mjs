/**
 * Simulated children play the app for weeks in seconds (see docs/SIMULATION.md).
 *
 *   npm run simulate -- [--children 180] [--weeks 26] [--memory 0.4] [--save base.json] [--against base.json]
 */
import fs from 'node:fs'
import os from 'node:os'
import { fork } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const arg = (name, fallback) => (process.argv.includes('--' + name) ? process.argv[process.argv.indexOf('--' + name) + 1] : fallback)

if (process.send) {
  // A worker: play the children it is given.
  const server = await createServer({ server: { middlewareMode: true, watch: null, hmr: false, ws: false }, logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] } })
  const { play } = await server.ssrLoadModule('/src/sim/play.ts')
  // One at a time, so that a worker notices when the run is stopped.
  process.on('message', ({ seed, weeks, memory }) => process.send(play(seed, weeks, memory)))
  process.on('disconnect', () => process.exit(0))
  process.send('ready')
} else {
  const children = Number(arg('children', 180))
  const weeks = Number(arg('weeks', 26))
  const memory = Number(arg('memory', 1))
  const n = Math.max(1, Math.min(os.cpus().length, children))
  const started = Date.now()
  const lives = []
  let seed = 0
  await Promise.all(
    Array.from({ length: n }, () =>
      new Promise((resolve, reject) => {
        const worker = fork(fileURLToPath(import.meta.url), { serialization: 'advanced' })
        worker.on('message', (life) => {
          if (life !== 'ready') lives.push(life)
          if (seed < children) worker.send({ seed: seed++, weeks, memory })
          else worker.disconnect()
        })
        worker.on('exit', (code) => (code ? reject(new Error('A worker stopped with code ' + code)) : resolve()))
      }),
    ),
  )
  lives.sort((a, b) => a.seed - b.seed)
  console.log(`${children} children, ${weeks} weeks, ${((Date.now() - started) / 1000).toFixed(0)} s\n`)
  const save = arg('save')
  if (save) fs.writeFileSync(save, JSON.stringify({ weeks, memory, lives }))
  const old = arg('against') && JSON.parse(fs.readFileSync(arg('against'), 'utf8'))
  if (old && (old.weeks !== weeks || (old.memory ?? 1) !== memory || old.lives.length !== lives.length)) throw new Error('--against was made with other --children, --weeks or --memory')
  const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : NaN)
  const pct = (a, b) => (100 * a) / Math.max(1, b)
  const reading = {
    'sounds at start': (l) => l.reading.startSounds,
    'extra questions in check': (l) => l.reading.check?.asked ?? 0,
    'credited by luck': (l) => l.reading.check?.lucky ?? 0,
    'sounds known at end': (l) => l.reading.sounds,
    'sounds gained': (l) => l.reading.sounds - l.reading.startSounds,
    islands: (l) => l.reading.islands.at(-1),
    '% right': (l) => pct(l.reading.right, l.reading.tries),
    'minutes': (l) => l.reading.minutes / l.reading.sessions,
    '% cut short': (l) => pct(l.reading.sessions - l.reading.finished, l.reading.sessions),
    '% no new sound': (l) => pct(Object.values(l.reading.noNew).reduce((a, b) => a + b, 0), l.reading.sessions),
    'longest stall': (l) => l.reading.longestStall,
    'first new sound (lesson)': (l) => l.reading.firstNew ?? l.reading.sessions,
    '% "secure" but shaky': (l) => pct(l.reading.shaky, l.reading.secure),
    'known, not credited': (l) => l.reading.held,
  }
  const math = {
    'skills learned': (l) => l.math.learned,
    'skills practiced': (l) => l.math.skills,
    proficient: (l) => l.math.proficient,
    'proficient, not known': (l) => l.math.credited,
    '% right': (l) => pct(l.math.right, l.math.tries),
    '% on things known at start': (l) => pct(l.math.known, l.math.tries),
    '% far too hard': (l) => pct(l.math.hard, l.math.tries),
    'most missions on one skill': (l) => l.math.most,
    'check off by (grades)': (l) => mean(l.math.placed.map(Math.abs)),
    'check too high by': (l) => mean(l.math.placed),
    'coins a week': (l) => l.coins.at(-1) / l.coins.length,
  }
  const table = (title, by, measures) => {
    const groups = [...new Set(lives.map((l) => l[by]))]
    const cell = (f, list) => mean(list.map(f))
    console.log(`### ${title}\n`)
    console.log(`| | ${[...groups, 'everyone'].join(' | ')} |\n|---|${'---|'.repeat(groups.length + 1)}`)
    for (const [name, f] of Object.entries(measures)) {
      const row = [...groups.map((g) => (l) => l[by] === g), () => true].map((pick) => {
        const now = cell(f, lives.filter(pick))
        const then = old && cell(f, old.lives.filter(pick))
        return now.toFixed(1) + (old ? ` (${now - then >= 0 ? '+' : ''}${(now - then).toFixed(1)})` : '')
      })
      console.log(`| ${name} | ${row.join(' | ')} |`)
    }
    console.log()
  }
  table('Reading, by starting point', 'start', reading)
  table('Reading, by how fast the child answers', 'pace', reading)
  table('Reading, by how fast the child learns', 'learns', reading)
  table('Math, by starting level', 'level', math)
  table('Math, by how fast the child learns', 'learns', math)
  const why = {}
  for (const l of lives) for (const [k, v] of Object.entries(l.reading.noNew)) why[k] = (why[k] ?? 0) + v
  const total = lives.reduce((n, l) => n + l.reading.sessions, 0)
  console.log('### Why a lesson taught no new sound\n')
  for (const [k, v] of Object.entries(why).sort((a, b) => b[1] - a[1])) console.log(`- ${pct(v, total).toFixed(0)}% of lessons: ${k}`)
  const cut = (k) => pct(lives.reduce((n, l) => n + l.reading[k], 0), total).toFixed(0)
  console.log(`\nEnded early: ${cut('tired')}% after three misses in a row, ${cut('late')}% out of time.`)
}
