import type { Question } from './curriculum'

export const grades = ['Pre-K', 'Kindergarten', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Extension']
/** Grade 3: from here on children can read the questions themselves. */
export const READS_ALONE = 4
type Num = (lo: number, hi: number) => number
type Item = [string, number | string, string, (string | number)[]?, Question['model']?, number[]?]
type Objective = { area: string; grade: number; name: string; hint: string; make: (n: Num, story: boolean) => Item }
export const course: Record<string, Objective> = {}
function add(area: string, grade: number, key: string, name: string, hint: string, make: Objective['make']) {
  const id = area + '-' + key
  if (course[id]) throw Error(id)
  course[id] = { area, grade, name, hint, make }
}
const fmt = (v: number | string) => (typeof v === 'string' ? v : String(+v.toFixed(6)))
export function task(o: Objective, n: Num, story: boolean): Question {
  const [text, value, why, options, model, values = []] = o.make(n, story)
  const answer = fmt(value)
  const choices = [answer]
  const d = Number(answer)
  const step = answer.includes('.') ? 10 ** -answer.split('.')[1].length : 1
  for (const v of options ?? [d - step, d + step, d + step * 2, d + step * 3]) {
    if (!choices.includes(fmt(v)) && !(typeof v === 'number' && d >= 0 && v < 0)) choices.push(fmt(v))
    if (choices.length === 4) break
  }
  for (let i = choices.length - 1; i > 0; i--) {
    const j = n(0, i)
    ;[choices[i], choices[j]] = [choices[j], choices[i]]
  }
  return { title: o.name, text, answer, hint: o.hint, explain: why, choices, model, values }
}
const repeat = (x: number, s = '●') => Array.from({ length: x }, () => s).join(' ') || '∅'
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
      return [(s ? 'How many flowers? ' : 'How many dots? ') + repeat(x, s ? '✿' : '●'), x, 'Count from 1 to ' + x + '.']
    },
  )
  add('number', g, 'more' + limit, 'One more within ' + limit, 'Take one step forward.', (n, s) => {
    const x = n(1, limit - 1)
    return [
      s ? 'You have ' + x + ' eggs. One more arrives. How many now?' : 'What comes after ' + x + '?',
      x + 1,
      x + ' + 1 = ' + (x + 1),
    ]
  })
  add('number', g, 'less' + limit, 'One less within ' + limit, 'Count back one step.', (n, s) => {
    const x = n(1, limit)
    return [
      s ? x + ' ducks swim. One leaves. How many stay?' : 'What is one less than ' + x + '?',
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
      (n, s) => {
        const a = n(1, limit - 1),
          b = n(a + 1, limit),
          flip = n(0, 1)
        const show = (v: number) => (s || limit <= 5 ? repeat(v) : v)
        return [
          'Which group has ' + (max ? 'more' : 'fewer') + '? A: ' + show(flip ? a : b) + '   B: ' + show(flip ? b : a),
          flip === Number(max) ? 'B' : 'A',
          b + ' is more than ' + a + '.',
          ['A', 'B'],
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
      'Count the ' + label + '. ' + (s ? repeat(y, other) + ' ' + repeat(x, symbol) : repeat(x, symbol) + ' ' + repeat(y, other)),
      x,
      'There are ' + x + ' ' + label + ' and ' + y + ' other shapes.',
    ]
  })
}
for (const rule of ['AB', 'AAB', 'ABB', 'ABC', 'ABBC', 'ABAC', 'ABCD', 'AABC', 'ABBA']) {
  add('pattern', rule.length - 2, rule, rule + ' repeats', 'Find the shortest group that repeats. Start it again.', (n, s) => {
    const icons = s ? ['🍏', '🍇', '🍋', '🫐'] : ['●', '▲', '★', '■'],
      k = n(0, 3)
    const unit = [...rule].map((c) => icons[(c.charCodeAt(0) - 65 + k) % 4])
    const i = n(0, unit.length - 1)
    return [
      'What comes next? ' + [...unit, ...unit, ...unit.slice(0, i)].join(' '),
      unit[i],
      'Repeat ' + unit.join(' ') + '.',
      icons,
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
              ' and jumps ' +
              jump +
              ' spaces ' +
              (dir > 0 ? 'forward' : 'back') +
              ' three times. Where does it land?'
            : 'Continue ' + [a, a + v, a + 2 * v].join(', ') + ', ?',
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
      s ? 'A box holds ' + goal + ' shells. ' + x + ' are white. How many are not white?' : x + ' + ? = ' + goal,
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
        g,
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
              (s ? 'Two teams collected flags. ' : '') +
                (plus
                  ? a + ' red flags and ' + b + ' more blue than red. How many blue?'
                  : a + ' red flags and ' + b + ' blue. How many more red than blue?'),
              c,
              eq,
            ]
          const j = mode === 'start' ? 0 : mode === 'change' ? 1 : 2
          const v = [a, b, c],
            holes = v.map((x, i) => (j === i ? '?' : x))
          const story =
            'Sam had ' +
            (j === 0 ? 'some' : a) +
            ' beads, ' +
            (plus ? 'got ' : 'lost ') +
            (j === 1 ? 'some' : b) +
            ' and now has ' +
            (j === 2 ? 'a new total' : c) +
            '. How many ' +
            (j === 0 ? 'at first' : j === 1 ? (plus ? 'did Sam get' : 'did Sam lose') : 'now') +
            '?'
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
      'Draw ' + f + ' rows. Each row has the same number. Multiplication checks division.',
      (n, s) => {
        const x = n(1, 12),
          v = x * f,
          why = f + ' × ' + x + ' = ' + v + ', so ' + v + ' ÷ ' + f + ' = ' + x + '.'
        if (mode === 'rows')
          return [s ? f + ' trays hold ' + x + ' buns each. How many buns?' : f + ' × ' + x, v, why, undefined, 'grid', [f, x]]
        if (mode === 'factor')
          return [
            s ? f + ' identical packs hold ' + v + ' stickers altogether. How many per pack?' : f + ' × ? = ' + v,
            x,
            why,
            undefined,
            'grid',
            [f, x],
          ]
        if (mode === 'groups')
          return [
            s ? 'Bundle ' + v + ' sticks in groups of ' + f + '. How many bundles?' : 'How many ' + f + 's fit in ' + v + '?',
            x,
            why,
          ]
        return [
          s ? 'Share ' + v + ' pears equally among ' + f + ' friends. How many each?' : v + ' ÷ ' + f,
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
      Math.max(g, mode === 'round' ? 4 : mode === 'shift' ? 5 : g),
      mode + i,
      action + ' · ' + label,
      mode === 'round'
        ? 'Look one place to the right. Five or more rounds up.'
        : 'Each place is worth ten of the place to its right. Multiply the digit by its unit.',
      (n, s) => {
        const digit = n(1, 9),
          top = n(1, 8),
          t = n(1, 9),
          x = (10 * top + digit) * unit + (power === -3 ? 0 : (t * unit) / 10)
        const y = fmt(x),
          v = fmt(unit),
          prefix = s ? 'The meter displays ' + y + '. ' : y + ' · '
        const why = digit + ' × ' + v + ' = ' + fmt(digit * unit)
        if (mode === 'round')
          return [
            prefix + 'Round to the nearest unit of ' + v + '.',
            Math.round(x / unit + 1e-8) * unit,
            'The next digit is ' + t + '. ' + (t < 5 ? 'Keep' : 'Increase') + ' the target digit.',
          ]
        if (mode === 'digit') return [prefix + 'Which digit is in the ' + label + ' place?', digit, why]
        if (mode === 'value') return [prefix + 'How much does the ' + label + ' digit contribute?', digit * unit, why]
        if (mode === 'shift')
          return [
            s ? 'A bundle has 10 lots of ' + fmt(digit * unit) + '. What is the total?' : fmt(digit * unit) + ' × 10',
            10 * digit * unit,
            'Move all digits one place left to get ' + fmt(10 * digit * unit) + '.',
          ]
        return [
          s ? 'Combine ' + (top * 10 + digit) + ' units of ' + v + '.' : top * 10 + digit + ' × ' + v,
          (top * 10 + digit) * unit,
          top * 10 + digit + ' groups of ' + v + ' make ' + fmt((top * 10 + digit) * unit) + '.',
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
      ({ '+': 'Add', '−': 'Subtract', '×': 'Multiply', '÷': 'Divide' } as Record<string, string>)[op]?.concat(
        ' · ' + digits + ' decimal places',
      ) ?? op + ' · ' + digits + ' decimal places',
      'Use whole numbers of the smallest place. Put the decimal point back after calculating.',
      (n, s) => {
        const a = n(20, 99),
          b = n(2, 18),
          x = fmt(a / scale),
          y = fmt(b / scale)
        const why = 'One unit is ' + fmt(1 / scale) + '. '
        switch (op) {
          case 'compare':
            return ['Which is greater? ' + (s ? y + ' or ' + x : x + ' or ' + y), x, why + a + ' units exceed ' + b + '.', [x, y]]
          case 'fraction':
            return [
              s ? 'Write ' + a + ' parts out of ' + scale + ' as a decimal.' : 'Decimal for ' + a + '/' + scale,
              a / scale,
              why + a + ' units give ' + x + '.',
            ]
          case '×':
            return [
              s ? b + ' strips each measure ' + x + ' m. Total metres?' : x + ' × ' + b,
              (a * b) / scale,
              why + a + ' × ' + b + ' = ' + a * b + ' units.',
            ]
          case '÷':
            return [
              s
                ? 'Split ' + fmt((a * b) / scale) + ' m into ' + b + ' equal pieces. Metres each?'
                : fmt((a * b) / scale) + ' ÷ ' + b,
              a / scale,
              why + a * b + ' ÷ ' + b + ' = ' + a + ' units.',
            ]
          case 'difference':
            return [
              (s ? 'Two runners travel ' : 'Compare ') + y + ' km and ' + x + ' km. How far apart are these distances in km?',
              (a - b) / scale,
              why + a + ' − ' + b + ' = ' + (a - b) + ' units.',
            ]
          case 'total':
            return [
              (s ? 'A trail has three legs. ' : 'Find the sum. ') + x + ' m, ' + y + ' m, ' + y + ' m. Total metres?',
              (a + 2 * b) / scale,
              why + a + ' + ' + 2 * b + ' = ' + (a + 2 * b) + ' units.',
            ]
          default:
            return [
              s
                ? 'A jug holds ' + x + ' L. ' + (op === '+' ? 'Add ' : 'Remove ') + y + ' L. Litres now?'
                : x + ' ' + op + ' ' + y,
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
          ctx = s ? 'A baker cuts each pie into ' + d + ' equal slices. ' : ''
        switch (i) {
          case 0:
            return [
              ctx +
                (s ? c + ' slices are sold. What fraction of one pie is that?' : 'Write ' + c + ' ' + names + ' as a fraction.'),
              c + '/' + d,
              c + ' of ' + d + ' equal parts.',
              [c + '/' + d, c + 1 + '/' + d, c + '/' + (d + 1)],
              'slice',
              [d, c],
            ]
          case 1:
            return [
              s ? 'A class has ' + d * b + ' children. ' + f + ' walk. How many walk?' : f + ' of ' + d * b,
              a * b,
              d * b + ' ÷ ' + d + ' × ' + a + ' = ' + a * b,
            ]
          case 2:
            return [
              ctx + (s ? a + ' slices are gone. How many remain from one pie?' : f + ' + ?/' + d + ' = 1'),
              d - a,
              d + ' − ' + a + ' = ' + (d - a),
              undefined,
              'slice',
              [d, a],
            ]
          case 3:
            return [
              (s ? 'Each slice is cut into ' + b + ' smaller pieces. ' : '') + f + ' = ?/' + d * b,
              a * b,
              'Multiply both by ' + b + ' to get ' + a * b + '/' + d * b + '.',
            ]
          case 4:
            return [
              (s ? 'Group pieces in sets of ' + b + '. ' : '') + a * b + '/' + d * b + ' = ?/' + d,
              a,
              'Divide both by ' + b + ' to get ' + f + '.',
            ]
          case 5:
            return [
              ctx + (s ? a + ' slices plus ' + c + ' slices. How many ' + names + '?' : f + ' + ' + c + '/' + d + ' = ?/' + d),
              a + c,
              a + ' + ' + c + ' = ' + (a + c) + ' parts.',
            ]
          case 6:
            return [
              ctx + (s ? t + ' slices less ' + a + ' slices. How many remain?' : t + '/' + d + ' − ' + f + ' = ?/' + d),
              t - a,
              t + ' − ' + a + ' = ' + (t - a) + ' parts.',
            ]
          case 7: {
            const v = n(0, 1) ? a + 1 : a - 1
            return [
              (s ? 'Which share of one cake is larger? ' : 'Choose the greater fraction. ') + f + ' or ' + v + '/' + d,
              Math.max(v, a) + '/' + d,
              'Compare ' + a + ' and ' + v + ' pieces of equal size.',
              [f, v + '/' + d],
            ]
          }
          case 8:
            return [
              ctx + (s ? t + ' slices make how many complete pies?' : 'Whole part of ' + t + '/' + d + '?'),
              b,
              t + ' = ' + b + ' × ' + d + ' + ' + a,
            ]
          case 9:
            return [
              ctx + (s ? b + ' whole pies and ' + a + ' slices. How many slices?' : b + ' and ' + f + ' = ?/' + d),
              t,
              b + ' × ' + d + ' + ' + a + ' = ' + t,
            ]
          case 10:
            return [
              ctx + (s ? b + ' friends each get ' + f + ' pie. Total slices?' : b + ' × ' + f + ' = ?/' + d),
              a * b,
              b + ' × ' + a + ' = ' + a * b + ' parts.',
            ]
          default:
            return [
              ctx + (s ? 'How many slices in ' + b + ' pies?' : b + ' ÷ (1/' + d + ')'),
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
      'Unlike fractions · ' + p + ' and ' + q + ' · ' + op,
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
        return [(s ? 'Complete the baker’s recipe calculation. ' : '') + eq + ' = ?/' + den, num, expr + ' = ' + num + '/' + den]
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
const plural = (unit: string) => (unit === 'foot' ? 'feet' : unit === 'inch' ? 'inches' : unit + 's')
for (const [area, unit, small, k, g] of conversions) {
  const l = plural(unit),
    r = plural(small),
    rule = 'One ' + unit + ' equals ' + k + ' ' + r + '. '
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
          (s
            ? 'Help Maya convert ' + (area === 'money' ? 'her savings' : area === 'time' ? 'a time span' : 'a measurement') + '. '
            : '') +
            (dir === 'from'
              ? v + ' ' + r + ' = ? ' + l
              : a + ' ' + l + (b ? ' and ' + b + ' ' + (b === 1 ? small : r) : '') + ' = ? ' + r),
          dir === 'from' ? a : v,
          rule + a + ' × ' + k + (b ? ' + ' + b : '') + ' = ' + v,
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
      { part: 'Find ', whole: 'Recover total from ', discount: 'Sale price after ' }[kind] + p + '%',
      kind === 'whole'
        ? 'Divide the amount by the percent number and multiply by 100.'
        : 'One percent is one hundredth. Multiply by the percent number.' +
            (kind === 'discount' ? ' Subtract the discount.' : ''),
      (n, s) => {
        const x = n(1, 12),
          a = x * 100,
          b = x * p
        if (kind === 'part')
          return [s ? p + '% of ' + a + ' voters chose blue. How many?' : p + '% of ' + a, b, a + ' ÷ 100 × ' + p + ' = ' + b]
        if (kind === 'whole')
          return [
            s ? b + ' seats make up ' + p + '% of a hall. How many seats in all?' : p + '% of ? = ' + b,
            a,
            b + ' ÷ ' + p + ' × 100 = ' + a,
          ]
        return [
          s ? 'A bike costs $' + a + '. Take ' + p + '% off. How many dollars do you pay?' : a + ' reduced by ' + p + '%',
          a - b,
          'Save ' + b + '. Pay ' + a + ' − ' + b + ' = ' + (a - b) + '.',
        ]
      },
    )
  }
}
for (const [i, shape] of ['triangle', 'square', 'pentagon', 'hexagon', 'heptagon', 'octagon', 'nonagon', 'decagon'].entries()) {
  const count = i + 3
  for (const mode of ['perimeter', 'side', 'angle', 'symmetry']) {
    add(
      'geometry',
      mode === 'angle' ? 8 : mode === 'symmetry' ? 5 : 4,
      mode + count,
      'Regular ' + shape + ' · ' + mode,
      'A regular ' +
        shape +
        ' has ' +
        count +
        ' equal sides and angles. ' +
        (mode === 'angle'
          ? 'Divide one full turn among all the corners.'
          : mode === 'symmetry'
            ? 'Each axis passes through the centre. Think about which corners and sides match.'
            : 'The perimeter is the sum of all the side lengths.'),
      (n, s) => {
        const a = n(2, 15),
          p = count * a,
          who = (s ? 'A tile is a regular ' : 'Take a regular ') + shape + '. '
        switch (mode) {
          case 'perimeter':
            return [
              who + 'Each side is ' + a + ' cm. Perimeter in cm?',
              p,
              count + ' × ' + a + ' = ' + p,
              undefined,
              'shape',
              [count],
            ]
          case 'side':
            return [
              who + 'Perimeter is ' + p + ' cm. Side length in cm?',
              a,
              p + ' ÷ ' + count + ' = ' + a,
              undefined,
              'shape',
              [count],
            ]
          case 'angle':
            return [
              who + 'What is one exterior turn in degrees?',
              360 % count === 0 ? 360 / count : '360/7',
              '360 divided by ' + count + ' gives the exterior turn.',
              count === 7 ? ['360/7', '180/7', '360/5'] : undefined,
              'shape',
              [count],
            ]
          default:
            return [
              who + 'How many lines of reflection symmetry?',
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
    (n, s) => {
      const a = n(3, 10) * 2,
        b = n(2, 6),
        c = n(2, 5),
        v = a * b,
        w = a * b * c,
        x = n(1, 8) * 10,
        y = n(1, 8) * 10
      const rows: [string, number, string][] = [
        ['Rectangle ' + a + ' by ' + b + '. Area?', v, a + ' × ' + b],
        ['Rectangle area ' + v + ', length ' + a + '. Width?', b, v + ' ÷ ' + a],
        ['Rectangle ' + a + ' by ' + b + '. Perimeter?', 2 * (a + b), '2 × (' + a + ' + ' + b + ')'],
        ['Rectangle perimeter ' + 2 * (a + b) + ', width ' + b + '. Length?', a, 2 * (a + b) + ' ÷ 2 − ' + b],
        ['Triangle base ' + a + ', height ' + b + '. Area?', v / 2, a + ' × ' + b + ' ÷ 2'],
        ['Triangle area ' + v / 2 + ', base ' + a + '. Height?', b, v / 2 + ' × 2 ÷ ' + a],
        ['Parallelogram base ' + a + ', perpendicular height ' + b + '. Area?', v, a + ' × ' + b],
        [
          'Trapezoid parallel sides ' + b + ' and ' + c + ', height ' + a + '. Area?',
          ((b + c) * a) / 2,
          '(' + b + ' + ' + c + ') × ' + a + ' ÷ 2',
        ],
        ['Rectangular box ' + a + ' by ' + b + ' by ' + c + '. Volume?', w, v + ' × ' + c],
        ['Rectangular box volume ' + w + ', base ' + a + ' by ' + b + '. Height?', c, w + ' ÷ ' + v],
        [
          'Closed rectangular box ' + a + ' by ' + b + ' by ' + c + '. Surface area?',
          2 * (v + a * c + b * c),
          '2 × (' + v + ' + ' + a * c + ' + ' + b * c + ')',
        ],
        ['Cube edge ' + a + '. Surface area?', 6 * a * a, '6 × ' + a + ' × ' + a],
        ['Square of area ' + a * a + '. Side length?', a, '√' + a * a],
        [
          'From a ' + a + ' by ' + (b + c) + ' floor remove a corner 2 by ' + b + '. Area left?',
          a * (b + c) - 2 * b,
          a * (b + c) + ' − ' + 2 * b,
        ],
        ['Right triangle with one acute angle of ' + x + '°. Other angle in degrees?', 90 - x, '90 − ' + x],
        ['A straight angle is split at ' + x + '°. Other part in degrees?', 180 - x, '180 − ' + x],
        [
          'Turn ' + x + '° then ' + y + '° in the same direction. Degrees left for one full turn?',
          360 - x - y,
          '360 − ' + (x + y),
        ],
        ['Triangle angles ' + x + '° and ' + y + '°. Third angle in degrees?', 180 - x - y, '180 − ' + (x + y)],
        ['Distance from (−' + a + ', ' + c + ') to (' + b + ', ' + c + ')?', a + b, b + ' − (−' + a + ')'],
        ['Distance from (' + c + ', −' + a + ') to (' + c + ', ' + b + ')?', a + b, b + ' − (−' + a + ')'],
        ['Reflect (' + a + ', ' + b + ') across the y-axis. New x?', -a, '0 − ' + a],
        ['Reflect (' + a + ', ' + b + ') across the x-axis. New y?', -b, '0 − ' + b],
        ['Circle radius ' + a + '. Circumference using π ≈ 3.14?', 6.28 * a, '3.14 × ' + 2 * a],
        ['Circle radius ' + a + '. Area using π ≈ 3.14?', 3.14 * a * a, '3.14 × ' + a * a],
      ]
      const [text, answer, work] = rows[i]
      return [(s ? 'Design challenge. ' : '') + text, answer, work + ' = ' + fmt(answer)]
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
  for (const mode of ['scale', 'split', 'combine']) {
    add(
      'ratio',
      7,
      mode + a + b,
      mode + ' · ' + a + ' to ' + b,
      'A batch has ' + a + ' red and ' + b + ' blue parts. Divide the known amount by its part count.',
      (n, s) => {
        const k = n(2, 12),
          r = a * k,
          t = (a + b) * k
        return [
          (s ? 'Paint mix. ' : '') +
            'Red to blue is ' +
            a +
            ' to ' +
            b +
            '. ' +
            (mode === 'split'
              ? t + ' drops total. How many red?'
              : r + ' red drops. How many ' + (mode === 'scale' ? 'blue' : 'in all') + '?'),
          mode === 'split' ? r : mode === 'scale' ? b * k : t,
          k + ' batches give ' + r + ' red and ' + b * k + ' blue, ' + t + ' total.',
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
    for (const kind of ['product', 'quotient', 'remainder']) {
      const times = kind === 'product'
      add(
        times ? 'times' : 'divide',
        Math.max(g, width === 2 ? 6 : 5),
        kind + digits + width,
        kind + ' · ' + digits + ' digits by ' + width,
        'Break the larger number into place values. Check that dividend = divisor × quotient + remainder.',
        (n, s) => {
          const f = n(width === 1 ? 2 : 11, width === 1 ? 9 : 39),
            x = n(Math.max(f, 10 ** (digits - 1)), 10 ** digits - f),
            left = kind === 'remainder' ? n(1, f - 1) : 0
          const v = times ? x : Math.ceil((x - left) / f),
            total = v * f + left
          if (times)
            return [
              s ? f + ' buses each travel ' + x + ' km. Total km?' : x + ' × ' + f,
              total,
              Math.floor(x / 10) * 10 + ' × ' + f + ' plus ' + (x % 10) + ' × ' + f + ' gives ' + total + '.',
            ]
          return [
            s
              ? 'Pack ' + total + ' pears into boxes of ' + f + '. ' + (left ? 'How many loose pears?' : 'How many boxes?')
              : total + ' ÷ ' + f + ' · find the ' + kind,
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
          (s ? 'Train journey. ' : '') +
            (mode === 'duration'
              ? show(a) + ' to ' + show(b) + '. How many minutes?'
              : mode === 'start'
                ? 'End ' + show(b) + ' after ' + d + ' minutes. Start time?'
                : 'Start ' + show(a) + '. Time after ' + d + ' minutes?'),
          mode === 'duration' ? val : show(val),
          show(a) + ' plus ' + d + ' minutes reaches ' + show(b) + '.',
          mode === 'duration' ? undefined : [show(val), show(val + 5), show(val + 30), show(val - 5)],
          'clock',
          [Math.floor((mode === 'start' ? b : a) / 60), (mode === 'start' ? b : a) % 60],
        ]
      },
    )
  }
}
function gcd(x: number, y: number): number {
  return y ? gcd(y, x % y) : x
}
const problems: [string, number, string, string, (a: number, b: number, c: number) => [string, number, string]][] = [
  [
    'logic',
    7,
    'Greatest common factor',
    'List factors of both numbers. Choose the largest match.',
    (a, b, c) => [
      'Greatest common factor of ' + a * c + ' and ' + b * c + '?',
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
      'First positive multiple shared by ' + a + ' and ' + b + '?',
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
      'How many different whole-number rectangles have area ' + a * b + '? Rotations count once.',
      Array.from({ length: Math.floor(Math.sqrt(a * b)) }, (_, i) => i + 1).filter((v) => (a * b) % v === 0).length,
      'Count divisors from 1 through ' + Math.floor(Math.sqrt(a * b)),
    ],
  ],
  [
    'algebra',
    7,
    'Absolute value',
    'Count steps from zero.',
    (a, b) => ['Distance of −' + a * b + ' from zero?', a * b, 'Ignore direction and count steps'],
  ],
  [
    'algebra',
    7,
    'Order of operations',
    'Multiply before adding.',
    (a, b, c) => [a + ' + ' + b + ' × ' + c, a + b * c, a + ' + ' + b * c],
  ],
  [
    'algebra',
    7,
    'Powers',
    'A power tells how many equal factors.',
    (a, b) => [
      a + (b % 2 ? '²' : '³'),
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
    (a, b) => [a + 'x + ' + b + 'x = ?x', a + b, a + ' + ' + b],
  ],
  [
    'algebra',
    7,
    'Distribute a factor',
    'Multiply both terms inside the parentheses.',
    (a, b) => [a + '(x + ' + b + ') = ' + a + 'x + ?', a * b, a + ' × ' + b],
  ],
  [
    'algebra',
    7,
    'Evaluate an expression',
    'Replace the variable with its value before multiplying.',
    (a, b, c) => ['If x = ' + c + ', find ' + a + 'x − ' + b, a * c - b, a * c + ' − ' + b],
  ],
  [
    'algebra',
    7,
    'Strict inequality',
    'Find the boundary, then move one integer higher.',
    (a, b) => [
      'Smallest integer x with x + ' + a + ' > ' + (a + b) + '?',
      b + 1,
      'x must exceed ' + b + ', so choose ' + b + ' + 1',
    ],
  ],
  [
    'algebra',
    8,
    'Negative products',
    'A negative times a positive is negative.',
    (a, b) => ['(−' + a + ') × ' + b, -a * b, 'Opposite of ' + a * b],
  ],
  [
    'algebra',
    8,
    'Subtract negatives',
    'Subtracting a negative adds its opposite.',
    (a, b) => ['−' + a + ' − (−' + b + ')', b - a, b + ' − ' + a],
  ],
  [
    'algebra',
    8,
    'Variables on both sides',
    'Subtract matching groups of x from each side.',
    (a, b, c) => [a + 1 + 'x + ' + b + ' = ' + a + 'x + ' + (b + c) + '. Find x.', c, b + c + ' − ' + b],
  ],
  [
    'pattern',
    5,
    'Square numbers',
    'Multiply each position by itself.',
    (a) => ['1, 4, 9, 16, … What is term ' + (a + 3) + '?', (a + 3) ** 2, a + 3 + ' × ' + (a + 3)],
  ],
  [
    'pattern',
    6,
    'Growing differences',
    'Look at the change between consecutive terms.',
    (a) => ['Continue ' + [a, a + 1, a + 3, a + 6].join(', '), a + 10, 'Jumps are 1, 2, 3, then 4. Add 4 to ' + (a + 6)],
  ],
  [
    'pattern',
    7,
    'Linear rule',
    'Multiply the position by the step then add the initial value.',
    (a, b, c) => ['Term zero is ' + a + '. Add ' + b + ' each time. Term ' + c + '?', a + b * c, a + ' + ' + b + ' × ' + c],
  ],
  [
    'data',
    3,
    'Scaled picture graph',
    'Multiply the symbol count by the key.',
    (a, b) => [repeat(a, '★') + '. Each star means ' + b + ' books. Books in all?', a * b, a + ' × ' + b],
  ],
  [
    'data',
    4,
    'Survey totals',
    'Add counts from the three groups.',
    (a, b, c) => [
      'Each person votes once. Cats ' + a + ', dogs ' + b + ', fish ' + c + '. Voters?',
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
      'Scores ' + [a, b, a, c, b, a].join(', ') + '. Frequency of ' + a + '?',
      [a, b, a, c, b, a].filter((x) => x === a).length,
      'Count each ' + a + ' once',
    ],
  ],
  [
    'data',
    7,
    'Mean from total',
    'Divide the total by the number of observations.',
    (a, b) => [a * b + ' pages over ' + b + ' days. Mean pages per day?', a, a * b + ' ÷ ' + b],
  ],
  [
    'data',
    7,
    'Missing score',
    'Multiply mean by count. Remove the known scores.',
    (a, b) => [
      'Mean of ' + a + ', ' + b + ' and ? is ' + (a + b) + '. Missing score?',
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
      'Mean absolute deviation of ' + [a, a + b, a + 2 * b].join(', ') + '?',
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
      'Median of ' + [a + 2 * b, a, a + 3 * b, a + b].join(', ') + '?',
      a + 1.5 * b,
      'Average ' + (a + b) + ' and ' + (a + 2 * b),
    ],
  ],
  [
    'data',
    8,
    'Experimental probability',
    'Count successes for every hundred trials.',
    (a, b) => ['Heads appeared ' + a * b + ' times in 100 flips. Observed percent heads?', a * b, a * b + ' in a hundred'],
  ],
  [
    'money',
    4,
    'Savings goal',
    'Subtract savings, then divide by the weekly deposit.',
    (a, b, c) => [
      'You saved $' + a + '. Goal $' + (a + b * c) + '. At $' + b + ' per week, how many weeks?',
      c,
      b * c + ' ÷ ' + b,
    ],
  ],
  [
    'money',
    7,
    'Sales tax',
    'Find the tax, then add it to the price.',
    (a, b) => ['Pay ' + a + '% tax on $' + 100 * b + '. Total dollars?', (100 + a) * b, 100 * b + ' + ' + a * b],
  ],
  [
    'real',
    5,
    'Round up groups',
    'Even a partly filled vehicle is needed.',
    (a, b) => [a * b + 1 + ' people, ' + a + ' seats per car. Minimum cars?', b + 1, b + ' full cars plus one more'],
  ],
  [
    'real',
    6,
    'Unit cost',
    'Divide total cost by number bought.',
    (a, b) => [a + ' pens cost $' + a * b + '. Cents per pen?', b * 100, a * b + ' ÷ ' + a + ' × 100'],
  ],
  [
    'real',
    7,
    'Constant speed',
    'Divide distance by time.',
    (a, b) => [a * b + ' km in ' + b + ' hours. Kilometres per hour?', a, a * b + ' ÷ ' + b],
  ],
  [
    'real',
    7,
    'Map scales',
    'Multiply map length by the distance per unit.',
    (a, b) => ['1 cm represents ' + a + ' km. How many km for ' + b + ' cm?', a * b, a + ' × ' + b],
  ],
]
for (const [area, g, label, hint, make] of problems) {
  add(area, g, label.toLowerCase().replaceAll(' ', '-'), label, hint, (n, s) => {
    const [text, ans, work] = make(n(2, 9), label === 'Mean absolute deviation' ? 3 * n(1, 4) : n(2, 9), n(2, 7))
    return [(s ? 'Solve for your team. ' : '') + text, ans, work + ' → ' + fmt(ans)]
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
