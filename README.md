# advent-stamp

Advent Calendar 2-player stamp board — a small static page for two people to stamp the same
December calendar (12.01 – 12.24) from their phones.

- `index.html` — the whole board (no build step, no text input of any kind)
- `stamp-red.png`, `stamp-green.png` — crayon stamps, one per player
- `deco-*.png` — hand-drawn crayon stickers cut out of the source calendar
  (four gingham-lid jam jars, trees, holly, berry sprigs, snowflakes, stars)
- `gaegu-*.woff2` — handwritten web font (SIL Open Font License)
- `icon-180.png` — home-screen icon

## The board

Three columns of eight hand-drawn rounded squares, so every day is large enough to hold
both stamps at once: the red stamp is pressed from the lower-left of a cell, the green one
from the upper-right, and they overlap slightly the way two real stamps on paper would.

## Whose stamp a phone presses

Each phone is one person, and that person presses only their own stamp: with red chosen, a
tap anywhere in a day presses or lifts red and never touches the green one; with green
chosen, the same for green. Both can land in one day and overlap.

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

Nothing is typed anywhere: a stamp is one tap, taking it off is the same tap again.
