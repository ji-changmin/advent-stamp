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
Tap the left half of a day for the red stamp, the right half for the green one; tapping the
same half again lifts that stamp.

## How the two phones stay in sync

Each tap publishes the whole board to a topic on [ntfy](https://ntfy.sh) (public pub/sub,
no account). Every slot carries the time it was last changed, so a phone that reads a
message keeps whichever side is newer for each day and ignores the rest. The page pulls
new messages every 5 seconds while it is open, and also when the tab comes back to the
front. A copy of the board is kept in `localStorage`, so it still draws while offline.

Nothing is typed anywhere: a stamp is one tap, taking it off is the same tap again.
