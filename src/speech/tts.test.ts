import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const native = vi.hoisted(() => ({ speak: vi.fn(), stop: vi.fn(async () => {}), getSupportedVoices: vi.fn() }))
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }))
vi.mock('@capacitor-community/text-to-speech', () => ({ TextToSpeech: native }))

const played: string[] = []
const male = { voices: [{ name: 'English', voiceURI: 'en-us-x-iom-local', lang: 'en-US', localService: true }] }
let tts: typeof import('./tts')

beforeEach(async () => {
  vi.resetModules()
  vi.useFakeTimers()
  native.speak.mockReset()
  native.getSupportedVoices.mockReset().mockResolvedValue(male)
  played.length = 0
  vi.stubGlobal(
    'Audio',
    class {
      onended?: () => void
      url: string
      constructor(url: string) {
        this.url = url
      }
      async play() {
        played.push(this.url)
        this.onended?.()
      }
      pause() {}
    },
  )
  tts = await import('./tts')
  tts.setWordResolver(async (t) => t.split(' '))
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const say = async (text: string) => {
  const done = tts.speak(text)
  await vi.runAllTimersAsync()
  await done
}

describe('Android device voice', () => {
  it('uses the default voice when the chosen one is not downloaded, and remembers it', async () => {
    native.speak.mockImplementation(async (o) => {
      if (o.voice !== undefined) throw new Error('Failed to read text.')
    })
    await say('how many')
    expect(native.speak.mock.calls.map(([o]) => o.voice)).toEqual([0, undefined])
    await say('how many')
    expect(native.speak).toHaveBeenCalledTimes(3)
    expect(tts.deviceVoiceState()).toBe('works')
    expect(played).toEqual([])
  })
  it('waits for the engine to start', async () => {
    native.speak.mockRejectedValueOnce(new Error('Not yet initialized or not available on this device.')).mockResolvedValue(undefined)
    await say('how many')
    expect(native.speak).toHaveBeenCalledTimes(2)
    expect(played).toEqual([])
  })
  it('reads with recorded words when there is no voice at all', async () => {
    native.speak.mockRejectedValue(new Error('This language is not supported.'))
    await say('how many beads')
    expect(played).toEqual(['how', 'many', 'beads'])
    expect(tts.deviceVoiceState()).toBe('silent')
  })
  it('stops waiting for an engine that never starts', async () => {
    native.speak.mockRejectedValue(new Error('Not yet initialized or not available on this device.'))
    await say('how many')
    const tries = native.speak.mock.calls.length
    await say('how many')
    expect(native.speak).toHaveBeenCalledTimes(tries + 1)
    expect(played).toEqual(['how', 'many', 'how', 'many'])
  })
  it('stays quiet when stopped while trying', async () => {
    native.speak.mockRejectedValue(new Error('This language is not supported.'))
    const done = tts.speak('how many beads')
    tts.stopSpeaking()
    await vi.runAllTimersAsync()
    await done
    expect(played).toEqual([])
  })
  it('does not hang on an engine that never reports the end', async () => {
    native.speak.mockReturnValue(new Promise(() => {}))
    await say('how many')
    expect(tts.isSpeaking()).toBe(false)
  })
})
