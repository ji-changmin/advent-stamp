# advent-stamp

Advent Calendar 2-player stamp board — a small static page for two people to stamp the same
December calendar (12.01 – 12.24) from their phones.

- `index.html` — the whole board (no build step, no text input of any kind)
- `netlify/functions/stamps.js`, `netlify.toml`, `package.json` — the permanent copy of the
  board in Netlify Blobs, served at `/api/stamps`
- `book-icon.webp` — the little open book under the cabin that opens the jam review book
  (no words on it; about 50 px wide)
- `board.webp` — the board picture: a gingerbread house in an oil-pastel winter night, with the
  twenty-four day circles (and their hand-written numbers) painted into the house front
- `doodles.png` — the twenty-four crayon doodles a finished day can show, as one 6×4 sprite
- `glow-broad.webp`, `glow-core-1.webp`, `glow-core-2.webp`, `glow-core-3.webp` — the roof-light
  glow, cut from the board picture itself (the bulb pixels, brightened and blurred), so every
  light shines exactly where it was painted
- `sky-tile.webp` — a square of the painting's own night sky (the largest stretch of it with no
  star in it), made seamless and laid behind the whole page, so the picture and the page around
  it are the same sheet of paper
- `stamp-red.webp`, `stamp-green.webp` — the two jam-jar crayon stamps, one per player
- `gaegu-*.woff2` — handwritten web font (SIL Open Font License)
- `icon-180.png` — home-screen icon

The older flat-crayon sticker set (`deco-*`, `stamp-01.webp` … `stamp-12.webp`, `stamps/`,
`bg-night.webp`, `cabin-roof.webp`) is still in the repo from the earlier design; the page no
longer uses it.

## The board

One picture, twenty-four day circles. Each circle's centre, size and day number were measured
from the artwork (`tools/measure_board.py`), and the page puts a button on each one, so a tap
lands on the right day. The numbers are the ones drawn on the house.

One person's jam stamp is pressed inside the circle — a crayon jar scribble in their colour,
thumping in. When the same day carries both stamps the day becomes a **postage stamp**: a square
of warm cream paper whose four sides are bitten by six half-round perforations (an SVG mask in
`index.html`), with that day's doodle on it, tilted a degree or two. It has no number tab, no
shadow and no glow — it lies flat on the painting.

The paper does not simply appear. The tap that finishes a day drops the stamp from a little
above — larger, faint and tilted — and it lands with a quick press into the paper (`stampStick`,
340 ms). Tapping a finished day again lifts your own stamp: the paper tilts, rises and fades out
over 280 ms (`stampPeel`) before the day shows the one stamp that stayed. Both motions are CSS
keyframes on `opacity` and `transform` only, they run only for the tap that changes the day (a
reload never replays them), and they end exactly on the old flat, shadowless stamp. The doodle is fixed by the day number
(`doodles.png`, day N → tile N), so both phones see the same one, and all twenty-four come up
exactly once across the month. Tapping the circle again lifts only your own stamp.

## One sheet of paper

The page is the painting, edge to edge. The body wears `sky-tile.webp` — cut from the board
picture's own sky — and the board's top and foot fade into it with a mask, so there is no border,
no rounded card and no seam where the picture starts. The title is hand-lettered in English,
`ADVENT` over `CALENDAR`, each letter its own span with its own fixed tilt and height, like the
lettering painted on a vintage sign; it never moves.

## Snow and the roof lights

A canvas over the page drops a few dozen snowflakes, and `pointer-events: none` keeps every tap
on the board. Each flake is painted once into a small canvas as a radial gradient — white at the
centre, melting to nothing at the rim — and the loop only draws that sprite at each flake's own
size and opacity, so no flake shows a drawn edge and no gradient is built per frame. Flakes drift
on a slow sideways swing and breathe in brightness on their own cycle, the big near ones soft and
wide, the small far ones close to a point. The roof lights are glow layers cut from the picture itself, each pulsing on its
own timing over a slow breathing halo — so the bulbs twinkle where they were painted. On top of
that, one small screen-blended dot sits on every painted bulb (twenty of them, their centres and
red/green/yellow colour read off the picture); each dot fades from almost nothing to a white-hot
centre on its colour's own cycle, so the roof goes red-yellow-green blinking instead of a faint
steady glow. Standard `@keyframes` on `opacity`/`transform` only, so iOS Safari twinkles the
same way.

## Whose stamp a phone presses

Each phone is one person, and that person presses only their own stamp: with red chosen, a tap
anywhere in a day presses or lifts red and never touches the green one; with green chosen, the
same for green. Both can land in one day, and then the day shows its stamp.

The colour is chosen in one of two ways:

- a link with `?me=red` or `?me=green` (handy to give each person their own link), or
- the two little jam stamps under the date — tap the one that is you. No text, no typing.

The choice is kept in `localStorage`, so the same phone keeps its stamp on every visit; a link
with `?me=` wins over what was stored, and is cleared from the address bar as soon as the person
picks, so passing the page on never passes on a colour by accident.

## How the two phones stay in sync

Each tap publishes the whole board to a topic on [ntfy](https://ntfy.sh) (public pub/sub, no
account). Every day carries the time it was last changed, so a phone that reads a message keeps
whichever side is newer for each day and ignores the rest. The page pulls new messages every 5
seconds while it is open, and also when the tab comes back to the front. A copy of the board is
kept in `localStorage`, so it still draws while offline.

ntfy only keeps messages for a day or so, so the board is also saved on the site itself:
`netlify/functions/stamps.js` stores it in Netlify Blobs (site-wide, so it survives every
deploy) and answers on `GET`/`POST /api/stamps`. A save is merged into the saved board day by
day — the later change wins, a day only one side knows is kept — so no phone can wipe a stamp
another one already pressed. A page that has never seen the board asks for it on load, so the
stamps are still there months later.

Nothing is typed anywhere: a stamp is one tap, taking it off is the same tap again.

## The jam review book

The small book drawn on the sky under the cabin opens a cream page for each day, 12.01–12.24.
It is one book on a winter night: a red crayon cover, the left page's edge showing, and the
page itself in warm paper with a little grain. Each page says `DAY 01` … `DAY 24`, the jam
opened that morning, and five stars for each of us. There is no memo field and nothing to
type. Each of us is a crayon mascot face at the left of the row, not a written name
(`raon-stamp.webp` for red, `nuri-stamp.webp` for green), and a soft warm halo marks my own row.

- **The jam names** are one line of data in `index.html` (`const JAM = { … }`), filled for
  days 1–11, and set in **Gaegu** (Google Fonts, 400/700, linked in the head beside the two
  small `gaegu-*.woff2` the page already carried), the round pen-handwriting of the copybook
  the book is drawn after. A day that has no name yet reads `아직 등록 전`; adding a name
  later is one edit.
- **The stars** are three crayon drawings stacked in each place, all of them 128px: a pale
  dashed star, `star-dashed.webp`, for a spot with no score yet; a line star for a trailing
  half point; and a filled star for a whole point, the last two drawn in the row's ink —
  `star-red-line.webp` / `star-red-filled.webp` for red, `star-green-line.webp` /
  `star-green-filled.webp` for green. A score picks one drawing per place (whole points
  filled, the trailing half as the line star, the rest dashed), and only that drawing is
  shown, so nothing is cut in half any more. Each star carries its own small tilt (up to
  2.5°) and size so the row looks pressed by hand rather than
  printed. The score can be slid across the row with a finger or the mouse — every half step
  under the pointer shows at once and is saved when the hand lifts. A drag past the first
  star clears it, and tapping the same score again takes it back to none. The page belongs
  to whoever the phone is (`?me=red` or `?me=green`, or the jam stamp chosen at the top):
  only that person's row can be scored, the other row only shows.
- **The page turns** at the spine: a leaf lifts and swings left while the next page waits
  under it. The arrows at the page's edges turn it, a sideways swipe turns it, and the arrow
  keys do on a keyboard. `3 / 24` at the foot says where we are, and the book opens on today.
- **The scores are kept with the stamps** in the same Netlify Blobs board
  (`ratings` and `rt` beside `p1`/`p2`), merged per day and per person with the same
  later-change-wins rule, so neither phone can wipe the other's stars. A board saved before
  the book existed still loads exactly as before.

## Checking a change

The checking scripts live in the working copy (`tools/`), not in this repo:

- `shot_dev.py` serves the page on a throwaway ntfy topic with the server store switched off and
  screenshots any state of the board, so the live board is never touched.
- `test_page.py` checks the taps, the finished-day stamp, the snow, the glow layers and the
  book (opening, turning, scoring, read-only row, saving, and the function's merge).
- `measure_board.py` re-measures the circles (and reads the day numbers off the picture) if the
  board is redrawn, and `inject_board.py` writes the result into the page.
