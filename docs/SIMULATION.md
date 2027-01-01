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

`--memory 0.4` repeats a run with children who forget much faster. A finding that only shows at one setting is not worth acting on.

## First runs (January 2027)

180 children, 26 weeks, one reading lesson and one math mission on each day played. The app is changed in these ways (version 2.2.0):

| | Before | After |
|---|---|---|
| New sounds learned | 24.1 | 39.4 |
| ... by children who answer quickly / deliberately | 31.5 / 15.7 | 39.9 / 39.0 |
| First lesson with a truly new sound, for a child who reads *cat* / *rain* | 33 / 73 | 5 / 9 |
| Lessons that teach no new sound | 55% | 32% |
| Right answers in lessons | 92.3% | 91.6% |
| Most missions on one math skill | 19 | 16 |

1. **Careful children were held back for being slow.** Only answers within 2.5 seconds moved a sound up. Now a slow right review also counts for the step to box 2. From there on, speed counts as before.
2. **Children who read were taught sounds they knew.** The starting check now goes on through the later sounds (`src/tutor/soundCheck.ts`): about 29 more questions for a child who reads *cat*, 48 for one who reads *rain*, and almost none for a beginner. About one sound in five children is counted by a lucky guess. It is due for review within days.
3. **The next island waited for every sound on this one.** It now waits only while more than two sounds are shaky. Alone this gave 2.6 more sounds on top of 1 and 2, and 2.5 with weak memory.
4. **Every 4th lesson was review-only, even with nothing to review.** It is now skipped then. The gain alone is small: 1.6 sounds, 1.0 with weak memory.
5. **Math hammered a skill the child kept missing.** It now rests for three days while an easier one is practiced. This means less repetition, most of all for slow learners (25 missions on one skill before, 18 after). Skills learned hardly changed (10.3 and 10.5), within what chance gives. An earlier version of this change let reviews lapse and called skills proficient that were not known; this one does not.

Points 3 and 4 add new sounds faster. The safeguards are unchanged: no new sound when the day's review is below 85%, when the last lesson was below 70%, or when more than two sounds are shaky. If real lessons show accuracy falling below about 80%, undo 4 first.

## Real answer times

Lessons store how long each answer took (`right` and `wrong` in `SessionLog.steps`) and how long each step lasted (`seconds`). Parents → Activity shows them, math included. Use them to set `PACE`, `slips` and the time per step in `src/sim/play.ts`, which are guesses until then.
