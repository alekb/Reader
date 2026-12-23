import * as T from 'three'
import { GROUPS } from '../content/gpcs'

// One island per curriculum group. Keep only the nearby scenery in the render list.
const spacing = 7.6
export function createWorld(canvas: HTMLCanvasElement, start: number, landed: (index: number) => void) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setSize(720, 480, false)
  const scene = new T.Scene()
  scene.fog = new T.Fog('#bff9ff', 11, 24)
  const camera = new T.PerspectiveCamera(39, 1.5, 0.1, 42)
  const sun = new T.DirectionalLight('#fff1cf', 2.35)
  sun.position.set(-5, 9, 4)
  scene.add(sun, new T.HemisphereLight('#fffaff', '#aab7ff', 1.8))
  const ball = new T.SphereGeometry(1, 12, 9)
  const block = new T.BoxGeometry()
  const cone = new T.ConeGeometry(1, 1, 9)
  const drum = new T.CylinderGeometry(1, 1, 1, 16)
  const rock = new T.CylinderGeometry(1, 0.6, 1, 14)
  const gem = new T.OctahedronGeometry()
  const arch = new T.TorusGeometry(1, 0.055, 8, 36, Math.PI)
  const materials = new Map<string, T.MeshStandardMaterial>()
  function add(parent: T.Object3D, geo: T.BufferGeometry, color: string, x: number, y: number, z: number, w: number, h = w, d = w) {
    if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, flatShading: geo !== ball }))
    const m = new T.Mesh(geo, materials.get(color))
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    parent.add(m)
    return m
  }
  const sand = '#ffd178',
    leaf = '#38c76b',
    white = '#fffbed',
    wood = '#994626',
    gold = '#ffbc14'
  const islands = GROUPS.map(({ theme, id }, i) => {
    const island = new T.Group()
    scene.add(island)
    island.position.x = i * spacing
    const name = theme.name
    const sea = ['beach', 'harbor', 'ocean', 'cove'].includes(name)
    const surface = sea ? sand : name === 'moon' ? '#aea4ed' : name === 'volcano' ? '#905866' : name === 'clouds' ? white : leaf
    add(island, rock, '#80496a', 0, -0.51, 0, 2.55, 0.86, 1.98)
    add(island, rock, '#cd815d', 0, -0.2, 0, 2.65, 0.4, 2.05)
    add(island, drum, surface, 0, 0.05, 0, 2.68, 0.25, 2.08)
    add(island, ball, sea ? '#ffe79c' : surface, 0, 0.14, 0, 2.55, 0.12, 2)
    const tree = (x: number, z: number, size: number, palm = false) => {
      const trunk = add(island, drum, wood, x, 0.2 + 0.55 * size, z, 0.105, 1.2 * size, 0.105)
      trunk.rotation.z = x < 0 ? -0.14 : 0.14
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257
        const crown = add(
          island,
          ball,
          j % 2 ? '#77de36' : '#0ca85f',
          x + Math.cos(a) * 0.36 * size,
          0.2 + (1.3 + j * 0.045) * size,
          z + Math.sin(a) * 0.36 * size,
          0.6 * size,
          palm ? 0.12 : 0.45,
          palm ? 0.22 : 0.44,
        )
        crown.rotation.y = -a
        crown.rotation.z = 0.18
      }
      if (palm) add(island, ball, wood, x, 1.2 * size, z + 0.19, 0.16)
    }
    if (sea || name === 'jungle') tree(-1.65, -0.65, 1.35, true)
    if (['meadow', 'forest', 'jungle', 'pond'].includes(name)) tree(-1.6, -0.6, 1.1)
    if (['jungle', 'forest', 'meadow'].includes(name)) tree(1.62, -0.92, name === 'forest' ? 1.5 : 0.85)
    if (['mountain', 'peaks', 'volcano', 'cliffs'].includes(name)) {
      for (const s of [-1, 1]) {
        const h = s === 1 && name !== 'peaks' ? 1.35 : 2.25
        add(island, cone, '#71648f', s * 1.2, 0.2 + h / 2, -0.87, 1.02, h, 1)
        add(island, cone, name === 'volcano' ? '#ff5337' : white, s * 1.2, 0.22 + h * 0.84, -0.87, 0.35, h * 0.33, 0.35)
      }
    }
    if (['castle', 'town', 'harbor'].includes(name)) {
      for (let j = 0; j < 3; j++) {
        const x = j === 2 ? 1.55 : -1.98 + j * 0.74,
          h = name === 'castle' ? 1.35 + j * 0.23 : 0.72 + j * 0.14
        add(island, drum, white, x, 0.2 + h / 2, -0.68, 0.38, h, 0.38)
        add(island, cone, j === 1 ? '#6549db' : '#fb4452', x, 0.54 + h, -0.68, 0.53, 0.78, 0.53)
        add(island, block, '#414980', x, h, -0.3, 0.17, 0.32, 0.07)
      }
    }
    if (name === 'sky' || name === 'clouds') {
      ;['#ff3767', gold, leaf, '#35bbff', '#8657e7'].forEach((c, j) =>
        add(island, arch, c, 0, 0.34, -1.05, 2.25 - j * 0.21, 2.25 - j * 0.21, 0.9),
      )
      for (const x of [-2, -1.6, 1.6, 2]) add(island, ball, white, x, 0.53, -0.75, 0.6, 0.48, 0.5)
    }
    if (name === 'moon') {
      add(island, ball, white, -1.48, 0.46, -0.54, 0.8, 0.88, 0.8)
      add(island, ball, '#3846b9', -1.48, 0.74, 0.14, 0.54, 0.27, 0.16)
      add(island, drum, '#59499b', 1.6, 0.94, -0.62, 0.06, 1.5, 0.06)
      add(island, block, '#ff4262', 1.94, 1.53, -0.62, 0.7, 0.39, 0.06)
    }
    if (['pond', 'cove', 'ocean'].includes(name)) add(island, ball, '#2cbded', 1, 0.27, -0.7, 1.22, 0.075, 0.82)
    if (name === 'beach' || name === 'harbor') {
      // A scalloped parasol and beach mat.
      add(island, drum, white, 1.26, 0.78, -0.91, 0.045, 1.24, 0.045)
      add(island, cone, '#ff4561', 1.26, 1.47, -0.91, 0.77, 0.56, 0.77)
      add(island, ball, white, 1.26, 1.77, -0.91, 0.09)
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4
        add(island, ball, j % 2 ? white : '#ff4561', 1.26 + 0.57 * Math.cos(a), 1.24, -0.91 + 0.57 * Math.sin(a), 0.24, 0.14, 0.24)
      }
      add(island, block, '#fe635b', -1.31, 0.27, 0.84, 0.58, 0.045, 1.1).rotation.y = -0.54
    }
    if (name === 'pond' || name === 'cove' || name === 'ocean') {
      const animal = name === 'pond' ? gold : name === 'cove' ? '#47c85c' : '#5089ff'
      add(island, ball, animal, 1.14, 0.54, -0.7, 0.54, 0.32, 0.4)
      add(island, ball, animal, 0.78, 0.79, -0.46, 0.31)
      add(island, ball, '#21204d', 0.67, 0.87, -0.2, 0.062)
      if (name === 'pond') add(island, ball, '#ff8433', 0.56, 0.71, -0.23, 0.19, 0.07, 0.15)
      if (name === 'ocean')
        for (const side of [-1, 1]) add(island, ball, animal, 1.72, 0.85, -0.7 + side * 0.16, 0.12, 0.32, 0.13).rotation.x = side * 0.9
      if (name === 'cove') add(island, ball, '#007a59', 1.2, 0.68, -0.72, 0.46, 0.28, 0.38)
    }
    if (['meadow', 'forest', 'jungle', 'pond', 'clouds'].includes(name)) {
      for (const x of [-1.9, -1.45, 0.83]) {
        const z = x > 0 ? -1.3 : 0.5 + Math.cos(x * 4) * 0.44
        add(island, drum, '#259749', x, 0.47, z, 0.04, 0.56, 0.04)
        for (let j = 0; j < 5; j++) {
          const a = j * Math.PI * 0.4
          add(island, ball, name === 'forest' ? '#f768f4' : white, x + 0.15 * Math.cos(a), 0.8 + 0.15 * Math.sin(a), z, 0.113)
        }
        add(island, ball, gold, x, 0.8, z + 0.08, 0.126)
      }
    }
    for (let j = 0; j < 10; j++) {
      const a = j * 2.4
      add(island, ball, j % 2 ? theme.color : white, 2.24 * Math.cos(a), 0.27, 1.54 * Math.sin(a), 0.11, 0.09, 0.12)
    }
    // Hinged treasure chest, with a floating crystal once collected.
    const chest = new T.Group()
    chest.position.set(1.45, 0.27, 0.63)
    chest.rotation.y = -0.28
    island.add(chest)
    add(chest, block, wood, 0, 0.22, 0, 0.93, 0.44, 0.62)
    const lid = new T.Group()
    lid.position.set(0, 0.44, -0.31)
    chest.add(lid)
    add(lid, block, '#df5730', 0, 0.115, 0.31, 0.94, 0.23, 0.63)
    for (const s of [-1, 1]) {
      add(chest, block, gold, 0.34 * s, 0.22, 0, 0.1, 0.46, 0.66)
      add(lid, block, gold, 0.34 * s, 0.12, 0.31, 0.1, 0.26, 0.66)
    }
    add(chest, block, gold, 0, 0.36, 0.33, 0.21, 0.22, 0.08)
    add(chest, block, '#42204e', 0, 0.37, 0.38, 0.07, 0.1, 0.02)
    const crystal = add(chest, gem, theme.color, 0, 0.95, 0, 0.27, 0.41, 0.27)
    const halo = add(island, drum, '#278ebd', 0, -1.04, 0, 2.14, 0.02, 1.37)
    return { island, lid, crystal, halo, id }
  })
  const waterGeo = new T.PlaneGeometry(48, 36, 90, 72)
  waterGeo.rotateX(-Math.PI / 2)
  const waterMat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `uniform float time; varying vec2 sea;
      void main(){ vec3 p=position; sea=(modelMatrix*vec4(p,1.)).xz;
      p.y+=.06*sin(sea.x*2.+time)*cos(sea.y*3.+time);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform float time; varying vec2 sea;
      void main(){
        float wave=sin(sea.y*8.+time*1.6+sin(sea.x*2.+time))+sin(sea.x*3.-time+sea.y*3.);
        vec3 color=mix(vec3(.01,.34,.72),vec3(.08,.85,.86),.55+.095*wave);
        float shore=length(vec2(mod(sea.x+3.8,7.6)-3.8,sea.y*.85));
        color*=.72+.28*smoothstep(1.4,2.8,shore+.06*wave);
        color+=vec3(.13,.09,.04)*pow(max(0.,sin(sea.x*.85+wave*.25)),8.);
        color=mix(color,vec3(.88,1.,1.),smoothstep(1.8,1.99,wave)*.85);
        gl_FragColor=vec4(mix(color,vec3(.76,.95,1.),smoothstep(2.,16.,-sea.y)),1.);
      }`,
  })
  const water = new T.Mesh(waterGeo, waterMat)
  water.position.y = -1.12
  scene.add(water)
  for (let i = -2; i < GROUPS.length + 2; i++) {
    for (let j = -1; j <= 1; j++)
      add(scene, ball, white, i * spacing + j * 0.96, 2.1 + Math.sin(i * 5) - Math.abs(j) * 0.32, -8, 1.32, 0.75, 0.85)
  }
  const home = new T.Group()
  scene.add(home)
  home.visible = false
  const boat = new T.Group()
  scene.add(boat)
  add(boat, rock, wood, 0, 0, 0, 0.68, 0.31, 0.32)
  add(boat, drum, wood, 0, 0.54, 0, 0.036, 1.1, 0.036)
  add(boat, cone, white, 0.22, 0.66, 0, 0.29, 0.79, 0.045)
  add(boat, cone, '#ef4358', -0.19, 0.55, 0, 0.23, 0.6, 0.05)
  const creatures = Array.from({ length: 6 }, (_, i) => {
    const creature = new T.Group()
    scene.add(creature)
    const c = i < 2 ? '#ff8136' : i < 4 ? white : '#fc5fbd'
    add(creature, ball, c, 0, 0, 0, 0.14, 0.08, 0.09)
    for (const s of [-1, 1]) add(creature, ball, c, s * 0.14, 0, 0, 0.13, 0.035, 0.12)
    return creature
  })
  const pet = new T.Group()
  home.add(pet)
  const falls = Array.from({ length: 9 }, (_, i) => add(scene, ball, i % 2 ? '#9feaff' : '#3cbeff', 0, 0, 0, 0.09, 0.32, 0.075))
  const hour = new Date().getHours()
  const night = hour < 6 || hour >= 20
  sun.color.set(night ? '#8da5ff' : hour >= 17 ? '#ffab68' : '#fff1cf')
  const season = Math.floor(((new Date().getMonth() + 1) % 12) / 3)
  const flakes = Array.from({ length: 24 }, () => add(scene, ball, [white, '#ffbbe3', '#b5f268', '#ff9b36'][season], 0, 0, 0, 0.04, 0.05, 0.035))
  let zoom = 1
  let position = start,
    target = start,
    from = start,
    began = -Infinity,
    frame = 0,
    next = 0,
    visible = true
  let collected: number[] = []
  let opening = -Infinity
  let openingId = -1
  let pending = true
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function draw(now: number) {
    const u = reduced.matches ? 1 : Math.min(1, Math.max(0, (now - began) / 930))
    if (visible && !reduced.matches) frame = requestAnimationFrame(draw)
    if (now < next) return
    next = now + 42
    const t = reduced.matches ? 0 : now * 0.001
    position = from + (target - from) * u * u * (3 - 2 * u)
    const lift = Math.sin(Math.PI * u) * Math.min(3, Math.abs(target - from) * 1.65)
    const x = position * spacing
    const burst = reduced.matches ? 0 : Math.sin(Math.PI * Math.min(1, Math.max(0, (now - opening) / 1100)))
    camera.position.set(x + burst * 0.8, 4.25 + lift, 7.55 * zoom + lift - burst * 1.12)
    const travel = u < 1
    boat.visible = travel && !home.visible
    boat.position.set(x, -0.81 + 0.08 * Math.cos(5 * t), 3.24)
    boat.rotation.z = 0.09 * Math.sin(t * 4)
    pet.position.set(1.13 + 0.44 * Math.sin(t), 0.52 + 0.13 * Math.abs(Math.sin(t * 3)), 0.85)
    creatures.forEach((m, i) => {
      m.position.set(
        x + Math.sin(t * 0.51 + i * 4) * 3.3,
        (i < 2 ? -1.03 : i < 4 ? 2.5 : 1.02) + Math.sin(t * 2 + i) * 0.16,
        i < 2 ? 2.65 : i < 4 ? -2.4 : 0.34,
      )
      m.children[1].rotation.z = Math.sin(t * 9) * 0.72
      m.children[2].rotation.z = -m.children[1].rotation.z
    })
    falls.forEach((m, i) => {
      m.visible = !home.visible && [2, 3, 5, 12, 15].includes(target) && !travel
      m.position.set(x - 1.35 + (i % 3) * 0.12, 0.2 - ((t * 1.7 + i * 0.36) % 1.35), 1.77)
    })
    flakes.forEach((m, i) => {
      m.position.set(x + 4 * Math.sin(i * 13 + t * 0.2), 3.6 - ((i * 0.71 + t * 0.62) % 4.4), Math.cos(i * 3) * 2)
      m.visible = Math.sin(t * 0.19) > -0.4
    })

    camera.lookAt(x, 0.66, 0)
    water.position.x = x
    waterMat.uniforms.time.value = t
    for (const [i, { island, lid, crystal, id, halo }] of islands.entries()) {
      island.visible = !home.visible && Math.abs(i - position) < Math.max(2, zoom * 1.6)
      if (!island.visible) continue
      island.position.y = 0.055 * Math.sin(t * 1.7 + i)
      halo.position.y = -1.04 - island.position.y
      const open = collected.includes(id)
      const reveal = reduced.matches || id !== openingId ? 1 : Math.min(1, Math.max(0, (now - opening) / 540))
      lid.rotation.x = open ? -1.92 * Math.min(1, reveal * 2) : 0
      crystal.visible = open && reveal > 0.25
      crystal.rotation.y = t * 1.6
      crystal.position.y = 0.39 + 0.66 * reveal + 0.12 * Math.sin(t * 3)
    }
    renderer.render(scene, camera)
    if (pending && u === 1) {
      pending = false
      landed(target)
    }
  }
  function refresh() {
    cancelAnimationFrame(frame)
    next = 0
    if (visible) draw(performance.now())
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  })
  observer.observe(canvas)
  reduced.addEventListener('change', refresh)
  return {
    focus(index: number, ids: number[]) {
      if (ids.includes(GROUPS[index].id) && !collected.includes(GROUPS[index].id)) {
        openingId = GROUPS[index].id
        opening = performance.now()
      }
      collected = ids
      if (index !== target) {
        pending = true
        from = position
        target = index
        began = performance.now()
      }
      refresh()
    },
    zoom(value: number) {
      zoom = value
      refresh()
    },
    decorate(roof: string, trees: number, words: number, trophies: number, books: number, animal: number) {
      home.clear()
      home.visible = true
      home.add(pet)
      pet.clear()
      add(home, rock, wood, 0, -0.42, 0, 3, 1, 2.2)
      add(home, drum, leaf, 0, 0.11, 0, 3, 0.2, 2.2)
      add(home, block, '#ffe2a3', 0, 0.96, -0.73, 2, 1.55, 1.46)
      add(home, cone, roof, 0, 2.05, -0.73, 1.7, 1.3, 1.46).rotation.y = 0.4
      add(home, block, wood, 0, 0.7, 0.04, 0.51, 1, 0.08)
      for (const s of [-1, 1]) add(home, block, '#8ce8ff', s * 0.64, 1.15, 0.05, 0.4, 0.5, 0.08)
      for (let j = 0; j < trees; j++) {
        const h = 0.45 + Math.min(1.45, words / 60)
        const x = [-1.84, 1.87, 2.31][j]
        add(home, drum, wood, x, 0.2 + h / 2, -0.7 + j * 0.24, 0.1, h, 0.1)
        add(home, ball, '#67c433', x, h + 0.3, -0.7 + j * 0.24, h * 0.32, h * 0.43, h * 0.32)
      }
      for (let i = 0; i < Math.min(16, trophies); i++)
        add(home, gem, gold, ((i % 8) - 3.5) * 0.22, 0.43 + Math.floor(i / 8) * 0.32, 1.68, 0.1, 0.16, 0.1)
      for (let i = 0; i < Math.min(10, books); i++) add(home, block, [roof, white, gold][i % 3], -1.93 + i * 0.11, 0.41, 0.13, 0.1, 0.42, 0.26)
      if (animal >= 0) {
        const c = [gold, white, '#31bb88'][animal]
        add(pet, ball, c, 0, 0, 0, 0.3)
        for (const s of [-1, 1]) {
          add(pet, ball, '#211438', s * 0.11, 0.06, 0.27, 0.045)
          if (animal) add(pet, animal === 1 ? ball : cone, c, s * 0.14, 0.31, 0, 0.09, 0.23, 0.1)
        }
        add(pet, ball, '#ff8455', 0, -0.04, 0.3, 0.079, 0.048, 0.06)
      }
      refresh()
    },
    dispose() {
      observer.disconnect()
      reduced.removeEventListener('change', refresh)
      cancelAnimationFrame(frame)
      for (const g of [ball, block, cone, drum, rock, gem, arch, waterGeo, waterMat, ...materials.values()]) g.dispose()
      renderer.dispose()
    },
  }
}
