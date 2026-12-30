# Changelog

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
