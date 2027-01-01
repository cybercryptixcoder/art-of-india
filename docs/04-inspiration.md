# Inspiration

Three things came together.

## 1. An alphabet that tells the Ramayana

*The Ramayana typeface* from the [Typecraft Initiative](https://www.typecraftinitiative.org/product-page/the-ramayana-typeface). Each capital letter is a character or scene from the epic, drawn in Madhubani style. The artists are **Pushpa Kumari** and **Pradyumna Kumar**; the concept and development are by **Ishan Khosla**.

We first came across it as a poster and thought it was connected with The Hindu newspaper. It isn't, as far as we could find.

Khosla's paper about making it, [*The Charitra of a Character*](https://www.typoday.in/2023/spk_papers/Ishan_Khosla_Typoday2023.pdf) (Typoday 2023), is worth reading before drawing anything here. What we took from it:

- Madhubani leaves no surface blank, but very dense areas make a letter hard to read. The same is true for us: a figure needs calm areas to be recognisable at small size.
- A figure can fill a strict shape (a letter, or in our case a box) and still be alive, if its pose is designed for that shape.
- Work like this is a collaboration with named artists.

**It is inspiration only.** The letters are other people's artwork. Do not copy, trace or commit them. It is for sale, but its page names no terms for websites, so the site uses Gotu instead, an open typeface whose English and Hindi letters were drawn together. The poster image is deliberately not in this repo.

## 2. A Chinese landscape that never ends

[*{Shan, Shui}\**](https://lingdong-.github.io/shan-shui-inf/) by **Lingdong Huang** (2018) draws an endless scroll in the style of Chinese landscape painting: mountains, water, trees, now and then a boat, a house or a person. It is all code, and never the same twice.

How it works, according to Victor Shepelev's [24-day walk-through of the code](https://zverok.space/blog/2021-12-28-grok-shan-shui.html):

- The landscape is made in frames 512 pixels wide. A planner decides what stands where. Mountains go at the peaks of a smooth random curve; flat islands and boats appear by chance.
- Each mountain is a stack of arcs bent by smooth noise. The outer arc is the outline and the inner ones are texture. Trees, rocks and houses are then placed on it by simple rules.
- Every line is really a thin filled shape with a wobbling edge, so it looks like a brush.
- Much of the beauty is hand-tuned: chances, ranges, and the order things are drawn in.

**What we borrowed:** plan first, then draw; real recognisable objects instead of abstract pattern; small variation in every object; the same seed gives the same picture; and a lot of patient tuning by eye.

**What we do differently:** it scrolls in one direction and has no depth. Ours goes every way across, and in, and out.

## 3. Infinite zoom pictures

[*Zoomquilt*](https://zoomquilt.org/) (2004, by Nikolaus Baumgarten and others) is a painting you fall into forever. It is made of 46 hand-made pictures, each fitting inside the last, in a loop.

**What we borrowed:** the pleasure of falling into a picture. **What we do differently:** nothing is drawn beforehand, nothing loops, and you steer.

## And the oldest one

Indian art was nesting pictures inside pictures long before computers. A temple tower is made of smaller copies of itself. A Madhubani elephant carries a whole garden on its saddle cloth. A Kolam grows by one rule repeated. The idea belongs to them; this project makes it move.
