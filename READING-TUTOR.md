# Reading tutor preview

From Home, open **Learning worlds**. The optional starting check also appears during onboarding. The first part ends after three missed questions or 20 prompts and suggests a starting world. A child who knew at least four sounds goes on through the other sounds, island by island, until three of the last eight are missed or **Stop here** is tapped (`src/tutor/soundCheck.ts`). Each sound is asked once, or twice on an island with a miss. Known sounds count as secure, open the islands they finish, and come back for review over the next days; lessons teach only the rest. These islands earn no coins or stars, unless the child had already worked on them in lessons. Nothing is marked as mastered. The parent report keeps the latest five checks, with the answers to the last one.

Listening questions in the starting check and Sound Garden read each answer aloud while its picture lights up. Tapping a picture says and selects it; **This one!** gives the answer. Every answer needs a picture (`pictureOf` in `src/tutor/cards.ts`) and a recording.

**Daily quest** opens two Sound Train puzzles before the regular lesson. Tap **Finish with a story** after the lesson. A parent can change the lesson target from 5 to 15 minutes. The timer covers the phonics lesson. Time and fatigue checks run between activities. An early break preserves practice XP but does not grant lesson completion rewards.

**Story Forest** has 100 titles. Choose a phonics edition for controlled text or a full story for shared reading. Titles share shelf credit. Their adult reading checks are tracked separately. Purple indicates words outside the current independent reading criteria. Independent mode requires successful practice of the necessary sounds or heart words. Adults can listen for phrasing and accuracy and record a check. Time on pages includes pauses. It does not measure words correct per minute.

**Parent dashboard → Progress** shows the weekly report and offers Print / Save as PDF. Practice history is limited to 900 recent responses per learner. It can sync with the learner’s existing account. The consistency indicator looks at the most recent 20 responses per skill and requires 85% accuracy over at least five independent responses with successes on two days. This can include repeated items. Treat it as a practice signal, not proof that a child can apply the skill to unfamiliar text.

## Optional speech practice

1. In the parent dashboard, enable reading practice for the current child on this device. The setting is tied to the local learner, account and installation. Android backup excludes it. Grant approval again after resetting the learner or moving to another device.
2. Open a book or a real word in the blending activity and tap the microphone. Grant Android microphone access when prompted.
3. Read the displayed word or line. Tap Stop listening to cancel. A turn times out after 18 seconds.
4. Turn the feature off in the parent dashboard. Android app permissions can also disable the microphone.

Reader uses Android 12+ SpeechRecognizer.createOnDeviceSpeechRecognizer with US English. The phone needs an available on-device service and language model. Reader never switches to the default network recognizer. When unavailable, read to an adult. Reader does not store voice audio or transcripts. Only a status or word position leaves the native speech comparison. Missing confidence and scores below 0.8 yield an inconclusive result. This heuristic has not been calibrated for children. Recognition feedback never awards or removes mastery, XP or placement credit.

## Checks before releasing

- On a physical phone, verify consent off, permission denied, offline English, missing English model, stop, timeout, backgrounding, child switching and revocation. Verify printing from Android.
- Evaluate recognition with consenting families across ages, accents and environments. Compare against adult judgments of short lines, omissions, repeats and self-corrections. Watch for false corrections even at high confidence.
- Have an educator review story meaning, phonics alignment, prompts and level recommendations. The word-bank tests check available spellings and sounds, not instructional quality.
- Run npm test and the emulator suite documented in src/firebase/sync.emulator.test.ts. After npm run android:sync, run the Android app unit tests and build from android/.
