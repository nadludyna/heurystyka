# Design rules

How the game's screens are built. Read this before changing a screen. A change that breaks a rule here
changes the rule here in the same PR.

## Composition

- **Two zones.** Between the header and the window's bottom edge the window has two zones. The content zone
  holds what is read and done. The world zone at the bottom has a fixed height and holds the country, the road
  and the wagon (`HORIZON` in `web/frame.js`, `web/road.js`).
  - Content never goes into the world zone or under it. When content doesn't fit, it scrolls inside its own
    zone.
  - The world is 128 px tall, and 96 px below 520 px wide, where the content needs the room.
  - The world is never drawn behind text.
- **The window fits the longest stop, no more.** The game's frame is 660×600: the tallest stop just fits it
  without scrolling. In its own window the frame fills the window. Only in a browser tab, with room around it,
  does it float as a card. A longer text is cut before the window grows.
- **Decoration doesn't fill emptiness.** Empty space is a layout problem, solved by the layout: by placing and
  sizing the content, never by adding a drawing to cover the space. A drawing belongs to the game's world or it
  isn't there.
- **No panels.** The start, the stops and the fair stand on the page itself, not on a bordered card. Their text
  lines up with the logo.
  - *Wyniki graczy* (`stats.html`) keeps its cards: it is a page of separate charts, and each needs its own frame
    to be read as one.
- **One pattern.** Every screen (start, stop, fair) has the same layout:
  - A top row with the kicker, plus the stop's three steps on a stop.
  - A picture tile on the left.
  - One content column on the right. Everything that is read or done starts on its left edge: the title, the
    text, the question, the answers and the buttons. Long panes at the fair keep to the same column.
  - Below 520 px the tile and the title make one row, and everything else takes the full width under it, on the
    tile's left edge.
- **A stop is one block, centered.** The block is as tall as the stop's tallest part: its situation, its
  question, or the longest of the scenes that can follow. The block stands in the middle of the content zone.
  - Through the three parts of a stop nothing in the block moves: the tile, the name, the number, and the way-on
    button at the block's bottom right, where *Odpowiadam* stands.
  - Only the words change. The old fades out in place and the new rises 6 px into it.
  - Between stops the block takes the next stop's height, and its situation comes in while the wagon drives. The
    way-on button comes in when the wagon stands.
  - The drive can be hurried: a click in the content zone, or Enter or Space, brings the wagon there at once. A key
    held down doesn't hurry it, and doesn't press the button on arrival either: the situation is never skipped
    unread.
  - The start is centered the same way.
  - The fair fills the zone and scrolls, because it is long.
- **The question sits on its answers**, as plain bold text right above them, not on a plate.

## Visual language

- **One hero in the header.** The header holds the logo and the window's buttons, and nothing that competes with
  them.
- **One icon language.** A screen's picture is a filled pictogram in the accent colour on its tile, the same for
  the start, every stop and the fair. Thin line art belongs only to the world: the country, the road, the wagon.
- **A number is said once.** Show a value in one way only (the score as a number with its style), never the
  same value again as a chart beside it.
- **States read at a glance.** A step that is done carries a check, the current one is filled, and one still to
  come is a plain outline. A done step must not look like an inactive one.

## Type

- A screen uses three text sizes:
  - 13 px for the kicker, the steps and asides;
  - one body size for everything that is read, answers included: 17 px on the start and the stops, 15.5 px in
    the fair's denser reckoning;
  - 24 px for the title.
- Buttons are 15.5 px.
- The score at the fair is the one display number.
- Below 520 px the body is 16.5 px and the title 21 px.

## Motion and the road

- A drive is the one big motion. The road moves from one number (`web/road.js`), and nothing else moves while it
  does except the block changing to the next stop.
- The stop's dot is held in a ring while the player is there. It fills when the stop is answered and lets go
  before the wagon starts.
- Animations are short: 140 ms out, 260 ms in. None play with reduced motion, and then the wagon doesn't drive:
  it stands at the next stop at once.

## Focus

The focus ring shows only after a key is pressed. After a click, and on a new page, the button with the focus
stays plain.

## Checking a screen

A test checks geometry: what moves, what fits, what overlaps. It says nothing about composition. Before a screen
is shown to anyone, look at it the way its owner will:

- every screen and every part of a stop;
- enlarged, in dark and light, at 660×600 (the window) and at 420 px;
- against every rule above.

An empty band, two left edges, a fourth text size, a second icon style, text under a drawing or a picture that
changes size is a mistake to fix, not a detail.
