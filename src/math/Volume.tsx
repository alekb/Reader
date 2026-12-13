import { useState } from 'react'
// Six faces per layer let learners peel a rectangular prism apart and rotate it.
// The square grid stays at unit spacing on every face.
export function Volume({ rows, columns, layers }: { rows: number; columns: number; layers: number }) {
  const [angle, rotate] = useState(-30)
  const [visible, set] = useState(layers)
  const size = 150 / Math.max(rows, columns, layers, 5)
  function face(w: number, h: number, offset: number, rotation: string, color: string) {
    return (
      <div
        className="solid-side"
        style={{
          width: w * size,
          height: h * size,
          marginLeft: (-w * size) / 2,
          marginTop: (-h * size) / 2,
          backgroundSize: size + 'px ' + size + 'px',
          backgroundColor: color,
          transform: rotation + ' translateZ(' + (offset * size) / 2 + 'px)',
        }}
      />
    )
  }
  return (
    <>
      <div className="solid-stage" role="img" aria-label={columns + ' by ' + rows + ' blocks, ' + visible + ' layers visible'}>
        <div className="solid" style={{ transform: 'rotateX(-25deg) rotateY(' + angle + 'deg)' }}>
          {Array.from({ length: visible }, (_, i) => (
            <div className="solid-layer" key={i} style={{ transform: 'translateY(' + ((visible - 1) / 2 - i) * size * 1.14 + 'px)' }}>
              {face(columns, 1, rows, 'rotateY(0deg)', '#3473e4')}
              {face(columns, 1, rows, 'rotateY(180deg)', '#3473e4')}
              {face(rows, 1, columns, 'rotateY(90deg)', '#2343a3')}
              {face(rows, 1, columns, 'rotateY(-90deg)', '#2343a3')}
              {face(columns, rows, 1, 'rotateX(90deg)', i === layers - 1 ? '#f6a821' : '#2fc3ae')}
              {face(columns, rows, 1, 'rotateX(-90deg)', '#293595')}
            </div>
          ))}
        </div>
      </div>
      <label>
        Rotate
        <input
          className="w-full"
          aria-label="Rotate prism"
          type="range"
          min={-180}
          max={180}
          value={angle}
          onChange={(e) => rotate(Number(e.target.value))}
        />
      </label>
      <label>
        Layers · {visible} / {layers}
        <input
          className="w-full"
          aria-label="Show layers"
          type="range"
          min={1}
          max={layers}
          value={visible}
          onChange={(e) => set(Number(e.target.value))}
        />
      </label>
    </>
  )
}
