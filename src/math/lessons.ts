/**
 * "Learn it first": a few short animated scenes for every topic. One line each,
 * read aloud, with a drawing from LessonArt.tsx that changes with the scene.
 *
 * A topic opens by itself the first time a child meets it, unless its puzzle
 * explains itself (`easy`). It can always be skipped, and opened again from a puzzle.
 */
import { units } from './course'
import type { MathData } from './engine'

export type Lesson = { title: string; lines: string[]; easy?: boolean }
const make = (title: string, ...lines: string[]): Lesson => ({ title, lines })
const easy = (title: string, ...lines: string[]): Lesson => ({ title, lines, easy: true })

const pictured = {
  // Sorting, counting and number sense
  same: easy('Same and different', 'Look for the ones that are the same.', 'Put the same ones together.', 'Now you can count just one kind.'),
  oddone: easy('Which one does not belong', 'Say what each one is.', 'Three are animals. The apple does not belong.'),
  more: easy('More or fewer', 'Match them up, one to one.', 'Blue has extra. Blue has more.', 'Orange has fewer.'),
  conserve: easy('Still the same number', 'Two rows of 5 beads.', 'Spread one row out.', 'It is still 5. Moving beads does not change how many.'),
  count: make('Count each one', 'Touch each one once.', 'Say one number each time. 1, 2, 3, 4, 5.', 'The last number tells how many. 5!'),
  jumps: make('Count in jumps', 'Start at 2. Jump 2 more.', 'Make every jump the same. 4, 6, 8.', 'Counting back? Jump the other way.'),
  one: make('One more, one less', 'The frog is on 3.', 'One more is the next number. 4.', 'One less is the number just before. 2.'),
  parts: make('Parts of a number', 'Here are 5 beads.', '3 are blue and 2 are orange. 3 and 2 make 5.', 'Know one part? Count up to find the other part.'),
  teens: make('Ten and some more', 'Here is a full ten.', 'Put 3 more next to it. 10 and 3 more make 13.'),
  tens: make('Tens and ones', 'Ten ones make one ten.', '2 tens and 3 ones make 23.', 'So the 2 is worth 20, and the 3 is worth 3.'),
  tenmore: make('Ten more, ten less', 'Here is 34. 3 tens and 4 ones.', 'Ten more adds one ten. 44.', 'Ten less takes one ten away. 24. The ones never change.'),
  bigger: make('Which number is greater?', '42 or 39? Look at the tens first.', '4 tens is more than 3 tens. So 42 is greater.', 'Are the tens the same? Then look at the ones.'),
  digits: make('Every digit has a place', 'Each digit has its own place.', 'The 4 is in the hundreds place. It is worth 400.', 'No tens? Write 0 there to keep the place.'),
  shift: make('Ten times as much', 'Each place is worth 10 times the place on its right.', 'Times 10 moves every digit one place left. 6 becomes 60.', 'Times 100 moves them two places. 6 becomes 600. Count the zeros to know how far.'),
  round: make('Rounding', '38 is between 30 and 40.', 'It is closer to 40. So 38 rounds to 40.', 'Right in the middle? 35 rounds up to 40.'),

  // Adding and taking away
  add: make('Put together', '3 blue beads and 2 orange beads.', 'Push them together.', 'Start at 3 and count on. 4, 5. That makes 5.'),
  three: make('Add three numbers', '9 + 6 + 4. Look for two that make ten.', '6 and 4 make 10.', '10 and 9 more make 19.'),
  maketen: make('Make a ten', '8 + 5. Fill up the ten first.', '8 needs 2 more. Take 2 from the 5.', 'Now it is 10 and 3. That makes 13.'),
  doubles: make('Doubles', 'A double is the same number twice. 4 + 4 = 8.', '4 + 5 is one more than the double.', 'So 4 + 5 = 9.'),
  twin: make('Two equal numbers', 'Here are 8 beads.', 'Share them into two equal groups.', '4 and 4. Each number is 4.'),
  missing: make('Find the missing part', 'There are 8 in all. One part is 5.', 'The other part is hiding.', 'Count up from 5. 6, 7, 8. The missing part is 3.'),
  undo: make('How many at first?', '3 went away. 5 are left.', 'Put them back together.', '5 + 3 = 8. There were 8 at first.'),
  take: make('Take away', 'Start with 5.', '2 go away.', 'Count what is left. 5 − 2 = 3.'),
  cross: make('Take away through ten', '13 − 5. Go back to 10 first.', 'That is 3 steps. 2 more to go.', '2 more steps lands on 8.'),
  difference: make('How many more?', 'Line up the two bars.', 'Blue sticks out. That part is how many more.', '7 − 4 = 3. Blue has 3 more.'),
  morethan: make('Some more than', 'Blue has 4. Orange has 3 more than blue.', 'Make the same bar. Then add 3.', '4 + 3 = 7. Orange has 7.'),
  together: make('Two amounts together', 'Bongo has 4. Ember has 3 more than Bongo.', 'Find Ember first. 4 + 3 = 7.', 'Now add both. 4 + 7 = 11.'),
  coladd: make('Add big numbers', '37 + 25. Add the ones first. 7 + 5 = 12.', '12 ones is 1 ten and 2 ones. Move the ten over.', 'Now add the tens. 1 + 3 + 2 = 6. The answer is 62.'),
  colsub: make('Take away big numbers', '52 − 27. Ones first. 2 is too small to take away 7.', 'Trade 1 ten for 10 ones. Now 12 − 7 = 5.', 'Then the tens. 4 − 2 = 2. The answer is 25.'),
  equal: make('The equal sign', 'This sign means both sides are the same amount.', '3 + 2 is 5. 4 + 1 is 5.', 'Both sides are 5. They are the same!'),
  balance: make('Keep it balanced', 'Both sides must have the same total.', 'Work out the full side. 7 + 4 = 11.', '6 + 5 = 11 too. So the missing number is 6.'),

  // Multiplying and dividing
  rows: make('Equal rows', '3 rows with 4 in each row.', 'Count by fours. 4, 8, 12.', '3 × 4 = 12. Turn it around and 4 × 3 = 12 too.'),
  split: make('Split to multiply', '14 × 6 is a big rectangle. Split 14 into 10 and 4.', '10 × 6 = 60 and 4 × 6 = 24.', 'Add the parts. 60 + 24 = 84.'),
  share: make('Share equally', 'Share 12 apples among 3 friends.', 'Give one to each friend. Go around again until none are left.', 'Everyone gets 4. 12 ÷ 3 = 4.'),
  groups: make('Make equal groups', 'How many groups of 3 are in 12?', 'Circle 3 at a time.', '4 groups. 12 ÷ 3 = 4, because 4 × 3 = 12.'),
  remainder: make('What is left over', '14 apples. 4 go in each bag.', '3 bags are full.', '2 apples are left over. That is the remainder.'),
  roundup: make('One more car', '14 people. 4 fit in each car.', '3 cars are full, but 2 people are still waiting.', 'They need a car too. 3 + 1 = 4 cars.'),
  longdiv: make('Long division', '84 ÷ 3. Start with the 8 tens. Each group gets 2, and 2 tens are left.', 'Put those 2 tens with the 4 ones. That is 24.', '24 ÷ 3 = 8. The answer is 28.'),

  // Fractions
  fraction: make('Parts of a whole', 'Cut one whole into 4 equal parts.', 'Color 3 parts. That is three fourths.', 'The bottom number says how many parts. The top number says how many are blue.', 'All 4 parts make the whole again.'),
  fraccompare: make('Which fraction is greater?', 'Two pizzas, the same size. More cuts make smaller slices.', 'So 1/2 is more than 1/4.', 'Are the slices the same size? Then more slices is more.'),
  fracset: make('Part of a group', '2/3 of 12. Make 3 equal groups.', 'Each group is 1/3. That is 4.', 'Take 2 groups. 2/3 of 12 is 8.'),
  equivalent: make('Same amount, new name', 'Here is 1/2.', 'Cut every part in two. Now it is 2/4.', 'Same amount! Multiply or divide top and bottom by the same number.'),
  fracadd: make('Same size pieces', '2/6 + 3/6. All the pieces are the same size.', 'So just add the tops. 2 + 3 = 5.', 'The bottom stays the same. The answer is 5/6.', 'Taking away works the same way. 5/6 − 3/6 = 2/6.'),
  mixed: make('Wholes and pieces', 'Here are 5 fourths.', '4 fourths fill 1 whole. 1 fourth is left.', 'Going back, 1 whole is 4 fourths. And 1 more makes 5/4.'),
  fractimes: make('A fraction, many times', '3 × 2/8 means 2/8, three times.', 'Count the pieces. 3 × 2 = 6.', 'The pieces did not change size. The answer is 6/8.'),
  fracfit: make('How many pieces fit?', '2 ÷ 1/3 asks how many thirds fit in 2.', 'Each whole holds 3 thirds.', '2 × 3 = 6. So 6 pieces fit.'),
  common: make('Different size pieces', '1/2 and 1/3. The pieces do not match.', 'Cut both into sixths. 1/2 is 3/6 and 1/3 is 2/6.', 'Now they match. Add the tops: 5/6. Or subtract them: 1/6.'),
  fracmulti: make('A part of a part', '1/2 × 3/4 means half of 3/4.', 'Color 3/4. Then take half of it.', '3 of 8 pieces. Top × top and bottom × bottom: 3/8.'),
  fracdiv: make('Divide by a fraction', '3/4 ÷ 1/8 asks how many eighths fit in 3/4.', 'Count them. 6 fit.', 'The quick way: flip the second fraction and multiply. 3/4 × 8/1 = 24/4, which is 6.'),

  // Decimals, ratios and percents
  decimal: make('Tenths and hundredths', 'Cut 1 into 10 strips. Each strip is 0.1.', 'Cut a strip into 10. Each square is 0.01.', '3 strips and 4 squares make 0.34.'),
  decfrac: make('Fractions as decimals', '7/10 is 7 of 10 parts.', 'The first place after the point is tenths. So 7/10 = 0.7.', 'Hundredths need two places. 7/100 = 0.07.'),
  decadd: make('Line up the points', '3.5 + 0.25. Line up the points.', 'Fill the empty place with 0.', 'Now add or subtract as usual. 3.50 + 0.25 = 3.75.'),
  deccompare: make('Which decimal is greater?', '0.5 or 0.35? Give both the same number of digits.', '0.50 and 0.35. 50 is more than 35.', 'So 0.5 is greater.'),
  decmul: make('Multiply decimals', '1.2 × 3. Leave the point out for now.', '12 × 3 = 36.', 'Count the digits after the points in the question. There is 1, so the answer is 3.6.'),
  decdiv: make('Divide decimals', '3.6 ÷ 3. Think of 3.6 as 36 tenths.', '36 tenths ÷ 3 = 12 tenths.', '12 tenths is 1.2.'),
  ratio: make('Repeat the group', '2 red for every 3 blue. That is one group.', 'Repeat the group 3 times.', '6 red and 9 blue. 15 in all.', 'Find how many groups there are. Then multiply each part.'),
  rate: make('Find the amount for one', '3 notebooks cost $12.', 'Share the cost equally. 12 ÷ 3 = 4.', 'One notebook costs $4. That is 400 cents.'),
  mapscale: make('Reading a map', 'On this map, 1 cm means 5 km.', 'The towns are 4 cm apart.', '4 × 5 = 20. They are 20 km apart.'),
  percent: make('Out of 100', 'Percent means out of 100. This is 20%.', '1% of 300 is 300 ÷ 100 = 3.', 'So 20% of 300 is 20 × 3 = 60.'),
  percentwhole: make('From a part to the whole', '20% of a number is 60.', 'Find 1% first. 60 ÷ 20 = 3.', '100% is 3 × 100 = 300. That is the whole number.'),
  sale: make('Percent off', 'A coat costs $200. It is 10% off.', '10% of 200 is 20. That part comes off.', '200 − 20 = 180. You pay $180.'),
  tax: make('Percent added', 'A bike costs $200, plus 5% tax.', '5% of 200 is 10.', 'Tax is added on. 200 + 10 = 210.'),
  interest: make('Interest', 'You save $200. The bank pays you 5% each year.', '5% of 200 is 10. That is one year.', 'Two years earn 2 × 10 = 20 dollars.'),

  // Shapes and space
  names: make('Shape names', 'A circle is round.', 'A triangle has 3 sides.', 'A square has 4 equal sides. A rectangle has 2 long and 2 short.'),
  flat: make('Flat shapes', 'Count the straight sides. 3 sides make a triangle.', 'A square has 4 equal sides. A rectangle has 2 long and 2 short.', 'A circle is round. It has no corners.', '5 sides make a pentagon. 6 sides make a hexagon.'),
  solid: make('Solid shapes', 'A flat shape is like a picture. A solid shape you can hold.', 'A sphere is like a ball. A cube is like a box.', 'A cylinder is like a can. A cone has one point.'),
  faces: make('Flat faces', 'A face is a flat side you can stand a shape on.', 'A cylinder has 2 flat faces. A cone has 1.', 'A cube has only flat faces. A sphere has none.'),
  cube: make('Parts of a cube', 'A face is a flat side. A cube has 6 faces.', 'An edge is where two faces meet. A cube has 12 edges.', 'A corner is a point. A cube has 8 corners.'),
  build: easy('Shapes from shapes', 'Here are two triangles.', 'Slide them together. They make a square!'),
  symmetry: make('Fold and match', 'Fold the shape down the middle.', 'Both halves match. The fold is a line of symmetry.', 'Try every way to fold. A square has 4 lines.'),
  turns: make('Turning', 'A quarter turn is 90 degrees.', 'Two quarter turns make 180 degrees. Now you face the other way.', 'Four make 360 degrees. You are back where you started.'),
  lineangle: make('Angles on a line', 'A straight line is 180 degrees.', 'One angle is 70. The other is 180 − 70 = 110.', 'A full turn is 360. Take away the parts you know.'),
  triangle: make('Angles in a triangle', 'Take the three corners of a triangle.', 'Put them side by side. They make a straight line, 180 degrees.', 'Know two angles? Take both away from 180.'),
  outside: make('Walk around a shape', 'Walk along the edge. Turn at every corner.', 'Back at the start, you have made one full turn. 360 degrees.', '4 equal turns. 360 ÷ 4 = 90 degrees each.'),
  coord: make('Find a point', 'Start at 0. The first number goes across.', 'The second number goes up.', 'Across 3 and up 2. That point is (3, 2).'),
  coorddist: make('How far apart?', 'A is at −2. B is at 3.', 'From A to zero is 2 steps. From zero to B is 3 steps.', '2 + 3 = 5. They are 5 apart.'),
  reflect: make('Mirror a point', 'A mirror line flips a point to the other side.', 'Flip across the y-axis, and left becomes right. (3, 2) goes to (−3, 2).', 'Flip across the x-axis, and up becomes down. (3, 2) goes to (3, −2).'),
  around: make('Around a circle', 'The radius goes from the middle to the edge.', 'Two of them make the full width.', 'All the way around is 3.14 widths. So 3.14 × 2 × radius.'),
  circlearea: make('Inside a circle', 'Make a square with the radius as its side.', 'A little more than 3 of these squares fill the circle.', 'Area = 3.14 × radius × radius.'),

  // Measuring
  length: make('How long is it?', 'Line up the ends.', 'Count the units, with no gaps. 1, 2, 3, 4, 5.', 'Blue is 5 units long. Blue is longer.'),
  perimeter: make('All the way around', 'Perimeter is the walk all around the edge.', 'Add every side. 5 + 3 + 5 + 3 = 16.', 'Are all the sides the same? Multiply one side by how many there are.'),
  sideback: make('Find a side', 'This square is 16 all the way around.', '4 equal sides, so 16 ÷ 4 = 4 for each.', 'A rectangle? Halfway around is one long and one short side. 16 ÷ 2 = 8, and 8 − 3 = 5.'),
  area: make('Space inside', 'Area is how much space is inside.', 'Cover it with squares. 3 rows of 5.', 'So multiply length by width. 5 × 3 = 15 squares.'),
  areaback: make('From area to side', 'The area is 15. The length is 5.', 'How many rows of 5 make 15?', '15 ÷ 5 = 3. The width is 3.', 'A square? Find the number that makes the area times itself. 5 × 5 = 25.'),
  lfloor: make('A corner cut out', 'Pretend the corner is not missing.', 'The big rectangle is 6 × 4 = 24.', 'The missing corner is 2 × 2 = 4. Take it away. 24 − 4 = 20.'),
  slant: make('A slanted shape', 'Cut a triangle off one end.', 'Slide it to the other end. It is a rectangle now!', 'So the area is base × height. 8 × 5 = 40.'),
  triarea: make('Area of a triangle', 'Take a triangle, and a copy of it.', 'Turn the copy. Together they make base × height.', 'One triangle is half. 8 × 5 ÷ 2 = 20.', 'Know the area? Double it and divide by the base to get the height.'),
  trapezoid: make('Area of a trapezoid', 'Take the shape, and a copy of it.', 'Turn the copy. Together the base is top + bottom. 4 + 8 = 12.', 'One shape is half. 12 × 5 ÷ 2 = 30.'),
  volume: make('Fill a box', 'Cover the bottom first. 3 × 2 = 6 cubes.', 'Stack more layers on top. Now there are 4.', '6 × 4 = 24 cubes.', 'Know the volume? Divide to find the height. 24 ÷ 6 = 4.'),
  surface: make('Unfold a box', 'Unfold the box. It has 6 faces.', 'The faces come in matching pairs.', 'Find the area of each face. Then add all 6.'),

  // Time and money
  clock: make('Read a clock', 'The short hand shows the hour. It points at 3.', 'The long hand is on 12. It is 3 o\'clock.', 'Each number the long hand passes is 5 more minutes. 5, 10, 15.', 'On the 6 it is half past. The time is 3:30.'),
  elapsed: make('How long did it take?', 'From 2:45 to 3:20. Jump to the next hour first.', 'That is 15 minutes.', 'Then 20 more. 15 + 20 = 35 minutes.', 'Looking for the start? Jump back.'),
  coins: make('Count coins', 'A quarter is 25 cents. A dime is 10. A nickel is 5. A penny is 1.', 'Start with the biggest coin.', 'Then count on. 25, 35, 40, 41 cents.'),
  change: make('Money back', 'The toy is $7. You pay $10.', 'Count up from 7 to 10. 8, 9, 10.', 'That is 3 more. You get $3 back.'),
  steps: make('Two steps', 'You buy 3 packs of 5 stickers. You give away 2.', 'First find how many you buy. 3 × 5 = 15.', 'Then take away 2. 15 − 2 = 13.'),
  saving: make('Save for something', 'You have $5. You want $20.', 'You still need 20 − 5 = 15.', 'Save $3 each week. 15 ÷ 3 = 5 weeks.'),
  profit: make('Profit', 'A toy costs $5 to make. You sell it for $9.', 'Profit is what is left. 9 − 5 = 4.', '3 toys? 3 × 4 = 12 dollars.'),

  // Data
  votes: make('Most and fewest', 'Each bar shows how many votes.', 'The longest bar got the most. The shortest got the fewest.'),
  graph: make('Read a graph', 'Each bar shows how many votes.', 'Count the blocks in a bar. Blue got 4 votes.', 'For all the votes, add the bars. 4 + 6 + 2 = 12.'),
  picturegraph: make('Picture graphs', 'Each star means 5 books.', 'Do not count by ones. Count by fives.', '4 stars. 5, 10, 15, 20 books.'),
  tally: make('Tally marks', 'Make one line for each thing.', 'The fifth line goes across. That is a group of 5.', 'Count by fives, then count the rest. 5, 10, 11, 12.'),
  frequency: easy('How many times?', 'How many times is 6 on the list?', 'Mark every 6.', 'Count the marks. 3 times.'),
  range: make('Range', 'Find the smallest number and the biggest number.', 'The range is how far apart they are. 11 − 4 = 7.'),
  mean: make('Mean', 'Three towers. 2, 6 and 4 blocks.', 'Share the blocks so every tower is the same.', 'Each has 4. That is the mean. 12 ÷ 3 = 4.'),
  missingscore: make('Find a missing score', 'Three scores have a mean of 5. So the total is 3 × 5 = 15.', 'Two scores are 4 and 3. That is 7.', 'The last score is 15 − 7 = 8.'),
  spread: make('How spread out?', 'The mean of 3, 6 and 9 is 6.', 'How far is each number from 6? 3, 0 and 3.', 'Find the mean of those. 6 ÷ 3 = 2.'),
  median: make('Median', 'First put the numbers in order.', 'The median is the one in the middle. 7.', 'Two in the middle? Go halfway between them.'),
  chance: make('Probability', 'The spinner has 5 equal parts.', '2 of them are blue.', 'So the chance of blue is 2 out of 5. That is 2/5.'),

  // Patterns and algebra
  repeat: easy('Patterns that repeat', 'Find the part that repeats.', 'Star, square. Star, square.', 'Say it again. The next one is a square.'),
  sequence: make('Find the jump', '3, 7, 11. How big is each jump?', 'Each jump is 4. Add 4 again. 15.', 'Some jumps grow. 1, then 2, then 3. So the next jump is 4.'),
  doubling: make('Doubling', '3, 6, 12. The jumps are not the same.', 'Each number is double the one before.', 'Double 12 is 24.'),
  squares: make('Square numbers', '1, 4 and 9 make squares.', 'Number 3 is 3 rows of 3.', 'So number 5 is 5 × 5 = 25.'),
  machine: make('Number machine', 'Put 5 in. The machine does one thing at a time.', 'First it multiplies by 3. 15.', 'Then it adds 2. 17 comes out.'),
  loop: make('Do it again', 'Start at 2. Jump 3, and do it 4 times.', '4 jumps of 3 is 12.', 'Add the start. 2 + 12 = 14.'),
  solve: make('Find x', '3 × x + 2 = 14. x is a hidden number.', 'Undo the + 2. Take 2 from both sides.', 'Undo the × 3. Divide both sides by 3. x is 4.'),
  brackets: make('Undo the outside first', '3 × (x + 2) = 18. The 3 multiplies everything in the brackets.', 'Divide both sides by 3. x + 2 = 6.', 'Take away 2. x is 4.'),
  bothsides: make('x on both sides', '5x + 3 = 4x + 10.', 'Take 4x from both sides. x + 3 = 10.', 'Take 3 from both sides. x is 7.'),
  negative: make('Below zero', 'Numbers keep going below zero.', '2 − 5. Start at 2 and go back 5.', 'You land on −3.'),
  absolute: make('Distance from zero', 'How far is −4 from zero?', 'Count the steps. 4.', '4 is 4 steps away too. Distance is never negative.'),
  negproduct: make('Multiply a negative', '−2 × 3 means three jumps of −2.', 'You land on −6.', 'A negative times a positive is negative.'),
  subnegative: make('Take away a negative', '−2 − (−5). Taking away a debt makes you richer.', 'So minus a negative is the same as plus.', '−2 + 5 = 3.'),
  order: make('What comes first?', '2 + 3 × 4. Multiply before you add.', '3 × 4 = 12.', 'Then 2 + 12 = 14.'),
  powers: make('Powers', 'The small number says how many times to use the big one.', '5² = 5 × 5 = 25.', '2³ = 2 × 2 × 2 = 8. It is not 2 × 3.'),
  liketerms: make('Add up the x', '3x means three of the same number.', '3 of them and 2 more make 5.', 'So 3x + 2x = 5x.'),
  distribute: make('Share the multiplying', '3(x + 2) is 3 rows of x + 2.', 'Every row has an x and a 2.', '3 × x and 3 × 2. So it is 3x + 6.'),
  evaluate: make('Put the number in', 'x = 4. What is 3x − 2?', 'Put 4 where the x is. 3 × 4 − 2.', '12 − 2 = 10.'),
  inequality: make('More than', 'x + 3 > 7. The left side must be more than 7.', 'If x is 4, it is just 7. Not enough.', 'So x must be more than 4. The smallest whole number is 5.'),

  // Reasoning
  odd: make('Odd and even', 'Make pairs.', '8 is even. Everyone has a partner.', '7 is odd. One is left out.'),
  secret: make('Secret number', 'It is more than 5. Cross out 5 and the ones before.', 'It is less than 9. Cross out 9 and the ones after.', '6, 7 or 8 could be it.', 'One more clue: it is odd. So it is 7!'),
  clues: make('One clue at a time', 'It is blue. Cross out the ones that are not blue.', 'It is not a circle. Cross that out too.', 'Only the blue star is left.'),
  inorder: make('Who is the tallest?', 'Bolt is taller than Ember.', 'Ember is taller than Fuzz.', 'Look at all three. Bolt is the tallest and Fuzz is the shortest.'),
  growing: easy('First and last', 'First there is an egg.', 'Then a chick comes out.', 'Last, it is a big hen.'),
  handshakes: make('Count every pair', '4 friends. Each pair shakes hands once.', 'The first friend shakes 3 hands.', 'The next has 2 new hands. Then there is 1 more.', '3 + 2 + 1 = 6 handshakes.'),
  outfits: make('Every way to match', '3 hats and 2 coats.', 'Each hat goes with both coats.', '3 × 2 = 6 outfits.', 'Shoes too? Multiply again.'),
  factorpairs: make('Rectangles from squares', '12 squares can make 1 row of 12.', 'Or 2 rows of 6. Or 3 rows of 4.', 'That is 3 different rectangles.'),
  prime: make('Prime numbers', '6 squares can make 2 rows of 3. So 6 is not prime.', '7 squares only make one long row.', 'So 7 is prime. Only 1 and 7 divide it.'),
  gcf: make('Greatest common factor', 'List the factors of 12 and of 18.', '1, 2, 3 and 6 are on both lists.', 'The greatest one is 6.'),
  lcm: make('First number they share', 'Count by 4. Count by 6.', '12 is the first number on both lists.', 'So 12 is the smallest multiple of both.'),
  backwards: make('Work backwards', 'A number was doubled. Then 3 was added. Now it is 11.', 'Undo the last step first. 11 − 3 = 8.', 'Then undo the doubling. 8 ÷ 2 = 4.'),
  extra: make('What matters?', '4 bags of 3 shells, and 2 badges. How many shells?', 'Are we counting badges? No. Leave them out.', '4 × 3 = 12 shells.'),
  info: make('Do we know enough?', 'To find all the shells, we need to know two things.', 'How many bags there are, and how many are in each bag.', 'If one is missing, we cannot tell.'),
} satisfies Record<string, Lesson>
export type Pictured = keyof typeof pictured
export type Topic = Pictured | `unit-${string}`

/** The most small units a mixed amount in a lesson needs: always less than one big unit. */
export const spare = (size: number) => Math.min(5, Math.ceil(size / 2))
/** Every unit has the same lesson with its own number: 1 hour is 60 minutes. */
export const lessons: Record<Topic, Lesson> = {
  ...pictured,
  ...Object.fromEntries(
    Object.entries(units).map(([id, { one, many, small, smalls, size }]) => {
      const extra = spare(size)
      return [
        'unit-' + id,
        make(
          many[0].toUpperCase() + many.slice(1) + ' and ' + smalls,
          `1 ${one} is ${size} ${smalls}.`,
          `2 ${many} is ${size} + ${size} = ${2 * size} ${smalls}.`,
          `Going back, see how many groups of ${size} fit. ${2 * size} ${smalls} is 2 ${many}.`,
          `2 ${many} and ${extra} ${extra === 1 ? small : smalls} is ${2 * size} + ${extra} = ${2 * size + extra} ${smalls}.`,
        ),
      ]
    }),
  ),
}

/** Which topic teaches a goal. The first match wins. */
const routes: [Pictured, RegExp][] = [
  ['same', /^(match|sort|garden-(stars|circles|triangles|squares))$/],
  ['oddone', /^logic-kind$/],
  ['more', /^(compare|garden-(big|little)\d+)$/],
  ['conserve', /^conserve$/],
  ['count', /^(small|count|build|count-touch\d+)$/],
  ['one', /^(order|number-(more|less)\d+)$/],
  ['jumps', /^(skip|count-step.*)$/],
  ['tenmore', /^number-ten(more|less)$/],
  ['teens', /^number-teens$/],
  ['parts', /^(bond|number-parts\d+)$/],
  ['bigger', /^number-(greater|smaller)\d$/],
  ['doubles', /^(doubles|near)$/],
  ['three', /^add-three$/],
  ['maketen', /^(make|add-compute20)$/],
  ['coladd', /^(regroup|add-compute\d{3,})$/],
  ['add', /^(sum|story|add-compute\d+)$/],
  ['missing', /^(missing|add-(change|start)\d+|sub-change\d+)$/],
  ['morethan', /^add-compare\d+$/],
  ['undo', /^(start|sub-start\d+)$/],
  ['difference', /^(gap|sub-compare\d+|data-graphmore)$/],
  ['cross', /^(cross|sub-compute20)$/],
  ['colsub', /^(borrow|sub-compute\d{3,})$/],
  ['take', /^(take|sub-compute\d+)$/],
  ['digits', /^(zero|million|place-(digit|value)[2-9]|place-build2)$/],
  ['tens', /^(tens|blocks|place-(digit|value|build)[01])$/],
  ['shift', /^((place|decimal)-shift\d|place-build[3-9])$/],
  ['round', /^(round|(place|decimal)-round\d)$/],
  ['rows', /^(array|product|times-rows\d+)$/],
  ['split', /^(split|multi|times-product\d+)$/],
  ['groups', /^(inverse|times-factor\d+|divide-groups\d+)$/],
  ['share', /^(share|divide-share\d+)$/],
  ['remainder', /^(remain|divide-remainder\d+)$/],
  ['longdiv', /^(long|divide-quotient\d+)$/],
  ['fraction', /^(parts|fraction-[02]of\d)$/],
  ['fraccompare', /^(unit|fraction-7of\d)$/],
  ['fracset', /^fraction-1of\d$/],
  ['equivalent', /^(equivalent|fraction-[34]of\d)$/],
  ['fracadd', /^(fracsum|fraction-[56]of\d)$/],
  ['mixed', /^fraction-[89]of\d$/],
  ['fractimes', /^fraction-10of\d$/],
  ['fracfit', /^fraction-11of\d$/],
  ['common', /^fraction-[+−]/],
  ['fracmulti', /^fraction-×/],
  ['fracdiv', /^fraction-÷/],
  ['decfrac', /^(tenths|hundredths|decimal-fraction\d)$/],
  ['decimal', /^decimal-(digit|value|build)\d$/],
  ['decadd', /^(decadd|decimal-[+−]\d)$/],
  ['deccompare', /^decimal-compare\d$/],
  ['decmul', /^(decmul|decimal-×\d)$/],
  ['decdiv', /^decimal-÷\d$/],
  ['ratio', /^(ratio|ratio-(scale|split|combine)\d+)$/],
  ['rate', /^(rate|real-unit-cost|real-constant-speed|data-mean-from-total)$/],
  ['mapscale', /^real-map-scales$/],
  ['percent', /^(percent|ratio-part\d+|data-experimental-probability)$/],
  ['percentwhole', /^ratio-whole\d+$/],
  ['sale', /^(sale|ratio-discount\d+)$/],
  ['tax', /^money-sales-tax$/],
  ['interest', /^interest$/],
  ['names', /^geometry-name$/],
  ['flat', /^(shape|corner|geometry-sides)$/],
  ['solid', /^geometry-(solid|like|flat)$/],
  ['faces', /^geometry-faces$/],
  ['cube', /^geometry-cube$/],
  ['build', /^geometry-(pieces|join)$/],
  ['symmetry', /^(symmetry|geometry-symmetry\d+)$/],
  ['turns', /^(angle|turn)$/],
  ['lineangle', /^geometry-space1[56]$/],
  ['triangle', /^geometry-space1[47]$/],
  ['outside', /^geometry-angle\d+$/],
  ['coord', /^coord$/],
  ['coorddist', /^geometry-space1[89]$/],
  ['reflect', /^geometry-space2[01]$/],
  ['around', /^geometry-space22$/],
  ['circlearea', /^geometry-space23$/],
  ['length', /^(size|length)$/],
  ['perimeter', /^(perimeter|measure-space2|geometry-perimeter\d+)$/],
  ['sideback', /^(measure-space3|geometry-side\d+)$/],
  ['area', /^(area|measure-space0)$/],
  ['areaback', /^measure-space(1|12)$/],
  ['lfloor', /^measure-space13$/],
  ['triarea', /^measure-space[45]$/],
  ['slant', /^measure-space6$/],
  ['trapezoid', /^measure-space7$/],
  ['volume', /^(volume|measure-space[89])$/],
  ['surface', /^measure-space1[01]$/],
  ['clock', /^(hour|half|time-read5)$/],
  ['elapsed', /^(elapsed|time-(start|finish|duration)\d+)$/],
  ['coins', /^(coins|money-mixedcoins)$/],
  ['change', /^change$/],
  ['steps', /^(budget|two)$/],
  ['saving', /^money-savings-goal$/],
  ['profit', /^profit$/],
  ['votes', /^data-(most|fewest)$/],
  ['graph', /^(graph|data-(graphtotal|survey-totals))$/],
  ['picturegraph', /^data-scaled-picture-graph$/],
  ['tally', /^data-tally$/],
  ['frequency', /^data-frequency$/],
  ['range', /^range$/],
  ['mean', /^mean$/],
  ['missingscore', /^data-missing-score$/],
  ['spread', /^data-mean-absolute-deviation$/],
  ['median', /^(median|data-median-of-four)$/],
  ['chance', /^chance$/],
  ['repeat', /^(repeat|pattern-[A-D]+)$/],
  ['sequence', /^(sequence|pattern-growing-differences)$/],
  ['doubling', /^grow$/],
  ['squares', /^pattern-square-numbers$/],
  ['machine', /^function$/],
  ['loop', /^(loop|pattern-linear-rule)$/],
  ['equal', /^algebra-same$/],
  ['twin', /^algebra-twin$/],
  ['balance', /^balance$/],
  ['solve', /^equation$/],
  ['brackets', /^bracket$/],
  ['bothsides', /^algebra-variables-on-both-sides$/],
  ['negative', /^negative$/],
  ['absolute', /^algebra-absolute-value$/],
  ['negproduct', /^algebra-negative-products$/],
  ['subnegative', /^algebra-subtract-negatives$/],
  ['order', /^algebra-order-of-operations$/],
  ['powers', /^algebra-powers$/],
  ['liketerms', /^algebra-combine-like-terms$/],
  ['distribute', /^algebra-distribute-a-factor$/],
  ['evaluate', /^algebra-evaluate-an-expression$/],
  ['inequality', /^algebra-strict-inequality$/],
  ['odd', /^odd$/],
  ['secret', /^logic-secret(even)?$/],
  ['clues', /^logic-clues$/],
  ['inorder', /^logic-compare3$/],
  ['growing', /^logic-first$/],
  ['handshakes', /^pairs$/],
  ['outfits', /^outfits$/],
  ['factorpairs', /^logic-factor-pairs$/],
  ['prime', /^prime$/],
  ['gcf', /^logic-greatest-common-factor$/],
  ['lcm', /^logic-least-common-multiple$/],
  ['backwards', /^paths$/],
  ['together', /^total$/],
  ['extra', /^extra$/],
  ['info', /^info$/],
  ['roundup', /^real-round-up-groups$/],
]
const found = new Map<string, Topic | undefined>()
export function lessonFor(id: string): Topic {
  if (!found.has(id)) {
    const route = routes.find(([, ids]) => ids.test(id))?.[0]
    const unit = id.replace(/^(measure|time|money)-(?=[a-z]+$)|(to|from|mixed)$/g, '')
    found.set(id, route ?? (unit in units ? `unit-${unit}` : undefined))
  }
  return found.get(id)!
}

/** True the first time a child meets a topic that needs explaining, until they watch or skip it. */
export function firstTime(m: MathData, id: string): boolean {
  const topic = lessonFor(id)
  if (!topic || (lessons[topic] as Lesson).easy || m.learned?.includes(topic)) return false
  // Someone who has already solved one alone, perhaps in a skill check, knows it.
  return !m.events.some((e) => e.right && !e.help && lessonFor(e.id) === topic) && !Object.keys(m.archive ?? {}).some((old) => lessonFor(old) === topic)
}
export const learn = (m: MathData, topic: Topic): MathData =>
  m.learned?.includes(topic) ? m : { ...m, learned: [...(m.learned ?? []), topic] }
