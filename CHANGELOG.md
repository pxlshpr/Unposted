# Changelog

## Next

- **Films can be heard.** A speaker in the corner turns a film's sound on (V on a keyboard), also with the whole screen, and it stays on for the next one.

## 0.4.0

- **Posts to swipe through feel like Instagram's.** One picture a swipe, however hard; the count that comes and goes; its dots, for ten pictures and more; arrows, keys and a pull of the mouse on a computer. Every picture is there before you are. The address says which one is seen (`i=4`), and it stays when anything else changes.
- **As large as it really is.** The corner button now goes from edge to edge of a phone, keeps A, B and the star at hand, and has an address (`full=1`).
- **One strip against another.** A tap goes to the other post at the same picture, at once, with nothing else moving. Side by side they are swiped together, or each by itself.
- **Strip** and **Sheet**, two new tabs: all pictures of a post in a row as one long picture, and small on one page. Two strips move together. A tap opens a picture in the feed, a star picks that one alone.
- **One long picture is enough.** One that is as wide as ten pictures of a post is cut by itself, to the dot, and `--slides ready/` writes them as files to upload. `"slides"` in `unposted.json` says how many when the shape doesn't.
- **To post it.** "Save all 10" gives a phone all pictures of a post at once, as they are and in their order, and "Copy caption" the words. A phone wants an https address for the first one; the reference says how to get one in a line.
- **`--check` looks at every picture of a post**, not only the first, and at the cuts between them: where something goes on higher or lower than it was, where small print is cut through, and between which pictures nothing runs across.
- A film has its place in the profile's grid, and shows there as it does in the feed. It used to be left out, or black in a saved picture.
- Pictures from the command line on a Mac: now and then one of the small ones in the grid came out black. Safari's engine calls a picture open before it can be drawn; now that is looked at, not believed.
- On a keyboard ← and → go through a post's pictures, ↑ and ↓ through the designs.

## 0.3.0

- **Not only posts.** A design can have a `picture` in `unposted.json`: a poster, a shirt, a flyer. It stands there as it is, without a device and without Instagram, on a tab that `pictures` gives a name. It can be compared, looked at closely and picked like a post.
- The tabs stay in one line on a small phone, and can be pushed along when there is no room for all of them.

## 0.2.0

- **Closer.** Double-tap a spot and it comes close enough to read. One finger moves it about, and a second double tap brings all of it back. Tap twice and leave the finger there, and you choose the size yourself. Two designs come closer together and show the same spot.
- Z does the same on a keyboard, and Esc goes one step back.
- `--picture` with a `--view` that names no design takes the first one that is made for that screen. It used to end in an error.

## 0.1.0

The first version.

- `unposted ./posts`: a folder of pictures and films in Instagram's screens (the feed, an opened post, a story, a reel, the profile's grid), on ten devices, light and dark.
- One device turns into another, one screen into the next, and a second device comes out of the first.
- Two designs beside each other, or one after the other in the same place.
- What gets covered by Instagram's buttons and words, and what the profile's grid cuts off, on the page and in words (`--check`).
- Room at the edge: the picture's own edge grows outward. The result can be saved, and so can any view, with the device around it.
- Pictures from the command line (`--picture`), and the page with its posts in it as plain files (`--out`).
- The same tool on a website, for pictures and films that a visitor puts in and that stay in their browser.
- Films play with [Flick](https://github.com/pxlshpr/Flick).
