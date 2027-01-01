// Parent flows added for release: restore from the first screen, gate lockout, re-lock on leaving.
import { chromium } from 'playwright'
const base = process.argv[2] ?? 'http://localhost:4173'
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
const page = await browser.newPage({ viewport: { width: 412, height: 915 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
const fail = (m) => { console.error('FAIL:', m); errors.push(m) }
const solveGate = async () => {
  // The welcome screen has big text too: wait for the gate itself.
  await page.waitForSelector('#parent-answer')
  const q = await page.locator('.text-5xl').innerText()
  const [a, b] = q.match(/\d+/g).map(Number)
  await page.fill('#parent-answer', String(a * b))
  await page.click('button:has-text("Enter")')
}

// 1. Fresh install: restore link on onboarding leads to a sign-in-only dashboard.
await page.goto(base + '/#/')
// The restore link only shows when cloud backup is configured; go to the gate directly otherwise.
if (await page.locator('text=Sign in to restore progress').count()) await page.click('text=Sign in to restore progress')
else await page.goto(base + '/#/parent')
await solveGate()
await page.waitForSelector('text=Restore progress')
const accountCard = (await page.locator('text=Cloud backup is not available').count()) + (await page.locator('button:has-text("Sign in")').count())
if (!accountCard) fail('restore screen did not show the account card')
await page.screenshot({ path: 'e2e/shots/restore.png' })

// 2. Leaving the dashboard locks it again.
await page.click('[aria-label="Back"]')
await page.waitForSelector('text=Start the adventure')
await page.goto(base + '/#/parent/dashboard')
await page.waitForSelector('text=Parents only')

// 3. Three wrong answers lock the gate for a minute.
for (let i = 0; i < 3; i++) {
  await page.fill('#parent-answer', '1')
  await page.click('button:has-text("Enter")')
}
if (!(await page.locator('text=Too many tries').count())) fail('gate did not lock after 3 wrong answers')
await page.screenshot({ path: 'e2e/shots/gate-locked.png' })

// 4. Gold coins and the starting-island results, for a child whose stars are from before coins.
await page.evaluate(() => sessionStorage.clear())
const now = Date.now()
const answers = [['Find the letter S.', 's', 's', true, 0], ['Sound in apple', 'a', 'o', false, 0], ['Sound in tiger', 't', 't', true, 1], ['Which word do these sounds make?', 'cat', 'sun', false, 0], ['Sound in pig', 'p', 'b', false, 0]]
await page.evaluate(([now, answers]) => {
  for (const k of Object.keys(localStorage)) if (/gate|lock/i.test(k)) localStorage.removeItem(k)
  const progress = { version: 2, id: 'leo', childName: 'Leo', character: 'dragon', look: { color: 'color-dragon-classic' }, unlockedParts: [], spinsUsed: [], stickers: [], lastEggDay: '', xp: 1000, wordsRead: 0, knownWords: {}, gpcs: {}, tricky: {}, groupWords: {}, completedGroups: [1], currentGroup: 2, sessionsCompleted: 6, lastSessionAccuracy: 1, streak: { count: 0, lastDay: '' }, dailyGoalMin: 12, settings: { sfx: false, voiceRate: 0.9 }, createdAt: now, updatedAt: now,
    tutor: { events: [], books: [], awards: [], placement: 'Sound Garden', checks: [{ at: now, start: 'Sound Garden', answers: answers.map(([ask, want, gave, right, again]) => ({ ask, want, gave, right, again })) }] } }
  localStorage.setItem('reader-quest-progress', JSON.stringify({ state: { progress, sessions: [], lastSummary: null }, version: 5 }))
}, [now, answers])
await page.clock.setSystemTime(now + 120000)
await page.goto(base + '/#/parent')
await page.reload()
await solveGate()
await page.waitForSelector('text=20 to spend')
if (await page.locator('button:has-text("Reward given")').isEnabled()) fail('a reward of no coins can be given')
await page.fill('[aria-label="Coins to trade for a reward"]', '21')
if (await page.locator('button:has-text("Reward given")').isEnabled()) fail('more coins than there are can be spent')
await page.fill('[aria-label="Coins to trade for a reward"]', '15')
await page.click('button:has-text("Reward given")')
await page.waitForSelector('text=5 to spend')
const check = page.locator('[aria-label="Starting island check"]')
for (const t of ['2/5 right', 'stopped after 3 misses', 'Suggested start: Sound Garden']) if (!(await check.innerText()).includes(t)) fail('starting check report lacks: ' + t)
await page.screenshot({ path: 'e2e/shots/coins.png' })
await check.screenshot({ path: 'e2e/shots/starting-check.png' })
await page.click('button:has-text("Undo")')
await page.waitForSelector('text=20 to spend')
// Answer times of a lesson, and a lesson from before they were kept.
await page.evaluate((now) => {
  const saved = JSON.parse(localStorage.getItem('reader-quest-progress'))
  const log = (id, at, steps) => ({ id, startedAt: at, endedAt: at + 420000, durationSec: 420, group: 2, attempts: 9, correct: 8, wrong: 1, newGpcs: ['i'], newTricky: [], wordsRead: 3, xpEarned: 20, completed: true, steps })
  saved.state.sessions = [log('old', now - 86400000, [{ kind: 'blend', attempts: 2, correct: 2 }]), log('new', now - 3600000, [{ kind: 'speedSounds', attempts: 6, correct: 5, right: [1500, 2100, 3000, 3600, 5200], wrong: [900], seconds: 60 }, { kind: 'blend', attempts: 3, correct: 3, right: [4100, 5000, 7900], wrong: [], seconds: 50 }])]
  localStorage.setItem('reader-quest-progress', JSON.stringify(saved))
}, now)
await page.reload()
await page.click('button:has-text("Activity")')
const times = page.locator('[aria-label="Answer times"]')
await times.waitFor()
for (const t of ['3.0s', '0.9s', 'Reading words', '40% of right']) if (!(await times.innerText()).includes(t)) fail('answer times lack: ' + t)
await times.screenshot({ path: 'e2e/shots/answer-times.png' })
await page.reload()
await page.goto(base + '/#/')

console.log('errors:', errors.length ? errors : 'none')
await browser.close()
if (errors.length) process.exit(1)
