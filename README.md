# advent-stamp

Advent Calendar 2-player stamp board — a small static page for two people to stamp the same
December calendar (12.01 – 12.24) from their phones.

- `index.html` — the whole board (no build step, no text input of any kind)
- `netlify/functions/stamps.js`, `netlify.toml`, `package.json` — the permanent copy of the
  board in Netlify Blobs, served at `/api/stamps`
- `stamp-red.png`, `stamp-green.png` — crayon stamps, one per player
- `stamps/stamp-01.webp` … `stamp-12.webp` — twelve vintage Christmas stamps
  (holly and berries, a cream tree, candy cane, polka-dot gift, gingerbread man,
  potted rosemary, gold bells, red-banded tree, stocking, holly garland, folk
  snowflake, snowy cottage) with a punched perforated edge and transparency
  outside it, so the board's cream paper shows through the teeth
- `deco-*.png` — hand-drawn crayon stickers cut out of the source calendar
  (four gingham-lid jam jars, trees, holly, berry sprigs, snowflakes, stars)
- `bg-night.webp` — the starry winter-night sky behind everything
- `cabin-roof.webp` — the snow-laden log-cabin roof that caps the board
  (fairy lights, wreath, chimney smoke, icicles)
- `deco-tree-lights.webp`, `deco-gift-red.webp`, `deco-gift-green.webp`,
  `deco-snowman.webp`, `deco-gingerbread.webp`, `deco-candy-cane.webp`,
  `deco-pine.webp`, `deco-moon.webp`, `deco-wreath.webp`,
  `deco-snowbank-a.webp`, `deco-snowbank-b.webp` — the crayon Christmas pieces
  in the yard under the board and in the sky
- `gaegu-*.woff2` — handwritten web font (SIL Open Font License)
- `icon-180.png` — home-screen icon

## The winter-night cabin

The page is one scene: a dark navy sky of hand-drawn stars with snow drifting down
(two slow CSS layers, `pointer-events: none`, off under `prefers-reduced-motion`),
a warm glowing crescent moon, the title in crayon red and green, then the cabin.
The snow-covered roof sits on top of the board, so the calendar reads as the paper
pinned to the cabin wall — the wall is the board's wooden frame, and the sheet
inside stays the same warm cream as before so every day and both stamps stay clear.
Below the board the cabin stands in a snowy yard: a lit tree, a wrapped gift in red
and one in green, a snowman, a gingerbread man, a candy cane, a snowy pine, a
wreath and two of the gingham-lid jam jars. Every decoration is a sticker with
`pointer-events: none`, so nothing can cover or steal a stamp tap.

## The board

Three columns of eight cells, each cut to the 3:4 proportion of a postage stamp, so a
finished day can hold a stamp without squashing it. One person's jam stamp is pressed in
the middle of the cell.

When the same day carries both stamps it turns into a **vintage Christmas stamp**: one of
the twelve, perforated, tilted two or three degrees as if it had been licked and laid on by
hand, dropping in with a small bounce and a soft paper shadow. The day's number rides on
the stamp's top corner in a small cream tab so it stays readable over any picture, and the
two jam stamps step aside while the stamp is there. The stamp a day gets is fixed by the
day number (`STAMP_FOR_DAY` in the page), so both phones see the same one; every stamp
comes up twice across the month and no two neighbouring cells share one. Tapping the cell
again lifts only your own stamp, and the day goes back to the plain cell with the other
person's jam stamp on it.

## Whose stamp a phone presses

Each phone is one person, and that person presses only their own stamp: with red chosen, a
tap anywhere in a day presses or lifts red and never touches the green one; with green
chosen, the same for green. Both can land in one day, and then the day shows its stamp.

The colour is chosen in one of two ways:

- a link with `?me=red` or `?me=green` (handy to give each person their own link), or
- the two little stamps under the date — tap the one that is you. No text, no typing.

The choice is kept in `localStorage`, so the same phone keeps its stamp on every visit; a
link with `?me=` wins over what was stored, and is cleared from the address bar as soon as
the person picks, so passing the page on never passes on a colour by accident.

## How the two phones stay in sync

Each tap publishes the whole board to a topic on [ntfy](https://ntfy.sh) (public pub/sub,
no account). Every slot carries the time it was last changed, so a phone that reads a
message keeps whichever side is newer for each day and ignores the rest. The page pulls
new messages every 5 seconds while it is open, and also when the tab comes back to the
front. A copy of the board is kept in `localStorage`, so it still draws while offline.

tfy only keeps messages for a day or so, so the board is also saved on the site itself:
`netlify/functions/stamps.js` stores it in Netlify Blobs (site-wide, so it survives every
deploy) and answers on `GET`/`POST /api/stamps`. A save is merged into the saved board
day by day — the later change wins, a day only one side knows is kept — so no phone can
wipe a stamp another one already pressed. A page that has never seen the board (a new
phone, a private window) asks for it on load, so the stamps are still there months later.

Nothing is typed anywhere: a stamp is one tap, taking it off is the same tap again.
