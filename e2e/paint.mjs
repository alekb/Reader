// Screenshot of the Paint tab with a painted hat and outfit.
import { chromium } from 'playwright'
const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {})
const page = await browser.newPage({ viewport: { width: 412, height: 1100 }, deviceScaleFactor: 1.5 })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
await page.goto('http://localhost:4173/#/')
const now = Date.now()
const progress = { version: 2, childName: 'Leo', character: 'dragon', look: { color: 'color-dragon-sky', hat: 'hat-cap', face: 'face-glasses', outfit: 'outfit-scarf', aura: 'aura-sparkles', hatPaint: 'paint-green', outfitPaint: 'paint-purple' },
  unlockedParts: ['color-dragon-classic', 'color-dragon-sky', 'hat-cap', 'face-glasses', 'outfit-scarf', 'aura-sparkles', 'paint-red', 'paint-blue', 'paint-green', 'paint-pink', 'paint-orange', 'paint-purple'], spinsUsed: ['first'], stickers: ['cat', 'owl', 'unicorn'], lastEggDay: '',
  xp: 320, wordsRead: 0, knownWords: {}, gpcs: {}, tricky: {}, groupWords: {}, completedGroups: [1], currentGroup: 2, sessionsCompleted: 6, lastSessionAccuracy: 1, streak: { count: 2, lastDay: '' }, dailyGoalMin: 12, settings: { sfx: false, voiceRate: 0.9 }, createdAt: now, updatedAt: now }
await page.evaluate((p) => localStorage.setItem('reader-quest-progress', JSON.stringify({ state: { progress: p, sessions: [], lastSummary: null }, version: 2 })), progress)
await page.goto('http://localhost:4173/#/wardrobe')
await page.reload()
await page.waitForSelector('text=Looks')
await page.click('button:has-text("Paint")')
await page.waitForTimeout(300)
await page.screenshot({ path: 'e2e/shots/paint-tab.png', fullPage: true })
await page.goto('http://localhost:4173/#/stickers')
await page.waitForSelector('text=Buddy World')
await page.screenshot({ path: 'e2e/shots/stickers.png', fullPage: false })
// Collected things live in a scene: the newest are already there, and the collection adds and removes them.
await page.click('.world-sticker[aria-label^="Owl"]')
const count = () => page.locator('.world-sticker').count()
if ((await count()) !== 3) errors.push('expected 3 things in Buddy World')
await page.click('button[title="Cat"]')
if ((await count()) !== 2) errors.push('the cat did not leave Buddy World')
await page.click('button[title="Cat"]')
if ((await count()) !== 3) errors.push('the cat did not come back')
// Both characters can be dragged, a tap still makes them giggle, and a big sticker beside a character is within reach.
await page.evaluate(() => {
  const saved = JSON.parse(localStorage.getItem('reader-quest-progress'))
  saved.state.progress.stickers.push('lion', 'zebra')
  saved.state.progress.stickerWorld = { items: [{ id: 'lion', x: 64, y: 66 }, { id: 'zebra', x: 16, y: 92 }], night: false, changedAt: 1 }
  localStorage.setItem('reader-quest-progress', JSON.stringify(saved))
})
await page.setViewportSize({ width: 800, height: 1280 })
await page.reload()
await page.waitForSelector('.world-sticker')
await page.waitForTimeout(500)
await page.screenshot({ path: 'e2e/shots/world-before.png' })
const middle = async (sel) => {
  const b = await page.locator(sel).boundingBox()
  return [b.x + b.width / 2, b.y + b.height / 2]
}
for (const [sel, dx, dy] of [['.world-sticker[data-id=lion]', -20, -130], ['.world-friend', -90, -120], ['.world-buddy', 60, 40], ['.world-sticker[data-id=zebra]', 60, -60]]) {
  const [x, y] = await middle(sel)
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx / 2, y + dy / 2, { steps: 4 })
  await page.mouse.move(x + dx, y + dy, { steps: 4 })
  await page.mouse.up()
  await page.waitForTimeout(800)
  const [ax, ay] = await middle(sel)
  if (Math.hypot(ax - x - dx, ay - y - dy) > 8) errors.push(sel + ' moved ' + [ax - x, ay - y].map(Math.round) + ', not ' + [dx, dy])
}
await page.screenshot({ path: 'e2e/shots/world-dragged.png' })
const still = await middle('.world-buddy')
await page.mouse.click(...still)
await page.waitForTimeout(200)
if (Math.hypot(...(await middle('.world-buddy')).map((v, i) => v - still[i])) > 3) errors.push('a tap moved the buddy')
console.log('errors:', errors.length ? errors : 'none')
await browser.close()
if (errors.length) process.exit(1)
