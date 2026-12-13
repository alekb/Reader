import { shortTexts } from './short'
import { wordGpcs } from '../engine/lessonBuilder'
import { WORD_BY_TEXT } from '../content/words'
import { TRICKY_BY_WORD } from '../content/trickyWords'
import type { Progress } from '../engine/types'

// Each row is a short, independently addressable book. The last three fields
// are a comprehension prompt, its answer, and a plausible alternative.
const stories = `
🥁|Pat Taps|Pat sat. Pat taps. Tap, tap, tap! Pat sat at the tap.|Who taps?|Pat|Sam
🪑|Sit, Sam|Sam sat. Tim sat. Dad sat. Pat did not sit.|Who did not sit?|Pat|Dad
🗺️|A Map|Sam taps the map. Dad taps it. Tim taps it.|What did Dad tap?|The map|The mat
🧘|The Mat|Pip sat on the mat. Pip did nap. Dad sat on it.|Who had a nap?|Pip|Dad
🥫|The Tin|Tap the tin, Tim. Tim taps it. Dad taps it. Tap, tap!|What makes the sound?|A tin|A pan
🍳|The Pan|Dad sat. Sam taps the pan. Dad did not nap!|Why is Dad awake?|The noise|A dog
📌|Pin It|Sam pins the map up. It tips. Dad pins it.|What tips?|The map|The tin
🐶|Dog Nap|The dog sat on the cot. Dad got on. The dog got off.|Who left the cot?|The dog|Dad
🐱|Cat in a Cap|Tim got the cap. The cat got in it. Can Tim get it on?|What is inside?|A cat|A pig
🐷|Dig, Pig|The pig can dig. It sat in the pit. The dog got in.|Who dug first?|The pig|The dog
🧢|Tag|Sam got the cap. Tim got it. Tag, Sam! Sam got it back.|Who ends with it?|Sam|Tim
🧹|Mop It|Dad got the mop. The dog sat on it. Dad got the dog up.|Why move the dog?|To use the mop|To take a nap
🍲|The Pot|Pat got the pot. A cat got in. Pat got a big pot!|Why get another pot?|The first is full|The first is hot
🎈|Pop|Pop, pop! Tim did not sit. Tim got up to see. Pop!|What made Tim curious?|A sound|A map
🐟|Cod|Dad got a cod. The cat can sit. Can the cat get the cod? No!|What does the cat want?|Fish|Jam
🦆|Duck in Mud|The duck got in the mud. It got up. The mud did not get off.|What stuck to the duck?|Mud|A sock
🧦|Red Sock|Sam got a red sock. A pup got it. Sam ran. The pup ran!|Why did Sam run?|To get the sock|To kick a rock
🪨|A Rock|Pick up the rock. A bug is on it! Put it back. Let the bug sit.|Why put it back?|To leave the bug alone|To hide a sock
☀️|Sun Up|The sun is up. Get up, Dad! Dad got up. Sam got in bed.|Who is in bed at the end?|Sam|Dad
🥅|The Net|A duck got in the net. Dad cut the net. The duck got out.|How did Dad help?|He cut the net|He got a cup
🐀|Ten Nuts|A rat hid ten nuts in a rug. The rug tips up. Nuts run out!|Where were the nuts?|In a rug|In a mug
🐹|A Pet|Can I get a pet? A rat? A duck? Dad got me a pup!|What pet came home?|A pup|A duck
☕|A Red Cup|Pat put a red cup on a mat. The pup ran in. The cup fell.|What happened last?|The cup fell|Pat set down the cup
🖊️|The Pen|Tim had a pen. Tim hid it in a tin. Dad got the tin. A pen!|Where did Tim hide it?|In a tin|In a pot
🎩|Hat for a Hen|A hen sat in a hat. It had an egg. Dad let the hen sit.|Why leave the hen there?|To sit on the egg|To eat the hat
🚌|Big Bus|A big bus ran up the hill. It got hot. The bus had to rest.|Why stop?|It got hot|It got lost
🔔|Bell Hill|A bell fell off a hill. It hit a log. A bug got a big shock!|What did the bell hit?|A log|A hut
🦇|Bat at Bedtime|A bat hid in a hut. The sun set. The bat got up to hunt.|When did the bat leave?|At sunset|At noon
🐛|Bug on a Bun|A bug sat on a bun. I got a leaf. The bug got on it. Yum!|What did the bug move to?|A leaf|A cup
🪵|The Log|A log fell in the gap. Sam can hop on it. Now the gap is a path.|What made a path?|The log|The mud
🎎|Lost Doll|A doll fell off the bed. I felt a soft leg. The doll was in the bag!|How did I find it?|By touch|By sound
🦊|Fox Box|A fox hid in a box. The box had a lid. A red tail hung out. I can see you!|What gave the fox away?|Its tail|Its ears
🚐|The Van|A van got stuck in mud. Six kids got out. Dad put a mat down. Off it went!|What helped the van?|A mat|A bell
🕸️|Wet Web|A web was wet. The sun came up. Each drop lit up like a gem.|What lit up the drops?|The sun|A lamp
🍓|Jam Job|Mix the jam. Put it in a pot. Pop on the lid. Give it to Nan.|What goes on after the jam?|The lid|The fruit
✈️|Jet|A jet went up. The jet was a dot. A cloud hid it. Is it gone?|Why can we no longer see it?|A cloud is in front|It is in a box
🦓|Zig and Zag|Zig ran to the left. Zag ran to the right. The two met at the gate.|Where did they meet?|The gate|The van
🐝|Buzz|I heard a buzz in the box. I let the lid up. A bee zipped to a flower.|What did the bee want?|A flower|A lid
⚡|Flash|The sky lit up. We ran into the hut. A big bang came next. The dog hid.|Why might the dog hide?|The noise scared it|It wanted a bath
🦆|Quack Back|A duck had a quiet pond. One day it heard a quack. It quacked back. Two ducks swam off.|How many at the end?|Two|One
🐤|Chick Check|A chick got out of the pen. A hen ran up the path. She led it back with a cluck.|Who helped the chick?|The hen|The dog
🚢|Ship in a Tub|A ship sat in the bath. I gave it a push. A big wave hit the ship. All hands got wet!|Where did the ship sail?|In the bath|On a river
🐚|Shell Shop|I had a shell shop. I put ten shells on a shelf. A crab ran off with its home. Nine shells sat on the shelf.|What was the home?|A shell|The shop
👑|The King Can Sing|The king sang a long song. The birds joined in. The king stopped to hear them. The birds stopped too.|Who started the song?|The king|The birds
🪶|A Thin Wing|A moth sat on my dish. I saw its thin wings. I put it on a path away from the cat.|Why move the moth?|To keep it safe|To feed the cat
🛁|Fish Wish|I wish I had a fish in my bath. I put a toy fish in. It can swim if I push it.|What makes the toy move?|A push|A song
💍|The Ring|A ring fell in the sand. We dug with a shell. A flash of gold told us where to dig next.|What helped us see the ring?|A flash of gold|A loud bell
🎵|Sing It Soft|Dad sang a song to the baby. The baby shut her eyes. Dad sang the last bit in a whisper.|Why whisper?|To let her sleep|To make her jump
🌧️|Rain Race|Rain hit the path. Two drops ran down the pane. One met a third drop and grew. The big drop won.|Which drop won?|The bigger one|The smaller one
🛶|The Boat|A goat got in a boat. The boat rocked. The goat sat down in the middle. The boat was still.|What helped the boat stay still?|Sitting in the middle|Jumping
🌳|Seed|A seed fell in a crack. Rain ran in. A green tip came up. One day a tree will shade the path.|What came out of the seed?|A shoot|A rock
🌙|Night Light|The light went out. I felt for my torch. Then the moon came out from a cloud. I could see the path.|Why could I see again?|Moonlight|A fire
🚂|Train Day|We ran to the train. The gate was shut. Dad read the sign. The next train was due at ten. We sat down to wait.|Why sit down?|The next train was later|The train was full
🐐|Coat for Goat|My goat had a thick coat. In the heat it stood in the shade. I set down a pail of water. It drank it all.|What tells you the goat was thirsty?|It drank all the water|Its coat was thick
🦭|Seal Meal|A seal slid off a rock. It swam deep down. A fish darted left. The seal went left too. Lunch was close!|Why follow the fish?|To catch lunch|To find a rock
🪁|High Kite|My kite rose high. The wind died down. The string went slack. I ran and the kite rose again.|What does slack mean here?|Loose|Tight
📚|Book Nook|I took a book to a cool nook. A little foot poked out. My brother was there with a book too. We made room for two.|What is a nook?|A small cozy spot|A loud game
🌕|Moon Walk|We made a moon out of sand. I put on big boots. Each step left a deep mark. Dad knew where I had been.|What did Dad see?|Tracks|Stars
🚗|Car in a Jar|My red toy car fell into a jar. My hand did not fit. I tipped the jar onto a rug. The car rolled free.|Why tip the jar?|To get the car out|To wash the rug
⭐|Star Map|I drew a star on a card. I poked holes along the lines. With a lamp behind it the star shone on the wall.|Where did the light pass through?|The holes|The table
🚪|The Door|A storm shook the door. I heard a tiny bark outside. We opened the door just enough for a wet pup to slip in.|What was outside?|A wet pup|A bird
🦉|Owl Watch|An owl sat in a dark tree. It turned its head at a rustle. A mouse froze under a leaf. All was still again.|Why did the mouse freeze?|To avoid being noticed|To warm up
🐢|Turtle Turn|A turtle was on its back. Its feet waved in the air. It rocked from side to side until it flipped over. Then it walked away.|How did it turn over?|By rocking|By flying
🐄|Cow Bell|We could hear the cow but could not see her. We followed the sound of her bell. There she was behind a tall hedge.|Which sense helped us?|Hearing|Taste
🪙|Coin Hunt|A coin rolled under a chair. I could hear it spin. I got down low and looked along the floor. It was by my shoe.|What helped me find it?|Looking low|Standing tall
🦌|Two Ears|A deer turned one ear toward the creek. Its other ear faced the trees. It could listen for water and for danger at the same time.|Why turn its ears?|To hear in two directions|To cool its nose
🌱|Dirt Shirt|I dug a hole for a fern. Dirt stuck to my shirt. After a wash my shirt was clean but the fern still had a bed of dirt.|What is the bed here?|Soil for the plant|A place to sleep
🐻|Bear Hair|A bear rubbed its back on a tree. A tuft of hair stuck to the bark. Later a bird took the soft hair to line a nest.|Why take the hair?|To soften a nest|To plant a tree
🪑|Chair Repair|A chair rocked on the floor. One leg was too short. We put a small pad under that leg. Now our soup stays in the bowl.|What did the pad fix?|The wobble|The soup
☁️|Cloud Shapes|I saw a ship in the sky. The wind blew its sails apart. Now it looked like a sheep. My sister saw a dragon instead.|What were we watching?|Clouds|Real ships
🧊|Pure Ice|We put water in a tray and left it in the freezer. The next day the cubes were hard. In a warm drink they shrank until they vanished.|What happened to the ice?|It melted|It grew
🛤️|The Long Path|Two paths led to the fair. One went over a hill. The other went around it. We chose the flat path because we had a wagon.|Why choose the flat path?|The wagon was easier to pull|It was steeper
🐸|Frog Crossing|A frog sprang from the grass and landed on a stone. The next stone was too far away. A floating stick drifted near. The frog jumped aboard.|What became a raft?|The stick|The grass
🦀|Crab Tracks|At dawn we found tiny tracks in the sand. They ran sideways and ended beside a hole. We waited. Two claws poked out, then a crab stepped into the sun.|Who made the tracks?|A crab|A gull
⛺|Camp in the Rain|A drop fell on my blanket. Then another landed on my nose. Outside the tent a loose flap snapped in the wind. We tied it down and slept dry.|What did we fix?|The loose flap|A broken lamp
🌉|Bridge Test|We laid a strip of paper across two cups. It bent under one coin. We folded the strip like a fan. This time it held six coins.|What changed the strength?|The folds|The cups
🪺|Nest Builders|A thrush carried grass to a branch. Each trip added a strand. By dusk the strands formed a bowl. The next morning the bird brought soft moss for the inside.|What came after grass?|Moss|Stones
❄️|First Snow|A white blanket covered the steps. I put on boots and ran out. A trail of prints led to the fence. At the fence the prints stopped and two wing marks spread wide.|What likely happened?|A bird flew away|A fish swam past
🍰|Cake for Kate|We made a cake for Kate. We hid it in a safe place while it cooled. Kate came home and sniffed. Before we could shout surprise she asked for a slice.|How did Kate guess?|She smelled it|She saw a sign
🚲|Bike Ride|Mike rode his bike to the lake. On the way home the tire went soft. He walked the bike to a shop. A patch and some air got him back on the road.|What needed a patch?|The tire|The seat
🕳️|Mole Hole|A mole dug a tunnel beneath the lawn. Loose soil rose in a cone above the tunnel. We could not see the mole but we could map its route by the hills it left.|What revealed the route?|Piles of soil|A painted line
🎶|Flute Tune|June played a tune on a flute. A bird answered with three high notes. June copied the notes and waited. The bird sang them once more, adding a low note at the end.|What changed the second time?|One low note was added|The bird was silent
🪟|Window Garden|Rose planted beans in two pots. She gave them equal water. One stood by a bright window and one in a dark box. The plant in the box grew pale. Rose moved it into the light.|What differed between the pots?|Light|Water
🧁|Five Cakes|Five children came to share four small cakes. We cut each cake into five equal pieces. Everyone got a piece from each cake. Nobody had to go without a taste.|How many pieces did each child get?|Four|Five
🪁|Kite Tail|My kite spun in a tight circle and dived into the grass. I tied a long strip of cloth to the frame. With its new tail the kite held steady even when the breeze grew stronger.|What kept the kite steady?|The tail|The grass
🥧|Pie Day|Ray picked sweet peaches. May rolled the dough. They baked a pie together and set it near the open window. Soon a line of neighbors came to ask what smelled so good.|Who made the crust?|May|Ray
🍞|Bread Science|Yeast is alive. In warm dough it makes tiny bubbles of gas. The dough stretches around the bubbles and rises. If you look at a slice of bread you can still see the little spaces the bubbles made.|Why does dough rise?|Gas bubbles expand|Flour turns into water
🐑|Stay Together|A sheep wandered away from the flock. The dog ran in a wide curve beyond it. When the dog came closer the sheep turned back toward the others. The dog slowed to a walk.|Why did the dog slow down?|The sheep was returning|The flock had vanished
🛝|Playground Plan|We wanted a new place to play. Some children asked for a slide. Others wanted a quiet place to read. We drew a plan with a shady bench beside the slide. Both groups liked the plan.|How did the plan help?|It included both ideas|It removed the slide
🦅|Eagle Eyes|An eagle glided above a field. Its wings barely moved. Warm air rising from the ground lifted it higher. From there it could watch a wide stretch of grass for signs of movement.|What lifted the eagle?|Rising air|Falling rain
🐋|Whale Song|We lowered a microphone into the sea. At first we heard only the splash of waves. Then a low song rose and fell in a pattern. Far away a whale was singing. Sound can travel a long way through water.|What carried the song?|Water|A rope
🐦|Bird Hotel|In winter our garden was quiet. We built a small wooden box with a round entrance and hung it high in a tree. In spring a pair of birds brought twigs through the hole. We watched from a distance so they could settle in.|Why stay back?|To avoid disturbing the birds|To hide the tree
🌻|Turning Heads|Young sunflower plants can turn toward the sun as it crosses the sky. At night they turn back toward the east. When the heavy flower heads mature they usually stop moving and face east. That way the morning sun warms them early.|Which plants move most?|Young plants|Mature plants
🐙|Eight Arms|An octopus has no hard bones. It can squeeze through a surprisingly narrow gap as long as its hard beak fits. When a larger animal comes close the octopus can also change color. These two tricks help it hide among rocks.|Which part limits the gap?|The beak|The arms
🔭|A New World|We aimed a small telescope at a bright point in the night sky. Four little dots stood beside it. The next night the dots had moved. Our guide explained that we were watching moons circle Jupiter. We began a notebook to track their paths.|Why keep a notebook?|To compare positions over time|To make the sky brighter
🦫|The Pond Makers|Beavers pile sticks and mud across a stream. Water collects behind the dam and forms a pond. The pond gives beavers a safe route to their lodge. Frogs and ducks may move in too. One family of builders can change a whole neighborhood.|What caused the pond?|A dam slowed the water|Ducks dug a hole
🌊|The Moving Shore|At breakfast the sea reached the steps. By lunch a broad strip of sand lay between the steps and the waves. We marked the edge of the water with a shell. Later the sea covered our mark. We had watched the tide go out and come back.|What happened after lunch?|Water returned|The steps moved
🧭|A Trail of Clues|Our map showed a fork just beyond a fallen tree. The tree had been cleared away, but a pale stump remained beside the trail. We checked the bend of the stream against the map before choosing the left path. Soon the blue roof of the cabin appeared.|Why check the stream?|A landmark had changed|The map was wet
🐝|A Garden for Bees|Our class counted bees beside the school gate. We found only two. In spring we planted flowers that bloom at different times. Every Friday we watched for ten minutes in the same spot. By midsummer we were seeing several kinds of bees. We wondered how much the warmer weather helped too.|Why watch in the same spot?|To make counts easier to compare|To keep bees away
🏝️|The Last Light|The island lantern went dark just before sunset. Mira checked the battery. It was full. She followed the wire until she found a loose connection. With one click the light returned. Out on the water a small boat turned toward the harbor. Mira waved as the boat reached the dock. Now she understood why her grandfather checked the lantern every evening.|Why did the lantern matter?|It guided boats home|It warmed the beach
`
  .trim()
  .split('\n')

export const books = stories.map((line, index) => {
  const [icon, title, text, question, answer, other] = line.split('|')
  const words = text.toLowerCase().match(/[a-z]+/g) ?? []
  const pages = text.split(/(?<=[.!?]) /)
  return { id: index + 1, icon, title, text, question, answer, other, pages, words: [...new Set(words)] }
})
export type Book = (typeof books)[number]
export function support(book: Book, p: Progress) {
  const tricky = new Set(
    Object.keys(p.tricky)
      .filter((w) => p.tricky[w].correct > 0)
      .map((w) => w.toLowerCase()),
  )
  return book.words.filter((w) => {
    const entry = WORD_BY_TEXT[w]
    if (TRICKY_BY_WORD[w] && tricky.has(w)) return false
    return (
      ((entry?.blends || /^(fl|dr|sl|st|tw|sm|pl|str)/.test(w)) && p.currentGroup < 13) || !soundsFor(w)?.every((id) => p.gpcs[id]?.correct > 0)
    )
  })
}

const extra: Record<string, string[]> = Object.fromEntries(
  Object.entries({
    set: 's e t',
    went: 'w e n t',
    met: 'm e t',
    flash: 'f l a sh',
    made: 'm a_e d',
    drop: 'd r o p',
    seed: 's ee d',
    shade: 'sh a_e d',
    seal: 's ea l',
    slid: 's l i d',
    mark: 'm ar k',
    storm: 's t or m',
    bend: 'b e n d',
    twig: 't w i g',
    boots: 'b oo_long t s',
    smell: 's m e ll',
    mole: 'm o_e l',
    sang: 's a ng',
    gave: 'g a_e v',
    each: 'ea ch',
    plan: 'p l a n',
    bud: 'b u d',
    stream: 's t r ea m',
    dam: 'd a m',
    us: 'u s',
    still: 's t i ll',
    lit: 'l i t',
  }).map(([word, ids]) => [word, ids.split(' ')]),
)
export const soundsFor = (w: string) => wordGpcs(w) ?? extra[w]
export const littleBooks = books.map((b, i) => {
  const row = shortTexts[i]
  const answer = row.split('*')[1]
  const text = row.replaceAll('*', '')
  const pages = text.split(/(?<=[.!?]) /)
  const question =
    'Which word did you read? ' +
    row
      .split(/(?<=[.!?]) /)
      .find((l) => l.includes('*'))!
      .replace(/\*.*?\*/, '___')
  return {
    ...b,
    text,
    pages,
    question,
    answer,
    other:
      text
        .toLowerCase()
        .split(/[^a-z]+/)
        .find((w) => w.length > 2 && w !== answer.toLowerCase()) ?? 'tap',
    words: [...new Set(text.toLowerCase().match(/[a-z]+/g) ?? [])],
  }
})
