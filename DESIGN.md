# Design rules

How the game's screens are built. Read this before changing a screen; a change that breaks a rule here
changes the rule here in the same PR.

## Layout

- **No panels.** The start, the stops and the fair stand on the page itself, not on a bordered card: their
  text lines up with the logo, and the country behind the road fades out under it.
- **One pattern.** Every screen (start, stop, fair) is: a top row with the kicker (and, on a stop, its
  three steps), then a picture tile on the left and one content column on the right. Everything that is read
  or done, the title, the text, the question, the answers and the buttons, starts on that column's left edge.
  Long panes at the fair keep to the same column. Below 520 px the column takes the full width under the tile row.
- **No holes.** A screen is as tall as what it says. The space it leaves above the road shows the country behind
  the road (`HORIZON` in `web/frame.js`), never an empty band inside the text. The fair is the exception: it
  fills the height and scrolls, because it is long, and the country is hidden behind it.
- **Things stay put.** A stop's tile, name and number don't move or resize through its three parts. Only the
  words under the name and the bottom change: the old fades out in place, the new rises 6 px into it, and the
  bottom edge slides to the new height. Between stops the stop folds to its head and shows the next stop
  while the wagon drives.
- **The question sits on its answers**, as plain bold text right above them, not on a plate.

## Type

Three text sizes on a screen: 13 px for the kicker, the steps and asides; one body size for everything that is
read, answers included (17 px on the start and the stops, 15.5 px in the fair's denser reckoning); 24 px for
the card's title. Buttons are 15.5 px; the score at the fair is the one display number. Below 520 px the body
is 16.5 and the title 21.

## Motion and the road

- A drive is the one big motion: the road moves from one number (`web/road.js`). Nothing else on the page moves
  while it does, except the card's head changing to the next stop.
- The stop's dot is held in a ring while the player is there, fills when answered, and lets go before the wagon
  starts.
- Animations are short (140 ms out, 260 ms in) and none play with reduced motion.

## Focus

The focus ring shows only after a key is pressed. After a click, and on a new page, the button with the focus
stays plain.
