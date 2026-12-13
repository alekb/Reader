/** Which parent account the progress on this device belongs to. */
const OWNER_KEY = 'reader-quest-owner-uid'
export function readOwner(): string {
  try {
    return localStorage.getItem(OWNER_KEY) ?? ''
  } catch {
    return ''
  }
}
export function writeOwner(uid: string) {
  try {
    if (uid) localStorage.setItem(OWNER_KEY, uid)
    else localStorage.removeItem(OWNER_KEY)
  } catch {
    /* ignore */
  }
}
