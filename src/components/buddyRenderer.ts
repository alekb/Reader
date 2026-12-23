import * as T from 'three'
import { buddyModel } from './buddyModel'
import { ACTS, gaze, lookAt, type Act } from './cast'
import type { Mood } from './Character'
import { isSpeaking } from '../speech/tts'

// One GPU context for every buddy on screen. Tiny previews (wardrobe grid, parent
// dashboard) only need one frame; everyone else is alive.
const SIDE = 432
const ALIVE = 150
// Slow phones draw fewer frames instead of falling behind: all the buddies on
// screen together get at most about half of the main thread.
const crowd = new Set<HTMLCanvasElement>()
let drawCost = 0
function frameGap() {
  return Math.min(200, Math.max(40, drawCost * crowd.size * 2))
}
let renderer: T.WebGLRenderer | undefined
const camera = new T.OrthographicCamera(-102, 102, 102, -102, 1, 800)
camera.position.z = 400
const scene = new T.Scene()
const key = new T.DirectionalLight(0xfff4dd, 2.1)
key.position.set(-4, 7, 5)
const rim = new T.DirectionalLight(0x88ddff, 3)
rim.position.set(4, 4, -4)
scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xb3a3ff, 1.65))

// Buddies watch the child's finger.
let watching = false
function watchTouches() {
  if (watching) return
  watching = true
  const follow = (e: PointerEvent) => lookAt(e.clientX, e.clientY)
  window.addEventListener('pointerdown', follow, { passive: true })
  window.addEventListener('pointermove', follow, { passive: true })
}

export interface Buddy {
  express(mood: Mood): void
  act(name: Act): void
  /** Whether this buddy's mouth moves when the app speaks. */
  voice(on: boolean): void
  /** Turn the whole body, in radians: positive faces right. */
  face(angle: number): void
  dispose(): void
}

export function mountBuddy(
  canvas: HTMLCanvasElement,
  ready: (value: boolean) => void,
  ...args: Parameters<typeof buddyModel>
): Buddy {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Canvas unavailable')
  if (!renderer) {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setSize(SIDE, SIDE)
    renderer.setScissorTest(true)
  }
  const gpu = renderer
  const { pose, express, root, eyes, lids, arms, dispose } = buddyModel(...args)
  let mood = args[3]
  watchTouches()
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const start = performance.now()
  let next = 0,
    frame = 0,
    turn = 0,
    visible = true
  let felt = start,
    acting: Act | undefined,
    actStart = 0,
    facing = 0,
    faced = 0,
    talks = false
  const look: [number, number] = [0, 0]
  /** Follow the child's finger or the action, else glance around. */
  function watch(now: number, t: number) {
    let x = 0,
      y = 0
    if (now < gaze.until) {
      const r = canvas.getBoundingClientRect()
      x = Math.max(-1, Math.min(1, (gaze.x - r.left - r.width / 2) / 160))
      y = Math.max(-1, Math.min(1, (r.top + r.height * 0.4 - gaze.y) / 200))
    } else {
      const glance = Math.floor(t / 2.1)
      x = 0.75 * Math.sin(glance * 12.9 + canvas.width)
      y = 0.4 * Math.sin(glance * 7.3)
    }
    look[0] += (x - look[0]) * 0.28
    look[1] += (y - look[1]) * 0.28
  }
  function draw(now: number) {
    if (gpu.getContext().isContextLost()) return
    const moving = !reduced.matches && canvas.width >= ALIVE
    if (moving && visible) frame = requestAnimationFrame(draw)
    if (now < next) return
    next = now + frameGap()
    if (moving && visible) crowd.add(canvas)
    else crowd.delete(canvas)
    const begun = performance.now()
    const t = moving ? (now - start) / 1000 : 0
    const wave = Math.sin(t * 2.6)
    faced += (facing - faced) * 0.25
    root.rotation.y = turn + faced + 0.19 + 0.13 * Math.sin(t * 1.6)
    root.rotation.x = 0.055
    root.rotation.z = mood === 'thinking' ? 0.13 : wave * 0.026
    root.position.x = 0
    root.position.y = wave * (mood === 'happy' ? 5 : 2)
    root.scale.setScalar(0.92 + 0.02 * Math.min(4, args[2] - 1))
    eyes.forEach((e) => {
      e.visible = t % 3.7 < 3.55
    })
    lids.forEach((e) => {
      e.visible = t % 3.7 >= 3.55
    })
    arms.forEach((arm, i) => {
      arm.rotation.z = (i ? 1 : -1) * (0.45 + 0.08 * wave)
    })
    if (acting && now - actStart >= ACTS[acting]) acting = undefined
    if (moving) watch(now, t)
    pose(t, {
      act: moving ? acting : undefined,
      u: acting ? (now - actStart) / ACTS[acting] : 0,
      look,
      talking: moving && talks && isSpeaking(),
      since: moving ? (now - felt) / 1000 : 0,
    })
    const side = Math.min(SIDE, canvas.width)
    gpu.setViewport(0, 0, side, side)
    gpu.setScissor(0, 0, side, side)
    scene.add(root)
    gpu.render(scene, camera)
    scene.remove(root)
    ctx!.clearRect(0, 0, canvas.width, canvas.height)
    ctx!.drawImage(gpu.domElement, 0, SIDE - side, side, side, 0, 0, canvas.width, canvas.height)
    drawCost += (performance.now() - begun - drawCost) * 0.1
  }
  let lastX = 0
  function begin(event: PointerEvent) {
    lastX = event.clientX
    canvas.setPointerCapture(event.pointerId)
  }
  function rotate(event: PointerEvent) {
    if (!canvas.hasPointerCapture(event.pointerId)) return
    turn += (event.clientX - lastX) * 0.018
    lastX = event.clientX
    if (reduced.matches) {
      next = 0
      draw(performance.now())
    }
  }
  function restart() {
    cancelAnimationFrame(frame)
    next = 0
    draw(performance.now())
  }
  function lost() {
    cancelAnimationFrame(frame)
    ready(false)
  }
  function restore() {
    if (gpu.getContext().isContextLost()) return
    restart()
    ready(true)
  }
  gpu.domElement.addEventListener('webglcontextlost', lost)
  gpu.domElement.addEventListener('webglcontextrestored', restore)
  restore()
  // Off-screen buddies rest.
  const observer = new IntersectionObserver(([entry]) => {
    if (visible === entry.isIntersecting) return
    visible = entry.isIntersecting
    if (visible) restart()
    else crowd.delete(canvas)
  })
  observer.observe(canvas)
  reduced.addEventListener('change', restart)
  if (canvas.closest('.fitting-room')) canvas.addEventListener('pointerdown', begin)
  canvas.addEventListener('pointermove', rotate)
  function release() {
    observer.disconnect()
    crowd.delete(canvas)
    cancelAnimationFrame(frame)
    gpu.domElement.removeEventListener('webglcontextlost', lost)
    gpu.domElement.removeEventListener('webglcontextrestored', restore)
    canvas.removeEventListener('pointerdown', begin)
    canvas.removeEventListener('pointermove', rotate)
    reduced.removeEventListener('change', restart)
    dispose()
  }
  return {
    express(next) {
      if (next === mood) return
      mood = next
      felt = performance.now()
      express(next)
      restart()
    },
    act(name) {
      acting = name
      actStart = performance.now()
    },
    face(angle) {
      if (facing === angle) return
      facing = angle
      // A still picture has no next frame to ease into.
      if (reduced.matches || canvas.width < ALIVE) {
        faced = angle
        restart()
      }
    },
    voice(on) {
      talks = on
    },
    dispose: release,
  }
}
