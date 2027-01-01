/** Short lessons in the reading worlds: they open once, can be watched, skipped and opened again, and lead into the questions. */
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const out = 'e2e/shots-reading'
fs.mkdirSync(out, { recursive: true })
const base = process.argv[2] ?? 'http://localhost:4173'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  p.setDefaultTimeout(20000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const click = (text) => p.getByText(text, { exact: true }).first().click()
  const shot = async (n) => {
    await p.screenshot({ path: out + '/' + n + '.png' })
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), n + ' is too wide')
  }
  const goto = async (path) => {
    await p.goto(base + '/#/')
    await p.goto(base + '/#/' + path)
    await p.waitForTimeout(300)
  }
  const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('reader-quest-progress')).state.progress)
  // Tapping a word only says it; the big button gives the answer.
  const pickWord = async (n) => {
    await p.getByLabel('Word ' + n, { exact: true }).click()
    await click('✓ This one!')
  }
  const watch = async (name) => {
    await p.waitForSelector('.lesson')
    await shot(name)
    while (await p.getByText('Next →', { exact: true }).count()) await click('Next →')
    await click('My turn!')
  }
  await p.goto(base + '/#/')
  await click('Ember')
  await p.fill('input', 'Leo')
  await p.click('text=Start the adventure')
  await p.waitForSelector('text=Play')

  // Sound Garden: a lesson, three questions on it, then the next lesson.
  await goto('learn/sounds')
  await watch('garden-lesson')
  assert.deepEqual((await saved()).tutor.learned, ['rhyme'])
  await shot('garden-question')
  await click('✨ Show me')
  await click('Skip')
  for (let i = 0; i < 3; i++) {
    for (const n of [1, 2, 3]) if (!(await p.getByText('Next', { exact: true }).count())) await pickWord(n)
    await click('Next')
  }
  await watch('garden-lesson-2')
  assert.deepEqual((await saved()).tutor.learned, ['rhyme', 'first'])
  await goto('learn/sounds')
  assert.equal((await saved()).tutor.events.length, 3)

  // Knowledge Galaxy, all twelve questions. Only new topics open with a lesson.
  await goto('learn/advanced')
  let lessons = 0
  for (let i = 0; i < 12; i++) {
    await p.waitForSelector('.lesson, .tutor .font-letter')
    if (await p.locator('.lesson').count()) {
      lessons++
      await click('Skip')
    }
    if (i === 0) await shot('galaxy-question')
    const choices = p.locator('.tutor button.font-letter')
    for (let n = 0; n < 3; n++) if (!(await p.getByText('Next', { exact: true }).count())) await choices.nth(n).click()
    await click('Next')
  }
  assert(lessons >= 3 && lessons <= 4, lessons + ' lessons')
  await click('Great practice! ✓')

  // Sound Train
  await goto('learn/train')
  await watch('train-lesson')
  await shot('train')
  await click('+ Add')
  await click('✨ Show me')
  await click('Skip')
  await p.waitForSelector('text=1 car')
  await goto('learn/train')
  await p.waitForSelector('text=🔊 Hear the word')
  assert.equal(await p.locator('.lesson').count(), 0)
  // Placement: the blending question is asked, not just sounded out.
  await goto('learn/placement')
  for (const answer of ['s', 's', 'a']) await click(answer)
  await p.waitForSelector('text=Which rhymes with sun?')
  assert(await p.getByText('✓ This one!').isDisabled())
  await p.waitForSelector('.word-card.aloud')
  await shot('placement-aloud')
  await pickWord(1)
  for (const answer of ['t', 'p']) await click(answer)
  await p.waitForSelector('text=Which word do these sounds make?')
  await p.getByLabel('Word 1', { exact: true }).click()
  await p.getByLabel('Word 2', { exact: true }).click()
  assert.equal(await p.locator('.word-card[aria-pressed=true]').count(), 1)
  await p.waitForSelector('text=7/20')
  await shot('placement-blend')
  await p.setViewportSize({ width: 1280, height: 800 })
  await shot('placement-tablet')
  await click('✓ This one!')
  await p.waitForSelector('text=8/20')
  // Three misses end the check, and its answers are kept for the parent report.
  for (let n = 0; n < 15 && !(await p.getByText('Continue', { exact: true }).count()); n++) await p.locator('.tutor button.font-letter').last().click()
  const check = (await saved()).tutor.checks.at(-1)
  assert(check.answers.length >= 8 && check.start && check.answers[0].right)

  assert.deepEqual(errors, [])
  console.log('READING PASSED')
} finally {
  await browser.close()
}
