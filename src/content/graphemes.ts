import type { Gpc } from './gpcs'

/** How a grapheme is shown: split digraphs as "a_e". */
export function graphemeLabel(id: string, grapheme: string): string {
  if (id.endsWith('_e')) return `${id[0]}_e`
  return grapheme
}

/** What the child writes for a sound: a single letter in small and capital, otherwise the spelling. */
export function traceTexts(gpc: Gpc): string[] {
  return gpc.grapheme.length === 1 ? [gpc.grapheme, gpc.grapheme.toUpperCase()] : [graphemeLabel(gpc.id, gpc.grapheme)]
}
