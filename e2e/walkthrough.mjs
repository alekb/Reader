// Headless walkthrough of the app: renders PWA icons and screenshots the main flows.
// Usage: node e2e/walkthrough.mjs <baseUrl> <outDir>
import { chromium } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'

const base = process.argv[2] ?? 'http://localhost:4173'
const out = process.argv[3] ?? 'e2e/shots'
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium' })
const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
await ctx.addInitScript(() => {
  // Make speech instant in headless mode.
  const synth = { speak: (u) => setTimeout(() => u.onend && u.onend(), 10), cancel() {}, getVoices: () => [], addEventListener() {} }
  Object.defineProperty(window, 'speechSynthesis', { value: synth })
  window.SpeechSynthesisUtterance = function (t) { this.text = t }
  // Headless Chromium has no audio output: make bundled clips "finish" instantly.
  HTMLMediaElement.prototype.play = function () {
    setTimeout(() => this.dispatchEvent(new Event('ended')), 10)
    return Promise.resolve()
  }
})
const page = await ctx.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

const shot = (name) => page.screenshot({ path: path.join(out, `${name}.png`) })

// Optional: seed a learner who already knows 8 sounds so later activities run.
if (process.env.SEED) {
  const now = Date.now()
  const d = 86400000
  const item = (daysAgo) => ({ box: 2, due: now - d, correctStreak: 1, lastStreakDay: '', introduced: now - daysAgo * d, lastSeen: now - d, seen: 4, correct: 4, wrong: 0 })
  const gpcs = Object.fromEntries(['s', 'a', 't', 'p', 'i', 'n', 'm', 'd'].map((id, i) => [id, item(8 - i)]))
  const progress = {
    version: 1, childName: 'Leo', character: 'monster', skinId: 'monster-classic', unlockedSkins: ['robot-classic', 'dragon-classic', 'monster-classic'],
    xp: 120, wordsRead: 10, knownWords: { sat: 2 }, gpcs, tricky: { the: item(2) }, groupWords: {}, completedGroups: [1], currentGroup: 2,
    sessionsCompleted: 4, lastSessionAccuracy: 0.9, streak: { count: 3, lastDay: '' }, dailyGoalMin: 12, settings: { sfx: true, voiceRate: 0.9 }, createdAt: now - 9 * d, updatedAt: now,
  }
  await page.goto(base + '/#/')
  await page.evaluate((p) => localStorage.setItem('reader-quest-progress', JSON.stringify({ state: { progress: p, sessions: [], lastSummary: null }, version: 1 })), progress)
  await page.reload()
}

await page.goto(base + '/#/')
if (!process.env.SEED) {
  await page.waitForSelector('text=Quest Academy')
  await shot('01-onboarding')
  await page.click('text=Ember')
  await page.fill('input[placeholder="Type your name"]', 'Leo')
  await page.click('text=Start the adventure')
}
await page.waitForSelector('text=Play')
await shot('02-home')
await page.click('text=Looks')
await page.waitForSelector('text=Tap to wear', { timeout: 3000 }).catch(() => {})
await shot('03-wardrobe')
// A first visit offers the skin wheel: leave the spin for later.
const wheel = page.locator('[aria-label="Skin wheel"]')
if (await wheel.count()) await wheel.locator('button.underline').click()
await page.click('[aria-label="Back"]')
await page.click('text=ABC')
await shot('04-alphabet')
await page.click('[aria-label="Back"]')

// ---- play a session ----
await page.click('text=Play')
await page.waitForTimeout(800)
await shot('05-lesson-start')
let step = 0
for (let i = 0; i < 160; i++) {
  await page.waitForTimeout(400)
  const url = page.url()
  if (url.includes('/done')) break
  const title = await page.locator('.sticky .text-xl').first().innerText().catch(() => '')
  // New sound intro
  if (await page.locator('text=Next ➜').count()) {
    await shot(`06-${step++}-${title.replace(/\s/g, '_')}`)
    await page.click('text=Next ➜')
    continue
  }
  // Guided writing: scribbling must not finish a letter; following each stroke from its dot does.
  const pad = page.locator('svg[data-trace]')
  if (await pad.count()) {
    await page.waitForSelector('svg[data-trace="trace"]', { timeout: 15000 })
    await shot(`06-${step++}-trace`)
    const box = await pad.boundingBox()
    await page.mouse.move(box.x + 10, box.y + 10)
    await page.mouse.down()
    for (let row = 0; row < 10; row++) await page.mouse.move(box.x + (row % 2 ? 10 : box.width - 10), box.y + 10 + row * 25, { steps: 6 })
    await page.mouse.up()
    await page.waitForTimeout(600)
    if ((await pad.getAttribute('data-stroke')) !== '0' || (await pad.getAttribute('data-trace')) === 'done') throw new Error('Scribbling over the writing pad counted.')
    for (let guard = 0; guard < 12; guard++) {
      const state = await pad.getAttribute('data-trace').catch(() => null)
      if (state === null || state === 'done') break
      if (state !== 'trace') {
        await page.waitForTimeout(300)
        continue
      }
      // The active stroke's points (or the green dot of a tap) in screen pixels.
      const pts = await pad.evaluate((svg) => {
        const g = svg.querySelector('g[transform]')
        const m = g.getScreenCTM()
        const line = svg.querySelector('polyline[data-active]')
        const raw = line ? [...line.points].map((p) => [p.x, p.y]) : [[Number(svg.querySelector('[data-start] circle').getAttribute('cx')), Number(svg.querySelector('[data-start] circle').getAttribute('cy'))]]
        return raw.map(([x, y]) => [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f])
      })
      await page.mouse.move(pts[0][0], pts[0][1])
      await page.mouse.down()
      for (const [x, y] of pts.slice(1)) await page.mouse.move(x, y)
      await page.mouse.up()
      await page.waitForTimeout(150)
    }
    await page.waitForTimeout(1200)
    continue
  }
  if (await page.locator('text=I read it!').count()) {
    await shot(`06-${step++}-${title.replace(/\s/g, '_')}`)
    await page.click('text=I read it!')
    continue
  }
  // Build word: tap tiles in order is unknown; tap the enabled tiles until boxes fill
  if (title === 'Build words') {
    await shot(`06-${step++}-build`)
    const tiles = page.locator('button.tile.font-letter:not([disabled])')
    const n = await tiles.count()
    for (let k = 0; k < n; k++) {
      const t = page.locator('button.tile.font-letter:not([disabled])').first()
      if (await t.count()) await t.click().catch(() => {})
      await page.waitForTimeout(150)
    }
    await page.waitForTimeout(2500)
    continue
  }
  // Choice quiz: click the first option (may be wrong -> correction flow)
  const opts = page.locator('.grid button.tile')
  if (await opts.count()) {
    await shot(`06-${step++}-${title.replace(/\s/g, '_')}`)
    // The quiz may move on between counting the tiles and clicking one.
    await opts.first().click({ timeout: 3000 }).catch(() => {})
    await page.waitForTimeout(600)
    // if the correction flow is active, click the glowing correct answer
    const glow = page.locator('.grid button.animate-glow')
    if (await glow.count()) {
      await page.waitForTimeout(400)
      await glow.first().click()
    }
    continue
  }
}
await page.waitForSelector('text=/Session done!|Time for a break!/', { timeout: 10000 })
await shot('07-session-done')
await page.click('text=Done ✓')
await page.waitForSelector('text=Play')
await shot('08-home-after')

// ---- parent dashboard ----
await page.click('text=Parents')
const q = await page.locator('.text-5xl').innerText()
const [a, b] = q.match(/\d+/g).map(Number)
await page.fill('input', String(a * b))
await page.click('text=Enter')
await page.waitForSelector('text=Parent dashboard')
await shot('09-dash-progress')
await page.click('button:has-text("Activity")')
await shot('10-dash-activity')
await page.click('button:has-text("Sounds")')
await shot('11-dash-sounds')
await page.click('button:has-text("Account")')
await shot('12-dash-account')
await page.click('button:has-text("Settings")')
await shot('13-dash-settings')

// ---- persistence: reload keeps progress ----
await page.goto(base + '/#/')
await page.waitForSelector('text=Play')
const stars = await page.locator('text=/⭐ \\d+/').first().innerText()
console.log('stars after reload:', stars)
console.log('errors:', errors.length ? errors : 'none')
await browser.close()
if (errors.length) process.exit(1)
