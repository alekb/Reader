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
        shininess: 42,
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
  const snout = dragon || croc
  const eyes: T.Mesh[] = []
  const lids: T.Mesh[] = []
  const arms: T.Mesh[] = []
  const cloth = paint(look.outfitPaint, outfit === 'medal' ? gold : outfit === 'wings' ? '#85efff' : red)
  const cap = paint(
    look.hatPaint,
    ({ wizard: '#7342eb', crown: gold, halo: gold, astro: snow, pirate: ink, cap: '#3267ef' } as Record<string, string>)[hat ?? ''] ?? red,
  )
  // Feet, torso and jointed sleeves
  part(suit, 0, -41, 0, 35, 37, 30, robot ? box : sphere)
  part(skin ? gold : accent, 0, -46, 27, 18, 20, 5)
  if (robot || skin || level >= 2) part(skin ? red : body, 0, -43, 33, 11, 11, 9, star)
  part(body, 0, 20, 0, 55, 46, 44, robot ? box : sphere)
  if (robot) {
    part(ink, 0, 19, 38, 48, 33, 10, box)
    if (!hat && !skin) {
      part(ink, 0, 69, 0, 3, 13, 3)
      part(gold, 0, 81, 0, 8)
    }
  }
  if (snout || monkey) part(accent, 0, 1, 39, croc ? 45 : 31, 18, snout ? 24 : 10)
  if (skin === 'ninja' || skin === 'hero') part(skin === 'hero' ? red : ink, 0, 24, 40, 46, 18, 10, box)
  for (const s of [-1, 1]) {
    part(skin ? suit : body, s * 22, -76, 8, 19, 13, 23)
    if (level >= 4) part(gold, s * 42, -29, 5, 15, 10, 15)
    arms.push(part(suit, s * 41, -36, 0, 12, 23, 13, sphere, s * 0.45))
    part(accent, s * 49, -51, 4, 12)
    if (monkey || robot || face === 'headphones') {
      part(face === 'headphones' ? ink : body, s * 55, 20, 0, 16, monkey ? 21 : 16, 16)
      part(face === 'headphones' ? gold : accent, s * 57, 20, 10, 11, 13, 8)
    }
    if (monkey) part(accent, s * 18, 22, 32, 23, 26, 12)
    if (dragon || base === 'monster') part(gold, s * 36, 58, 0, 12, 19, 12, cone, -s * 0.45)
    if (croc) part(body, s * 22, 48, 5, 22, 22, 24)
    if (snout) {
      part(ink, s * 12, 6, 59, 3, 4, 4)
      part(snow, s * 21, -9, 54, 5, 7, 4, cone, Math.PI)
    }
    if (dragon || outfit === 'wings') {
      for (let j = 0; j < 3; j++)
        part(outfit === 'wings' ? cloth : accent, s * (64 - j * 3), -15 - j * 11, -18, 12, 34 - j * 4, 7, sphere, -s * (0.8 + j * 0.36))
    }
    const z = skin === 'hero' || skin === 'ninja' ? 51 : robot ? 49 : 44
    const x = s * 20
    eyes.push(part(robot ? aqua : snow, x, 25, z - 5, 14, 17, 8))
    lids.push(part(robot ? aqua : ink, x, 25, z - 3, 10, 2, 6))
    const pupil = part(ink, x, 25, z + 2, 9, 12, 5)
    eyes.push(pupil, part(snow, x - 3, 30, z + 7, 3))
    if (face === 'glasses' || face === 'sunglasses' || (face === 'monocle' && s === 1)) part(ink, x, 25, 59, 18, 18, 12, hoop)
    if (face === 'sunglasses') part('#2a2464', x, 25, 59, 18, 17, 4)
    if (face === 'stars') part(gold, x, 25, 59, 18, 18, 12, star)
    if (!snout) part('#ff7997', s * 34, 7, robot ? 48 : 34, 7, 4, 3)
    if (skin === 'vampire') part(snow, s * 10, -5, snout ? 64 : 51, 4, 7, 4, cone, Math.PI)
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
  if (face === 'glasses' || face === 'sunglasses') part(ink, 0, 25, 59, 6, 2, 2)
  const mouthZ = snout ? 60 : robot ? 48 : monkey ? 48 : 39
  const mouth = part(
    robot ? aqua : ink,
    0,
    mood === 'sad' ? -9 : 0,
    mouthZ,
    11,
    mood === 'happy' ? 10 : 7,
    18,
    mood === 'talking' ? sphere : smile,
    mood === 'sad' ? 0.4 : Math.PI + 0.4,
  )
  if (skin === 'pirate' || hat === 'pirate') {
    part(skin === 'pirate' ? ink : cap, 0, 60, 2, 58, 17, 42, box)
    part(snow, 0, 62, 45, 11, 11, 8, star)
    if (skin === 'pirate') part(ink, -20, 25, 55, 16, 16, 5)
  }
  if (['knight', 'astro', 'dino', 'viking', 'racer'].includes(skin) || hat === 'astro') {
    part(hat === 'astro' ? cap : suit, 0, 44, 0, 60, 32, 48)
    part(hat === 'astro' ? cap : skin === 'viking' ? gold : suit, 0, 49, 9, 59, 7, 45)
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
  return { root, eyes, lids, arms, mouth, dispose: () => materials.forEach((m) => m.dispose()) }
}
