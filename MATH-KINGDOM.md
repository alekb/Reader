# Quest Academy · Math Kingdom

The app retains the Reader Android ID, storage namespace and child records. Math is an optional field on each learner. Existing profiles can open Math Kingdom from Home. New learners can choose Start with math when choosing a buddy. Reading remains available independently.

## Getting started

1. Choose Quick check (12 questions across number sense, arithmetic and reasoning) or All 7 areas (35 questions, also including space, daily life, patterns and data, and proportions). For an experienced learner, start with the full check.
2. Answer independently when possible. Audio replays are free. Hint and Show choices mark an attempt assisted. Back saves completed answers. Continue resumes the same question with the same numbers. Starting another mission requires confirmation when one is paused.
3. Open a suggested skill from the discovery map or choose a world. The daily mission picks a due skill first and otherwise balances practice across available areas. A skill missed in most of six or more tries rests for three days while an easier one is practiced. The parent dashboard lets you set 4–12 questions per lesson.
4. Tap Hint during practice for a strategy and an optional worked example. A miss can prompt an easier task before another example. Use the workshop for exploration without scoring.
5. Open the parent dashboard for independent accuracy, assistance, estimated task time, strengths and suggested practice. The math section prints with the reading report.

## Scope and interpretation

Version 1.1 includes 20 worlds, 712 practice goals, generated variations and 10 workshop tools. Browse by grade on Home or in Math Kingdom to choose pre-K, kindergarten, grades 1 through 6, or extension work. Each level links to Reading Realm and a suggested activity. Read & solve pairs a passage and a comprehension check with a related math lesson. Using Listen records a listening check instead of independent reading. Grade selection is for browsing and leaves placement alone.

The course combines 91 original skills with 621 additional goals. Separate tables, units, operations and number ranges can share a question template while tracking proficiency separately. Some targets have a fixed fact, such as the symmetry count of a square. The levels are a suggested sequence, without formal alignment or standardized validation. The reading pathway retains its own phonics progression, spelling, writing and 100-book library. It is not graded by math placement. Currency examples use US dollars and cents. The displayed curriculum is in English. Audio depends on the device's text-to-speech support.

Placement narrows a range of tasks on each of seven ordered lists. A correct independent response moves the lower bound up. Help or an incorrect response lowers the upper bound. Short checks leave untested areas alone. A starting suggestion does not itself award proficiency or prevent the learner from opening any other skill. Prior knowledge can vary within a list. For instance, a child can understand geometry without knowing metric conversions. Use the individual skill history alongside the placement.

The activity feed stores up to 1,100 math responses per learner. Older evidence is compressed into a rolling archive per skill. The latest 16 responses across both sources determine each proficiency label. Independent practice requires an unassisted first response. Five independent practice wins in two missions with at least 85% accuracy earn proficiency. Mastery also requires eight wins, 90% accuracy, successful varied tasks including a story or reasoning task, and successful practice a week apart. A recent mistake or hint prompts review. Intervals are heuristics for practice scheduling. A worked example is guidance and may reuse quantities.

Discovery awards no stars. Lesson and challenge responses earn four stars for independent success or one for effort, with none for skipping. Correct independent challenge responses award a lasting world crystal. Reading session counts, reading placement and reading skill records remain separate. Math metadata syncs through existing optional Firebase accounts. Multiple devices merge attempts by question key and retain the most recently updated mission. Avoid playing the same paused mission on multiple devices simultaneously.

## QA

- Run npm test for generated items and progression. Use the demo project command in src/firebase/sync.emulator.test.ts for cloud sync tests.
- Run npm run dev, then CHROME_PATH=/usr/bin/chromium node e2e/math.mjs http://localhost:5173 with the correct browser path and dev URL. The script creates a local test profile and saves example screenshots and a PDF.
- On a tablet, check the Read questions aloud control, touch target sizes, offline startup, device back, print preview and switching between learners. The separate preview APK uses a different application ID and local save area from the release. The 1.1 preview uses the same app ID as the 1.0 Quest Academy preview. Use a test learner without signing into an existing account when evaluating the preview.
