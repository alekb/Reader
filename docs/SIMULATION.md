# Simulated children

`npm run simulate` lets simulated children play the app for months in under a minute, to find places where the lessons waste time, stall or push too hard, and to compare a change with what was there before.

```bash
npm run simulate -- --save base.json         # 180 children, 26 weeks
# change something in src/engine or src/math
npm run simulate -- --against base.json      # the same children again, with the differences
```

`--children 360` covers every mix once; `--weeks` sets how long they play.

## Who they are

Each child has a reading level (no letters, some letters, short words, reads *rain* and *farm*), a math level (Pre-K to mid Grade 4), learns slowly, typically or fast, answers quickly or deliberately, and plays 3 or 5 days a week. What a child truly knows is hidden from the app. It grows with practice and fades between days, and children also guess, slip and slow down when unsure (`src/sim/mind.ts`).

They use the app's own store, lesson planner, review scheduler, starting checks and math engine (`src/sim/play.ts`). Only what lives in the screens is repeated there: the order of questions in an activity, and when a lesson ends early. Change those in both places.

## What it can and cannot tell

The learning model is an assumption, not a measurement of real children. Trust it for faults in the app's rules (a child waiting for something they already know) and for the direction of a change. Do not read its numbers as forecasts. It does not model boredom, motivation, mishearing or help from a parent.

## First run (January 2027)

180 children, 26 weeks, one reading lesson and one math mission on each day played. The changes were tried in copies of the code; **none is in the app**.

| Change tried | New sounds learned in 26 weeks (24.1 today) |
|---|---|
| A right answer that is slow also counts for the first step up (box 1 to 2) | 30.9 |
| The next island's sounds may start before every sound here reaches box 2 | 28.5 |
| The starting check goes on through later sounds, two questions each, until three are missed | 26.9 |
| The review-only lesson is skipped when nothing is shaky | 26.1 |
| The first, third and fourth together, plus the math change below | 36.7 |

1. **Careful children are held back for being slow.** An answer only moves a sound up within 2.5 seconds. Deliberate children learned 15.7 new sounds and quick ones 31.5, although they learn equally well. With the change: 29.9 and 32.2.
2. **Children who can already read wait.** The starting check covers few sounds. Children who read *cat* met their first truly new sound in lesson 33, and those who read *rain* in lesson 73. With a longer check: 12 and 44.
3. **More than half of lessons (55%) teach no new sound** while some are left. The fixed review-only lesson is 24% of all lessons, and waiting for the island to finish is most of another 16%.
4. **Math can stay on one skill.** A missed skill is due again at once and comes before everything else, so the most-repeated skill took 19 missions on average, and 25 for slow learners. Stepping back to an earlier skill after repeated misses cut that to 11, and skills learned rose from 10.3 to 12.2. The app then also called about one skill per child proficient that the child did not know.

Starting over with children who forget much faster (72 children) gave the same direction for 1 and 2. The gain in math shrank to 0.5 skills, so that change needs more work. The second and fourth rows of the table were not repeated this way.
