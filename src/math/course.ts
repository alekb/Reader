import type { Prompt, Question } from './curriculum'

export const grades = ['Pre-K', 'Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Extension']
/** Grade 3: from here on children can read the questions themselves. */
export const READS_ALONE = 4
type Figure = NonNullable<Prompt['figure']>
type Num = (lo: number, hi: number) => number
type Item = [string, number | string, string, (string | number)[]?, Question['model']?, number[]?, Prompt?]
type Objective = { area: string; grade: number; name: string; hint: string; make: (n: Num, story: boolean) => Item }
export const course: Record<string, Objective> = {}
function add(area: string, grade: number, key: string, name: string, hint: string, make: Objective['make']) {
  const id = area + '-' + key
  if (course[id]) throw Error(id)
  course[id] = { area, grade, name, hint, make }
}
const fmt = (v: number | string) => (typeof v === 'string' ? v : String(+v.toFixed(6)))
export function task(o: Objective, n: Num, story: boolean): Question {
  const [text, value, why, options, model, values = [], prompt] = o.make(n, story)
  const answer = fmt(value)
  const choices = [answer]
  const d = Number(answer)
  const step = answer.includes('.') ? 10 ** -answer.split('.')[1].length : 1
  // Numbers offered by a goal are mistakes a child really makes. Near misses fill up the rest;
  // for a round answer they are round too, or the only round choice would give it away.
  const jump = step === 1 && d >= 20 ? 10 ** (answer.match(/0*$/)![0].length) : step
  const close = [d - jump, d + jump, d + jump * 2, d + jump * 3]
  const mistakes = options?.every((v) => typeof v === 'number') ? [...options, ...close] : (options ?? close)
  for (const v of mistakes) {
    if (!choices.includes(fmt(v)) && !(typeof v === 'number' && d >= 0 && v < 0)) choices.push(fmt(v))
    if (choices.length === 4) break
  }
  for (let i = choices.length - 1; i > 0; i--) {
    const j = n(0, i)
    ;[choices[i], choices[j]] = [choices[j], choices[i]]
  }
  return { title: o.name, text, answer, hint: o.hint, explain: why, choices, model, values, ...prompt }
}
const repeat = (x: number, s = '●') => Array.from({ length: x }, () => s)
/** "1 slice", "3 slices" */
const many = (x: number | string, one: string) => x + ' ' + (Number(x) === 1 ? one : one + 's')
for (const [g, limit] of [
  [0, 3],
  [0, 5],
  [1, 10],
  [1, 20],
]) {
  add(
    'count',
    g,
    'touch' + limit,
    'Count up to ' + limit,
    'Touch once for each object. The last number tells how many.',
    (n, s) => {
      const x = n(limit === 3 ? 1 : Math.floor(limit / 2) + 1, limit)
      return [
        s ? 'How many flowers?' : 'How many dots?',
        x,
        'Count from 1 to ' + x + '.',
        undefined,
        undefined,
        undefined,
        { show: repeat(x, s ? '✿' : '●') },
      ]
    },
  )
  add('number', g, 'more' + limit, 'One more within ' + limit, 'Take one step forward.', (n, s) => {
    const x = n(1, limit - 1)
    return [
      s ? 'You have ' + many(x, 'egg') + '. You get one more. How many eggs do you have now?' : 'What number comes after ' + x + '?',
      x + 1,
      x + ' + 1 = ' + (x + 1),
    ]
  })
  add('number', g, 'less' + limit, 'One less within ' + limit, 'Count back one step.', (n, s) => {
    const x = n(1, limit)
    return [
      s ? 'You see ' + many(x, 'duck') + '. One duck leaves. How many ducks are left?' : 'What is one less than ' + x + '?',
      x - 1,
      x + ' − 1 = ' + (x - 1),
    ]
  })
  for (const max of [true, false])
    add(
      'garden',
      g,
      (max ? 'big' : 'little') + limit,
      (max ? 'Greater' : 'Smaller') + ' group to ' + limit,
      'Pair one from each group. Which has extras?',
      (n) => {
        const a = n(1, limit - 1),
          b = n(a + 1, limit),
          flip = n(0, 1)
        return [
          'Which group has ' + (max ? 'more' : 'fewer') + '?',
          flip === Number(max) ? 'B' : 'A',
          b + ' is more than ' + a + '.',
          ['A', 'B'],
          undefined,
          undefined,
          { groups: { A: repeat(flip ? a : b), B: repeat(flip ? b : a) } },
        ]
      },
    )
}
for (const [label, symbol, other] of [
  ['stars', '★', '▲'],
  ['circles', '●', '■'],
  ['triangles', '▲', '★'],
  ['squares', '■', '●'],
]) {
  add('garden', 0, label, 'Sort ' + label, 'Ignore the other shapes. Count only ' + label + '.', (n, s) => {
    const x = n(1, 5),
      y = n(1, 3)
    return [
      'Count the ' + label + '.',
      x,
      (x === 1 ? 'There is 1 of the ' + label + ' and ' : 'There are ' + x + ' ' + label + ' and ') + y + ' other ' + (y === 1 ? 'shape.' : 'shapes.'),
      undefined,
      undefined,
      undefined,
      { show: s ? [...repeat(y, other), ...repeat(x, symbol)] : [...repeat(x, symbol), ...repeat(y, other)] },
    ]
  })
}
for (const rule of ['AB', 'AAB', 'ABB', 'ABC', 'ABBC', 'ABAC', 'ABCD', 'AABC', 'ABBA']) {
  add('pattern', rule.length - 2, rule, rule + ' repeats', 'Find the shortest group that repeats. Start it again.', (n, s) => {
    const icons = s ? ['🍏', '🍇', '🍋', '🍓'] : ['●', '▲', '★', '■'],
      k = n(0, 3)
    const unit = [...rule].map((c) => icons[(c.charCodeAt(0) - 65 + k) % 4])
    const i = n(0, unit.length - 1)
    return [
      'What comes next?',
      unit[i],
      'Repeat ' + unit.join(' ') + '.',
      icons,
      undefined,
      undefined,
      { show: [...unit, ...unit, ...unit.slice(0, i), '?'] },
    ]
  })
}
for (const [g, jump] of [
  [1, 1],
  [2, 2],
  [2, 5],
  [2, 10],
  [3, 3],
  [3, 4],
  [3, 25],
  [3, 100],
  [4, 6],
  [4, 7],
  [4, 8],
  [4, 9],
  [5, 1000],
]) {
  for (const dir of [1, -1])
    add(
      'count',
      g,
      'step' + dir + 'by' + jump,
      'Count ' + (dir > 0 ? 'on' : 'back') + ' by ' + jump,
      'Compare neighboring numbers. Keep the same step.',
      (n, s) => {
        const a = n(4, 10) * jump,
          v = dir * jump
        return [
          s
            ? 'A frog starts on ' +
              a +
              '. It jumps ' +
              (dir > 0 ? 'forward' : 'back') +
              ' by ' +
              jump +
              ', three times. What number does it land on?'
            : 'What number comes next? ' + [a, a + v, a + 2 * v].join(', ') + ', ?',
          a + 3 * v,
          [a, a + v, a + 2 * v, a + 3 * v].join(' → '),
        ]
      },
    )
}
for (let goal = 3; goal <= 20; goal++) {
  const g = goal <= 5 ? 1 : goal <= 10 ? 2 : 3
  add('number', g, 'parts' + goal, 'Make ' + goal, 'Start at the part you know and count up to the whole.', (n, s) => {
    const x = n(1, goal - 1)
    return [
      s
        ? 'There are ' + goal + ' beads. ' + x + (x === 1 ? ' is' : ' are') + ' blue. The rest are orange. How many are orange?'
        : x + ' + ? = ' + goal,
      goal - x,
      x + ' + ' + (goal - x) + ' = ' + goal,
      undefined,
      'dots',
      [x, goal - x],
    ]
  })
}
for (const [g, max] of [
  [1, 5],
  [2, 10],
  [2, 20],
  [3, 100],
  [4, 1000],
  [5, 10000],
  [5, 1000000],
]) {
  for (const op of ['add', 'sub']) {
    const plus = op === 'add'
    for (const mode of ['compute', 'start', 'change', 'compare'] as const) {
      const name = {
        compute: plus ? 'Add' : 'Subtract',
        start: 'Find initial amount',
        change: 'Find change',
        compare: 'Compare groups',
      }[mode]
      add(
        op,
        // Working out an unknown start or a difference comes after plain adding and taking away.
        mode === 'start' || mode === 'compare' ? Math.max(g, 2) : g,
        mode + max,
        name + ' · ' + (plus ? 'joining' : 'taking away') + ' within ' + max,
        plus
          ? 'Join the parts to find the total. Subtract a part to find its partner.'
          : 'Start minus the loss gives the rest. Add back the loss to undo it.',
        (n, s) => {
          const total = n(Math.floor(max / 2) + 1, max),
            part = n(1, total - 1)
          const a = plus ? total - part : total,
            b = part,
            c = plus ? total : total - part
          const sign = plus ? ' + ' : ' − ',
            eq = a + sign + b + ' = ' + c
          if (mode === 'compare')
            return [
              s
                ? 'The red team has ' +
                  many(a, 'flag') +
                  '. The blue team has ' +
                  (plus
                    ? b + ' more than the red team. How many flags does the blue team have?'
                    : many(b, 'flag') + '. How many more flags does the red team have?')
                : plus
                  ? 'What number is ' + b + ' more than ' + a + '?'
                  : 'How many more is ' + a + ' than ' + b + '?',
              c,
              eq,
            ]
          const j = mode === 'start' ? 0 : mode === 'change' ? 1 : 2
          const v = [a, b, c],
            holes = v.map((x, i) => (j === i ? '?' : x))
          const verb = plus ? 'got' : 'lost'
          const story =
            j === 2
              ? 'Sam had ' + many(a, 'bead') + '. Sam ' + verb + ' ' + b + (plus ? ' more' : '') + '. How many beads does Sam have now?'
              : j === 1
                ? 'Sam had ' + many(a, 'bead') + '. Sam ' + verb + ' some and now has ' + c + '. How many beads did Sam ' + (plus ? 'get?' : 'lose?')
                : 'Sam had some beads. Sam ' + verb + ' ' + b + (plus ? ' more' : '') + ' and now has ' + c + '. How many beads did Sam have at first?'
          return [s ? story : holes[0] + sign + holes[1] + ' = ' + holes[2], v[j], eq]
        },
      )
    }
  }
}
for (let f = 1; f <= 12; f++) {
  const g = f === 2 || f === 5 || f === 10 ? 3 : f <= 10 ? 4 : 5
  for (const mode of ['rows', 'factor', 'share', 'groups'] as const) {
    const mult = mode === 'rows' || mode === 'factor'
    const name = {
      rows: 'Multiply by ',
      factor: 'Missing factor with ',
      share: 'Share equally among ',
      groups: 'Make groups of ',
    }[mode]
    add(
      mult ? 'times' : 'divide',
      g,
      mode + f,
      name + f,
      'Draw ' + many(f, 'row') + '. Each row has the same number. Multiplication checks division.',
      (n, s) => {
        const x = n(1, 12),
          v = x * f,
          why = f + ' × ' + x + ' = ' + v + ', so ' + v + ' ÷ ' + f + ' = ' + x + '.'
        if (mode === 'rows')
          return [s ? (f === 1 ? 'There is 1 row with ' : 'There are ' + f + ' rows with ') + many(x, 'block') + (f === 1 ? '. How many blocks in all?' : ' in each row. How many blocks in all?') : f + ' × ' + x + ' = ?', v, why, undefined, 'grid', [f, x]]
        if (mode === 'factor')
          return [
            s ? 'Share ' + many(v, 'sticker') + ' equally into ' + many(f, 'pack') + '. How many stickers are in each pack?' : f + ' × ? = ' + v,
            x,
            why,
            undefined,
            'grid',
            [f, x],
          ]
        if (mode === 'groups')
          return [
            s ? 'You have ' + many(v, 'apple') + '. You put ' + f + ' in each bag. How many bags do you fill?' : 'How many groups of ' + f + ' are in ' + v + '?',
            x,
            why,
          ]
        return [
          s ? 'Share ' + many(v, 'apple') + ' equally among ' + many(f, 'friend') + '. How many are for each one?' : v + ' ÷ ' + f + ' = ?',
          x,
          why,
          undefined,
          'grid',
          [f, x],
        ]
      },
    )
  }
}
for (const [i, label] of [
  'ones',
  'tens',
  'hundreds',
  'thousands',
  'ten thousands',
  'hundred thousands',
  'millions',
  'tenths',
  'hundredths',
  'thousandths',
].entries()) {
  const power = i < 7 ? i : 6 - i,
    unit = 10 ** power,
    g = [2, 2, 3, 4, 5, 5, 5, 5, 5, 6][i],
    area = i < 7 ? 'place' : 'decimal'
  for (const mode of ['digit', 'value', 'build', 'shift', 'round'] as const) {
    if (mode === 'round' && power === -3) continue
    const action = {
      digit: 'Read the digit',
      value: 'Value of a digit',
      build: 'Compose units',
      shift: 'Move one place',
      round: 'Round',
    }[mode]
    add(
      area,
      mode === 'round' ? Math.max(g, power < 0 || i === 0 ? 6 : i > 2 ? 5 : 4) : Math.max(g, mode === 'shift' ? 5 : g),
      mode + i,
      action + ' · ' + label,
      mode === 'round'
        ? 'Look one place to the right. Five or more rounds up.'
        : 'Each place is worth ten of the place to its right. Multiply the digit by its unit.',
      (n, s) => {
        const digit = n(1, 9),
          top = n(1, 8),
          t = n(1, 9),
          // Reading a digit: 45 for the tens, 457 for the hundreds, and never a decimal among whole numbers.
          reads = i < 7 && (mode === 'digit' || mode === 'value')
        let x = (10 * top + digit) * unit + (power === -3 ? 0 : (t * unit) / 10)
        if (reads) x = i ? digit * unit + t * (unit / 10) + (i > 1 ? n(0, unit / 10 - 1) : 0) : 10 * top + digit
        const reading = [...fmt(x)].map(Number).filter((v) => !Number.isNaN(v))
        const y = fmt(x),
          v = fmt(unit),
          name = [
            'whole number',
            'ten',
            'hundred',
            'thousand',
            'ten thousand',
            'hundred thousand',
            'million',
            'tenth',
            'hundredth',
            'thousandth',
          ][i],
          prefix = s ? 'A sign says ' + y + '. ' : 'Look at ' + y + '. '
        const why = digit + ' × ' + v + ' = ' + fmt(digit * unit)
        if (mode === 'round')
          return [
            s ? 'What is ' + y + ' rounded to the nearest ' + name + '?' : 'Round ' + y + ' to the nearest ' + name + '.',
            Math.round(x / unit + 1e-8) * unit,
            'The next digit is ' + t + '. ' + (t < 5 ? 'Keep' : 'Increase') + ' the target digit.',
            [Math.floor(x / unit + 1e-8) * unit, Math.floor(x / unit + 1e-8) * unit + unit, x, Math.round(x / unit / 10 + 1e-8) * unit * 10],
          ]
        if (mode === 'digit') return [prefix + 'Which digit is in the ' + label + ' place?', digit, why, reading]
        if (mode === 'value') return [prefix + 'What is the value of the digit in the ' + label + ' place?', digit * unit, why, [digit, digit * unit * 10, (digit * unit) / 10].filter((v) => i > 6 || Number.isInteger(v))]
        if (mode === 'shift')
          return [
            s ? 'What number is 10 times as much as ' + fmt(digit * unit) + '?' : fmt(digit * unit) + ' × 10 = ?',
            10 * digit * unit,
            'Move all digits one place left to get ' + fmt(10 * digit * unit) + '.',
            [digit * unit, 100 * digit * unit, digit * unit + 10],
          ]
        return [
          s ? 'What number is the same as ' + (top * 10 + digit) + ' ' + label + '?' : top * 10 + digit + ' × ' + v + ' = ?',
          (top * 10 + digit) * unit,
          top * 10 + digit + ' groups of ' + v + ' make ' + fmt((top * 10 + digit) * unit) + '.',
          i ? [(top * 10 + digit) * unit * 10, ((top * 10 + digit) * unit) / 10, top * 10 + digit] : undefined,
        ]
      },
    )
  }
}
for (const [digits, g] of [
  [1, 5],
  [2, 6],
  [3, 7],
]) {
  const scale = 10 ** digits
  for (const op of ['+', '−', '×', '÷', 'compare', 'fraction', 'difference', 'total']) {
    add(
      'decimal',
      g,
      op + digits,
      (
        {
          '+': 'Add',
          '−': 'Subtract',
          '×': 'Multiply',
          '÷': 'Divide',
          compare: 'Compare',
          fraction: 'Fraction to decimal',
          difference: 'Difference',
          total: 'Add three numbers',
        } as Record<string, string>
      )[op] +
        ' · ' +
        many(digits, 'decimal place'),
      'Use whole numbers of the smallest place. Put the decimal point back after calculating.',
      (n, s) => {
        // A shaded part of one square is less than the whole of it.
        const a = op === 'fraction' ? n(1, scale - 1) : n(20, 99),
          b = n(2, 18),
          x = fmt(a / scale),
          y = fmt(b / scale)
        const why = 'One unit is ' + fmt(1 / scale) + '. '
        switch (op) {
          case 'compare':
            return ['Which number is greater, ' + (s ? y + ' or ' + x : x + ' or ' + y) + '?', x, why + a + ' units exceed ' + b + '.', [x, y]]
          case 'fraction':
            return [
              s
                ? 'A square is cut into ' + scale + ' equal parts. ' + a + (a === 1 ? ' part is' : ' parts are') + ' shaded. What is the shaded amount as a decimal?'
                : 'Write ' + a + '/' + scale + ' as a decimal.',
              a / scale,
              why + a + ' units give ' + x + '.',
              [(a / scale) * 10, a / scale / 10, a],
            ]
          case '×':
            return [
              s ? b + ' strips are each ' + x + ' meters long. How many meters is that in all?' : x + ' × ' + b + ' = ?',
              (a * b) / scale,
              why + a + ' × ' + b + ' = ' + a * b + ' units.',
            ]
          case '÷':
            return [
              s
                ? 'A rope is ' + fmt((a * b) / scale) + ' meters long. It is cut into ' + b + ' equal pieces. How many meters long is each piece?'
                : fmt((a * b) / scale) + ' ÷ ' + b + ' = ?',
              a / scale,
              why + a * b + ' ÷ ' + b + ' = ' + a + ' units.',
            ]
          case 'difference':
            return [
              s
                ? 'Ana runs ' + x + ' km. Ben runs ' + y + ' km. How many more kilometers does Ana run?'
                : 'What is the difference between ' + x + ' and ' + y + '?',
              (a - b) / scale,
              why + a + ' − ' + b + ' = ' + (a - b) + ' units.',
            ]
          case 'total':
            return [
              s
                ? 'A trail has three parts. They are ' + x + ' km, ' + y + ' km and ' + y + ' km long. How many kilometers long is the whole trail?'
                : x + ' + ' + y + ' + ' + y + ' = ?',
              (a + 2 * b) / scale,
              why + a + ' + ' + 2 * b + ' = ' + (a + 2 * b) + ' units.',
            ]
          default:
            return [
              s
                ? 'A tank has ' + x + ' liters of water. You ' + (op === '+' ? 'add ' : 'take out ') + many(y, 'liter') + '. How many liters are in the tank now?'
                : x + ' ' + op + ' ' + y + ' = ?',
              (op === '+' ? a + b : a - b) / scale,
              why + a + ' ' + op + ' ' + b + ' gives ' + (op === '+' ? a + b : a - b) + ' units.',
            ]
        }
      },
    )
  }
}
for (const d of [2, 3, 4, 5, 6, 8, 10, 12]) {
  const base = d <= 4 ? 3 : 4
  const names = ['halves', 'thirds', 'fourths', 'fifths', 'sixths', '', 'eighths', '', 'tenths', '', 'twelfths'][d - 2]
  const label = [
    'Count parts',
    'Fraction of a set',
    'Complete the whole',
    'Scale a fraction',
    'Reduce a fraction',
    'Add parts',
    'Subtract parts',
    'Compare shares',
    'Improper to mixed',
    'Mixed to improper',
    'Multiply by a whole',
    'Divide by a unit fraction',
  ]
  for (const [i, action] of label.entries()) {
    add(
      'fraction',
      [base, 4, 4, 5, 5, 5, 5, 4, 5, 5, 5, 6][i],
      i + 'of' + d,
      action + ' · ' + names,
      [
        'The bottom tells equal parts per whole. Count all the selected parts.',
        'Divide by the denominator first. Then multiply by the numerator.',
        'A whole has matching top and bottom numbers. Subtract the known parts.',
        'Multiply both numbers by the same factor.',
        'Divide top and bottom by the same factor.',
        'Keep the common unit and add the top numbers.',
        'Keep the common unit and subtract the top numbers.',
        'Equal denominators mean equal pieces. Compare the numerators.',
        'Divide the top by the bottom. The remainder counts extra pieces.',
        'Multiply whole units by parts per whole. Add the extra pieces.',
        'Multiply the numerator. The denominator still names the pieces.',
        'Count how many small parts fit in each whole.',
      ][i],
      (n, s) => {
        const a = n(1, d - 1),
          b = n(2, 8),
          c = n(1, d),
          f = a + '/' + d,
          t = a + b * d,
          ctx = s ? 'Each pie is cut into ' + d + ' equal slices. ' : ''
        switch (i) {
          case 0:
            return [
              ctx +
                (s
                  ? 'You eat ' + many(c, 'slice') + '. What fraction of one pie do you eat?'
                  : 'What fraction of the circle is blue?'),
              c + '/' + d,
              c + ' out of ' + d + ' equal parts are blue.',
              [c + '/' + d, c + 1 + '/' + d, c + '/' + (d + 1)],
              'slice',
              [d, c],
            ]
          case 1:
            return [
              s ? 'A class has ' + d * b + ' children. ' + f + ' of them walk to school. How many children walk?' : 'What is ' + f + ' of ' + d * b + '?',
              a * b,
              d * b + ' ÷ ' + d + ' × ' + a + ' = ' + a * b,
            ]
          case 2:
            return [
              ctx + (s ? 'You eat ' + many(a, 'slice') + ' of one pie. How many slices are left?' : f + ' + ?/' + d + ' = 1'),
              d - a,
              d + ' − ' + a + ' = ' + (d - a),
              undefined,
              'slice',
              [d, a],
            ]
          case 3:
            return [
              (s ? 'These fractions are equal. What is the missing number? ' : '') + f + ' = ?/' + d * b,
              a * b,
              'Multiply both by ' + b + ' to get ' + a * b + '/' + d * b + '.',
            ]
          case 4:
            return [
              (s ? 'These fractions are equal. What is the missing number? ' : '') + a * b + '/' + d * b + ' = ?/' + d,
              a,
              'Divide both by ' + b + ' to get ' + f + '.',
            ]
          case 5:
            return [
              ctx + (s ? 'You eat ' + many(a, 'slice') + '. A friend eats ' + many(c, 'slice') + '. How many slices do you eat together?' : f + ' + ' + c + '/' + d + ' = ?/' + d),
              a + c,
              a + ' + ' + c + ' = ' + (a + c) + ' parts.',
            ]
          case 6:
            return [
              ctx + (s ? 'There are ' + t + ' slices. You eat ' + a + '. How many slices are left?' : t + '/' + d + ' − ' + f + ' = ?/' + d),
              t - a,
              t + ' − ' + a + ' = ' + (t - a) + ' parts.',
            ]
          case 7: {
            const v = a === 1 || n(0, 1) ? a + 1 : a - 1
            return [
              (s ? 'Which is more of the same cake, ' : 'Which fraction is greater, ') + f + ' or ' + v + '/' + d + '?',
              Math.max(v, a) + '/' + d,
              'Compare ' + a + ' and ' + v + ' pieces of equal size.',
              [f, v + '/' + d],
            ]
          }
          case 8:
            return [
              ctx + (s ? 'There are ' + t + ' slices. How many whole pies can you make?' : 'How many wholes are in ' + t + '/' + d + '?'),
              b,
              t + ' = ' + b + ' × ' + d + ' + ' + a,
            ]
          case 9:
            return [
              ctx + (s
                  ? 'There are ' + b + ' whole pies and ' + many(a, 'extra slice') + '. How many slices are there in all?'
                  : b + ' + ' + f + ' = ?/' + d),
              t,
              b + ' × ' + d + ' + ' + a + ' = ' + t,
            ]
          case 10:
            return [
              ctx + (s ? b + ' friends each eat ' + f + ' of a pie. How many slices do they eat in all?' : b + ' × ' + f + ' = ?/' + d),
              a * b,
              b + ' × ' + a + ' = ' + a * b + ' parts.',
            ]
          default:
            return [
              ctx + (s ? 'How many slices are in ' + b + ' pies?' : b + ' ÷ 1/' + d + ' = ?'),
              b * d,
              b + ' groups of ' + d + ' pieces give ' + b * d + '.',
            ]
        }
      },
    )
  }
}
for (const [p, q] of [
  [2, 3],
  [3, 4],
  [4, 5],
  [2, 5],
  [3, 5],
  [5, 6],
  [4, 9],
  [5, 8],
]) {
  for (const op of ['+', '−', '×', '÷']) {
    add(
      'fraction',
      op === '÷' ? 7 : 6,
      op + p + 'by' + q,
      { '+': 'Add', '−': 'Subtract', '×': 'Multiply', '÷': 'Divide' }[op] + ' fractions · bottoms ' + p + ' and ' + q,
      op === '÷'
        ? 'Flip the second fraction and multiply.'
        : op === '×'
          ? 'Multiply tops together and bottoms together.'
          : 'Use the product of the denominators as a shared unit.',
      (n, s) => {
        const a = n(1, p - 1),
          b = n(1, q - 1),
          x = a + '/' + p,
          y = b + '/' + q
        const num = op === '+' ? a * q + b * p : op === '−' ? Math.abs(a * q - b * p) : op === '×' ? a * b : a * q,
          den = op === '÷' ? p * b : p * q
        const eq = op === '−' && a * q < b * p ? y + ' − ' + x : x + ' ' + op + ' ' + y
        const expr =
          op === '÷'
            ? x + ' × ' + q + '/' + b
            : op === '×'
              ? eq
              : Math.max(a * q, b * p) + '/' + den + ' ' + op + ' ' + Math.min(a * q, b * p) + '/' + den
        return [(s ? 'What is the missing top number? ' : '') + eq + ' = ?/' + den, num, expr + ' = ' + num + '/' + den]
      },
    )
  }
}
const conversions: [string, string, string, number, number][] = [
  ['measure', 'metre', 'centimetre', 100, 3],
  ['measure', 'centimetre', 'millimetre', 10, 4],
  ['measure', 'kilometre', 'metre', 1000, 5],
  ['measure', 'kilogram', 'gram', 1000, 4],
  ['measure', 'litre', 'millilitre', 1000, 4],
  ['measure', 'foot', 'inch', 12, 3],
  ['measure', 'yard', 'foot', 3, 4],
  ['measure', 'mile', 'yard', 1760, 6],
  ['measure', 'pound', 'ounce', 16, 5],
  ['measure', 'gallon', 'quart', 4, 5],
  ['measure', 'quart', 'pint', 2, 5],
  ['measure', 'pint', 'cup', 2, 5],
  ['time', 'week', 'day', 7, 2],
  ['time', 'day', 'hour', 24, 3],
  ['time', 'hour', 'minute', 60, 3],
  ['time', 'minute', 'second', 60, 4],
  ['time', 'year', 'month', 12, 3],
  ['time', 'decade', 'year', 10, 4],
  ['money', 'dollar', 'cent', 100, 3],
  ['money', 'quarter', 'cent', 25, 3],
  ['money', 'dime', 'cent', 10, 2],
  ['money', 'nickel', 'cent', 5, 2],
]
/** Ids keep the first spelling: progress is saved under them. */
const spelled = (unit: string) => unit.replace('metre', 'meter').replace('litre', 'liter')
const plural = (unit: string) => (unit === 'foot' ? 'feet' : unit === 'inch' ? 'inches' : unit + 's')
for (const [area, unit, small, k, g] of conversions) {
  const l = plural(spelled(unit)),
    r = plural(spelled(small)),
    rule = 'One ' + spelled(unit) + ' equals ' + k + ' ' + r + '. '
  for (const dir of ['to', 'from', 'mixed']) {
    add(
      area,
      g + (dir === 'mixed' ? 1 : 0),
      unit + dir,
      dir === 'mixed' ? 'Combine ' + l + ' and ' + r : dir === 'to' ? l + ' to ' + r : r + ' to ' + l,
      rule + (dir === 'from' ? 'Divide into equal groups.' : 'Multiply first, then include any extra units.'),
      (n, s) => {
        const a = n(2, 9),
          b = dir === 'mixed' ? n(1, k - 1) : 0,
          v = a * k + b
        return [
          dir === 'from'
            ? s
              ? 'How many ' + l + ' are the same as ' + v + ' ' + r + '?'
              : v + ' ' + r + ' = ? ' + l
            : s
              ? 'How many ' + r + ' are in ' + a + ' ' + l + (b ? ' and ' + b + ' ' + (b === 1 ? spelled(small) : r) : '') + '?'
              : a + ' ' + l + (b ? ' and ' + b + ' ' + (b === 1 ? spelled(small) : r) : '') + ' = ? ' + r,
          dir === 'from' ? a : v,
          rule + a + ' × ' + k + (b ? ' + ' + b : '') + ' = ' + v,
          // Using ten instead of the real number of units, or adding where it should multiply.
          dir === 'from' ? [a * 10, a + 1, v - k] : dir === 'to' ? [a * (k === 10 ? 100 : 10), a + k, v + k] : [a + b, v - b, a * 10 + b],
        ]
      },
    )
  }
}
for (const p of [5, 10, 20, 25, 30, 40, 50, 60, 75, 80, 90, 100]) {
  for (const kind of ['part', 'whole', 'discount'] as const) {
    add(
      'ratio',
      7,
      kind + p,
      { part: 'Find ', whole: 'Find the total from ', discount: 'Sale price after ' }[kind] + p + '%',
      kind === 'whole'
        ? 'Divide the amount by the percent number and multiply by 100.'
        : 'One percent is one hundredth. Multiply by the percent number.' +
            (kind === 'discount' ? ' Subtract the discount.' : ''),
      (n, s) => {
        const x = n(1, 12),
          a = x * 100,
          b = x * p
        if (kind === 'part')
          return [s ? a + ' people voted. ' + p + '% of them chose blue. How many people chose blue?' : 'What is ' + p + '% of ' + a + '?', b, a + ' ÷ 100 × ' + p + ' = ' + b, [a - b, p, b * 10]]
        if (kind === 'whole')
          return [
            s ? p + '% of the seats in a hall are taken. That is ' + b + ' seats. How many seats are in the hall?' : p + '% of what number is ' + b + '?',
            a,
            b + ' ÷ ' + p + ' × 100 = ' + a,
            [b * 10, b + p, b + 100],
          ]
        return [
          s ? 'A bike costs $' + a + '. It is on sale for ' + p + '% off. How many dollars do you pay?' : 'Take ' + p + '% off ' + a + '. What number is left?',
          a - b,
          'Save ' + b + '. Pay ' + a + ' − ' + b + ' = ' + (a - b) + '.',
          [b, a - p, a + b],
        ]
      },
    )
  }
}
for (const [i, shape] of ['triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'nonagon', 'decagon'].entries()) {
  const count = i + 3
  for (const mode of ['perimeter', 'side', 'angle', 'symmetry'] as const) {
    add(
      'geometry',
      mode === 'angle' ? 8 : mode === 'symmetry' ? 5 : 4,
      mode + count,
      'Regular ' + shape + ' · ' + { perimeter: 'perimeter', side: 'side length', angle: 'outside angle', symmetry: 'lines of symmetry' }[mode],
      'A regular ' +
        shape +
        ' has ' +
        count +
        ' equal sides and angles. ' +
        (mode === 'angle'
          ? 'Divide one full turn among all the corners.'
          : mode === 'symmetry'
            ? 'Each axis passes through the center. Think about which corners and sides match.'
            : 'The perimeter is the sum of all the side lengths.'),
      (n, s) => {
        const a = n(2, 15),
          p = count * a,
          who = (s ? 'A tile is' : 'This is') + ' a regular ' + shape + ', so all its sides are the same length. '
        switch (mode) {
          case 'perimeter':
            return [
              who + 'Each side is ' + a + ' cm. How many centimeters is it all the way around?',
              p,
              count + ' × ' + a + ' = ' + p,
              [count + a, p - a, p + a],
              'shape',
              [count],
            ]
          case 'side':
            return [
              who + 'It is ' + p + ' cm all the way around. How many centimeters long is each side?',
              a,
              p + ' ÷ ' + count + ' = ' + a,
              undefined,
              'shape',
              [count],
            ]
          case 'angle':
            return [
              (s ? 'You walk' : 'An ant walks') + ' around the edge of a regular ' + shape + ' and turn' + (s ? '' : 's') + ' the same amount at each corner. How many degrees is each turn?',
              360 % count === 0 ? 360 / count : '360/7',
              '360 divided by ' + count + ' gives the exterior turn.',
              count === 7 ? ['360/7', '180/7', '360/5'] : undefined,
              'shape',
              [count],
            ]
          default:
            return [
              (s ? 'In how many different ways can you fold a regular ' + shape + ' so both halves match?' : 'How many lines of symmetry does a regular ' + shape + ' have?'),
              count,
              'A regular polygon has one symmetry axis per side in total.',
              undefined,
              'shape',
              [count],
            ]
        }
      },
    )
  }
}
for (const [i, label] of [
  'Rectangle area',
  'Rectangle width',
  'Rectangle perimeter',
  'Rectangle missing side',
  'Triangle area',
  'Triangle height',
  'Parallelogram area',
  'Trapezoid area',
  'Prism volume',
  'Prism height',
  'Box surface area',
  'Cube surface area',
  'Square side from area',
  'L-shaped floor',
  'Right triangle angle',
  'Straight line angle',
  'Around a point',
  'Triangle angle sum',
  'Coordinate distance east',
  'Coordinate distance north',
  'Reflect across y-axis',
  'Reflect across x-axis',
  'Circle circumference',
  'Circle area',
].entries()) {
  add(
    i < 14 ? 'measure' : 'geometry',
    [4, 4, 4, 4, 7, 7, 7, 7, 6, 6, 7, 7, 6, 5, 6, 5, 5, 7, 6, 6, 7, 7, 8, 8][i],
    'space' + i,
    label,
    [
      'Multiply length by width.',
      'Divide area by the known length.',
      'Double the sum of adjacent lengths.',
      'Halve the perimeter, then subtract the known length.',
      'Halve the product of base and height.',
      'Double the area before dividing by the base.',
      'Multiply base by perpendicular height.',
      'Average the parallel sides and multiply by height.',
      'Stack layers of length times width.',
      'Divide volume by base area.',
      'Double the areas of the three different face pairs.',
      'There are six square faces.',
      'Which number times itself gives the area?',
      'Subtract the missing rectangle.',
      'The two acute angles add to 90°.',
      'Angles on a line add to 180°.',
      'A complete turn is 360°.',
      'All three interior angles sum to 180°.',
      'Find the gap between x values.',
      'Find the gap between y values.',
      'Keep y and reverse the sign of x.',
      'Keep x and reverse the sign of y.',
      'Multiply diameter by π.',
      'Multiply π by the radius squared.',
    ][i],
    (n) => {
      const a = n(3, 10) * 2,
        b = n(2, 6),
        c = i === 7 ? b + n(1, 3) : n(2, 5),
        v = a * b,
        w = a * b * c,
        x = n(1, 8) * 10,
        y = n(1, 8) * 10
      const rows: [string, number, string, Figure][] = [
        ['A rectangle is ' + a + ' cm long and ' + b + ' cm wide. What is its area in square centimeters?', v, a + ' × ' + b, ['rect', a, b]],
        ['A rectangle has an area of ' + v + ' square centimeters. It is ' + a + ' cm long. How many centimeters wide is it?', b, v + ' ÷ ' + a, ['rect', a, '?', 'area ' + v]],
        ['A rectangle is ' + a + ' cm long and ' + b + ' cm wide. How many centimeters is it all the way around?', 2 * (a + b), '2 × (' + a + ' + ' + b + ')', ['rect', a, b]],
        ['A rectangle is ' + 2 * (a + b) + ' cm all the way around. It is ' + b + ' cm wide. How many centimeters long is it?', a, 2 * (a + b) + ' ÷ 2 − ' + b, ['rect', '?', b]],
        ['A triangle has a base of ' + a + ' cm and a height of ' + b + ' cm. What is its area in square centimeters?', v / 2, a + ' × ' + b + ' ÷ 2', ['triangle', a, b]],
        ['A triangle has an area of ' + v / 2 + ' square centimeters. Its base is ' + a + ' cm. How many centimeters high is it?', b, v / 2 + ' × 2 ÷ ' + a, ['triangle', a, '?', 'area ' + v / 2]],
        ['A parallelogram has a base of ' + a + ' cm and a height of ' + b + ' cm. What is its area in square centimeters?', v, a + ' × ' + b, ['parallelogram', a, b]],
        [
          'The parallel sides of a trapezoid are ' + b + ' cm and ' + c + ' cm. Its height is ' + a + ' cm. What is its area in square centimeters?',
          ((b + c) * a) / 2,
          '(' + b + ' + ' + c + ') × ' + a + ' ÷ 2',
          ['trapezoid', Math.max(b, c), a, '', Math.min(b, c)],
        ],
        ['A box is ' + a + ' cm long, ' + b + ' cm wide and ' + c + ' cm high. What is its volume in cubic centimeters?', w, v + ' × ' + c, ['box', a, b, c]],
        ['A box has a volume of ' + w + ' cubic centimeters. It is ' + a + ' cm long and ' + b + ' cm wide. How many centimeters high is it?', c, w + ' ÷ ' + v, ['box', a, b, '?']],
        [
          'A closed box is ' + a + ' cm long, ' + b + ' cm wide and ' + c + ' cm high. What is the total area of all six faces in square centimeters?',
          2 * (v + a * c + b * c),
          '2 × (' + v + ' + ' + a * c + ' + ' + b * c + ')',
          ['box', a, b, c],
        ],
        ['Each edge of a cube is ' + a + ' cm long. What is the total area of all six faces in square centimeters?', 6 * a * a, '6 × ' + a + ' × ' + a, ['box', a, a, a]],
        ['A square has an area of ' + a * a + ' square centimeters. How many centimeters long is each side?', a, '√' + a * a, ['square', '?', '?', 'area ' + a * a]],
        [
          'A floor is ' + a + ' m long and ' + (b + c) + ' m wide, with one corner cut out. The missing corner is 2 m by ' + b + ' m. What is the area of the floor in square meters?',
          a * (b + c) - 2 * b,
          a * (b + c) + ' − ' + 2 * b,
          ['floor', a, b + c, 2, b],
        ],
        ['One angle of a right triangle is 90°. Another angle is ' + x + '°. How many degrees is the third angle?', 90 - x, '90 − ' + x, ['right', x + '°', '?']],
        ['Two angles together make a straight line. One is ' + x + '°. How many degrees is the other?', 180 - x, '180 − ' + x, ['straight', x + '°', '?']],
        [
          'A full turn is 360°. You turn ' + x + '° and then ' + y + '° more the same way. How many more degrees finish the full turn?',
          360 - x - y,
          '360 − ' + (x + y),
          ['turn', x + '°', y + '°', '?'],
        ],
        ['Two angles of a triangle are ' + x + '° and ' + y + '°. How many degrees is the third angle?', 180 - x - y, '180 − ' + (x + y), ['angles', x + '°', y + '°', '?']],
        ['How many units is it from point A (−' + a + ', ' + c + ') to point B (' + b + ', ' + c + ')?', a + b, b + ' − (−' + a + ')', ['plane', -a, c, b, c]],
        ['How many units is it from point A (' + c + ', −' + a + ') to point B (' + c + ', ' + b + ')?', a + b, b + ' − (−' + a + ')', ['plane', c, -a, c, b]],
        ['Point A is at (' + a + ', ' + b + '). Reflect it across the y-axis. What is the new x-coordinate?', -a, '0 − ' + a, ['plane', a, b]],
        ['Point A is at (' + a + ', ' + b + '). Reflect it across the x-axis. What is the new y-coordinate?', -b, '0 − ' + b, ['plane', a, b]],
        ['A circle has a radius of ' + a + ' cm. How many centimeters is it all the way around? Use 3.14 for π.', 6.28 * a, '3.14 × ' + 2 * a, ['circle', a]],
        ['A circle has a radius of ' + a + ' cm. What is its area in square centimeters? Use 3.14 for π.', 3.14 * a * a, '3.14 × ' + a * a, ['circle', a]],
      ]
      const [text, answer, work, figure] = rows[i]
      // The answers of a mixed-up rule: area for perimeter, a forgotten half, a lost sign.
      const mixed: Record<number, number[]> = {
        0: [2 * (a + b), a + b, v + a],
        1: [v - a, b + 2, a],
        2: [v, a + b, 2 * a + b],
        3: [2 * a, a + b, a + 2 * b],
        4: [v, a + b, v / 4],
        5: [b / 2, b * 2, b + 2],
        6: [2 * (a + b), v / 2, a + b],
        7: [(b + c) * a, b * c, b + c + a],
        8: [a + b + c, v, 2 * w],
        9: [c * 2, c + 2, v],
        10: [w, v + a * c + b * c, 4 * v],
        11: [a * a, 4 * a * a, a * a * a],
        12: [a * 2, (a * a) / 4, a * 4],
        13: [a * (b + c), 2 * b, a * (b + c) + 2 * b],
        14: [180 - x, x, 100 - x],
        15: [90 - x, x, 360 - x],
        16: [180 - x - y, x + y, 360 - x],
        17: [x + y, 180 - x, 360 - x - y],
        18: [Math.abs(a - b), a, a + b + c],
        19: [Math.abs(a - b), a, a + b + c],
        20: [a, -b, b],
        21: [b, -a, a],
        22: [3.14 * a, 3.14 * a * a, 12.56 * a],
        23: [6.28 * a, 3.14 * 2 * a * a, 3.14 * a],
      }
      return [text, answer, work + ' = ' + fmt(answer), mixed[i], undefined, undefined, { figure }]
    },
  )
}
for (const [a, b] of [
  [1, 2],
  [2, 3],
  [3, 4],
  [2, 5],
  [3, 5],
  [4, 7],
]) {
  for (const mode of ['scale', 'split', 'combine'] as const) {
    add(
      'ratio',
      7,
      mode + a + b,
      { scale: 'Find the other part', split: 'Split a total', combine: 'Find the total' }[mode] + ' · ' + a + ' to ' + b,
      'A batch has ' + a + ' red and ' + b + ' blue parts. Divide the known amount by its part count.',
      (n, s) => {
        const k = n(2, 12),
          r = a * k,
          t = (a + b) * k
        return [
          (s ? 'A paint mix uses ' : 'A pattern uses ') +
            many(a, 'red ' + (s ? 'drop' : 'tile')) +
            ' for every ' +
            many(b, 'blue ' + (s ? 'drop' : 'tile')) +
            '. There are ' +
            (mode === 'split' ? t + ' ' + (s ? 'drops' : 'tiles') + ' in all. How many are red?' : r + ' red ' + (s ? 'drops' : 'tiles') + '. How many ' + (mode === 'scale' ? 'are blue?' : (s ? 'drops' : 'tiles') + ' are there in all?')),
          mode === 'split' ? r : mode === 'scale' ? b * k : t,
          k + ' batches give ' + r + ' red and ' + b * k + ' blue, ' + t + ' total.',
          [r, b * k, t, r + b - a].filter((v) => v > 0),
        ]
      },
    )
  }
}
for (const [digits, g] of [
  [2, 5],
  [3, 5],
  [4, 6],
]) {
  for (const width of [1, 2]) {
    for (const kind of ['product', 'quotient', 'remainder'] as const) {
      const times = kind === 'product'
      add(
        times ? 'times' : 'divide',
        Math.max(g, width === 2 ? 6 : 5),
        kind + digits + width,
        { product: 'Multiply', quotient: 'Divide', remainder: 'Find the remainder' }[kind] + ' · ' + digits + ' digits by ' + width,
        'Break the larger number into place values. Check that dividend = divisor × quotient + remainder.',
        (n, s) => {
          const f = n(width === 1 ? 2 : 11, width === 1 ? 9 : 39),
            x = n(Math.max(f, 10 ** (digits - 1)), 10 ** digits - f),
            left = kind === 'remainder' ? n(1, f - 1) : 0
          const v = times ? x : Math.ceil((x - left) / f),
            total = v * f + left
          if (times)
            return [
              s ? f + ' buses each travel ' + x + ' km. How many kilometers do they travel in all?' : x + ' × ' + f + ' = ?',
              total,
              Math.floor(x / 10) * 10 + ' × ' + f + ' plus ' + (x % 10) + ' × ' + f + ' gives ' + total + '.',
            ]
          return [
            s
              ? 'You pack ' + total + ' pears. Each box holds ' + f + '. ' + (left ? 'After you fill all the boxes you can, how many pears are left over?' : 'How many boxes do you fill?')
              : left
                ? 'What is the remainder when you divide ' + total + ' by ' + f + '?'
                : total + ' ÷ ' + f + ' = ?',
            left || v,
            total + ' = ' + v + ' × ' + f + ' + ' + left,
          ]
        },
      )
    }
  }
}
for (const minutes of [5, 15, 30, 60, 90]) {
  for (const mode of ['start', 'finish', 'duration']) {
    add(
      'time',
      minutes === 30 || minutes === 60 ? 3 : 4,
      mode + minutes,
      'Find ' + mode + ' · ' + minutes + ' minute steps',
      'Jump by hours first. Each time you cross 60 minutes, trade them for an hour.',
      (n, s) => {
        const a = n(12, 72) * 5,
          d = minutes * n(1, 3),
          b = a + d
        const show = (v: number) => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0')
        const val = mode === 'duration' ? d : mode === 'start' ? a : b
        return [
          mode === 'duration'
            ? s
              ? 'A train ride starts at ' + show(a) + ' and ends at ' + show(b) + '. How many minutes long is the ride?'
              : 'How many minutes are there from ' + show(a) + ' to ' + show(b) + '?'
            : mode === 'start'
              ? s
                ? 'A train ride is ' + d + ' minutes long. It ends at ' + show(b) + '. What time did it start?'
                : 'What time was it ' + d + ' minutes before ' + show(b) + '?'
              : s
                ? 'A train ride starts at ' + show(a) + '. It is ' + d + ' minutes long. What time does it end?'
                : 'What time is it ' + d + ' minutes after ' + show(a) + '?',
          mode === 'duration' ? val : show(val),
          show(a) + ' plus ' + d + ' minutes reaches ' + show(b) + '.',
          mode === 'duration' ? undefined : [show(val), show(val + 5), show(val + 30), show(val - 5)],
          'clock',
          [Math.floor((mode === 'start' ? b : a) / 60), (mode === 'start' ? b : a) % 60],
          { caption: 'The clock shows ' + show(mode === 'start' ? b : a) + '.' },
        ]
      },
    )
  }
}
// Early steps the ladders above skip.
add('number', 1, 'teens', 'Ten and some more', 'Start at ten. Count on.', (n) => {
  const x = n(1, 9)
  return ['What number is 10 and ' + x + ' more?', 10 + x, '10 + ' + x + ' = ' + (10 + x), [x, 10, 9 + x], undefined, undefined, { show: repeat(10 + x) }]
})
for (const [g, digits] of [
  [2, 2],
  [3, 3],
])
  for (const most of [true, false])
    add('number', g, (most ? 'greater' : 'smaller') + digits, (most ? 'Greater' : 'Smaller') + ' of two numbers · ' + digits + ' digits', 'Look at the first digit of each number. If they match, look at the next one.', (n) => {
      // The same digits in another order, so the place of each one decides.
      const x = n(1, 8),
        y = n(x + 1, 9),
        end = digits === 3 ? String(n(0, 9)) : '',
        low = Number('' + x + y + end),
        high = Number('' + y + x + end),
        flip = n(0, 1)
      return [
        'Look at ' + (flip ? low : high) + ' and ' + (flip ? high : low) + '. Which number is ' + (most ? 'greater' : 'smaller') + '?',
        String(most ? high : low),
        high + ' is greater than ' + low + '.',
        [String(low), String(high)],
      ]
    })
for (const more of [true, false])
  add('number', 2, 'ten' + (more ? 'more' : 'less'), more ? 'Ten more' : 'Ten less', 'Only the tens change. The ones stay the same.', (n) => {
    const x = n(11, 89)
    const v = more ? x + 10 : x - 10
    return ['What number is 10 ' + (more ? 'more' : 'less') + ' than ' + x + '?', v, x + (more ? ' + ' : ' − ') + '10 = ' + v, [more ? x + 1 : x - 1, more ? x - 10 : x + 10, x]]
  })
add('add', 2, 'three', 'Add three numbers', 'Look for two numbers that make ten.', (n, s) => {
  const a = n(2, 8),
    b = 10 - a,
    c = n(1, 9),
    order = n(0, 1) ? [a, c, b] : [c, a, b]
  return [
    s ? 'You have ' + order[0] + ' red, ' + order[1] + ' blue and ' + order[2] + ' green beads. How many beads in all?' : order.join(' + ') + ' = ?',
    10 + c,
    a + ' + ' + b + ' = 10 and 10 + ' + c + ' = ' + (10 + c),
    [10, a + c, b + c],
  ]
})
add('algebra', 2, 'same', 'Is it equal?', 'Find the total on each side. Are they the same?', (n) => {
  const a = n(2, 6),
    b = n(1, 6),
    c = n(1, a + b - 1),
    off = n(0, 1)
  const right = a + b - c + off
  return [
    'Are both sides the same? ' + a + ' + ' + b + ' = ' + c + ' + ' + right,
    off ? 'No' : 'Yes',
    a + ' + ' + b + ' is ' + (a + b) + ' and ' + c + ' + ' + right + ' is ' + (c + right) + '.',
    ['Yes', 'No'],
  ]
})
add('money', 3, 'mixedcoins', 'Count mixed coins', 'Count the coins that are worth more first. Then count on.', (n) => {
  const coins = [25, 10, 5, 1].flatMap((v, i) => Array.from({ length: n(i ? 0 : 1, 2) }, () => v))
  if (coins.length < 2) coins.push(10)
  const sum = coins.reduce((x, v) => x + v, 0)
  return ['How many cents in all?', sum, coins.join(' + ') + ' = ' + sum, [coins.length, sum + 5, sum - 5, sum + 10], undefined, undefined, { show: coins.map((v) => v + '¢') }]
})
add('time', 3, 'read5', 'Read a clock to five minutes', 'The long hand counts by fives. The short hand tells the hour.', (n) => {
  const h = n(1, 11),
    m = n(1, 11)
  const show = (hour: number, minute: number) => hour + ':' + String(minute).padStart(2, '0')
  return ['What time is it?', show(h, m * 5), 'The long hand is on ' + m + '. That is ' + m * 5 + ' minutes.', [show(h, m), show(h + 1, m * 5), show(m, h * 5)], 'clock', [h, m * 5]]
})
add('data', 2, 'graphmore', 'Compare on a graph', 'Line up the bars. Count the extra blocks.', (n) => {
  const b = n(1, 5),
    a = b + n(1, 4),
    c = n(1, 5)
  return ['How many more votes did blue get than orange?', a - b, a + ' − ' + b + ' = ' + (a - b), [a, b, a + b], 'chart', [a, b, c], { labels: ['Blue', 'Orange', 'Green'] }]
})
add('geometry', 2, 'sides', 'Count sides', 'Touch each side once.', (n) => {
  const x = n(3, 8)
  return ['How many sides does this shape have?', x, 'It has ' + x + ' sides and ' + x + ' corners.', undefined, 'shape', [x]]
})
function gcd(x: number, y: number): number {
  return y ? gcd(y, x % y) : x
}
const problems: [string, number, string, string, (a: number, b: number, c: number) => [string, number, string, Prompt?]][] = [
  [
    'logic',
    7,
    'Greatest common factor',
    'List factors of both numbers. Choose the largest match.',
    (a, b, c) => [
      'What is the greatest common factor of ' + a * c + ' and ' + b * c + '?',
      gcd(a, b) * c,
      'Their common factors all divide ' + gcd(a, b) * c,
    ],
  ],
  [
    'logic',
    7,
    'Least common multiple',
    'List multiples until both lists meet.',
    (a, b) => [
      'What is the smallest number that is a multiple of both ' + a + ' and ' + b + '?',
      (a * b) / gcd(a, b),
      a * b + ' divided by their greatest common factor ' + gcd(a, b),
    ],
  ],
  [
    'logic',
    5,
    'Factor pairs',
    'Check divisors up to the square root. Each gives one unordered pair.',
    (a, b) => [
      'You have ' + a * b + ' square tiles. How many different rectangles can you make using all of them? A turned rectangle does not count as new.',
      Array.from({ length: Math.floor(Math.sqrt(a * b)) }, (_, i) => i + 1).filter((v) => (a * b) % v === 0).length,
      'Count divisors from 1 through ' + Math.floor(Math.sqrt(a * b)),
    ],
  ],
  [
    'algebra',
    7,
    'Absolute value',
    'Count steps from zero.',
    (a, b) => ['How far is −' + a * b + ' from zero on a number line?', a * b, 'Ignore direction and count steps'],
  ],
  [
    'algebra',
    7,
    'Order of operations',
    'Multiply before adding.',
    (a, b, c) => [a + ' + ' + b + ' × ' + c + ' = ?', a + b * c, a + ' + ' + b * c],
  ],
  [
    'algebra',
    7,
    'Powers',
    'A power tells how many equal factors.',
    (a, b) => [
      a + (b % 2 ? '²' : '³') + ' = ?',
      a ** (b % 2 ? 2 : 3),
      Array(b % 2 ? 2 : 3)
        .fill(a)
        .join(' × '),
    ],
  ],
  [
    'algebra',
    7,
    'Combine like terms',
    'Add the coefficients of the matching variable.',
    (a, b) => [a + 'x + ' + b + 'x = ?x. What is the missing number?', a + b, a + ' + ' + b],
  ],
  [
    'algebra',
    7,
    'Distribute a factor',
    'Multiply both terms inside the parentheses.',
    (a, b) => [a + '(x + ' + b + ') = ' + a + 'x + ?. What is the missing number?', a * b, a + ' × ' + b],
  ],
  [
    'algebra',
    7,
    'Evaluate an expression',
    'Replace the variable with its value before multiplying.',
    (a, b, c) => ['If x = ' + c + ', what is ' + a + 'x − ' + b + '?', a * c - b, a * c + ' − ' + b],
  ],
  [
    'algebra',
    7,
    'Strict inequality',
    'Find the boundary, then move one integer higher.',
    (a, b) => [
      'x + ' + a + ' > ' + (a + b) + '. What is the smallest whole number x can be?',
      b + 1,
      'x must exceed ' + b + ', so choose ' + b + ' + 1',
    ],
  ],
  [
    'algebra',
    8,
    'Negative products',
    'A negative times a positive is negative.',
    (a, b) => ['−' + a + ' × ' + b + ' = ?', -a * b, 'Opposite of ' + a * b],
  ],
  [
    'algebra',
    8,
    'Subtract negatives',
    'Subtracting a negative adds its opposite.',
    (a, b) => ['−' + a + ' − (−' + b + ') = ?', b - a, b + ' − ' + a],
  ],
  [
    'algebra',
    8,
    'Variables on both sides',
    'Subtract matching groups of x from each side.',
    (a, b, c) => [a + 1 + 'x + ' + b + ' = ' + a + 'x + ' + (b + c) + '. What is x?', c, b + c + ' − ' + b],
  ],
  [
    'pattern',
    5,
    'Square numbers',
    'Multiply each position by itself.',
    (a) => ['The pattern is 1, 4, 9, 16 and so on. What is number ' + (a + 3) + ' in the pattern?', (a + 3) ** 2, a + 3 + ' × ' + (a + 3)],
  ],
  [
    'pattern',
    6,
    'Growing differences',
    'Look at the change between consecutive terms.',
    (a) => ['What number comes next? ' + [a, a + 1, a + 3, a + 6].join(', ') + ', ?', a + 10, 'Jumps are 1, 2, 3, then 4. Add 4 to ' + (a + 6)],
  ],
  [
    'pattern',
    7,
    'Linear rule',
    'Multiply the position by the step then add the initial value.',
    (a, b, c) => ['Start at ' + a + '. Add ' + b + ' again and again. What number do you reach after adding ' + c + ' times?', a + b * c, a + ' + ' + b + ' × ' + c],
  ],
  [
    'data',
    3,
    'Scaled picture graph',
    'Multiply the symbol count by the key.',
    (a, b) => ['Each star means ' + b + ' books. How many books are there in all?', a * b, a + ' × ' + b, { show: repeat(a, '★') }],
  ],
  [
    'data',
    4,
    'Survey totals',
    'Add counts from the three groups.',
    (a, b, c) => [
      'Everyone votes once for a pet. Cats get ' + a + ' votes, dogs get ' + b + ' and fish get ' + c + '. How many people vote?',
      a + b + c,
      a + ' + ' + b + ' + ' + c,
    ],
  ],
  [
    'data',
    5,
    'Frequency',
    'Count each matching observation.',
    (a, b, c) => [
      'The scores are ' + [a, b, a, c, b, a].join(', ') + '. How many times does ' + a + ' appear?',
      [a, b, a, c, b, a].filter((x) => x === a).length,
      'Count each ' + a + ' once',
    ],
  ],
  [
    'data',
    7,
    'Mean from total',
    'Divide the total by the number of observations.',
    (a, b) => ['You read ' + a * b + ' pages in ' + b + ' days. What is the mean number of pages per day?', a, a * b + ' ÷ ' + b],
  ],
  [
    'data',
    7,
    'Missing score',
    'Multiply mean by count. Remove the known scores.',
    (a, b) => [
      'Three scores have a mean of ' + (a + b) + '. Two of them are ' + a + ' and ' + b + '. What is the third score?',
      2 * (a + b),
      3 * (a + b) + ' − ' + (a + b),
    ],
  ],
  [
    'data',
    7,
    'Mean absolute deviation',
    'Average the distances from the mean.',
    (a, b) => [
      'What is the mean absolute deviation of ' + [a, a + b, a + 2 * b].join(', ') + '?',
      (2 * b) / 3,
      'Distances from ' + (a + b) + ' are ' + b + ', 0, ' + b + '. Divide ' + 2 * b + ' by 3',
    ],
  ],
  [
    'data',
    7,
    'Median of four',
    'Sort first. Average the middle pair.',
    (a, b) => [
      'What is the median of ' + [a + 2 * b, a, a + 3 * b, a + b].join(', ') + '?',
      a + 1.5 * b,
      'Average ' + (a + b) + ' and ' + (a + 2 * b),
    ],
  ],
  [
    'data',
    8,
    'Experimental probability',
    'Count successes for every hundred trials.',
    (a, b) => ['You flip a coin 100 times. It lands on heads ' + a * b + ' times. What percent of the flips are heads?', a * b, a * b + ' in a hundred'],
  ],
  [
    'money',
    4,
    'Savings goal',
    'Subtract savings, then divide by the weekly deposit.',
    (a, b, c) => [
      'You have $' + a + ' and want $' + (a + b * c) + '. You save $' + b + ' each week. How many weeks will it take?',
      c,
      b * c + ' ÷ ' + b,
    ],
  ],
  [
    'money',
    7,
    'Sales tax',
    'Find the tax, then add it to the price.',
    (a, b) => ['A bike costs $' + 100 * b + ' plus ' + a + '% tax. How many dollars do you pay in all?', (100 + a) * b, 100 * b + ' + ' + a * b],
  ],
  [
    'real',
    5,
    'Round up groups',
    'Even a partly filled vehicle is needed.',
    (a, b) => [a * b + 1 + ' people are going on a trip. Each car has ' + a + ' seats. How many cars do they need?', b + 1, b + ' full cars plus one more'],
  ],
  [
    'real',
    6,
    'Unit cost',
    'Divide total cost by number bought.',
    (a, b) => [a + ' pens cost $' + a * b + '. How many cents does one pen cost?', b * 100, a * b + ' ÷ ' + a + ' × 100'],
  ],
  [
    'real',
    7,
    'Constant speed',
    'Divide distance by time.',
    (a, b) => ['A car goes ' + a * b + ' km in ' + b + ' hours at a steady speed. How many kilometers does it go each hour?', a, a * b + ' ÷ ' + b],
  ],
  [
    'real',
    7,
    'Map scales',
    'Multiply map length by the distance per unit.',
    (a, b) => ['On a map, 1 cm means ' + a + ' km. Two towns are ' + b + ' cm apart on the map. How many kilometers apart are they really?', a * b, a + ' × ' + b],
  ],
]
for (const [area, g, label, hint, make] of problems) {
  add(area, g, label.toLowerCase().replaceAll(' ', '-'), label, hint, (n) => {
    const [text, ans, work, prompt] = make(n(2, 9), label === 'Mean absolute deviation' ? 3 * n(1, 4) : n(2, 9), n(2, 7))
    return [text, ans, work + ' → ' + fmt(ans), undefined, undefined, undefined, prompt]
  })
}

// Grade bands are suggestions for browsing, never locks.
const originals: Record<string, number> = {}
;[
  'match size sort small count',
  'conserve build compare order sum take shape length repeat',
  'skip bond near make doubles gap cross tens blocks hour half coins story missing odd',
  'regroup borrow zero array share parts corner metre elapsed week change graph sequence start extra',
  'round product split inverse unit perimeter area budget grow pairs total two',
  'million multi remain equivalent fracsum tenths hundredths symmetry angle turn profit range balance info',
  'long decadd decmul coord volume function loop outfits paths prime',
  'ratio rate percent sale mean median equation negative bracket',
  'interest chance',
].forEach((list, grade) =>
  list.split(' ').forEach((id) => {
    originals[id] = grade
  }),
)
export const gradeOf = (id: string) => course[id]?.grade ?? originals[id]
export const byGrade = (a: string, b: string) => gradeOf(a) - gradeOf(b)
