import type { ReactNode } from 'react'
import { BLUE, INK } from './sceneColors'

/** What short lessons are drawn with. Whatever changes between two scenes glides there (math.css). */
export type Spot = { x?: number; y?: number; on?: boolean; size?: number; turn?: number; delay?: number }

/** Anything that can move, turn, grow or hide. Its children are drawn around (0, 0). */
export function M({ x = 0, y = 0, on = true, size = 1, turn = 0, delay = 0, children }: Spot & { children: ReactNode }) {
  return (
    <g
      className="scene-move"
      style={{ transform: `translate(${x}px, ${y}px) rotate(${turn}deg) scale(${on ? size : 0})`, opacity: on ? 1 : 0, transitionDelay: delay + 's' }}
    >
      <g className="scene-pop" style={{ animationDelay: delay + 's' }}>
        {children}
      </g>
    </g>
  )
}
export function T({ children, size = 20, fill = INK, ...spot }: Omit<Spot, 'size'> & { size?: number; fill?: string; children: ReactNode }) {
  return (
    <M {...spot}>
      <text textAnchor="middle" dominantBaseline="central" fontSize={size} fontWeight="800" fill={fill}>
        {children}
      </text>
    </M>
  )
}
export function Box({ w, h, fill = BLUE, label, dark, stroke, ...spot }: Spot & { w: number; h: number; fill?: string; label?: ReactNode; dark?: boolean; stroke?: string }) {
  return (
    <M {...spot}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(5, h / 6)} fill={fill} stroke={stroke ?? '#fff'} strokeWidth={stroke ? 2.5 : 1.5} strokeDasharray={stroke ? '5 4' : undefined} />
      {label !== undefined && (
        <text textAnchor="middle" dominantBaseline="central" fontSize={Math.min(20, h * 0.7)} fontWeight="800" fill={dark ? INK : '#fff'}>
          {label}
        </text>
      )}
    </M>
  )
}
/** A line that draws itself. */
export function L({ d, on = true, stroke = INK, width = 3, delay = 0 }: { d: string; on?: boolean; stroke?: string; width?: number; delay?: number }) {
  return (
    <path
      className="scene-trace"
      d={d}
      pathLength={1}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ strokeDashoffset: on ? 0 : 1, opacity: on ? 1 : 0, transitionDelay: delay + 's' }}
    />
  )
}
export const Emoji = ({ children, size = 34, ...spot }: Omit<Spot, 'size'> & { size?: number; children: string }) => (
  <M {...spot}>
    <text textAnchor="middle" dominantBaseline="central" fontSize={size}>
      {children}
    </text>
  </M>
)
