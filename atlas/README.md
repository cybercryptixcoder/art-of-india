![The front page of Endless: white, with flowers, leaves and birds from Indian art forms in two corners](images/screenshot.jpg)

# Endless

Indian art you can zoom into for ever. Nineteen art forms, from Madhubani and Warli painting to the carved wheel of Konark, are each drawn as one picture that holds itself: every feather holds the whole peacock, every door opens on the whole doorway. Zoom in, and there is always another one. Zoom out, and the picture turns out to be a small part of a bigger one.

**Live:** https://endless.apparentlyworks.com

![One dive: a doorway, a dancer on it, a bead on her, a flower on the bead, and in the flower the whole doorway again](images/dive-doorway.jpg)

## What it does

- **A front page like an invitation.** White paper, one light typeface, and flowers from the art forms in the corners. Scrolling goes into a peacock, and into its feather, and finds the same peacock again. Then a map of India: each state is printed with the art made there, and resting on it tells you what that is. Then all nineteen, each in its own outline. Rest on one and it falls into itself. Click and it opens.
- **Nineteen art forms.** Painted: Madhubani, Gond, Warli, Pattachitra, Pichwai and the painted arches of Jaipur. Cloth, floor and clay: Kalamkari, Ajrakh, Kolam and Lippan. Carved in stone: a temple tower, a temple wall, a marble ceiling, the sun wheel, a doorway, a gopuram, a palace front, a stone window and a stepwell.
- **Three styles.** The same drawing painted, carved in relief, or drawn in lines only. Changing the style or the colours keeps your exact place, however deep you are.
- **A real zoom.** Nothing is swapped or faded in. Every picture is painted from its shapes, for the size it is shown at.
- **Dive.** Press it, or the space bar, and fall.
- **Make your own.** Write a card in your own words, in any script, plain or with letters cut from the cloth of an art form. Print a pattern, as a whole sheet or as one repeat whose edges join. Or take a picture from any place, at any depth. Download it as a PNG, for a card, a phone, a desktop or a square. The address remembers what you made.

In the live view:

| | Mouse or finger | Key |
|---|---|---|
| Move | drag | arrows |
| Zoom | wheel, pinch, double-click, + and − | + and − |
| Dive | Dive | space |
| Another art form | All art forms, or the arrows beside it | `[` `]`, G for all |
| Style | Painted, Carved, Drawn | 1, 2, 3 |
| Colours | the two dots | C |
| Back to the start | the four corners | H |

There are no accounts and no cookies. What you write on a card stays in your browser. Visits are counted with Cloudflare's cookieless analytics, and nothing else is sent anywhere.

![Every art form, painted, carved and drawn](images/styles.jpg)

## One rule

> Every shape holds whatever the biggest one of that shape holds.

Each picture is planned once. That plan and this one rule decide everything else, at every depth. [How it works](docs/HOW-IT-WORKS.md) explains the engine.

## About the art

The drawings are made by a program in the style of these traditions, not by their artists. The traditions belong to the people who have kept them alive, so please name them wherever you show this. Gods and other sacred figures are left out on purpose. No artist of any of these traditions has reviewed the drawings yet. Corrections are welcome: hello@apparentlyworks.com.

## Run it locally

You need [Node.js](https://nodejs.org) 20 or newer.

```sh
npm start            # builds into dist/ and serves it at http://localhost:8080
npm install && npm test   # about 25 minutes, in a real browser
```

The site has no dependencies. `npm install` is only needed for the tests and for drawing the pictures anew.

[Setup and deployment](docs/SETUP.md) · [Licence](LICENSE): all rights reserved · [Third-party notices](THIRD-PARTY-NOTICES.md)

Built by Shreyas Naik.
