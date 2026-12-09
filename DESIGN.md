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
  - The road ends in the town of the fair, with no flag or goal mark of its own.
  - The world is never drawn behind text.
- **The window fits the longest stop, no more.** The game's frame is 660×600: the tallest stop and every tab
  of the fair just fit it without scrolling. In its own window the frame fills the window: on Linux the page
  grows its app window by whatever a title bar the browser draws itself takes, so the frame is 660×600 there too. Only in a browser tab, with room around it,
  does it float as a card. A longer text is cut before the window grows.
- **Decoration doesn't fill emptiness.** Empty space is a layout problem, solved by the layout: by placing and
  sizing the content, never by adding a drawing to cover the space. A drawing belongs to the game's world or it
  isn't there.
- **No panels.** The start, the stops and the fair stand on the page itself, not on a bordered card. Their text
  lines up with the logo.
  - *Wyniki graczy* (`stats.html`) keeps its cards: it is a page of separate charts, and each needs its own frame
    to be read as one.
- **One pattern, fixed places.** The start, every stop and the fair are laid out the same way, and each thing
  has one place on every screen, so nothing moves between the parts of a stop or between stops:
  - A top row with the kicker on the left, and on the right the stop's three steps (on a stop) or the tabs (at
    the fair).
  - The title under it, with the picture tile as its icon on the left edge, both centred on one line.
  - The text under them across the whole width, on the same left edge as the tile.
  - Right under the text, across the whole width, the question and its answers, at the same
    height on every stop.
  - The way on (*Ruszam w drogę*, *Do rzeczy*, *Odpowiadam*, *Ruszam dalej*, *Wyniki graczy*) in the middle of
    the bottom edge, one size, on every screen at the same point.
  - The free space is shared evenly between these places, not left as one empty band.
  - Through the three parts of a stop only the words change. The old fades out in place and the new fades in.
  - Between stops the next stop's situation comes in while the wagon drives. The way-on button comes in when
    the wagon stands.
  - The drive can be hurried: a click in the content zone, or Enter or Space, brings the wagon there at once. A key
    held down doesn't hurry it, and doesn't press the button on arrival either: the situation is never skipped
    unread.
- **The fair fits the window.** Its reckoning is in four tabs (the score, the score among others, the riddles,
  the tricks), and each fits without scrolling at 660×600. The riddles are ten numbered buttons, coloured by how
  each went, over one place that shows the picked one; the tricks are three buttons over one such place. A pick
  never changes the size of the pane.
- **The wagon doesn't drive home.** At the fair it stands: the merchant gets down and looks back along the road,
  and the horse grazes.
- **The question sits on its answers**, as plain bold text right above them, not on a plate. A number is
  typed in a field across the width; *Odpowiadam* stands where every way-on button stands, and a refused number
  says so inside the field.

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
- At the fair the merchant gets down first, then the horse lowers its head to the grass.
- The stop's dot is held in a ring while the player is there. It fills when the stop is answered and lets go
  before the wagon starts.
- Animations are short: 140 ms out, 260 ms in, opacity only. None play with reduced motion, and then the wagon doesn't drive:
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
