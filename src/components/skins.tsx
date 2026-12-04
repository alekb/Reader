/**
 * Skins: full costumes that go over a buddy. Each of the nine skins is drawn
 * once and fitted to every buddy through its measurements (SKIN_GEO), so all
 * five buddies can wear all of them in any colour.
 *
 * A skin is a set of layers that Character.tsx slots in at fixed depths:
 *   back   behind the buddy (capes, jetpacks, a sword on the back)
 *   torso  on the body, clipped to its shape
 *   head   on the head, clipped to its shape, under the face
 *   mask   just under the eyes
 *   over   on top of the face (helmets, hats, beards, the glass dome)
 *   front  in front of everything (things in the hands, gloves)
 * plus a few switches for the buddy's own drawing (limb colour, hidden horns…).
 */
import type { ReactNode } from 'react'
import type { CharacterBase } from '../content/characters'

const INK = '#1e1b4b'
const CX = 100

interface SkinGeo {
  /** Bolt is built from boxes; the others from ovals. */
  box: boolean
  /** Head: left, right, top, and where a hood ends. */
  hx0: number
  hx1: number
  top: number
  hoodB: number
  /** Head oval (cy, rx, ry) for finding its edge; unused for Bolt. */
  oval: [number, number, number]
  ex1: number
  ex2: number
  ey: number
  er: number
  mouthY: number
  /** Where a beard starts (just under the mouth or snout). */
  beardY: number
  /** Torso: left, right, the neck line and the bottom. */
  tx0: number
  tx1: number
  ty0: number
  ty1: number
  /** Clothes are painted from this y down (Fuzz is one ball: only his lower half is dressed). */
  fillFrom: number
  hl: [number, number]
  hr: [number, number]
  /** Shoulders: left x, right x, y. */
  sh: [number, number, number]
  /** Feet: left x, right x, y. */
  feet: [number, number, number]
  /** Top of a headband. */
  bandY: number
  /** How far a hat drops onto a round head. */
  hatDy: number
  /** Glass dome: cx, cy, rx, ry. */
  dome: [number, number, number, number]
  arms: boolean
  /** Room for a visor band around the eyes. */
  visor: boolean
  /** The buddy's own ears stick out at the sides. */
  ears: boolean
}

const SKIN_GEO: Record<CharacterBase, SkinGeo> = {
  robot: { box: true, hx0: 45, hx1: 155, top: 38, hoodB: 122, oval: [79, 55, 41], ex1: 80, ex2: 120, ey: 74, er: 12, mouthY: 94, beardY: 110, tx0: 55, tx1: 145, ty0: 120, ty1: 180, fillFrom: 0, hl: [30, 135], hr: [170, 135], sh: [56, 144, 127], feet: [79, 121, 185], bandY: 42, hatDy: 0, dome: [100, 75, 69, 57], arms: true, visor: true, ears: false },
  dragon: { box: false, hx0: 50, hx1: 150, top: 36, hoodB: 126, oval: [80, 50, 44], ex1: 80, ex2: 120, ey: 74, er: 12, mouthY: 108, beardY: 120, tx0: 54, tx1: 146, ty0: 122, ty1: 184, fillFrom: 0, hl: [48, 150], hr: [152, 150], sh: [60, 140, 124], feet: [78, 122, 184], bandY: 45, hatDy: 5, dome: [100, 78, 64, 58], arms: false, visor: true, ears: false },
  monkey: { box: false, hx0: 50, hx1: 150, top: 36, hoodB: 126, oval: [80, 50, 44], ex1: 82, ex2: 118, ey: 78, er: 11, mouthY: 102, beardY: 122, tx0: 58, tx1: 142, ty0: 124, ty1: 186, fillFrom: 0, hl: [56, 164], hr: [144, 164], sh: [62, 138, 128], feet: [76, 124, 186], bandY: 46, hatDy: 5, dome: [100, 78, 78, 58], arms: true, visor: false, ears: true },
  croc: { box: false, hx0: 50, hx1: 150, top: 38, hoodB: 116, oval: [76, 50, 38], ex1: 78, ex2: 122, ey: 62, er: 11, mouthY: 108, beardY: 128, tx0: 54, tx1: 146, ty0: 126, ty1: 184, fillFrom: 0, hl: [58, 158], hr: [142, 158], sh: [60, 140, 130], feet: [78, 122, 184], bandY: 38, hatDy: -8, dome: [100, 80, 66, 60], arms: true, visor: false, ears: false },
  monster: { box: false, hx0: 36, hx1: 164, top: 42, hoodB: 112, oval: [110, 64, 68], ex1: 82, ex2: 122, ey: 88, er: 16, mouthY: 118, beardY: 136, tx0: 40, tx1: 160, ty0: 134, ty1: 178, fillFrom: 134, hl: [28, 150], hr: [172, 150], sh: [44, 156, 124], feet: [74, 126, 182], bandY: 56, hatDy: 6, dome: [100, 92, 80, 64], arms: true, visor: true, ears: false },
}

/** The outline of each buddy's head and body, for clipping clothes to them. */
function HeadShape({ base, ...p }: { base: CharacterBase } & React.SVGProps<SVGElement>) {
  const q = p as object
  if (base === 'robot') return <rect x={45} y={38} width={110} height={82} rx={24} {...q} />
  if (base === 'monster') return <ellipse cx={100} cy={110} rx={64} ry={68} {...q} />
  if (base === 'croc') return <ellipse cx={100} cy={76} rx={50} ry={38} {...q} />
  return <ellipse cx={100} cy={80} rx={50} ry={44} {...q} />
}
function TorsoShape({ base, ...p }: { base: CharacterBase } & React.SVGProps<SVGElement>) {
  const q = p as object
  if (base === 'robot') return <rect x={55} y={120} width={90} height={60} rx={16} {...q} />
  if (base === 'monster') return <ellipse cx={100} cy={110} rx={64} ry={68} {...q} />
  if (base === 'monkey') return <ellipse cx={100} cy={146} rx={42} ry={40} {...q} />
  return <ellipse cx={100} cy={140} rx={46} ry={44} {...q} />
}

export interface SkinIds {
  head: string
  torso: string
}

/** Clip paths for the buddy's head and body. Goes in the <svg> once. */
export function SkinDefs({ base, ids }: { base: CharacterBase; ids: SkinIds }) {
  return (
    <defs>
      <clipPath id={ids.head}>
        <HeadShape base={base} />
        {/* Chomp's eyes sit on bumps above the head; hoods cover them too. */}
        {base === 'croc' && <circle cx={78} cy={60} r={16} />}
        {base === 'croc' && <circle cx={122} cy={60} r={16} />}
      </clipPath>
      <clipPath id={ids.torso}>
        <TorsoShape base={base} />
      </clipPath>
    </defs>
  )
}

export interface SkinArt {
  back?: ReactNode
  torso?: ReactNode
  head?: ReactNode
  mask?: ReactNode
  over?: ReactNode
  front?: ReactNode
  /** Colour of the arms and of the feet (undefined = the buddy's own). */
  limb?: string
  foot?: string
  /** Mouth line colour, when the costume covers Bolt's face in something dark. */
  mouthInk?: string
  /** Hide horns, hair tufts and head ridges under a helmet or hat. */
  hideTop?: boolean
  /** Hide the thing the buddy holds as it grows (Bongo's banana). */
  hideItem?: boolean
  /** Hide Fuzz's own two teeth, when the costume brings its own. */
  hideTeeth?: boolean
  /** Bolt's right leg becomes a wooden peg. */
  pegLeg?: boolean
}

const STEEL = '#cbd5e1'
const SHADE = '#94a3b8'
const GOLD = '#fbbf24'
const BLACK = '#1f2937'
const WHITE = '#f8fafc'
const WOOD = '#b45309'
const RED = '#dc2626'

/** Small lightning bolt, the buddy emblem. Drawn around (0,0), about 20 wide and 32 tall at scale 1. */
function Bolt({ x, y, s = 1, fill, sw = 2 }: { x: number; y: number; s?: number; fill: string; sw?: number }) {
  return <path transform={`translate(${x} ${y}) scale(${s})`} d="M4 -16 l-13 17 h9 l-5 15 l16 -20 h-9 z" fill={fill} stroke={INK} strokeWidth={sw / s} strokeLinejoin="round" />
}

/** Everything a skin draws for one buddy, or null for an unknown skin. */
export function skinArt(kind: string, base: CharacterBase, body: string, accent: string, ids: SkinIds): SkinArt | null {
  const g = SKIN_GEO[base]
  const headClip = `url(#${ids.head})`
  const torsoClip = `url(#${ids.torso})`
  /** Half the head's width at height y. */
  const halfHead = (y: number) => {
    if (g.box) return 55
    const [cy, rx, ry] = g.oval
    const t = Math.max(-1, Math.min(1, (y - cy) / ry))
    return rx * Math.sqrt(1 - t * t)
  }
  const sx = (g.hx1 - g.hx0) / 110
  /** Head-sized things drawn for Bolt: moved to the buddy's head and stretched to its width. */
  const onHead = (dy: number) => `translate(${CX} ${dy}) scale(${sx} 1) translate(${-CX} 0)`
  /** Torso clothes are drawn for Bolt's 60-tall body and squeezed onto shorter ones. */
  const ts = (g.ty1 - g.ty0) / 60
  const onTorso = `translate(0 ${g.ty0}) scale(1 ${ts}) translate(0 -120)`
  const tw = (g.tx1 - g.tx0) / 90
  /** Things in the hands are drawn for Bolt's hands; other buddies hold them tilted away from the body. */
  const inLeft = `translate(${g.hl[0] - 30} ${g.hl[1] - 135})`
  const inRight = `translate(${g.hr[0] - 170} ${g.hr[1] - 135})${g.box ? '' : ' rotate(16 170 135)'}`
  const outlineHead = base === 'monster' ? null : <HeadShape base={base} fill="none" stroke={INK} strokeWidth={4} />
  const outlineTorso = base === 'monster' ? null : <TorsoShape base={base} fill="none" stroke={INK} strokeWidth={4} />
  const Head = ({ children }: { children: ReactNode }) => (
    <g>
      <g clipPath={headClip}>{children}</g>
      {outlineHead}
      {base === 'croc' && <path d="M62.5 56 A16 16 0 0 1 93.5 56 M106.5 56 A16 16 0 0 1 137.5 56" fill="none" stroke={INK} strokeWidth={4} />}
    </g>
  )
  /** Clothes on the body. Without a fill the buddy's own colour shows (Bolt's chest panel is painted over). */
  const Torso = ({ fill, children }: { fill?: string; children?: ReactNode }) => (
    <g>
      <g clipPath={torsoClip}>
        {(fill || g.box) && <rect x={-10} y={g.fillFrom} width={220} height={220} fill={fill ?? body} stroke={INK} strokeWidth={g.fillFrom ? 3 : 0} />}
        <g transform={onTorso}>{children}</g>
      </g>
      {outlineTorso}
    </g>
  )
  const hood = (fill: string) => <rect x={-10} y={-10} width={220} height={g.hoodB + 10} fill={fill} stroke={INK} strokeWidth={3} />
  const visor = (fill: string) =>
    g.visor ? <rect x={g.ex1 - g.er - 12} y={g.ey - g.er - 4} width={g.ex2 - g.ex1 + 2 * g.er + 24} height={2 * g.er + 8} rx={g.er + 4} fill={fill} stroke={INK} strokeWidth={3} /> : null
  const fist = (fill: string, r = 8) => <circle cx={g.hr[0]} cy={g.hr[1] + (g.box ? 6 : 0)} r={r} fill={fill} stroke={INK} strokeWidth={3} />
  const gloves = (fill: string) =>
    g.arms ? (
      <g>
        {[g.hl, g.hr].map(([x, y], i) => (
          <rect key={i} x={x - 9 + (g.box ? (i ? 5 : -5) : 0)} y={y - 10} width={18} height={20} rx={8} fill={fill} stroke={INK} strokeWidth={3} />
        ))}
      </g>
    ) : null

  switch (kind) {
    // ------------------------------------------------------------ ninja
    case 'ninja': {
      const dark = '#1e293b'
      const mid = '#334155'
      const edge = CX + halfHead(g.bandY + 6)
      return {
        limb: dark,
        foot: dark,
        mouthInk: '#38bdf8',
        back: (
          <g>
            {/* sword on the back */}
            <g transform={`translate(${g.hx1 - 155} ${g.top - 38})`}>
              <line x1={118} y1={150} x2={160} y2={68} stroke={STEEL} strokeWidth={7} strokeLinecap="round" />
              <line x1={150} y1={64} x2={170} y2={74} stroke={GOLD} strokeWidth={6} strokeLinecap="round" />
              <line x1={162} y1={64} x2={176} y2={36} stroke={INK} strokeWidth={11} strokeLinecap="round" />
              <line x1={162} y1={64} x2={176} y2={36} stroke={body} strokeWidth={6} strokeLinecap="round" />
            </g>
            {/* headband ties */}
            <g transform={`translate(${edge - 152} ${g.bandY - 42})`}>
              <path d="M150 48 q30 -14 46 2 q-16 -2 -26 8 z" fill={body} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
              <path d="M150 54 q28 4 36 28 q-12 -12 -28 -12 z" fill={body} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            </g>
          </g>
        ),
        head: (
          <Head>
            {hood(dark)}
            {visor(accent)}
            {g.box && <path d="M60 104 q40 12 80 0" fill="none" stroke={mid} strokeWidth={3} strokeLinecap="round" />}
            <rect x={-10} y={g.bandY} width={220} height={13} fill={body} stroke={INK} strokeWidth={3} />
            <rect x={CX - 15} y={g.bandY - 2} width={30} height={17} rx={4} fill={STEEL} stroke={INK} strokeWidth={3} />
            <Bolt x={CX} y={g.bandY + 6.5} s={0.45} fill={GOLD} sw={1.5} />
          </Head>
        ),
        torso: (
          <Torso fill={dark}>
            <path d="M82 122 L100 146 L118 122 z" fill={accent} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <path d="M74 122 L100 152 L126 122" fill="none" stroke={mid} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
            <path d="M96 164 l-8 15 l10 -3 z M104 164 l8 15 l-10 -3 z" fill={body} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
            <rect x={-10} y={152} width={220} height={12} fill={body} stroke={INK} strokeWidth={3} />
            <rect x={91} y={149} width={18} height={18} rx={5} fill={body} stroke={INK} strokeWidth={3} />
            <path transform={`translate(${g.tx0 + 15 * tw} 139)`} d="M0 -9 l3 6 l6 3 l-6 3 l-3 6 l-3 -6 l-6 -3 l6 -3 z" fill={STEEL} stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          </Torso>
        ),
        front: g.box ? <path d="M38 129 v12 M43 129 v12 M157 129 v12 M162 129 v12" stroke={body} strokeWidth={3} /> : null,
      }
    }

    // ------------------------------------------------------------ knight
    case 'knight': {
      const faceY = g.ey - g.er - 7
      const faceH = Math.min(g.mouthY + 10, g.hoodB - 6) - faceY
      return {
        limb: STEEL,
        foot: SHADE,
        hideTop: true,
        hideItem: true,
        back: (
          <g transform={`translate(0 ${g.top - 38})`}>
            <path d="M96 42 C88 6 132 -6 156 20 C136 16 124 26 120 42 z" fill={body} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
            <path d="M106 36 C104 20 122 12 138 16" fill="none" stroke={accent} strokeWidth={3} strokeLinecap="round" />
          </g>
        ),
        head: (
          <Head>
            {hood(STEEL)}
            {g.box && <path d="M58 46 q42 -10 84 0" fill="none" stroke={SHADE} strokeWidth={4} strokeLinecap="round" />}
            {g.visor && <rect x={g.ex1 - g.er - 10} y={faceY} width={g.ex2 - g.ex1 + 2 * g.er + 20} height={faceH} rx={15} fill={g.box ? accent : body} stroke={INK} strokeWidth={3} />}
            <rect x={CX - 4} y={g.bandY - 6} width={8} height={g.ey + 4 - (g.bandY - 6)} rx={3} fill={SHADE} stroke={INK} strokeWidth={2.5} />
            {g.box && (
              <g>
                <circle cx={56} cy={100} r={2.5} fill={SHADE} />
                <circle cx={144} cy={100} r={2.5} fill={SHADE} />
                <path d="M84 112 v5 M92 112 v5 M100 112 v5 M108 112 v5 M116 112 v5" stroke={SHADE} strokeWidth={3} strokeLinecap="round" />
              </g>
            )}
          </Head>
        ),
        torso: (
          <Torso fill={STEEL}>
            <path d="M78 122 h44 v42 l-22 10 l-22 -10 z" fill={body} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <Bolt x={100} y={144} fill={GOLD} />
          </Torso>
        ),
        over: g.box ? (
          <g>
            <rect x={37} y={66} width={13} height={22} rx={5} fill={GOLD} stroke={INK} strokeWidth={2.5} />
            <rect x={150} y={66} width={13} height={22} rx={5} fill={GOLD} stroke={INK} strokeWidth={2.5} />
          </g>
        ) : null,
        front: (
          <g>
            {/* sword */}
            <g transform={inRight}>
              <path d="M165 132 V66 l5 -12 l5 12 V132 z" fill="#f1f5f9" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
              <line x1={170} y1={72} x2={170} y2={128} stroke={SHADE} strokeWidth={2} />
              <rect x={156} y={131} width={28} height={7} rx={3} fill={GOLD} stroke={INK} strokeWidth={2.5} />
              <rect x={166} y={138} width={8} height={12} fill="#7f1d1d" stroke={INK} strokeWidth={2.5} />
              <circle cx={170} cy={153} r={5} fill={GOLD} stroke={INK} strokeWidth={2.5} />
              <circle cx={170} cy={141} r={8} fill={SHADE} stroke={INK} strokeWidth={3} />
            </g>
            {/* shoulder plates */}
            <ellipse cx={g.sh[0]} cy={g.sh[2]} rx={14} ry={11} fill={SHADE} stroke={INK} strokeWidth={3} />
            <ellipse cx={g.sh[1]} cy={g.sh[2]} rx={14} ry={11} fill={SHADE} stroke={INK} strokeWidth={3} />
            {/* shield */}
            <g transform={inLeft}>
              <path d="M10 116 h36 v24 q0 20 -18 28 q-18 -8 -18 -28 z" fill={body} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d="M28 121 v40 M15 134 h26" stroke={GOLD} strokeWidth={5} strokeLinecap="round" />
            </g>
          </g>
        ),
      }
    }

    // ------------------------------------------------------------ astronaut
    case 'astro': {
      const [dx, dy, drx, dry] = g.dome
      const bottom = dy + dry
      return {
        limb: WHITE,
        foot: WHITE,
        hideTop: true,
        back: (
          <g>
            {[g.tx0 - 17, g.tx1 - 7].map((x) => (
              <g key={x}>
                <path d={`M${x + 4} ${g.ty0 + 48} q8 26 16 0 z`} fill="#fb923c" className="aura-float" />
                <path d={`M${x + 8} ${g.ty0 + 48} q4 13 8 0 z`} fill="#fde047" className="aura-float" />
                <rect x={x} y={g.ty0 + 2} width={24} height={48} rx={9} fill={SHADE} stroke={INK} strokeWidth={3} />
              </g>
            ))}
          </g>
        ),
        torso: (
          <Torso fill={WHITE}>
            <path d="M-10 170 h220" stroke={body} strokeWidth={5} />
            <rect x={72} y={134} width={56} height={30} rx={7} fill={accent} stroke={INK} strokeWidth={3} />
            <circle cx={83} cy={143} r={4} fill="#22c55e" />
            <circle cx={94} cy={143} r={4} fill="#fbbf24" />
            <circle cx={105} cy={143} r={4} fill="#fb7185" />
            <path d="M78 156 h9 l4 -6 l5 10 l4 -4 h18" fill="none" stroke={body} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          </Torso>
        ),
        over: (
          <g>
            <line x1={dx} y1={dy - dry} x2={dx} y2={dy - dry - 9} stroke="#475569" strokeWidth={4} strokeLinecap="round" />
            <circle cx={dx} cy={dy - dry - 12} r={5} fill="#fde68a" stroke="#475569" strokeWidth={3} />
            <ellipse cx={dx} cy={dy} rx={drx} ry={dry} fill="rgba(186,230,253,0.3)" stroke={INK} strokeWidth={4} />
            <path d={`M${dx - drx * 0.74} ${dy - dry * 0.42} q${drx * 0.15} ${-dry * 0.38} ${drx * 0.48} ${-dry * 0.5}`} fill="none" stroke="white" strokeWidth={6} strokeLinecap="round" opacity={0.85} />
            <path d={`M${dx - drx * 0.82} ${dy - dry * 0.14} q1 -4 2 -7`} fill="none" stroke="white" strokeWidth={6} strokeLinecap="round" opacity={0.85} />
            <rect x={dx - 42} y={bottom - 20} width={84} height={16} rx={8} fill={WHITE} stroke={INK} strokeWidth={4} />
            <path d={`M${dx - 34} ${bottom - 12} h68`} stroke={body} strokeWidth={4} strokeLinecap="round" />
          </g>
        ),
        front: gloves(body),
      }
    }

    // ------------------------------------------------------------ pirate
    case 'pirate':
      return {
        foot: BLACK,
        hideTop: true,
        hideItem: true,
        pegLeg: true,
        torso: (
          <Torso>
            <path d="M84 122 h32 l-6 34 h-20 z" fill={WHITE} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <path d="M92 130 h16 M93 138 h14 M94 146 h12" stroke="#ef4444" strokeWidth={3} />
            <path d="M84 122 l-10 14 l14 18 M116 122 l10 14 l-14 18" fill="none" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <circle cx={g.tx0 + 13 * tw} cy={146} r={3.5} fill={GOLD} stroke={INK} strokeWidth={1.5} />
            <circle cx={g.tx1 - 13 * tw} cy={146} r={3.5} fill={GOLD} stroke={INK} strokeWidth={1.5} />
            <rect x={-10} y={157} width={220} height={11} fill="#78350f" stroke={INK} strokeWidth={3} />
            <rect x={92} y={154} width={16} height={17} rx={3} fill={GOLD} stroke={INK} strokeWidth={3} />
          </Torso>
        ),
        over: (
          <g>
            {g.box && <circle cx={42} cy={94} r={5} fill="none" stroke={GOLD} strokeWidth={3} />}
            <g clipPath={headClip}>
              <line x1={g.ex2 - 26} y1={g.ey - 27} x2={g.ex2 + 32} y2={g.ey + 22} stroke={BLACK} strokeWidth={4} />
            </g>
            <circle cx={g.ex2} cy={g.ey} r={g.er + 1.5} fill={BLACK} stroke={INK} strokeWidth={3} />
            <g transform={onHead(g.top - 38 + g.hatDy)}>
              <path d="M60 46 Q60 6 100 4 Q140 6 140 46 z" fill={BLACK} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d="M26 46 Q100 22 174 46 Q160 62 100 54 Q40 62 26 46 z" fill={BLACK} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d="M36 47 Q100 30 164 47" fill="none" stroke={GOLD} strokeWidth={3} strokeLinecap="round" />
              <path d="M90 14 l20 16 M110 14 l-20 16" stroke={WHITE} strokeWidth={4} strokeLinecap="round" />
              <circle cx={100} cy={20} r={8} fill={WHITE} stroke={INK} strokeWidth={2} />
              <circle cx={97} cy={19} r={2} fill={INK} />
              <circle cx={103} cy={19} r={2} fill={INK} />
            </g>
          </g>
        ),
        front: (
          <g>
            {/* cutlass */}
            <g transform={inRight}>
              <path d="M163 132 Q182 100 174 58 Q158 96 157 132 z" fill="#f1f5f9" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
              <path d="M152 126 q14 -6 24 6" fill="none" stroke={INK} strokeWidth={8} strokeLinecap="round" />
              <path d="M152 126 q14 -6 24 6" fill="none" stroke={GOLD} strokeWidth={4} strokeLinecap="round" />
              <circle cx={166} cy={137} r={8} fill={body} stroke={INK} strokeWidth={3} />
            </g>
            {/* hook */}
            <g transform={inLeft}>
              <path d="M30 135 h-8 q-11 0 -11 -11 q0 -9 9 -9" fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
              <path d="M30 135 h-8 q-11 0 -11 -11 q0 -9 9 -9" fill="none" stroke={STEEL} strokeWidth={4} strokeLinecap="round" />
              <rect x={27} y={125} width={11} height={20} rx={4} fill={GOLD} stroke={INK} strokeWidth={3} />
            </g>
          </g>
        ),
      }

    // ------------------------------------------------------------ superhero
    case 'hero': {
      const { tx0, tx1, ty0 } = g
      const es = (g.ex2 - g.ex1) / 40
      return {
        foot: RED,
        back: (
          <g>
            <path
              d={`M${tx0 + 7} ${ty0 + 4} Q${tx0 - 41} ${ty0 + 30} ${tx0 - 33} 198 Q${tx0 - 9} 180 ${tx0 + 15} 192 Q100 176 ${tx1 - 15} 192 Q${tx1 + 9} 180 ${tx1 + 33} 198 Q${tx1 + 41} ${ty0 + 30} ${tx1 - 7} ${ty0 + 4} z`}
              fill={RED}
              stroke={INK}
              strokeWidth={4}
              strokeLinejoin="round"
            />
            {g.box && <path d="M106 2 l-16 22 h11 l-6 16 l18 -24 h-11 z" fill={GOLD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />}
            {!g.ears && (
              <g>
                <path transform={`translate(${CX - halfHead(g.ey + 10) - 54} ${g.ey - 74})`} d="M56 84 L20 58 l6 20 l-10 2 z" fill={GOLD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
                <path transform={`translate(${CX + halfHead(g.ey + 10) - 146} ${g.ey - 74})`} d="M144 84 L180 58 l-6 20 l10 2 z" fill={GOLD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
              </g>
            )}
          </g>
        ),
        torso: (
          <Torso>
            <path d="M100 126 l22 10 q0 22 -22 30 q-22 -8 -22 -30 z" fill={GOLD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <Bolt x={100} y={145} s={0.85} fill={RED} />
            <rect x={-10} y={167} width={220} height={9} fill={GOLD} stroke={INK} strokeWidth={3} />
          </Torso>
        ),
        mask: (
          <g clipPath={headClip}>
            <path
              transform={`translate(${CX} ${g.ey}) scale(${es} ${g.er / 11.5}) translate(${-CX} -75)`}
              d="M52 64 Q100 52 148 64 Q152 82 140 90 Q118 92 100 80 Q82 92 60 90 Q48 82 52 64 z"
              fill={RED}
              stroke={INK}
              strokeWidth={3}
              strokeLinejoin="round"
            />
          </g>
        ),
        front: gloves(RED),
      }
    }

    // ------------------------------------------------------------ dinosaur costume
    case 'dino': {
      const teeth = (x0: number, x1: number, y: number) => {
        const n = Math.max(3, Math.round((x1 - x0) / 12))
        const w = (x1 - x0) / n
        return Array.from({ length: n }, (_, i) => `M${x0 + i * w} ${y} l${w / 2} 9 l${w / 2} -9 z`).join(' ')
      }
      const claws = (x: number, y: number, dir: number) => `M${x} ${y - 6} l${7 * dir} 2 l${-6 * dir} 3 l${7 * dir} 2 l${-7 * dir} 2 l${6 * dir} 3 z`
      const spikeY = g.box ? 0 : g.top - 30 + (base === 'croc' ? -4 : 0)
      return {
        hideTop: true,
        back: (
          <g>
            {(g.box || base === 'monster') && (
              <g transform={`translate(${g.tx1 - 145} ${g.ty0 - 120})`}>
                <path d="M136 146 Q168 150 190 122 Q196 164 162 178 Q146 182 136 176 z" fill={body} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
                <path d="M168 142 l12 -2 l-5 11 z M180 128 l11 -6 l-2 12 z" fill={GOLD} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
              </g>
            )}
            <path transform={`translate(0 ${spikeY})`} d="M72 34 l8 -18 l10 16 z M92 30 l8 -22 l8 22 z M110 32 l10 -16 l8 18 z" fill={GOLD} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          </g>
        ),
        head: g.box ? (
          <g>
            {/* the hood is the dinosaur's head; Bolt's face peeks out of its mouth */}
            <rect x={37} y={28} width={126} height={98} rx={36} fill={body} stroke={INK} strokeWidth={4} />
            <circle cx={70} cy={44} r={8} fill="white" stroke={INK} strokeWidth={2.5} />
            <circle cx={71} cy={45} r={3.5} fill={INK} />
            <circle cx={130} cy={44} r={8} fill="white" stroke={INK} strokeWidth={2.5} />
            <circle cx={129} cy={45} r={3.5} fill={INK} />
            <circle cx={93} cy={48} r={2.5} fill={INK} />
            <circle cx={107} cy={48} r={2.5} fill={INK} />
            <rect x={56} y={56} width={88} height={58} rx={20} fill="#e2e8f0" stroke={INK} strokeWidth={3} />
            <path d={teeth(64, 136, 56)} fill="white" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
          </g>
        ) : (
          <Head>
            <circle cx={CX - 17} cy={g.top + 13} r={6.5} fill="white" stroke={INK} strokeWidth={2.5} />
            <circle cx={CX - 16} cy={g.top + 14} r={3} fill={INK} />
            <circle cx={CX + 17} cy={g.top + 13} r={6.5} fill="white" stroke={INK} strokeWidth={2.5} />
            <circle cx={CX + 16} cy={g.top + 14} r={3} fill={INK} />
            {g.visor && (
              <g>
                <rect x={g.ex1 - g.er - 12} y={g.ey - g.er - 6} width={g.ex2 - g.ex1 + 2 * g.er + 24} height={2 * g.er + 12} rx={g.er + 6} fill={accent} stroke={INK} strokeWidth={3} />
                <path d={teeth(g.ex1 - g.er - 2, g.ex2 + g.er + 2, g.ey - g.er - 6)} fill="white" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
              </g>
            )}
          </Head>
        ),
        torso: (
          <Torso>
            <ellipse cx={100} cy={153} rx={27} ry={23} fill={accent} stroke={INK} strokeWidth={3} />
            <path d="M80 144 h40 M77 153 h46 M80 162 h40" stroke={body} strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
          </Torso>
        ),
        front: (
          <g fill="white" stroke={INK} strokeWidth={1.5} strokeLinejoin="round">
            {g.arms && <path d={`${claws(g.hl[0] + (g.box ? 0 : -6), g.hl[1], -1)} ${claws(g.hr[0] + (g.box ? 0 : 6), g.hr[1], 1)}`} />}
            <path d={[g.feet[0], g.feet[1]].map((x) => [-10, -3, 4].map((o) => `M${x + o} ${g.feet[2] + 5} l3 6 l3 -6 z`).join(' ')).join(' ')} />
          </g>
        ),
      }
    }

    // ------------------------------------------------------------ viking
    case 'viking': {
      const beard = '#ea580c'
      const horn = '#fef3c7'
      return {
        foot: '#92400e',
        hideTop: true,
        hideItem: true,
        torso: (
          <Torso>
            <rect x={-10} y={158} width={220} height={11} fill="#78350f" stroke={INK} strokeWidth={3} />
            <circle cx={100} cy={163} r={8} fill={GOLD} stroke={INK} strokeWidth={3} />
          </Torso>
        ),
        over: (
          <g>
            {/* beard */}
            <g transform={onHead(g.beardY - 104)}>
              <path d="M52 92 Q54 104 62 100 Q80 110 100 104 Q120 110 138 100 Q146 104 148 92 Q152 132 122 140 L118 154 L110 142 Q100 146 90 142 L82 154 L78 140 Q48 132 52 92 z" fill={beard} stroke={INK} strokeWidth={3.5} strokeLinejoin="round" />
              <path d="M79 143 h7 M114 143 h7" stroke={GOLD} strokeWidth={4} strokeLinecap="round" />
              <path d="M70 114 q6 8 4 16 M130 114 q-6 8 -4 16 M100 114 v14" fill="none" stroke="#c2410c" strokeWidth={2.5} strokeLinecap="round" />
            </g>
            {/* helmet with horns */}
            <g transform={onHead(g.ey - g.er - 72)}>
              <path d="M52 54 Q20 50 18 14 Q34 34 62 38 z M148 54 Q180 50 182 14 Q166 34 138 38 z" fill={horn} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <path d="M43 68 V60 Q45 30 100 30 Q155 30 157 60 V68 z" fill={STEEL} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
              <rect x={95} y={32} width={10} height={56} rx={4} fill={STEEL} stroke={INK} strokeWidth={3} />
              <rect x={41} y={60} width={118} height={11} rx={4} fill={GOLD} stroke={INK} strokeWidth={3} />
              {[60, 78, 122, 140].map((x) => (
                <circle key={x} cx={x} cy={65.5} r={2.2} fill={INK} />
              ))}
            </g>
          </g>
        ),
        front: (
          <g>
            {/* axe */}
            <g transform={inRight}>
              <line x1={170} y1={180} x2={170} y2={80} stroke={INK} strokeWidth={10} strokeLinecap="round" />
              <line x1={170} y1={180} x2={170} y2={80} stroke={WOOD} strokeWidth={5} strokeLinecap="round" />
              <path d="M172 84 Q196 78 200 106 Q186 100 172 110 z" fill={STEEL} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
              <circle cx={170} cy={136} r={8} fill={body} stroke={INK} strokeWidth={3} />
            </g>
            {/* round shield */}
            <g transform={inLeft}>
              <circle cx={30} cy={142} r={25} fill={WOOD} stroke={INK} strokeWidth={4} />
              <path d="M30 118 v48 M9 132 h42 M9 152 h42" stroke="#78350f" strokeWidth={2.5} />
              <circle cx={30} cy={142} r={19} fill="none" stroke={body} strokeWidth={5} />
              <circle cx={30} cy={142} r={7} fill={STEEL} stroke={INK} strokeWidth={3} />
            </g>
          </g>
        ),
      }
    }

    // ------------------------------------------------------------ vampire
    case 'vampire': {
      const { tx0, tx1, ty0 } = g
      const night = '#18181b'
      const blood = '#b91c1c'
      // The cape hem is four bat-wing scallops between L and L + W.
      const L = tx0 - 35
      const W = tx1 + 35 - L
      // Collar tips stand out past the sides of the head.
      const tipY = g.ey - g.er - 6
      const tip = halfHead(g.ey) + 22
      const baseY = g.sh[2] + 14
      const collar = (d: number, inset: number) =>
        `M${CX + d * 14} ${baseY} L${CX + d * (tip - inset)} ${tipY + inset * 1.6} Q${CX + d * (tip - 4 - inset)} ${(tipY + baseY) / 2} ${CX + d * (halfHead(g.ey) + 16 - inset)} ${baseY + 8} z`
      const hairY = g.ey - g.er - 5
      return {
        foot: night,
        hideTop: true,
        hideTeeth: true,
        back: (
          <g>
            <path d={`M${tx0 + 7} ${ty0 + 4} Q${tx0 - 43} ${ty0 + 30} ${L} 199 ${[0, 1, 2, 3].map((i) => `Q${L + (W * (i + 0.5)) / 4} 178 ${L + (W * (i + 1)) / 4} 199`).join(' ')} Q${tx1 + 43} ${ty0 + 30} ${tx1 - 7} ${ty0 + 4} z`} fill={night} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
            {[-1, 1].map((d) => (
              <g key={d}>
                <path d={collar(d, 0)} fill={night} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
                <path d={collar(d, 6)} fill={blood} />
              </g>
            ))}
          </g>
        ),
        torso: (
          <Torso fill={night}>
            <path d="M82 118 L100 152 L118 118 z" fill={WHITE} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <path d="M82 118 l-8 16 l18 10 M118 118 l8 16 l-18 10" fill="none" stroke={SHADE} strokeWidth={2.5} strokeLinejoin="round" />
            <path d="M100 129 l-13 -7 v14 z M100 129 l13 -7 v14 z" fill={blood} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />
            <circle cx={100} cy={129} r={3.5} fill={blood} stroke={INK} strokeWidth={2.5} />
            <circle cx={100} cy={160} r={3} fill={GOLD} stroke={INK} strokeWidth={1.5} />
            <circle cx={100} cy={170} r={3} fill={GOLD} stroke={INK} strokeWidth={1.5} />
          </Torso>
        ),
        head: (
          <Head>
            {/* slicked-back hair with a widow's peak */}
            <path d={`M-10 -10 H210 V${hairY + 8} Q${CX + 30} ${hairY - 12} ${CX} ${hairY + 13} Q${CX - 30} ${hairY - 12} -10 ${hairY + 8} z`} fill={night} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            <path d={`M${CX - 24} ${g.top + 7} Q${CX - 6} ${g.top + 2} ${CX + 10} ${g.top + 6}`} fill="none" stroke="#52525b" strokeWidth={3} strokeLinecap="round" />
          </Head>
        ),
        over: (
          <g>
            {[-1, 1].map((d) => (
              <path key={d} d={`M${CX + d * 6} ${g.mouthY - 3} h${d * 11} l${-d * 4} 17 z`} fill={WHITE} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
            ))}
          </g>
        ),
        front: gloves(WHITE),
      }
    }

    // ------------------------------------------------------------ race driver
    case 'racer': {
      const rimY = g.ey - g.er
      const squares = []
      for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) squares.push(<rect key={`${r}-${c}`} x={172 + c * 6} y={72 + r * 6} width={6} height={6} fill={(r + c) % 2 ? WHITE : BLACK} />)
      return {
        foot: BLACK,
        hideTop: true,
        hideItem: true,
        head: (
          <Head>
            <rect x={CX - 14} y={-10} width={9} height={rimY + 4} fill={WHITE} />
            <rect x={CX + 5} y={-10} width={9} height={rimY + 4} fill={WHITE} />
            {g.box && <path d="M45 96 q26 2 36 -6 q-4 16 -36 20 z M155 96 q-26 2 -36 -6 q4 16 36 20 z" fill={GOLD} stroke={INK} strokeWidth={2.5} strokeLinejoin="round" />}
            {visor(accent)}
            <path d={`M${g.ex1 - g.er - 16} ${rimY} Q${CX} ${rimY - 18} ${g.ex2 + g.er + 16} ${rimY}`} fill="none" stroke={INK} strokeWidth={9} strokeLinecap="round" />
            <path d={`M${g.ex1 - g.er - 16} ${rimY} Q${CX} ${rimY - 18} ${g.ex2 + g.er + 16} ${rimY}`} fill="none" stroke={BLACK} strokeWidth={4} strokeLinecap="round" />
            <circle cx={g.ex1 - g.er - 18} cy={rimY + 4} r={6} fill={GOLD} stroke={INK} strokeWidth={3} />
            <circle cx={g.ex2 + g.er + 18} cy={rimY + 4} r={6} fill={GOLD} stroke={INK} strokeWidth={3} />
          </Head>
        ),
        torso: (
          <Torso>
            <rect x={g.tx0 + 12 * tw} y={0} width={7} height={220} fill={WHITE} />
            <rect x={g.tx1 - 19 * tw} y={0} width={7} height={220} fill={WHITE} />
            <line x1={100} y1={122} x2={100} y2={178} stroke={INK} strokeWidth={2.5} />
            <circle cx={100} cy={152} r={15} fill={WHITE} stroke={INK} strokeWidth={3} />
            <text x={100} y={160} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight={900} fontSize={22} fill={INK}>
              1
            </text>
            <path d="M84 124 l16 10 l16 -10" fill={BLACK} stroke={INK} strokeWidth={3} strokeLinejoin="round" />
          </Torso>
        ),
        front: (
          <g>
            <g transform={inRight}>
              <line x1={170} y1={140} x2={170} y2={70} stroke={INK} strokeWidth={7} strokeLinecap="round" />
              <line x1={170} y1={140} x2={170} y2={70} stroke={SHADE} strokeWidth={3} strokeLinecap="round" />
              {squares}
              <rect x={172} y={72} width={30} height={24} fill="none" stroke={INK} strokeWidth={3} />
            </g>
            {gloves(BLACK) ?? fist(BLACK)}
          </g>
        ),
      }
    }
  }
  return null
}
