import { say, speakSound } from '../speech/phonics'
import { pause } from '../speech/tts'
import { pieces } from './lessons'

/** Say a line that has pure sounds in it. */
export function tell(line: string): void {
  for (const { text, sound } of pieces(line)) {
    if (sound) {
      void pause(120)
      void speakSound(sound, { pauseAfter: 220 })
    } else void say(text!)
  }
}
