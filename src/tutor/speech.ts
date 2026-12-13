import { Capacitor, registerPlugin } from '@capacitor/core'
import type { Progress } from '../engine/types'
import { readOwner } from '../store/owner'

type Scope = { profile: string }
export const voice = registerPlugin<{
  listen: (options: Scope & { line: string }) => Promise<{ position: number }>
  consent: (options: Scope & { allowed?: boolean }) => Promise<{ allowed: boolean }>
  stop: () => Promise<void>
  printReport: () => Promise<void>
}>('ReadingVoice')
export const native = Capacitor.getPlatform() === 'android'
export function profileKey(p: Pick<Progress, 'id' | 'createdAt'>, owner = readOwner()) {
  return JSON.stringify([owner, p.id, p.createdAt])
}
export function forgetApproval(p: Progress) {
  if (native) void voice.consent({ profile: profileKey(p), allowed: false }).catch(() => {})
}
