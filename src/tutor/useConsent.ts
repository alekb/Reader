import { useState, useEffect } from 'react'
import { native, voice } from './speech'

export function useConsent(profile: string) {
  const [result, set] = useState({ profile: '', allowed: false, failed: false })
  const [saving, save] = useState(false)
  useEffect(() => {
    if (!native) return
    let current = true
    voice
      .consent({ profile })
      .then(({ allowed }) => {
        if (current) set({ profile, allowed, failed: false })
      })
      .catch(() => {
        if (current) set({ profile, allowed: false, failed: true })
      })
    return () => {
      current = false
    }
  }, [profile])
  async function change(allowed: boolean) {
    save(true)
    try {
      const reply = await voice.consent({ profile, allowed })
      set({ profile, allowed: reply.allowed, failed: false })
    } catch {
      set({ ...result, failed: true })
    } finally {
      save(false)
    }
  }
  return { allowed: result.profile === profile && result.allowed, failed: result.failed, disabled: saving || result.profile !== profile, change }
}
