# advent-stamp

Advent Calendar 2-player stamp board — a small static page for two people to stamp the same
December calendar (12.01 – 12.24) from their phones.

- `index.html` — the whole board (no build step, no text input of any kind)
- `netlify/functions/stamps.js`, `netlify.toml`, `package.json` — the permanent copy of the
  board in Netlify Blobs, served at `/api/stamps`
- `stamp-red.webp`, `stamp-green.webp` — the two jam-jar crayon stamps, one per player
- `stamp-01.webp` … `stamp-12.webp` — twelve crayon doodle stamps (tree, snowman,
  wrapped gift, gingerbread man, Santa, reindeer, candy cane, stocking, snow globe,
  strawberry cake, jingle bell, wreath)
- `deco-house.webp` — the little red-roofed house that stands on top of the board
- `deco-tree.webp`, `deco-snowman.webp`, `deco-gift.webp`, `deco-gingerbread.webp`,
  `deco-cane.webp`, `deco-wreath.webp`, `deco-bell.webp`, `deco-jam.webp` — the doodles
  standing in the snowy yard and pinned around the board
- `gaegu-*.woff2` — handwritten web font (SIL Open Font License)
- `icon-180.png` — home-screen icon

The art comes from `images` (see `tools/build_crayon.py`, which flood-fills the paper out of
each generated PNG, crops it to the drawing and saves a transparent WebP). The page draws
every doodle with `mix-blend-mode: multiply`, so a sticker sits *in* the cream paper instead
of on top of it.

## Flat crayon, not a winter render

The page is one sheet of warm cream paper (`--paper`), with a faint grain laid over
everything (`.grain`) so the board, the stickers and the crayon lines share the same tooth.
Nothing is lit or shaded: no gradients on the art, no drop shadows, no night sky, no falling
snow — flat 2D oil-pastel doodles on paper, as in the reference photos.

The title is written in crayon red and green (Gaegu, letters jittered a little), the date sits
under a red crayon squiggle, and the two jam stamps under it are how each phone picks the
stamp it presses.

Every drawn line on the page — the board's frame, each day's border, the selected stamp's
ring, the snow ridge — is warped by the SVG filter `#crayon` (turbulence + displacement), so
no outline is ever straight. The board's frame is a double red pass (`.board::before` /
`::after`), and the 24 day borders take five crayon colours in turn (red, green, blue,
yellow, pink), each with a second, lighter pass.

## The board

Three columns of eight cells, each cut to the 3:4 proportion of a postage stamp, so a
finished day can hold a stamp without squashing it. One person's jam stamp is pressed in the
middle of the cell — a crayon jar scribble in their colour, at 94 % multiply, thumping in.

When the same day carries both stamps it turns into a small **paper stamp**: cream stamp
paper, a dotted crayon frame in a colour picked by the day, and one of the twelve doodles,
tilted a degree or two and dropping in with a small bounce. The day's number moves to a
little round tab on the stamp's top corner so it stays readable over the picture, and the two
jam stamps step aside while the stamp is there. The stamp a day gets is fixed by the day
number (`STAMP_FOR_DAY` in the page), so both phones see the same one; every stamp comes up
twice across the month and no two neighbouring cells share one. Tapping the cell again lifts
only your own stamp, and the day goes back to the plain cell with the other person's jam
stamp on it.

## Whose stamp a phone presses

Each phone is one person, and that person presses only their own stamp: with red chosen, a
tap anywhere in a day presses or lifts red and never touches the green one; with green
chosen, the same for green. Both can land in one day, and then the day shows its stamp.

The colour is chosen in one of two ways:

- a link with `?me=red` or `?me=green` (handy to give each person their own link), or
- the two little jam stamps under the date — tap the one that is you. No text, no typing.

The choice is kept in `localStorage`, so the same phone keeps its stamp on every visit; a
link with `?me=` wins over what was stored, and is cleared from the address bar as soon as
the person picks, so passing the page on never passes on a colour by accident.

## How the two phones stay in sync

Each tap publishes the whole board to a topic on [ntfy](https://ntfy.sh) (public pub/sub,
no account). Every slot carries the time it was last changed, so a phone that reads a
message keeps whichever side is newer for each day and ignores the rest. The page pulls
new messages every 5 seconds while it is open, and also when the tab comes back to the
front. A copy of the board is kept in `localStorage`, so it still draws while offline.

ntfy only keeps messages for a day or so, so the board is also saved on the site itself:
`netlify/functions/stamps.js` stores it in Netlify Blobs (site-wide, so it survives every
deploy) and answers on `GET`/`POST /api/stamps`. A save is merged into the saved board
day by day — the later change wins, a day only one side knows is kept — so no phone can
wipe a stamp another one already pressed. A page that has never seen the board (a new
phone, a private window) asks for it on load, so the stamps are still there months later.

Nothing is typed anywhere: a stamp is one tap, taking it off is the same tap again.

## Checking a change

    LD_LIBRARY_PATH=/workspace/tools/chromelibs/usr/lib/x86_64-linux-gnu \
      python3 tools/shot_state.py screenshots/out.png --width 390 --both 1,2 --red 3 --full

`shot_state.py` serves the page on a throwaway ntfy topic, presses stamps through the real
tap path and screenshots it, so the live board is never touched. `test_sync_mock.py` runs two
phone contexts with ntfy mocked in the browser layer (the public topic rate limits this
machine) and checks that a stamp travels, that both stamps make a stamp, that lifting one
leaves the other, that there are zero text fields and no broken images.
