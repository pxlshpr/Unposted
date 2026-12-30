# How it works

For whoever wants to change it, or is curious. There is no framework and no build step: `web/` is the page as the browser gets it.

- [Where the posts come from](#where-the-posts-come-from)
- [Instagram's screens](#instagrams-screens)
- [One device turns into another](#one-device-turns-into-another)
- [One screen turns into another](#one-screen-turns-into-another)
- [One picture turns into another](#one-picture-turns-into-another)
- [One device becomes two](#one-device-becomes-two)
- [How it knows what gets covered](#how-it-knows-what-gets-covered)
- [A view as a picture](#a-view-as-a-picture)
- [The film that explains it](#the-film-that-explains-it)
- [What browsers do](#what-browsers-do)

## Where the posts come from

The page is the same in three places, and only one file in it is another:

| | |
| --- | --- |
| `web/folder.js` | the folder on your computer, through the little server in `lib/serve.mjs` |
| `web/own.js` | what a visitor puts in on a website. It is read in the browser and kept in the browser's own store (IndexedDB). There is no code in it that could send anything |
| `web/written.js` | the files that `--out` has put beside the page |

`data-posts` on `<html>` says which. `web/sort.js` makes posts out of files, by their shapes and their names, for all of them.

## Instagram's screens

`web/instagram.js` writes a screen as markup, and `web/instagram.css` dresses it, in points: a phone that is 402 points wide is drawn 402 pixels wide, and the whole of it is then scaled to fit your window. So every number can be compared with a screenshot. [SCREENS.md](SCREENS.md) says where each comes from.

Three attributes tie the markup to the rest:

- `data-hero` is the place of the post's picture. The picture itself isn't in the markup.
- `data-k` is the name of something that is on more than one screen: the heart, the account's name, a tab.
- `data-over` is the name of something that lies on the picture, in words: "the heart", "the name".

## One device turns into another

`web/devices.js` has no pictures of devices. A device is a list of numbers (`shape()`): how large the screen is and how round, how thick the body is on each side, where the camera is and how large, five keys, and for each part that not every device has (a stand, a home button, a fold) how much of it is there, from 0 to 1. A part that a device doesn't have still says where it would be.

So there is one body on the page, and it can take the shape of any of them. `web/view.js` draws it from those numbers, and `web/move.js` moves the numbers.

**A spring, worked out and not stepped.** `Spring` knows where each number is after t seconds, from where it began and how fast it was going (the formula of a damped spring). When something new is asked for in the middle of a movement, it begins there, at that speed. So nothing jumps, nothing waits in a line, and a tap always counts. It is over after about half a second.

**One clock.** Everything goes by [GSAP](https://gsap.com): the springs, the pixels, whatever fades. That is why the whole page can be stopped, or turned by hand, a picture at a time. The film is made like that, and so are the pictures we look at when we change a movement.

When GSAP isn't there, or somebody has asked their device for less movement, `moves()` says no, and every change is a plain one.

## One screen turns into another

A screen lies on the body as a layer. The next one is put on top of it, with everything where it belongs. Then what both have (`data-k`, or the very same markup) begins where it was on the last one and goes to its new place. What is new comes in from around the picture, the nearest first. When it is all there, the layer under it is taken away.

The picture is in neither. It lies in a window of its own (`.flight`), which goes from its place on the one to its place on the other, and the picture always fills it.

## One picture turns into another

`web/pixels.js`. The next picture is there already, under a canvas with the last one on it. Square by square the canvas gives way: a pixel flies in, grows over its square, falls into four in the next picture's own colours, and is gone. What is left is the picture itself, or the film, which has been playing all along.

It is one number from 0 to 1. So it can stop anywhere, turn back, or follow a thumb. The pixels come from the side, or the ship in the row shoots them.

## One device becomes two

`web/stage.js` has two views, and the second is hidden most of the time. When two are asked for, it begins as the first one is at that moment, under it, and goes to its own place. When one is asked for again, it goes back under the one that stays.

## Closer

Nothing about a device changes when somebody looks at it closely. `web/near.js` works out a lens (how large, and how far to the side), and `web/view.js` draws the body's numbers through it. So one device can turn into the next while you are close to it, and a letter is drawn at the size it is seen, not enlarged. What is seen stays inside a window, the view's share of the stage.

Two views have one lens between them, measured from the middle of each one's window. That is why they always show the same spot.

`web/hand.js` is what a hand does. A tap has to wait a quarter of a second, in case it is the first of two. So that nobody waits for it, the other design begins to come in at once, and goes back when a second tap follows.

## How it knows what gets covered

`covered()` in `web/view.js` lays the screen out where nobody sees it, and asks the browser where everything with a `data-over` lies on the picture. So the places are always those of the drawing: when a number in `instagram.css` changes, nothing else has to.

`judge()` in `web/checks.js` looks at the picture under each of them, 360 pixels wide and only light and dark. More than 30 % of it light: what is white can't be seen there. Edges in more than 2 % of it: it lies on something. `cropped()` follows every shape that reaches into the strip that the profile's grid cuts off. What runs to the picture's own edge anyway is not missed.

## A view as a picture

`web/snap.js` copies the page's markup and styles into an SVG with every picture written into it, and lets the browser draw that onto a canvas. It is the page's own drawing, so what is saved is what is seen. The body and its shadow are drawn by hand, because Safari draws soft shadows wrongly in there.

On the command line (`--picture`, `--check`) the same page does it. `lib/picture.mjs` opens it out of sight in a browser that is there already, tells it what is wanted, and gets each picture sent back. On a Mac that is the system's WebKit, through `osascript` (`lib/webkit.js`).

## The film that explains it

`film/` isn't a drawing of the tool either. `story.js` has the tool's own stage and controls in it, and works them by GSAP's clock. [Remotion](https://www.remotion.dev) asks for one picture after the other, 60 a second, and writes the film. Remotion isn't part of Unposted: `film/package.json` is a project of its own.

## What browsers do

Things that look odd in the code, and why they are there:

- Safari takes the width that a picture says it has as its smallest width inside a button, so a row of pictures pushed each other off the screen. Pictures in the row have a size from the first moment on.
- `visibility: hidden` on something with `backdrop-filter` leaves its frost behind in Safari. It is taken out instead.
- A canvas from Safari has at most 16 million dots.
- `clip-path` with a `polygon()` is drawn at whole pixels only while nothing is scaled: pixel edges lie on what isn't.
- Extensions that make every page dark change white, too. The page looks at two pieces of white that nobody sees. When they aren't white any more, it goes dark by itself and says why light can't be shown.
- A page that nobody sees gets no animation frames. Nothing in `lib/picture.mjs` waits for one.
