import type { ReactNode } from 'react'

const FILL = '#cfe0ff',
  LINE = '#255ae7'
const outline = { fill: FILL, stroke: LINE, strokeWidth: 3, strokeLinejoin: 'round' as const }
/** Shapes a polygon cannot draw, each in a 100 by 90 box. */
export const SHAPES: Record<string, ReactNode> = {
  circle: <circle cx="50" cy="45" r="38" fill={LINE} />,
  rectangle: <rect x="8" y="22" width="84" height="46" fill={LINE} />,
  cube: (
    <>
      <path d="M16 30 H64 V80 H16 Z" {...outline} />
      <path d="M16 30 L34 12 H82 L64 30 Z" {...outline} fill="#e6efff" />
      <path d="M64 30 L82 12 V62 L64 80 Z" {...outline} fill="#afc9fb" />
    </>
  ),
  sphere: (
    <>
      <circle cx="50" cy="45" r="37" {...outline} />
      <path d="M13 45 A37 11 0 0 0 87 45" fill="none" stroke={LINE} strokeWidth="2" />
      <path d="M13 45 A37 11 0 0 1 87 45" fill="none" stroke={LINE} strokeWidth="2" strokeDasharray="4 4" />
      <ellipse cx="37" cy="26" rx="9" ry="6" fill="#fff" />
    </>
  ),
  cone: (
    <>
      <path d="M50 7 L20 71 A30 11 0 0 0 80 71 Z" {...outline} />
      <path d="M20 71 A30 11 0 0 1 80 71" fill="none" stroke={LINE} strokeWidth="2" strokeDasharray="4 4" />
    </>
  ),
  cylinder: (
    <>
      <path d="M22 20 V70 A28 11 0 0 0 78 70 V20" {...outline} />
      <ellipse cx="50" cy="20" rx="28" ry="11" {...outline} fill="#e6efff" />
    </>
  ),
}
