import * as T from 'three'
import { buddyModel } from './buddyModel'

// One GPU context for the entire wardrobe. Tiny previews only need one frame.
let renderer: T.WebGLRenderer | undefined
const camera = new T.OrthographicCamera(-102, 102, 102, -102, 1, 800)
camera.position.z = 400
const scene = new T.Scene()
const key = new T.DirectionalLight(0xfff4dd, 2.1)
key.position.set(-4, 7, 5)
const rim = new T.DirectionalLight(0x88ddff, 3)
rim.position.set(4, 4, -4)
scene.add(key, rim, new T.HemisphereLight(0xfffaff, 0xb3a3ff, 1.65))

export function mountBuddy(canvas: HTMLCanvasElement, ready: (value: boolean) => void, ...args: Parameters<typeof buddyModel>) {
  const ctx = canvas.getContext('2d')
  if (!ctx) throw Error('Canvas unavailable')
  if (!renderer) {
    renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setSize(320, 320)
    renderer.setScissorTest(true)
  }
  const gpu = renderer
  const { pose, root, eyes, lids, arms, mouth, dispose } = buddyModel(...args)
  const mood = args[3]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const start = performance.now()
  let next = 0,
    frame = 0,
    turn = 0
  function draw(now: number) {
    if (gpu.getContext().isContextLost()) return
    const moving = !reduced.matches && canvas.width >= 300
    if (moving) frame = requestAnimationFrame(draw)
    if (now < next) return
    next = now + 40
    const t = moving ? (now - start) / 1000 : 0
    const wave = Math.sin(t * 2.6)
    root.rotation.y = turn + 0.19 + 0.13 * Math.sin(t * 1.6)
    root.rotation.x = 0.055
    root.rotation.z = mood === 'thinking' ? 0.13 : wave * 0.026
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
    if (mood === 'talking') mouth.scale.y = 5 + 4 * Math.sin(t * 15)
    pose(t)
    const side = Math.min(320, canvas.width)
    gpu.setViewport(0, 0, side, side)
    gpu.setScissor(0, 0, side, side)
    scene.add(root)
    gpu.render(scene, camera)
    scene.remove(root)
    ctx!.clearRect(0, 0, canvas.width, canvas.height)
    ctx!.drawImage(gpu.domElement, 0, 320 - side, side, side, 0, 0, canvas.width, canvas.height)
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
  reduced.addEventListener('change', restart)
  if (canvas.closest('.fitting-room')) canvas.addEventListener('pointerdown', begin)
  canvas.addEventListener('pointermove', rotate)
  return () => {
    cancelAnimationFrame(frame)
    gpu.domElement.removeEventListener('webglcontextlost', lost)
    gpu.domElement.removeEventListener('webglcontextrestored', restore)
    canvas.removeEventListener('pointerdown', begin)
    canvas.removeEventListener('pointermove', rotate)
    reduced.removeEventListener('change', restart)
    dispose()
  }
}
