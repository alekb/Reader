import { Volume } from './Volume'
import { useState } from 'react'
import { Blocks, Circle, Clock } from './Models'
export function Lab() {
  const [tool, pick] = useState(0)
  return (
    <>
      <h2>Math workshop</h2>
      <p>Explore freely. No scores here.</p>
      <div className="lab-tools">
        {['Make 12', 'Base ten', 'Fractions', 'Clock', 'Arrays', 'Spinner', 'Balance', 'Shop', 'Code', '3D blocks'].map((s, i) => (
          <button key={s} aria-pressed={i === tool} className="tile" onClick={() => pick(i)}>
            {s}
          </button>
        ))}
      </div>
      <Play key={tool} tool={tool} />
    </>
  )
}
function simulateSpins(n: number, blue: number) {
  let hits = 0
  for (let i = 0; i < n; i++) if (Math.random() < blue / 10) hits++
  return { hits, rotation: 1080 + Math.floor(Math.random() * 360) }
}
function Play({ tool }: { tool: number }) {
  const [x, X] = useState(3),
    [y, Y] = useState(2),
    [pairs, save] = useState<number[]>([])
  const [spins, count] = useState([0, 0])
  const [angle, turn] = useState(0)
  function roll(n: number) {
    const { hits, rotation } = simulateSpins(n, x)
    count([spins[0] + hits, spins[1] + n])
    turn(angle + rotation)
  }
  const slider = (v: number, set: (n: number) => void, name: string, min = 0, max = 12) => (
    <label className="flex flex-col">
      {name} · {v}
      <input
        className="h-10"
        type="range"
        min={min}
        max={max}
        value={v}
        onChange={(e) => {
          set(Number(e.target.value))
          count([0, 0])
        }}
      />
    </label>
  )
  return (
    <div className="model">
      {tool === 9 ? (
        <>
          <Volume rows={x} columns={y} layers={4} />
          {slider(x, X, 'Rows', 1, 6)}
          {slider(y, Y, 'Columns', 1, 6)}
          <b>
            {x} × {y} × 4 = {x * y * 4} cubes in the full stack
          </b>
        </>
      ) : tool === 0 ? (
        <>
          <h3>Find four ways to make 12</h3>
          <div className="text-2xl">
            {'🔵'.repeat(x)}
            {'🟠'.repeat(12 - x)}
          </div>
          {slider(x, X, 'Blue')}
          <button className="tile" disabled={pairs.includes(x)} onClick={() => save([...pairs, x])}>
            Save {x} + {12 - x}
          </button>
          {pairs.map((v) => (
            <div key={v}>
              {v} + {12 - v} = 12
            </div>
          ))}
          {pairs.length >= 4 && '🏆 Four ways found!'}
        </>
      ) : tool === 1 ? (
        <>
          <Blocks tens={x} ones={y} />
          {slider(x, X, 'Tens', 0, 9)}
          {slider(y, Y, 'Ones', 0, 19)}
          <b>{x * 10 + y}</b>
          <button
            className="tile"
            disabled={y < 10 || x >= 9}
            onClick={() => {
              X(x + 1)
              Y(y - 10)
            }}
          >
            Trade 10 ones
          </button>
        </>
      ) : tool === 2 ? (
        <>
          <div className="flex">
            <Circle parts={x} selected={[0]} />
            <Circle parts={y} selected={[0]} />
          </div>
          {slider(x, X, 'Left slices', 2)}
          {slider(y, Y, 'Right slices', 2)}1/{x} {x === y ? '=' : x < y ? '>' : '<'} 1/{y}
        </>
      ) : tool === 3 ? (
        <>
          <Clock hour={x} minutes={y} />
          {slider(x, X, 'Hours', 1)}
          {slider(y, Y, 'Minutes', 0, 59)}
          {x}:{String(y).padStart(2, '0')}
        </>
      ) : tool === 4 ? (
        <>
          <div className="grid mx-auto gap-1" style={{ gridTemplateColumns: 'repeat(' + y + ',1fr)' }}>
            {Array.from({ length: x * y }, (_, i) => (
              <i key={i} className="cube" />
            ))}
          </div>
          {slider(x, X, 'Rows', 1, 10)}
          {slider(y, Y, 'Columns', 1, 10)}
          {x} × {y} = {x * y}
        </>
      ) : tool === 5 ? (
        <>
          <div className="flex justify-center motion-safe:transition-transform duration-700" style={{ transform: 'rotate(' + angle + 'deg)' }}>
            <Circle parts={10} selected={Array.from({ length: x }, (_, i) => i)} spinner />
          </div>
          {slider(x, X, 'Blue sectors', 0, 10)}
          <p>
            Expected blue {x * 10}% · Observed {spins[1] ? Math.round((100 * spins[0]) / spins[1]) + '%' : '—'}
          </p>
          {spins[0]} blue in {spins[1]} tries
          {[10, 100, 1000].map((n) => (
            <button className="tile" key={n} onClick={() => roll(n)}>
              Simulate {n} spins
            </button>
          ))}
        </>
      ) : tool === 6 ? (
        <>
          <div className="text-2xl" style={{ transform: 'rotate(' + (y - x - 2) * 2 + 'deg)' }}>
            {x} + 2 ⚖️ {y}
          </div>
          {slider(x, X, 'Left blocks')}
          {slider(y, Y, 'Right blocks')}
          {x + 2 === y ? 'Balanced!' : x + 2 > y ? 'Left is heavier' : 'Right is heavier'}
        </>
      ) : tool === 7 ? (
        <>
          <b>Spend $20 on five friends.</b>
          {slider(x, X, '$2 drinks', 0, 8)}
          {slider(y, Y, '$1 snacks', 0, 8)}
          <p>{2 * x + y > 20 ? 'Over budget' : '$' + (20 - 2 * x - y) + ' left'}</p>
          {x >= 5 && y >= 5 && 2 * x + y <= 20 ? 'Everyone has both!' : 'Get a drink and snack for each friend.'}
        </>
      ) : (
        <>
          <h3>Land Bolt on step 18</h3>
          {slider(x, X, 'Repeat', 1, 6)}
          {slider(y, Y, 'Steps each time', 1, 6)}
          <div className="relative border-b-4 h-12">
            <span className="absolute" style={{ left: 'calc(' + (100 * x * y) / 36 + '% - 12px)' }}>
              🤖
            </span>
            <span className="absolute left-1/2 top-6">♦</span>
          </div>
          Step {x * y} · {x * y === 18 ? 'Target reached!' : 'Try another loop.'}
        </>
      )}
    </div>
  )
}
