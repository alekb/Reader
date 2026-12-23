import { course, task, byGrade } from './course'
// Stable identifiers are stored in student records. Never derive them from display order.
export const domains = [
  ['garden', '🌱', 'Discovery Garden', 'Match, sort and notice what changes.', 'match size sort conserve'],
  ['count', '🐣', 'Counting Meadow', 'Touch each object once as you count.', 'small count build skip'],
  ['number', '🍎', 'Number Orchard', 'Find friendly numbers and missing parts.', 'compare order bond near'],
  ['add', '🌋', 'Addition Island', 'Join groups and make a ten.', 'sum make doubles regroup'],
  ['sub', '💎', 'Subtraction Caves', 'Take away, compare or count up.', 'take gap cross borrow'],
  ['place', '🏰', 'Place Value Castle', 'Trade ten ones for a ten.', 'tens blocks zero round million'],
  ['times', '🌲', 'Multiplication Mountains', 'Grow equal rows in the orchard.', 'array product split multi'],
  ['divide', '⛵', 'Division Docks', 'Give each crew the same share.', 'share inverse remain long'],
  ['fraction', '🍕', 'Fraction Village', 'Compare equal parts of the same whole.', 'parts unit equivalent fracsum'],
  ['decimal', '🐬', 'Decimal Lagoon', 'Locate tenths and hundredths.', 'tenths hundredths decadd decmul'],
  ['ratio', '⚖️', 'Ratio Rapids', 'Scale matching quantities together.', 'ratio rate percent sale'],
  ['geometry', '🔷', 'Geometry Kingdom', 'Explore sides, angles and coordinates.', 'shape corner symmetry angle coord turn'],
  ['measure', '📏', 'Measurement Valley', 'Count equal units to measure space.', 'length metre perimeter area volume'],
  ['time', '🕰️', 'Time Tower', 'Read the hands and travel through time.', 'hour half elapsed week'],
  ['money', '🛒', 'Market Town', 'Plan purchases with pretend money.', 'coins change budget profit interest'],
  ['data', '📊', 'Data Observatory', 'Read graphs and make predictions.', 'graph range mean median chance'],
  ['pattern', '🪐', 'Pattern Planet', 'Find the rule. Predict the next step.', 'repeat sequence grow function loop'],
  ['algebra', '🔮', 'Algebra Academy', 'Keep both sides of the scale equal.', 'missing balance equation negative bracket'],
  ['logic', '🧩', 'Logic Lab', 'Find possibilities and test your reasoning.', 'odd pairs outfits prime paths'],
  ['real', '🌍', 'Real World Adventures', 'Build a model before you solve.', 'story start extra total two info'],
] as const
export const worlds = domains.map(([id, icon, name, tip, list]) => ({
  id,
  icon,
  name,
  tip,
  skills: list
    .split(' ')
    .concat(Object.keys(course).filter((key) => course[key].area === id))
    .sort(byGrade),
}))
export const skills = worlds.flatMap((w) => w.skills)
export function world(id: string) {
  return worlds.find((w) => w.skills.includes(id))!
}

export type Model =
  | 'prism'
  | 'dots'
  | 'frame'
  | 'blocks'
  | 'grid'
  | 'slice'
  | 'clock'
  | 'bars'
  | 'chart'
  | 'ruler'
  | 'shape'
  | 'line'
  | 'coins'
  | 'scale'
  | 'spinner'
  | 'pattern'
/** A picture the question cannot do without, so it shows with the words every time. */
export type Prompt = {
  /** Things to count, in rows of five. A list that ends in "?" is a pattern, in one line. */
  show?: string[]
  /** Groups to choose between. Each is drawn on its own answer button. */
  groups?: Record<string, string[]>
  /** A labelled drawing: its kind, then the labels. */
  figure?: [kind: string, ...labels: (string | number)[]]
  /** Names for the bars of a chart. */
  labels?: string[]
  /** More than one answer would fit, or the answers are pictures: the child must always see the choices. */
  choose?: boolean
  /** Says what the model below it shows. */
  caption?: string
}
/** "1 cube", "3 cubes" */
const amount = (x: number | string, one: string) => x + ' ' + one + (Number(x) === 1 ? '' : 's')
/** The picture is the answer, so a word under it would give it away. */
export const asksName = (q: { text: string }) => q.text.startsWith('Which one is the')
export type Question = Prompt & {
  title: string
  text: string
  answer: string
  hint: string
  explain: string
  choices: string[]
  model?: Model
  values: number[]
  action?: 'collect' | 'fill' | 'trade' | 'share' | 'clock' | 'shade'
  trap?: string
}
type Value = number | string
export function generate(id: string, seed: number, story = false): Question {
  // A replayed prompt has the same quantities, option order and context after restart.
  let state = (seed + 1) >>> 0
  const pick = (n: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * n)
  }
  const n = (lo: number, hi: number) => lo + pick(hi - lo + 1)
  if (course[id]) return task(course[id], n, story)
  const a = n(2, 5),
    b = n(1, 4),
    c = n(6, 9),
    d = n(2, 9),
    t = n(2, 8),
    u = n(1, 9),
    h = n(1, 11),
    k = n(1, 5),
    large = 10 * t + u
  const sum = a + b,
    g = a * b,
    price = 5 * k
  const friend = ['Bolt', 'Bongo', 'Fuzz', 'Chomp', 'Ember'][pick(5)]
  const item = ['stars', 'apples', 'coins', 'shells', 'gems'][pick(5)]
  const q = (
    title: string,
    text: string,
    value: Value,
    hint: string,
    explain: string,
    model?: Model,
    values: number[] = [],
    options: Value[] = [],
    action?: Question['action'],
    trap?: Value,
    prompt?: Prompt,
  ): Question => {
    const answer = String(value)
    const choices = Array.from(new Set([answer, ...options.map(String), ...(trap === undefined ? [] : [String(trap)])]))
    if (!options.length && typeof value === 'number') {
      const delta = [1, -1, 2, -2, 10, 3]
      if (pick(2)) delta.reverse()
      for (const offset of delta)
        if (choices.length < 4 && value + offset >= 0 && !choices.includes(String(value + offset)))
          choices.push(String(value + offset))
    }
    for (let i = choices.length - 1; i > 0; i--) {
      const j = pick(i + 1)
      ;[choices[i], choices[j]] = [choices[j], choices[i]]
    }
    return {
      title,
      text,
      answer,
      hint,
      explain,
      choices,
      model,
      values,
      action,
      trap: trap === undefined ? undefined : String(trap),
      ...prompt,
    }
  }
  const draw = (count: number, thing = '●') => Array.from({ length: count }, () => thing)
  const plus = (x: number, y: number) =>
    story ? friend + ' has ' + x + ' ' + item + ' and finds ' + y + ' more. How many ' + item + ' does ' + friend + ' have now?' : x + ' + ' + y + ' = ?'
  const minus = (x: number, y: number) =>
    story ? friend + ' had ' + x + ' ' + item + ' and gave away ' + y + '. How many ' + item + ' are left?' : x + ' − ' + y + ' = ?'
  const times = (x: number, y: number) =>
    story ? friend + ' packs ' + x + ' boxes. Each box has ' + y + ' ' + item + '. How many ' + item + ' in all?' : x + ' × ' + y + ' = ?'
  const equal = 'Each group must have the same number.'
  const sides = ['triangle', 'square', 'pentagon', 'hexagon'],
    edges = n(3, 6),
    s = sides[edges - 3]
  const den = n(3, 8),
    num = n(1, den - 1)
  const many = 10 * c + b,
    less = 10 * a + b + 3
  const seq = [a, a + b, a + 2 * b, a + 3 * b]
  const frac = (v: number, w: number) => v + '/' + w
  const money = (v: number) => v.toFixed(2)
  const minutes = (v: number) => v + ':00'
  switch (id) {
    case 'match':
      return q(
        'Matching',
        'Which shape is the same?',
        s,
        'Count the straight sides.',
        s + ' has ' + edges + ' sides.',
        'shape',
        [edges],
        sides,
      )
    case 'size':
      return q(
        'Comparing lengths',
        'Which ribbon is longer?',
        b % 2 ? 'Blue' : 'Orange',
        'Compare their ends from the same starting point.',
        'The ' + (b % 2 ? 'blue' : 'orange') + ' ribbon is longer.',
        'bars',
        b % 2 ? [c, a] : [a, c],
        ['Blue', 'Orange'],
        undefined,
        undefined,
        { labels: ['Blue', 'Orange'] },
      )
    case 'sort':
      return q('Sorting', 'How many blue beads?', a, 'Only touch blue beads.', a + ' are blue. Ignore the orange ones.', 'dots', [
        a,
        b,
      ])
    case 'conserve': {
      const extra = pick(2)
      return q(
        'Same quantity',
        'Do both rows have the same number of beads?',
        extra ? 'No' : 'Yes',
        'Count each row.',
        extra ? 'One row has one extra bead.' : 'Both have ' + a + '. Spreading them out changes the gaps.',
        'dots',
        [a, a + extra, 1],
        ['Yes', 'No'],
      )
    }
    case 'small':
    case 'count': {
      const v = id === 'small' ? a : c + b
      return q(
        id === 'small' ? 'See a small group' : 'Counting',
        'How many beads?',
        v,
        'Touch each bead once.',
        'The last number you say is the total.',
        'dots',
        [v],
      )
    }
    case 'build':
      return q(
        'Make a set',
        'Put ' + c + ' apples in the box.',
        c,
        'Add one apple each time you count.',
        'Stop when you reach ' + c + '.',
        'frame',
        [0],
        [],
        'collect',
      )
    case 'skip':
      return q(
        'Counting in twos',
        'Count by twos. What number comes next? ' + 2 * a + ', ' + (2 * a + 2) + ', ' + (2 * a + 4) + ', ?',
        2 * a + 6,
        'Jump two more.',
        'Each step adds 2.',
        'line',
        [2 * a + 4, 2],
      )
    case 'compare':
      return q(
        'More or fewer',
        'Which group has more beads?',
        d % 2 ? 'A' : 'B',
        'Pair up the beads. Which group has extras?',
        c + ' is more than ' + a + '.',
        undefined,
        [],
        ['A', 'B'],
        undefined,
        undefined,
        { groups: d % 2 ? { A: draw(c), B: draw(a) } : { A: draw(a), B: draw(c) } },
      )
    case 'order':
      return q(
        'Ordering',
        'What number comes just before ' + large + '?',
        large - 1,
        'Go one step left.',
        'Subtract 1.',
        'line',
        [large, -1],
      )
    case 'bond':
      return q(
        'Number bonds',
        'Fill the empty spaces to make ten. How many more do you need?',
        10 - c,
        'Each row holds five.',
        'Together ' + c + ' and ' + (10 - c) + ' make 10.',
        'frame',
        [c],
        [],
        'fill',
      )
    case 'near':
      return q(
        'Near doubles',
        plus(c, c + 1),
        2 * c + 1,
        'Double the smaller number. Add one.',
        'Twice ' + c + ' plus one is ' + (2 * c + 1) + '.',
        'dots',
        [c, c + 1, 1],
      )
    case 'sum':
      return q(
        'Joining groups',
        plus(a, b),
        sum,
        'Start with blue and count on in orange.',
        a + ' and ' + b + ' together make ' + sum + '.',
        'dots',
        [a, b],
      )
    case 'make':
      return q(
        'Make ten',
        plus(c, a + 3),
        c + a + 3,
        'Move enough to finish the first ten.',
        c + ' needs ' + (10 - c) + '. Then add the remaining ' + (c + a - 7) + '.',
        'frame',
        [c, a + 3],
      )
    case 'doubles':
      return q('Doubles', plus(c, c), 2 * c, 'Imagine two equal rows.', c + ' twice makes ' + 2 * c + '.', 'dots', [c, c, 1])
    case 'regroup':
      return q(
        'Regroup ones',
        plus(10 * a + c, 10 * b + 5),
        10 * sum + c + 5,
        'Exchange ten single cubes for a rod.',
        c + 5 + ' ones become 1 ten and ' + amount(c - 5, 'one') + '.',
        'blocks',
        [sum, c + 5],
      )
    case 'take':
      return q(
        'Take away',
        minus(c, b),
        c - b,
        'Tap beads to cross them out.',
        'Start at ' + c + ' and remove ' + b + '.',
        'dots',
        [c],
      )
    case 'gap':
      return q(
        'Difference',
        'How many more is ' + c + ' than ' + a + '?',
        c - a,
        'Match the bars at the left.',
        a + ' plus ' + (c - a) + ' makes ' + c + '.',
        'bars',
        [c, a],
      )
    case 'cross':
      return q(
        'Subtract through ten',
        minus(10 + b, c),
        10 + b - c,
        'Take away ' + b + ' first.',
        'At 10, subtract the remaining ' + (c - b) + '.',
        'frame',
        [10 + b],
      )
    case 'borrow':
      return q(
        'Exchange a ten',
        minus(many, less),
        many - less,
        'Unpack one ten into ten ones.',
        c - 1 + ' tens and ' + (10 + b) + ' ones let us subtract ' + less + '.',
        'blocks',
        [c, b],
        [],
        undefined,
        10 * (c - a) + 3,
      )
    case 'tens':
      return q(
        'Tens and ones',
        'What number do the blocks show?',
        large,
        'Each rod is worth ten.',
        amount(t, 'ten') + ' plus ' + amount(u, 'one') + ' make ' + large + '.',
        'blocks',
        [t, u],
      )
    case 'blocks':
      return q(
        'Build a number',
        'Build ' + large + ' using tens and ones.',
        large,
        'Use one rod for each ten.',
        amount(t, 'rod') + ' and ' + amount(u, 'cube') + ' make ' + large + '.',
        'blocks',
        [0, 0],
        [],
        'trade',
      )
    case 'zero':
      return q(
        'Zero as a placeholder',
        'Which number has ' + a + ' hundreds, no tens and ' + d + ' ones?',
        100 * a + d,
        'Keep a place for the tens.',
        'Write zero between ' + a + ' and ' + d + '.',
        undefined,
        [],
        [10 * a + d, 100 * a + 10 * d, 100 * d + a],
      )
    case 'round':
      return q(
        'Round to tens',
        'Round ' + large + ' to the nearest ten.',
        Math.round(large / 10) * 10,
        'If the ones digit is five or more, round up.',
        'The ones digit is ' + u + '.',
        undefined,
        [],
        [10 * t, 10 * t + 10, large],
      )
    case 'million':
      return q(
        'Millions',
        'What is the value of the digit ' + a + ' in ' + a + ',0' + t + '0,000?',
        a * 1000000,
        'Read in groups of three digits.',
        a + ' millions is ' + a * 1000000 + '.',
        undefined,
        [],
        [10000 * a, 100000 * a, 1000 * a],
      )
    case 'array':
      return q(
        'Equal rows',
        'There are ' + a + ' rows with ' + b + (b === 1 ? ' block' : ' blocks') + ' in each row. How many blocks in all?',
        g,
        'Count one row at a time.',
        a + ' groups of ' + b + ' make ' + g + '.',
        'grid',
        [a, b],
      )
    case 'product':
      return q(
        'Multiply',
        times(c, d),
        c * d,
        'Count equal groups, not just the two numbers.',
        c + ' groups of ' + d + ' make ' + c * d + '.',
        story ? 'grid' : undefined,
        [c, d],
        [],
        undefined,
        c + d,
      )
    case 'split':
      return q(
        'Split a factor',
        times(10 + b, a),
        (10 + b) * a,
        'Split the first factor into 10 and ' + b + '.',
        10 * a + ' plus ' + g + ' makes ' + (10 + b) * a + '.',
      )
    case 'multi':
      return q(
        'Two-digit factors',
        times(large, 10 + b),
        large * (10 + b),
        'Multiply by 10, then by ' + b + '. Add both products.',
        large * 10 + ' plus ' + large * b + ' gives ' + large * (10 + b) + '.',
      )
    case 'share':
      return q(
        'Equal shares',
        'Share ' + g + ' bananas equally among ' + a + ' friends. How many are for each one?',
        b,
        equal,
        a + ' groups of ' + b + ' use all ' + g + '.',
        'grid',
        [a, g],
        [],
        'share',
      )
    case 'inverse':
      return q(
        'Inverse operations',
        story ? 'Share ' + c * d + ' ' + item + ' equally among ' + c + ' friends. How many are for each one?' : c * d + ' ÷ ' + c + ' = ?',
        d,
        'What times ' + c + ' gives ' + c * d + '?',
        c + ' times ' + d + ' is ' + c * d + '.',
        undefined,
        [],
        [],
        undefined,
        c * d - c === d ? undefined : c * d - c,
      )
    case 'remain': {
      const left = pick(a)
      return q(
        'Remainders',
        'You have ' + (g + left) + ' apples. You put ' + a + ' in each bag. How many apples are left over when no more bags can be filled?',
        left,
        'Make as many full bags as possible.',
        b + ' full bags hold ' + g + '. There are ' + left + ' left.',
        'dots',
        [g + left],
      )
    }
    case 'long':
      return q(
        'Long division',
        large * c + ' ÷ ' + c + ' = ?',
        large,
        'Divide the leading digits, then bring down the next digit.',
        large + ' times ' + c + ' checks the result.',
      )
    case 'parts':
      return q(
        'Equal parts',
        'Shade ' + num + ' out of ' + den + ' equal parts.',
        num,
        'Select pieces one at a time.',
        frac(num, den) + ' means ' + num + ' of ' + den + ' equal parts.',
        'slice',
        [den, 0],
        [],
        'shade',
      )
    case 'unit':
      return q(
        'Unit fractions',
        'Two pizzas are the same size. Which slice is bigger?',
        frac(1, den - 1),
        'More equal slices mean smaller pieces.',
        'One of fewer pieces is bigger.',
        'slice',
        [den, 1, den - 1],
        [frac(1, den - 1), frac(1, den)],
        undefined,
        frac(1, den),
      )
    case 'equivalent':
      return q(
        'Equivalent fractions',
        frac(num, den) + ' = ?/' + den * 2,
        num * 2,
        'Double both parts of the fraction.',
        'Each slice splits in two.',
        'slice',
        [den, num],
      )
    case 'fracsum':
      return q(
        'Add fractions',
        frac(num, den) + ' + ' + frac(1, den) + ' = ?',
        frac(num + 1, den),
        'The size of each part stays the same.',
        'Add the top numbers and keep the bottom number.',
        'slice',
        [den, num, den],
        [frac(num + 1, den * 2), frac(num, den), frac(num + 1, den + 1)],
      )
    case 'tenths':
      return q(
        'Tenths',
        'Write ' + frac(d, 10) + ' as a decimal.',
        '0.' + d,
        'The first place after the point counts tenths.',
        d + ' tenths is 0.' + d + '.',
        'slice',
        [10, d],
        ['0.0' + d, String(d), d + '.1'],
      )
    case 'hundredths':
      return q(
        'Hundredths',
        'Which decimal is ' + d + ' hundredths?',
        '0.0' + d,
        'Leave a zero in the tenths place.',
        'Divide ' + d + ' by 100.',
        undefined,
        [],
        ['0.' + d, d + '.00', d + '.01'],
      )
    case 'decadd':
      return q(
        'Decimal sums',
        money(large / 10) + ' + 0.0' + b + ' = ?',
        money((10 * large + b) / 100),
        'Align the decimal points.',
        'Add ' + amount(b, 'hundredth') + '.',
        undefined,
        [],
        [money((large + b) / 10), money(large / 10), money((large + b) / 100)],
      )
    case 'decmul':
      return q(
        'Decimal products',
        '0.' + c + ' × 0.' + a + ' = ?',
        money((c * a) / 100),
        'Tenths times tenths make hundredths.',
        c * a + ' hundredths.',
        undefined,
        [],
        [String(c * a), money((c * a) / 10), money((c * a) / 1000)],
      )
    case 'ratio':
      return q(
        'Scale a ratio',
        'A pattern uses ' + b + ' red ' + (b === 1 ? 'tile' : 'tiles') + ' for every ' + a + ' blue tiles. There are ' + a * k + ' blue tiles. How many red tiles are there?',
        b * k,
        'Find the scale factor for blue.',
        'Multiply both counts by ' + k + '.',
        'bars',
        [a, b],
        [],
        undefined,
        undefined,
        { labels: ['Blue', 'Red'] },
      )
    case 'rate':
      return q(
        'Unit rates',
        a + ' notebooks cost $' + g + '. How many dollars does one notebook cost?',
        b,
        'Divide cost by quantity.',
        g + ' divided by ' + a + ' gives ' + b + '.',
      )
    case 'percent':
      return q(
        'Percent of a set',
        'What is ' + 25 * b + '% of ' + 4 * c + '?',
        b * c,
        '25 percent is one quarter.',
        'One quarter is ' + c + '. Take ' + amount(b, 'quarter') + '.',
      )
    case 'sale':
      return q(
        'Discounts',
        'A coat costs $' + 10 * c + '. It is on sale for ' + 10 * a + '% off. How many dollars do you pay?',
        (10 - a) * c,
        'Subtract the discount from the original cost.',
        'Save $' + a * c + ' from $' + 10 * c + '.',
      )
    case 'shape':
      return q(
        'Name a shape',
        'Which shape has ' + edges + ' straight sides?',
        s,
        'Trace the outline.',
        'A ' + s + ' has ' + edges + ' sides.',
        undefined,
        [],
        sides,
      )
    case 'corner':
      return q(
        'Corners',
        'How many corners does this shape have?',
        edges,
        'Count each meeting of two sides once.',
        edges + ' sides meet at ' + edges + ' corners.',
        'shape',
        [edges],
      )
    case 'symmetry':
      return q(
        'Mirror symmetry',
        'How many lines of symmetry does a ' + (b % 2 ? 'square' : 'non-square rectangle') + ' have?',
        b % 2 ? 4 : 2,
        'Try folding it in half.',
        'Both have vertical and horizontal lines. Only a square also has both diagonals.',
      )
    case 'angle':
      return q(
        'Angles',
        'You make ' + b + ' quarter ' + (b === 1 ? 'turn' : 'turns') + '. How many degrees is that?',
        90 * b,
        'One right angle is 90 degrees.',
        b + ' times 90.',
        undefined,
        [],
        [90, 180, 270, 360],
      )
    case 'coord':
      return q(
        'Coordinates',
        'You start at the point (0, 0). You move right ' + a + ' and up ' + c + '. What point are you at?',
        '(' + a + ', ' + c + ')',
        'Horizontal comes first.',
        'Write x before y.',
        undefined,
        [],
        ['(' + c + ', ' + a + ')', '(' + a + ', 0)', '(0, ' + c + ')'],
      )
    case 'turn':
      return q(
        'Rotation',
        'You face north. You make ' + b + ' quarter ' + (b === 1 ? 'turn' : 'turns') + ' clockwise. Which way do you face now?',
        ['North', 'East', 'South', 'West'][b % 4],
        'Each turn moves one direction around the compass.',
        'Follow north, east, south, west, then north.',
        undefined,
        [],
        ['North', 'East', 'South', 'West'],
      )
    case 'length':
      return q('Length', 'How many units long is the strip?', c, 'Count spaces, not marks.', c + ' equal spaces.', 'ruler', [c])
    case 'metre':
      return q(
        'Convert units',
        a + ' meters = ? centimeters',
        a * 100,
        'A meter contains 100 centimeters.',
        a + ' groups of 100.',
        undefined,
        [],
        [a * 10, a * 1000, a],
      )
    case 'perimeter':
      return q(
        'Perimeter',
        'A rectangle is ' + c + ' units long and ' + a + ' units wide. What is its perimeter?',
        2 * (c + a),
        'Count all four outside edges.',
        c + ' + ' + a + ' + ' + c + ' + ' + a + '.',
        undefined,
        [],
        [],
        undefined,
        c * a === 2 * (c + a) ? undefined : c * a,
        { figure: ['rect', c, a] },
      )
    case 'area':
      return q(
        'Area',
        'How many unit squares cover this rectangle?',
        a * c,
        'Multiply rows by columns.',
        a + ' rows of ' + c + '.',
        'grid',
        [a, c],
      )
    case 'volume':
      return q(
        'Volume',
        'A box is ' + a + ' units long, ' + b + (b === 1 ? ' unit' : ' units') + ' wide and ' + c + ' units high. How many unit cubes fill it?',
        g * c,
        'Find the area of one layer.',
        g + ' cubes per layer times ' + c + ' layers.',
        'prism',
        [a, b, c],
      )
    case 'hour':
      return q(
        'Read a clock',
        'What time is it?',
        minutes(h),
        'The short hand tells the hour.',
        'The long hand points at 12.',
        'clock',
        [h, 0],
        [minutes(h + 1), minutes(h === 1 ? 12 : h - 1), h + ':30'],
      )
    case 'half':
      return q(
        'Set the clock',
        'Set the clock to half past ' + h + '.',
        h + ':30',
        'The long hand points down at 30 minutes.',
        'The short hand is halfway to the next hour.',
        'clock',
        [h, 30],
        [],
        'clock',
      )
    case 'elapsed':
      return q(
        'Elapsed time',
        'How many minutes are there from ' + a + ':45 to ' + (a + 1) + ':' + 10 * b + '?',
        15 + 10 * b,
        'First reach the next hour.',
        '15 plus ' + 10 * b + ' minutes.',
      )
    case 'week':
      return q(
        'Calendars',
        'How many days are in ' + a + ' weeks and ' + b + (b === 1 ? ' day?' : ' days?'),
        7 * a + b,
        'A week lasts seven days.',
        7 * a + ' days plus ' + b + ' more.',
      )
    case 'coins':
      return q(
        'Count cents',
        'How many cents altogether?',
        price + b,
        'Count the fives first.',
        price + ' cents plus ' + amount(b, 'cent') + '.',
        'coins',
        [k, b],
      )
    case 'change':
      return q(
        'Make change',
        'A toy is $' + d + '. You pay with $10. How many dollars do you get back?',
        10 - d,
        'Count up to ten.',
        d + ' plus ' + (10 - d) + ' is ten.',
        'bars',
        [10, d],
        [],
        undefined,
        undefined,
        { labels: ['Pay', 'Toy'] },
      )
    case 'budget':
      return q(
        'Budget',
        'You have $' + (large + g) + '. You buy ' + a + ' books for $' + b + ' each. How many dollars do you have left?',
        large,
        'Find the total spent first.',
        'You spent $' + g + '.',
      )
    case 'profit':
      return q(
        'Profit',
        'You make ' + a + ' toys. Each toy costs $' + b + ' to make and sells for $' + c + '. How many dollars of profit do you make in all?',
        a * (c - b),
        'Find profit per toy first.',
        'Each toy earns $' + (c - b) + ' after costs.',
      )
    case 'interest':
      return q(
        'Simple interest',
        'You save $' + a * 100 + ' and earn ' + b + '% simple interest each year. How many dollars of interest do you earn in two years?',
        2 * g,
        'Find one year of interest and double it.',
        '$' + g + ' each year for two years.',
      )
    case 'graph':
      return q(
        'Read a graph',
        'How many votes did blue get?',
        c,
        'Each block is one vote.',
        c + ' blocks are blue.',
        'chart',
        [c, a, b],
        [],
        undefined,
        undefined,
        { labels: ['Blue', 'Orange', 'Green'] },
      )
    case 'range':
      return q(
        'Range',
        'What is the range of ' + [a, c, c + b].join(', ') + '?',
        c + b - a,
        'Subtract the smallest from the largest.',
        c + b + ' minus ' + a + '.',
      )
    case 'mean':
      return q(
        'Mean',
        'What is the mean of ' + [c - b, c, c + b].join(', ') + '?',
        c,
        'Share the sum equally between three groups.',
        'The sum is ' + 3 * c + '. Divide by 3.',
      )
    case 'median':
      return q(
        'Median',
        'What is the median of ' + [c + b, a, c].join(', ') + '?',
        c,
        'Sort them and choose the middle number.',
        [a, c, c + b].join(', ') + '.',
      )
    case 'chance':
      return q(
        'Probability',
        'You spin the spinner once. What is the probability of landing on blue?',
        frac(num, den),
        'Count blue sectors over all equal sectors.',
        num + ' blue out of ' + den + '.',
        'spinner',
        [den, num],
        [frac(num, den + 1), frac(den, num), frac(num + 1, den)],
      )
    case 'repeat':
      return q(
        'Repeating units',
        'Which color comes next?',
        b % 2 ? 'Blue' : 'Orange',
        'Find the part that repeats.',
        'Blue, orange, repeat.',
        'pattern',
        [b + 3],
        ['Blue', 'Orange'],
      )
    case 'sequence':
      return q(
        'Growing patterns',
        'What number comes next? ' + seq.join(', ') + ', ?',
        a + 4 * b,
        'Find the difference between neighbors.',
        'Add ' + b + ' every time.',
      )
    case 'grow':
      return q(
        'Doubling',
        'What number comes next? ' + a + ', ' + 2 * a + ', ' + 4 * a + ', ?',
        8 * a,
        'Multiply by the same number each time.',
        'Double ' + 4 * a + '.',
      )
    case 'function':
      return q(
        'Function machine',
        'A machine multiplies by ' + a + ' and then adds ' + b + '. You put in ' + c + '. What number comes out?',
        a * c + b,
        'Follow the two steps in order.',
        a * c + ' plus ' + b + '.',
      )
    case 'loop':
      return q(
        'Coding loops',
        'A robot starts at ' + b + ' on a number line. It moves forward ' + c + ' steps, ' + a + ' times. What number does it stop on?',
        b + a * c,
        'Multiply steps by repeats. Then add the start.',
        a * c + ' steps after ' + b + '.',
      )
    case 'missing':
      return q(
        'Find a missing part',
        a + ' + ? = ' + sum,
        b,
        'Subtract the known part from the whole.',
        sum + ' minus ' + a + ' equals ' + b + '.',
        'bars',
        [sum, a],
      )
    case 'balance':
      return q(
        'Balance',
        c + ' + ' + a + ' = ? + ' + b,
        c + a - b,
        'Both sides must have equal totals.',
        c + a + ' minus ' + b + '.',
        'scale',
        [c, a, b],
        [],
        undefined,
        c + a,
      )
    case 'equation':
      return q(
        'Solve for x',
        a + ' × x + ' + b + ' = ' + (a * c + b) + '. What is x?',
        c,
        'Undo addition before multiplication.',
        'Subtract ' + b + ' then divide by ' + a + '.',
      )
    case 'negative':
      return q(
        'Below zero',
        a + ' − ' + c + ' = ?',
        a - c,
        'Move left past zero.',
        amount(c - a, 'step') + ' below zero.',
        'line',
        [a, -c],
        [c - a, a + c, 0],
      )
    case 'bracket':
      return q(
        'Grouped expressions',
        a + ' × (x + ' + b + ') = ' + a * (c + b) + '. What is x?',
        c,
        'Divide both sides first.',
        'Divide by ' + a + ' and subtract ' + b + '.',
      )
    case 'odd':
      return q(
        'Odd one out',
        'Which number is odd?',
        2 * d + 1,
        'Make groups of two. An odd number leaves one out.',
        'Odd numbers leave one unpaired.',
        undefined,
        [],
        [2 * c, 2 * a, 2 * b],
        undefined,
        undefined,
        { choose: true },
      )
    case 'pairs':
      return q(
        'Handshakes',
        a + ' friends each shake hands with every other friend once. How many handshakes?',
        (a * (a - 1)) / 2,
        'Count pairs without counting anyone twice.',
        a + ' × ' + (a - 1) + ' counts each pair twice. Halve it.',
      )
    case 'outfits':
      return q(
        'Combinations',
        'You have ' + a + ' hats, ' + b + (b === 1 ? ' coat' : ' coats') + ' and 2 pairs of shoes. An outfit is one of each. How many different outfits can you make?',
        2 * g,
        'For every hat try every coat and both shoe styles.',
        a + ' times ' + b + ' times 2.',
      )
    case 'prime':
      return q(
        'Prime numbers',
        'Which number is prime?',
        [7, 11, 13, 17][b - 1],
        'A prime number can be divided evenly only by 1 and itself.',
        'Only 1 and the number itself divide it exactly.',
        undefined,
        [],
        [2 * c, 3 * a, 5 * d],
        undefined,
        undefined,
        { choose: true },
      )
    case 'paths':
      return q(
        'Working backwards',
        'I think of a number. I double it and add ' + b + '. I get ' + (2 * c + b) + '. What was my number?',
        c,
        'Reverse the last step first.',
        'Subtract ' + b + ' then halve.',
      )
    case 'story':
      return q(
        'Join a story',
        friend + ' picked ' + a + ' ' + item + ' and found ' + b + ' more. How many ' + item + ' in all?',
        sum,
        'Join the two parts.',
        a + ' plus ' + b + '.',
        'dots',
        [a, b],
      )
    case 'start':
      return q(
        'Missing start',
        friend + ' gave away ' + b + ' ' + (b === 1 ? item.slice(0, -1) : item) + ' and has ' + c + ' left. How many ' + item + ' did ' + friend + ' have at first?',
        c + b,
        'Put the ones given away back.',
        c + ' plus ' + b + '.',
      )
    case 'extra':
      return q(
        'Useful information',
        friend + ' has ' + a + ' bags of ' + c + ' ' + item + ' each. ' + friend + ' also wears ' + (b + 1) + ' badges. How many ' + item + ' does ' + friend + ' have in all?',
        a * c,
        'Ignore what is not being counted.',
        'The badges do not affect the total.',
      )
    case 'total':
      return q(
        'Comparison model',
        'Bongo has ' + c + ' bananas. Ember has ' + b + ' more than Bongo. How many bananas do they have together?',
        2 * c + b,
        'Find Ember’s amount first. Then combine both bars.',
        c + ' plus ' + (c + b) + '.',
        'bars',
        [c, c + b],
        [],
        undefined,
        undefined,
        { labels: ['Bongo', 'Ember'] },
      )
    case 'two':
      return q(
        'Two steps',
        'You buy ' + a + ' packs with ' + c + ' stickers in each pack. You give away ' + b + '. How many stickers do you have left?',
        a * c - b,
        'Multiply first. Then subtract.',
        a * c + ' minus ' + b + '.',
      )
    case 'info': {
      const known = pick(2)
      return q(
        'Enough information?',
        friend +
          ' has ' +
          a +
          ' bags of ' +
          item +
          (known ? ' with ' + b + ' in each bag.' : '.') +
          ' Can we tell how many ' +
          item +
          ' there are in total?',
        known ? 'Yes' : 'No',
        'Do we know the number per bag?',
        known ? 'Multiply the number of bags by the number in each bag.' : 'The number per bag is missing.',
        undefined,
        [],
        ['Yes', 'No'],
      )
    }
    default:
      throw new Error('Missing math skill ' + id)
  }
}
export const title = (id: string) => course[id]?.name ?? generate(id, 123).title

// A second representation requires identifying a relationship instead of replaying a gesture.
export function transfer(id: string, seed: number) {
  const original = generate(id, seed, true)
  const {
    values: [a, b],
    answer,
  } = original
  const plain = (text: string, answer: string, choices: string[], explain = original.explain): Question => ({
    title: original.title,
    text,
    answer,
    hint: original.hint,
    choices,
    explain,
    values: [],
  })
  switch (id) {
    case 'share':
      return plain('Which multiplication checks ' + b + ' ÷ ' + a + ' = ' + answer + '?', a + ' × ' + answer, [
        a + ' × ' + (+answer + 2),
        a + ' × ' + answer,
        a + ' × ' + (+answer + 1),
      ])
    case 'blocks':
      return plain('What is ' + answer + ' made of?', amount(answer[0], 'ten') + ' and ' + amount(answer[1], 'one'), [
        amount(answer[0], 'ten') + ' and ' + amount(answer[1], 'one'),
        amount(answer[0], 'one'),
        amount(answer[1], 'hundred'),
      ])
    case 'half':
      return plain('Which time is half past ' + a + '?', answer, [a + ':15', a + ':45', answer])
    case 'parts':
      return plain('A pizza has ' + a + ' equal slices. You ate ' + answer + '. What fraction of the pizza did you eat?', answer + '/' + a, [
        a + '/' + answer,
        answer + '/' + a,
        answer + '/' + (a + 1),
      ])
    case 'build':
    case 'bond': {
      const v = Number(answer)
      return plain(
        id === 'build' ? 'One of ' + v + ' apples rolls away. How many are left?' : a + ' + ? = 10',
        String(id === 'build' ? v - 1 : v),
        [v, v - 1, v + 1].map(String),
        id === 'build' ? v + ' minus 1 gives ' + (v - 1) + '.' : original.explain,
      )
    }
  }
  // A yes or no question, or one that only makes sense next to its choices, stays as it is.
  if (original.choose || original.answer === 'Yes' || original.answer === 'No' || ['match', 'shape'].includes(id)) return original
  // Check a proposed answer. Hide the original choices and keep any required diagram.
  const wrong = original.choices.filter((x) => x !== answer)
  const proposed = seed % 2 ? answer : wrong[seed % wrong.length]
  return {
    ...original,
    text: original.text + ' Bongo says “' + proposed + '”. Is Bongo right?',
    choices: ['Yes', 'No'],
    answer: proposed === answer ? 'Yes' : 'No',
    explain: original.explain.replace(/[^.!?]$/, '$&.') + ' The answer is ' + answer + '.',
    trap: undefined,
  }
}
