import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { colorOf, kindOf, PAINT_BY_ID, SKIN_HIDES_HAT, type Look } from '../content/parts'
import type { CharacterBase } from '../content/characters'
import type { Mood } from './Character'

const sphere = new T.SphereGeometry(1, 20, 14)
const box = new RoundedBoxGeometry(2, 2, 2, 2, 0.62)
const cone = new T.ConeGeometry(1, 2, 24)
const hoop = new T.TorusGeometry(1, 0.14, 10, 40)
const smile = new T.TorusGeometry(1, 0.17, 10, 32, 2.35)
const shape = new T.Shape()
for (let i = 0; i < 10; i++) {
  const a = (Math.PI * i) / 5,
    r = i % 2 ? 0.54 : 1
  shape[i ? 'lineTo' : 'moveTo'](r * Math.sin(a), r * Math.cos(a))
}
const star = new T.ExtrudeGeometry(shape, { depth: 0.2, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 3 })
// Swept dragon wings with a scalloped trailing edge. Each wing pivots at its root.
const sail = new T.Shape()
sail.moveTo(0, 0)
sail.bezierCurveTo(8, 38, 31, 61, 57, 64)
sail.quadraticCurveTo(46, 45, 59, 28)
sail.quadraticCurveTo(38, 33, 40, 11)
sail.quadraticCurveTo(20, 21, 18, 0)
sail.lineTo(0, 0)
const membrane = new T.ExtrudeGeometry(sail, { depth: 3, bevelSize: 1.3, bevelThickness: 1.4, bevelSegments: 3 })
const coil = new T.TorusGeometry(1, 0.29, 12, 44, Math.PI * 1.68)
const gold = '#ffbc24',
  ink = '#151435',
  snow = '#fffaff',
  red = '#ff3059',
  aqua = '#55faff'
const suits: Record<string, string> = {
  ninja: ink,
  pirate: '#633144',
  dino: '#58c434',
  knight: '#8da3cd',
  hero: '#3853ef',
  racer: red,
  viking: '#8f4531',
  astro: snow,
  vampire: '#302052',
}
const rainbow = ['#ff3366', '#ffb421', '#65ee75', '#23dfff', '#8862ff']
function paint(id: string | null | undefined, fallback: string) {
  return id ? (PAINT_BY_ID[id]?.fill ?? fallback) : fallback
}

export function buddyModel(base: CharacterBase, look: Look, level: number, mood: Mood) {
  const { body, accent } = colorOf(look, base)
  const skin = kindOf(look.skin) ?? ''
  const hat = look.skin && SKIN_HIDES_HAT.has(look.skin) ? null : kindOf(look.hat)
  const face = kindOf(look.face),
    outfit = kindOf(look.outfit),
    aura = kindOf(look.aura)
  const suit = suits[skin] ?? body
  const root = new T.Group()
  const materials = new Map<string, T.MeshPhongMaterial>()
  function part(c: string, x: number, y: number, z: number, w: number, h = w, d = w, geo: T.BufferGeometry = sphere, tilt = 0) {
    let mat = materials.get(c)
    if (!mat) {
      const multi = c.startsWith('url')
      mat = new T.MeshPhongMaterial({
        color: multi ? 'white' : c,
        vertexColors: multi,
        shininess: skin === 'knight' || base === 'robot' ? 94 : base === 'monster' ? 9 : 42,
        specular: c === ink ? 0x242038 : 0x48434e,
      })
      materials.set(c, mat)
    }
    if (mat.vertexColors && !geo.hasAttribute('color')) {
      const p = geo.getAttribute('position'),
        colors: number[] = []
      for (let i = 0; i < p.count; i++) colors.push(...new T.Color(rainbow[Math.min(4, Math.floor((1 + p.getY(i)) * 2.5))] ?? red).toArray())
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    }
    const mesh = new T.Mesh(geo, mat)
    mesh.position.set(x, y, z)
    mesh.scale.set(w, h, d)
    mesh.rotation.z = tilt
    root.add(mesh)
    return mesh
  }
  const robot = base === 'robot',
    dragon = base === 'dragon',
    croc = base === 'croc',
    monkey = base === 'monkey'
  const fuzz = base === 'monster'
  const sails: T.Bone[] = []
  const helmet = ['knight', 'astro', 'dino', 'viking', 'racer'].includes(skin) || hat === 'astro'
  const covered = helmet || skin === 'pirate' || hat === 'pirate' || hat === 'cap'
  const eyeY = croc ? 31 : robot ? 23 : fuzz ? 22 : 25
  const snout = dragon || croc
  const horns: T.Mesh[] = [],
    boots: T.Mesh[] = []
  const eyes: T.Mesh[] = []
  const lids: T.Mesh[] = []
  const hands: T.Mesh[] = [],
    wings: T.Mesh[] = []
  const arms: T.Mesh[] = []
  const cloth = paint(look.outfitPaint, outfit === 'medal' ? gold : outfit === 'wings' ? '#85efff' : red)
  const cap = paint(
    look.hatPaint,
    ({ wizard: '#7342eb', crown: gold, halo: gold, astro: snow, pirate: ink, cap: '#3267ef' } as Record<string, string>)[hat ?? ''] ?? red,
  )
  // Feet, torso and jointed sleeves
  // Keep the same hat and suit anchors, but vary the build underneath.
  const torso = robot ? [30, 30, 26] : monkey ? [26, 37, 26] : fuzz ? [49, 38, 34] : croc ? [40, 32, 29] : [32, 38, 28]
  part(suit, 0, -43, 0, torso[0], torso[1], torso[2], robot ? box : sphere)
  if (robot && !skin) {
    part(ink, 0, -45, 26, 19, 13, 4, box)
    for (let j = -1; j <= 1; j++) part(j === 1 ? gold : aqua, j * 10, -45, 31, 3, 7, 1, box)
  } else {
    part(skin ? gold : accent, 0, -46, torso[2] - 3, monkey ? 14 : 19, 19, 6)
    if (skin || level >= 2) part(skin ? red : body, 0, -43, 36, 11, 11, 9, star)
  }
  if (robot) {
    part(body, 0, 20, 0, 56, 40, 40, box)
    part('#32346a', 0, 20, 35, 51, 34, 10, box)
    part(ink, 0, 20, 40, 48, 30, 9, box)
    if (!hat && !skin) {
      part(ink, 0, 71, 0, 3, 15, 3)
      part(gold, 0, 81, 0, 8)
    }
  } else if (fuzz) {
    part(body, 0, 14, 0, 62, covered ? 49 : 56, 46)
    if (!covered) for (let j = -1; j <= 1; j++) part(body, j * 14, 62 - Math.abs(j) * 4, 3, 10, 20, 11, sphere, -0.6)
  } else if (croc) {
    part(body, 0, 14, 0, 51, 34, 39, box)
    part('#471735', 0, -11, 45, 52, 13, 25, box)
    part(body, 0, 2, 45, 56, 13, 30, box)
  } else if (dragon) {
    part(body, 0, 20, 0, 46, 48, 43)
    part(accent, 0, 0, 40, 27, 17, 23)
    if (!skin && !hat) for (let i = 0; i < 3; i++) part(gold, 0, 66 - i * 3, -i * 12, 8, 16, 10, cone)
  } else {
    part(body, 0, 19, 0, 46, 44, 39)
    part(accent, 0, 1, 39, 32, 19, 12)
    part('#472335', 0, 9, 51, 7, 4, 4)
    if (!skin && !hat) for (let i = 0; i < 3; i++) part(body, i * 7 - 11, 60 - i * 2, 7, 8, 16, 9, sphere, 0.62)
  }
  if (skin === 'ninja' || skin === 'hero') part(skin === 'hero' ? red : ink, 0, 24, 40, 46, 18, 10, box)
  for (const s of [-1, 1]) {
    const footX = s * (fuzz ? 31 : croc ? 29 : 22)
    boots.push(part(skin ? suit : body, footX, -76, 8, monkey ? 14 : 19, robot ? 11 : 13, robot ? 16 : 23, robot ? box : sphere))
    if (level >= 4) part(gold, s * 42, -29, 5, 15, 10, 15)
    const reach = monkey ? 32 : fuzz ? 15 : robot ? 18 : 22
    const handX = s * (fuzz ? 56 : monkey ? 54 : robot ? 46 : 49)
    const handY = -18 - reach * 1.5
    arms.push(part(suit, s * (fuzz ? 48 : 41), -20 - reach * 0.75, 0, monkey ? 9 : 12, reach, 12, robot ? box : sphere, s * 0.45))
    hands.push(part(accent, handX, handY, 5, monkey ? 14 : 12, robot ? 11 : 13, 13, robot ? box : sphere))
    if (robot) {
      part(ink, s * 56, 19, 0, 10, 19, 16, box)
      part(body, s * 62, 19, 3, 8, 15, 13, box)
      part(aqua, s * 63, 19, 16, 3, 9, 2, box)
      part(ink, s * 22, -66, 3, 10, 11, 11, box)
    }
    if (monkey) {
      part(body, s * 56, 19, 0, 27, 29, 17)
      part(accent, s * 59, 20, 11, 19, 21, 9)
      part('#eb8565', s * 60, 19, 16, 12, 14, 6)
      part(accent, s * 16, 22, 32, 24, 28, 12)
    }
    if (face === 'headphones') {
      const offset = monkey ? 76 : robot ? 67 : 56
      part(ink, s * offset, 20, 2, 14, 20, 19)
      part(gold, s * offset, 20, 15, 9, 12, 8)
    }
    if (dragon) {
      horns.push(part('#ffde91', s * 37, 58, 2, 12, 29, 12, cone, -s * 0.51))
      part(body, s * 48, 28, 0, 12, 27, 10, sphere, -s * 0.95)
      part(accent, s * 50, 30, 7, 6, 16, 6, sphere, -s * 0.95)
      part(ink, s * 10, 6, 61, 2.7, 3.8, 3)
      part(snow, s * 17, -8, 59, 4, 7, 4, cone, Math.PI)
      if (outfit !== 'wings') {
        const wing = joint(s * 30, -44, -16)
        const web = part('#ff8732', s * 30, -44, -16, s, 1, 1, membrane)
        wing.attach(web)
        wing.attach(part(body, s * 50, -9, -12, 5, 36, 5, sphere, -s * 0.53))
        wing.attach(part(body, s * 74, 15, -12, 5, 18, 5, sphere, -s * 1.22))
        sails.push(wing)
      }
    }
    if (croc) {
      part(body, s * 23, covered ? 32 : 39, 17, 22, covered ? 22 : 27, 24)
      part(body, s * 28, 13, 62, 10, 7, 10)
      part(ink, s * 28, 15, 69, 5, 3, 4)
      for (const x of [14, 37]) part(snow, s * x, -14, 70, 5, 7, 4, cone, Math.PI)
    }
    if (outfit === 'wings') {
      for (let j = 0; j < 3; j++) wings.push(part(cloth, s * (64 - j * 3), -15 - j * 11, -18, 12, 34 - j * 4, 7, sphere, -s * (0.8 + j * 0.36)))
    }
    const masked = skin === 'hero' || skin === 'ninja'
    const z = masked ? 52 : robot ? 50 : fuzz ? 48 : croc ? 49 : 46
    const x = s * (croc ? 23 : monkey ? 17 : 20)
    const y = eyeY
    if (robot) {
      eyes.push(part(aqua, x, y, z, 6, 12, 3, box))
      for (let k = 0; k < 3; k++) part('#ff677d', s * (30 + k * 4), 8, 50, 1, 3, 1, box, 0.2)
    } else {
      const radius = fuzz ? (s < 0 ? 19 : 15) : monkey ? 12 : dragon ? 13 : 14
      eyes.push(part(snow, x, y, z - 5, radius, radius + (fuzz ? 0 : 3), 9))
      const pupil = part(ink, x - s * 2, y, z + 2, radius * 0.64, dragon ? 12 : radius * 0.69, 5)
      eyes.push(pupil, part(snow, x - s * 2 - 3, y + 4, z + 7, 3))
    }
    lids.push(part(robot ? aqua : ink, x, y, z, 10, 2, 6))
    if (face === 'glasses' || face === 'sunglasses' || (face === 'monocle' && s === 1)) part(ink, x, y, 61, 18, 18, 12, hoop)
    if (face === 'sunglasses') part('#2a2464', x, y, 61, 18, 17, 4)
    if (face === 'stars') part(gold, x, y, 61, 18, 18, 12, star)
    if (fuzz || monkey) part('#ff7997', s * (fuzz ? 37 : 28), fuzz ? 0 : 8, fuzz ? 39 : 42, 7, 4, 3)
    if (skin === 'vampire') part(snow, s * (croc ? 23 : 10), croc ? -16 : -5, croc ? 72 : snout ? 64 : 51, 4, 7, 4, cone, Math.PI)
    if (skin === 'viking') part(snow, s * 51, 62, 0, 12, 22, 11, cone, -s * 0.7)
    if (skin === 'racer') for (let i = 0; i < 3; i++) part(i % 2 ? snow : ink, s * (i * 7 + 4), -56, 32, 3.5, 4, 2, box)
    if (outfit === 'bowtie' || hat === 'bow') {
      if (hat === 'bow') part(cap, s * 14, 63, 25, 14, 13, 8, box, s * 0.4)
      if (outfit === 'bowtie') part(cloth, s * 13, -28, 42, 13, 10, 7, box, s * 0.4)
    }
    if (outfit === 'backpack') part(cloth, s * 32, -39, 18, 7, 26, 6, box)
    if (outfit === 'medal') part(cloth, s * 10, -32, 37, 4, 15, 4, box, s * -0.55)
  }
  if (outfit === 'backpack') {
    part(cloth, 0, -43, -32, 31, 30, 14, box)
    part(accent, 0, -51, -46, 22, 12, 5, box)
    part(gold, 0, -37, -49, 5, 5, 2, box)
  }
  if (face === 'glasses' || face === 'sunglasses') part(ink, 0, eyeY, 61, 7, 2, 2)
  const mouthZ = dragon ? 63 : robot ? 50 : monkey ? 51 : 46
  // Chomp's mouth opens at the jaw. The tongue follows it instead of drawing
  // a second smile through the teeth.
  const mouth = croc
    ? part('#fb6381', 0, -19, 69, 18, 4, 2)
    : part(
        robot ? aqua : ink,
        0,
        (fuzz ? -10 : 0) - (mood === 'sad' ? 7 : 0),
        mouthZ,
        fuzz ? 22 : monkey ? 15 : 11,
        fuzz ? 12 : mood === 'happy' ? 10 : 7,
        fuzz ? 5 : 12,
        mood === 'talking' || (fuzz && mood !== 'sad') ? sphere : smile,
        mood === 'sad' ? 0.4 : Math.PI + 0.4,
      )
  if (fuzz && mood !== 'sad') {
    part('#ff6589', 0, -16, 49, 11, 5, 2)
    for (const s of [-1, 1]) part(snow, s * 11, -4, 51, 4, 5, 3, box, s * 0.16)
  }
  if (skin === 'pirate' || hat === 'pirate') {
    part(skin === 'pirate' ? ink : cap, 0, 60, 2, 58, 17, 42, box)
    part(snow, 0, 62, 45, 11, 11, 8, star)
    if (skin === 'pirate') part(ink, -20, croc ? 32 : 24, 57, fuzz ? 20 : 16, fuzz ? 20 : 17, 6)
  }
  if (helmet) {
    part(hat === 'astro' ? cap : suit, 0, fuzz ? 50 : 44, 0, fuzz ? 68 : 60, 32, 48)
    part(hat === 'astro' ? cap : skin === 'viking' ? gold : suit, 0, 49, 9, fuzz ? 68 : 59, 7, 45)
    if (skin === 'knight') part(red, 0, 74, -5, 8, 14, 31)
    if (skin === 'dino') for (let i = -1; i <= 1; i++) part(gold, i * 25, 74 - Math.abs(i) * 6, 0, 9, 12, 9, cone, -i * 0.35)
    if (skin === 'astro' || hat === 'astro') part(hat === 'astro' ? cap : snow, 0, 17, 12, 58, 52, 42, hoop)
    if (skin === 'racer') part(snow, 0, 62, 23, 7, 15, 21)
  }
  if (skin === 'ninja' || hat === 'bandana') part(hat === 'bandana' ? cap : red, 0, 49, 4, 54, 10, 42, box)
  if (hat === 'cap' || hat === 'wizard' || hat === 'party') {
    part(cap, 0, 62, 0, 37, hat === 'cap' ? 16 : 26, 33, hat === 'cap' ? sphere : cone)
    part(cap, 0, 54, 23, 44, 5, 36)
    part(gold, 0, hat === 'cap' ? 78 : 87, 0, 5)
  }
  if (hat === 'flower') {
    for (let i = 0; i < 6; i++) part(cap, 30 + 12 * Math.cos(i * 1.047), 58 + 12 * Math.sin(i * 1.047), 31, 9)
    part(gold, 30, 58, 39, 8)
  }
  if (hat === 'halo') part(cap, 0, 78, 0, 39, 39, 26, hoop).rotation.x = 1.4
  if (hat === 'crown') {
    part(cap, 0, 61, 0, 37, 10, 32, box)
    for (let i = -1; i <= 1; i++) part(cap, i * 24, 73, 10, 13, 14, 13, cone, -i * 0.35)
    part(red, 0, 64, 34, 7)
  }
  if (outfit === 'cape' || skin === 'hero' || skin === 'vampire') part(outfit === 'cape' ? cloth : red, 0, -34, -31, 78, 50, 11, cone)
  if (outfit === 'scarf') {
    part(cloth, 0, -24, 7, 46, 11, 38)
    part(cloth, 28, -42, 35, 9, 24, 6, box, 0.35)
  }
  if (outfit === 'badge' || outfit === 'medal' || outfit === 'shield') {
    const x = outfit === 'shield' ? 42 : 0,
      r = x ? 25 : 14
    part(cloth, x, -46, 40, r, r, 6, outfit === 'shield' ? box : sphere)
    part(snow, x, -46, 47, r * 0.7, r * 0.7, 6, star)
  }
  if (aura === 'ring' || level >= 5) part(gold, 0, 0, -50, 88, 88, 9, hoop)
  if (aura || level >= 3)
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5
      const c = aura === 'rainbow' ? rainbow[i % 5] : aura === 'fire' ? red : aura === 'bubbles' ? aqua : gold
      part(
        c,
        86 * Math.cos(a),
        82 * Math.sin(a),
        -8,
        6,
        aura === 'lightning' ? 16 : 7,
        5,
        aura === 'bubbles' ? sphere : aura === 'fire' || aura === 'lightning' ? cone : star,
        0.4,
      )
    }
  // Rigid pieces are parented to bones so hands, props and sleeves move together.
  function joint(x: number, y: number, z: number, ...pieces: T.Object3D[]) {
    const bone = new T.Bone()
    root.add(bone)
    bone.position.set(x, y, z)
    for (const piece of pieces) bone.attach(piece)
    return bone
  }
  const stage = [5, 10, 20, 30].filter((n) => level >= n).length
  const shoulders = arms.map((a, i) => {
    const hand = hands[i]
    const cuff = stage >= 3 ? [part(aqua, hand.position.x, hand.position.y + 6, 6, 13, 5, 14)] : []
    return joint(i ? 34 : -34, -23, 0, a, hand, ...cuff)
  })
  const tail = joint(0, -55, -24)
  if (monkey) {
    tail.attach(part(body, 36, -61, -20, 41, 6, 6, sphere, 0.06))
    tail.attach(part(body, 74, -42, -20, 20, 18, 20, coil, -1.6))
    tail.attach(part(accent, 58, -51, -20, 7))
  } else if (dragon || croc || skin === 'dino') {
    for (let i = 0; i < 10; i++) {
      const x = i * (croc ? 8 : 6)
      const y = -55 + i * i * 0.36
      tail.attach(part(skin === 'dino' ? suit : body, x, y, -31 - i * 3, 12 - i * 0.72))
      if (i % 2 === 0) tail.attach(part(gold, x, y + 10, -31 - i * 3, 5, 8, 5, cone))
    }
  }
  const moving: T.Bone[] = []
  const effects: T.Mesh[] = []
  for (const s of [-1, 1]) {
    if (robot) {
      part(ink, s * 22, -84, 8, 16, 5, 19, box)
      part(aqua, s * 22, -88, 8, 12, 3, 14)
      part(ink, s * 38, -24, 0, 10)
    }
    if (fuzz) {
      for (let i = covered ? 3 : 0; i < 9; i++) {
        const a = i * 0.34
        const fluff = i % 2 === 0 ? 17 : 14
        part(body, s * 57 * Math.sin(a), 14 + 51 * Math.cos(a), 9, fluff, fluff, 22)
        if (i === 4 || i === 5) part(body, s * 62, 21 - (i - 4) * 22, 3, 9, 21, 10, sphere, -s * (i === 4 ? 0.92 : 1.85))
      }
    }
    if (croc) for (let j = 0; j < 4; j++) part(accent, s * (39 + j * 2), -27 - j * 6, 12, 5, 4, 4)
    if (monkey) moving.push(joint(s * 21, 43, 39, part(ink, s * 21, 43, 39, 10, 2, 3, sphere, -s * 0.14)))
    if (skin === 'knight' || skin === 'viking') {
      part(skin === 'knight' ? '#b5d3ff' : '#dbac77', s * 40, -27, 8, 18, 13, 19)
      part(gold, s * 41, -27, 26, 5)
      if (skin === 'viking') for (let i = 0; i < 6; i++) part(i % 2 ? gold : '#a94b17', s * (44 + (i % 2) * 4), 20 - i * 9, 35, 6, 7, 6)
    }
    if (skin === 'astro') {
      part(snow, s * 30, -39, -29, 13, 33, 16, box)
      part(aqua, s * 39, -42, -22, 6, 19, 7, box)
    }
    if (skin === 'racer') for (let i = 0; i < 5; i++) part(i % 2 ? ink : snow, s * 25, -28 - i * 8, 24, 4, 4, 4, box)
    if (skin === 'pirate') for (let i = 0; i < 3; i++) part(gold, s * 18, -32 - i * 11, 29, 3)
    if (skin === 'vampire') part('#680f4e', s * 47, -16, -12, 21, 49, 8, cone, -s * 0.5)
    if (stage >= 2) part(gold, s * (fuzz ? 31 : croc ? 29 : 23), -65, 10, 18, 5, 17)
    if (stage >= 4) for (let j = 0; j < 3; j++) part(gold, s * (69 - j * 6), -19 - j * 10, -20, 9, 29, 6, sphere, -s * 0.86)
  }
  if (skin === 'ninja') {
    part(ink, 0, 19, -5, 61, 51, 48)
    part('#30295a', 0, -40, 30, 36, 6, 6, box, 0.49)
    moving.push(joint(-32, -23, 0, part(red, -55, -26, -12, 31, 8, 5, box, 0.2)))
  }
  if (skin === 'pirate') {
    part('#14c698', -53, -11, 23, 10, 16, 11)
    part(red, -53, 1, 25, 11)
    part(gold, -47, -1, 36, 6, 4, 4)
    part(ink, -51, 4, 35, 2)
  }
  if (skin === 'dino') {
    part(suit, 0, 22, -7, 62, 54, 48)
    for (let i = -2; i <= 2; i++) part(snow, i * 13, 44, 49, 5, 7, 4, cone, Math.PI)
  }
  let visorBone: T.Bone | undefined
  if (skin === 'knight') {
    const visor = part('#8196bb', 0, 51, 44, 47, 9, 7, box)
    visorBone = joint(0, 47, 0, visor)
    for (let i = -2; i <= 2; i++) visorBone.attach(part(ink, i * 12, 51, 51, 2, 6, 2, box))
  }
  if (skin === 'astro' || skin === 'racer') {
    const glass = part('#93efff', 0, 21, 30, 54, 43, 43)
    glass.material = glass.material.clone()
    materials.set('visor', glass.material)
    Object.assign(glass.material, { transparent: true, opacity: 0.17, depthWrite: false, shininess: 110 })
  }
  if (skin === 'astro') for (let i = -1; i <= 1; i++) part([red, aqua, gold][i + 1], i * 10, -34, 38, 4)
  if (['pirate', 'ninja', 'viking', 'knight'].includes(skin)) {
    part(ink, 0, -58, 18, 34, 6, 15, box)
    part(gold, 0, -58, 34, 9, 7, 4, box)
  }
  if (skin === 'hero' || skin === 'vampire') {
    moving.push(joint(0, -19, -24, part(skin === 'hero' ? red : '#52154d', 0, -53, -34, 59, 37, 8, box)))
  }
  const colors: Record<string, string> = {
    ninja: '#a1a9d3',
    hero: aqua,
    dino: '#97eb39',
    astro: snow,
    racer: red,
    pirate: gold,
    vampire: ink,
    knight: '#bbf6ff',
    viking: '#87daff',
  }
  if (skin || dragon || robot)
    for (let i = 0; i < 4; i++)
      effects.push(part(colors[skin] ?? (dragon ? '#e4edff' : aqua), 0, 0, 0, 4, 4, 4, skin === 'ninja' || !skin ? sphere : star))
  const jaw = croc ? joint(0, -24, 19, part(accent, 0, -24, 44, 51, 7, 26, box), mouth) : null
  const bats =
    skin === 'vampire'
      ? effects.map((m) =>
          [-1, 1].map((s) => {
            const wing = part(ink, 0, 0, 0, 8, 3, 3, cone)
            wing.rotation.z = s * 1.18
            m.attach(wing)
            wing.position.x = s * 1.5
            return wing
          }),
        )
      : []
  const antenna = root.children.find((o) => robot && o.position.y === 81)
  const swing = skin === 'racer' ? 6 : skin === 'astro' ? 1.3 : skin === 'ninja' ? 4 : 2.5
  function pose(t: number) {
    const happy = mood === 'happy'
    const beat = Math.sin(t * swing)
    const jump = happy ? Math.sin(Math.min(1, t / 1.2) * Math.PI) : 0
    shoulders.forEach((b, i) => (b.rotation.z = (i ? 1 : -1) * (0.15 * beat + jump * 1.55)))
    horns.forEach((h) => (h.position.y = 58 + stage * 2))
    if (jaw) jaw.rotation.x = happy || mood === 'talking' ? Math.abs(beat) * 0.12 : 0
    bats.forEach((pair) => pair.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * (1.3 + 0.55 * Math.sin(t * 9)))))
    if (skin === 'astro') boots.forEach((boot, i) => (boot.position.z = 8 + beat * (i ? 13 : -13)))
    if (skin === 'pirate') root.rotation.z += jump * 0.26
    if (skin === 'viking') root.rotation.x += jump * 0.32
    if (skin === 'dino') root.position.y += Math.abs(beat) * (happy ? 8 : 3)
    if (skin === 'hero') root.rotation.z -= jump * 0.58
    if (skin === 'racer') root.position.x += jump * 12 * beat
    if (skin === 'vampire') root.position.y += jump * 10
    tail.rotation.y = (monkey ? 0.1 : 0.42) * beat
    if (monkey) tail.rotation.z = 0.13 * beat
    sails.forEach((wing, i) => {
      wing.rotation.y = (i ? 1 : -1) * (0.17 + 0.32 * Math.sin(t * 4))
      wing.rotation.z = (i ? 1 : -1) * 0.09 * beat
    })
    if (robot) root.position.y += 3 * Math.sin(3.6 * t)
    if (monkey) root.rotation.z += 0.047 * beat
    if (croc) root.scale.y *= 0.93 + 0.014 * beat
    moving.forEach((b, i) => (b.rotation.z = beat * (i ? -0.12 : 0.12)))
    if (visorBone) visorBone.rotation.x = 0.16 * beat - 0.42 * jump
    if (antenna) antenna.position.x = beat * 4
    wings.forEach((m, i) => {
      m.rotation.y = (i < 3 ? -1 : 1) * 0.48 * Math.sin(5 * t)
      m.scale.y = (34 - (i % 3) * 4) * (1 + stage * 0.08)
    })
    if (fuzz) {
      root.scale.y *= 1 + 0.045 * beat
      root.scale.x *= 1 - 0.035 * beat
    }
    if (monkey && happy) root.rotation.x += Math.PI * 2 * Math.min(t / 1.2, 1)
    if (skin === 'ninja' && happy) root.rotation.y += Math.PI * 2 * Math.min(t / 0.9, 1)
    if (skin === 'hero' || skin === 'astro') root.position.y += beat * 5
    if (skin === 'racer') root.rotation.z += 0.09 * beat
    effects.forEach((m, i) => {
      const a = t * swing + (i * Math.PI) / 2
      m.position.set(77 * Math.cos(a), 58 * Math.sin(a), 30 * Math.sin(a))
      if (!skin && dragon) m.position.set(14 + i * 6, 9 + ((t * 22 + i * 7) % 27), 66 + i * 4)
      if (!skin && robot) m.position.set(i % 2 ? 22 : -22, -91 - i, 8)
      m.visible = happy || !!skin
      m.rotation.z = a
    })
  }
  return { pose, root, eyes, lids, arms, mouth, dispose: () => materials.forEach((m) => m.dispose()) }
}
