import { useConsent } from './useConsent'
import { native, voice } from './speech'
import { useEffect, useState } from 'react'
import { compareReading } from './learning'
import { stopSpeaking } from '../speech/tts'
export function Voice({ child, line, word = false }: { child: string; line: string; word?: boolean }) {
  const consent = useConsent(child)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  useEffect(
    () => () => {
      if (native) void voice.stop().catch(() => {})
    },
    [child, line],
  )
  if (!consent.allowed)
    return word ? null : (
      <small>Read to a grown-up. Optional microphone practice needs parental approval and Android 12+ with on-device English recognition.</small>
    )
  async function listen() {
    if (busy) {
      await voice.stop()
      return
    }
    stopSpeaking()
    setMessage('')
    setBusy(true)
    try {
      const { position } = await voice.listen({ line, profile: child })
      setMessage(compareReading(line, position))
    } catch {
      setMessage('No clear local result. Check microphone permission and English speech support, or read with a grown-up.')
    } finally {
      setBusy(false)
    }
  }
  return (
    <>
      <button className="tile" onClick={listen}>
        {busy ? 'Stop listening' : word ? '🎙 Read this word' : '🎙 Read this line aloud'}
      </button>
      <p role="status">{message}</p>
    </>
  )
}
