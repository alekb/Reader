import { Capacitor, registerPlugin } from '@capacitor/core'
export const voice = registerPlugin<{
  listen: (options: {line:string}) => Promise<{ position: number }>
  stop: () => Promise<void>
  printReport: () => Promise<void>
}>('ReadingVoice')
export const native = Capacitor.getPlatform() === 'android'
export const consentKey = (id: string) => 'rq-reading-mic-' + id
export function approved(id: string) {
  try {
    return native && localStorage.getItem(consentKey(id)) === 'yes'
  } catch {
    return false
  }
}
