# Reference

- [The command](#the-command)
- [The folder](#the-folder)
- [unposted.json](#unpostedjson)
- [The address](#the-address)
- [The page](#the-page)
- [What gets covered](#what-gets-covered)
- [Pictures from the command line](#pictures-from-the-command-line)
- [The page as plain files](#the-page-as-plain-files)
- [The whole tool on a website of yours](#the-whole-tool-on-a-website-of-yours)

## The command

```sh
npx github:pxlshpr/Unposted [folder | files…] [options]
```

Without a folder it takes the one you are in. In a project that needs it more often: `npm install --save-dev github:pxlshpr/Unposted`, and then `npx unposted ./posts`.

It prints an address, opens it in your browser, and stays there until you stop it with Ctrl-C. When a file in the folder changes, the page shows it by itself.

| | |
| --- | --- |
| `--view "a=tide&on=duo"` | begin with this view: what stands behind the `#` in [the address](#the-address) |
| `--port 8540` | the port. Without it: 8540, or the next one that is free |
| `--share` | also for your phone and everybody else on the same network. It prints their address |
| `--host ADDRESS` | listen on this address only |
| `--base /path` | under this path, behind a server of your own |
| `--picks FILE` | what is picked on the page is written into this file in the folder, as `{ "picks": ["tide"], "at": "…" }` |
| `--no-open` | don't open the browser |
| `--slides FOLDER` | don't open a page: cut [one long picture](#one-long-picture) into the pictures of a post, as files |
| `--check` | don't open a page: say [what gets covered](#what-gets-covered), in words, and [what is wrong at the cuts](#the-cuts) of a post with several pictures |
| `--picture FILE` or `FOLDER/` | don't open a page: write [pictures](#pictures-from-the-command-line) |
| `--ground COLOUR`, `--at SECONDS` | for those pictures |
| `--out FOLDER` | don't open a page: write it into this folder as [plain files](#the-page-as-plain-files) |
| `--address https://…` | where those files will be |
| `--help` | all of this |

Without `--share` or `--host` nobody but your own computer reaches the page. With one of them, whoever reaches it sees the pictures and films in the folder, and nothing else of your computer. There is no log-in, so keep it off the internet.

## The folder

It is read four folders deep. A picture is a `.png`, `.jpg`, `.jpeg`, `.webp`, `.gif`, `.avif` or `.svg`, a film an `.mp4`, `.mov`, `.m4v` or `.webm`, or a folder that [Flick](https://github.com/pxlshpr/Flick) has made of one. MP4 with H.264 plays in every browser.

**What a file is.** Its name may say it, with one of these words: `post`, `feed`, `square`, `carousel`; `story`, `stories`; `reel`, `reels`. The last one counts. Otherwise its shape does: wider than about 2:3 is a post, a taller picture a story, a taller film a reel. A film that is a reel is shown as a story as well, and the other way round.

**What belongs together.** Files with the same name, apart from that word, are one design. So is everything in one folder.

| Files | |
| --- | --- |
| `tide-post.png`, `tide-story.png` | "Tide", a post and its story |
| `loaves/1.png`, `loaves/2.png`, `loaves/3.png` | "Loaves", a post to swipe through |
| `rye-post-1.png`, `rye-post-2.png` | "Rye", the same without a folder: the number stands behind the kind |
| `loaf-1.png`, `loaf-2.png` | "Loaf 1" and "Loaf 2", two designs: a number without a kind is a part of the name |
| `tide-post-v2.png`, `tide-post-v3.png` | "Tide", and only the third version |

### One long picture

A post to swipe through may lie there as one long picture, as wide as all of its pictures side by side: `night-post.png` with 10800 x 1440 is a post of ten. Unposted cuts it by itself, to the dot, and shows it like any other post. It goes by the shape: something wider than Instagram takes as one (1.91 to 1), into which 3:4, 4:5 or square pictures fit evenly, up to 20 of them. For anything else say how many: `"slides": 2` in [unposted.json](#unpostedjson). `"slides": 1` leaves a wide one whole.

```sh
npx github:pxlshpr/Unposted ./posts --slides ready/
```

This writes them as files, ready to upload: `night-01.png` to `night-10.png`, with every dot they have in the long one. With `--view "a=night"` only of that design.

**What is left out** on purpose: names that begin with `.` or `_`, or with the word `avatar`, `profile`, `icon`, `logo`, `favicon`, `cover` or `thumb`; `node_modules`; whatever is narrower than 200 pixels; and pictures and pages that Unposted has made itself. What can't be shown is named when the command starts, and why: a broken file, or one of a kind that not every browser shows (HEIC, TIFF, DNG; AVI, MKV).

**What else it reads:**

- `avatar.png` (or `.jpg`, `.svg`, `.webp`): the account's picture
- `caption.txt`: the words under every post. In a design's own folder: under that one
- `tide.txt`: the words under the design whose id is `tide`

A design's **id** is its name in small letters, with `-` for whatever is no letter and no number: "Low tide" is `low-tide`. With an `unposted.json` it is the `id` that stands there. The address goes by ids, and the command prints each design with its own.

## unposted.json

It lies in the folder. All of it is optional, and paths are from the folder.

```json
{
  "title": "Low Tide Bakery",
  "account": { "name": "lowtide.bakery", "title": "Low Tide Bakery", "place": "Quay Street", "bio": "Bread on Sundays, till it’s gone.", "link": "lowtide.example", "posts": 48, "followers": 1204, "following": 87 },
  "sticker": { "text": "ORDER", "y": 0.93 },
  "caption": "Bread at low tide. Sundays from 7, till it’s gone.\n\n#bakery #sourdough",
  "pictures": "Posters",
  "designs": [
    { "id": "tide", "name": "Low tide", "note": "The loaf as the sun", "post": "tide-post.png", "story": "tide-story.png", "picture": { "files": "poster.png", "note": "For the door" } },
    { "id": "three", "name": "Three loaves", "post": ["three-loaves-post-1.png", "three-loaves-post-2.png", "three-loaves-post-3.png"] },
    { "id": "waves", "name": "Waves", "note": "The same, moving", "reel": "waves-reel.mp4" }
  ],
  "pairs": [{ "a": "tide", "b": "three", "why": "One loaf, or all of them?" }]
}
```

| | |
| --- | --- |
| `title` | what the page is called. Otherwise the folder's name |
| `account` | who posts: `name` as it stands on Instagram, `title`, `place`, `picture`, `bio`, `link`, `posts`, `followers`, `following` |
| `caption` | the words under every post |
| `counts` | `likes`, `comments`, `reposts`, `sends`: numbers, or words like `"1.2K"` |
| `ago` | `"2 hours ago"` |
| `sticker` | the link sticker on every story: `"ORDER"`, or `{ "text", "x", "y" }` with its middle as shares of the picture |
| `designs` | what is shown, in this order, and nothing else. Without it, whatever is in the folder |
| `pictures` | what the tab is called on which the `picture` of a design is seen: `"T-shirts"`. Without it, "As it is" |
| `pairs` | two designs that are worth putting side by side, and `why` |
| `start` | the view it begins with, `"#a=tide&s=story"`, when the address has none |
| `picks` | designs that are picked already |
| `checks` | `false` leaves out what gets covered, for somebody who only has to choose |
| `hello` | said once on a phone, beside the row of designs, until it is touched |
| `says` | the line under the title when the page's address is sent in a chat (`--out`) |

**One of the `designs`** has an `id`, and if you like a `name`, a `note` (a line under the name), a `caption` (words, or the name of a `.txt`), a `sticker` and `counts` of its own. `post`, `story` and `reel` are a file each, or a list of files to swipe through. `slides` is how many pictures of a post its only file is, when that is [one long picture](#one-long-picture). What isn't said is found by [the names](#the-folder), so `{ "id": "tide", "name": "Low tide" }` is enough for a design that lies there as `tide-post.png`. When its folder is called otherwise than its `id`, `folder` says how.

### Not for Instagram

What isn’t for Instagram can be looked at beside the posts: a poster, a shirt, a flyer, a page. That is a design's `picture`: a file, a list of them to swipe through, or `{ "files": …, "note": … }` when what is said of the post doesn't go for the shirt. It stands there as it is, without a device and without Instagram, on a tab of its own, and can be compared, looked at closely and picked like a post. A design may have both, or only a `picture`. The star is for the shirt alone there: it is kept as `tide/picture`. No file name says that something is a picture of this kind, only `unposted.json` does.

## The address

The page's address always holds what is seen. Send it, and it opens like that. All of it stands behind the `#`, and only what differs from the first design in the feed of an iPhone.

| | |
| --- | --- |
| `a`, `b` | a design, and another one to compare it with |
| `v` | which of the two is seen: `a`, `b` or `both` |
| `i` | which picture of a post that has several, from 1: `i=4`. Two that are compared are at the same one; `i=4,6` once they have been let go of each other |
| `s` | `home` the feed, `post` opened from a link, `story`, `grid` the profile, `reel`; `strip` and `sheet`, [all pictures of one post](#several-pictures-in-one-post); `picture`, what [isn't for Instagram](#not-for-instagram) |
| `on` | the device: see below |
| `t` | `light` or `dark`. Without it, as the reader's own device is |
| `frame=0` | without the device around the screen |
| `insta=0` | without Instagram's screen. With both of these: nothing but the picture |
| `marks=1` | with marks on what gets covered; on a strip, with a line at every cut |
| `full=1` | Instagram fills the screen it is looked at on: on a phone the post is exactly as large as it will be, with nothing drawn around it |
| `bleed` | room at the edge: `tide/post:8:edge`. More than one with commas between |
| `picks` | what is picked: `tide,seven`, or `tide/picture` for only that, or `night/3` for the third picture of a post |

`bleed` is a design's id, `/`, the kind (`post`, `story`, `reel`), then with `:` between them: how much room in percent (0 to 40), what it is made of (`edge`, `mirror`, `colour`, `blur`), where the picture leans to (`50:50` is the middle, `50:100` the foot), and the shape it gets (`4_5`, `3_4`, `1_1`, `9_16`). What is missing from the end is as it would be.

| `on` | | In points |
| --- | --- | --- |
| `iphone` | iPhone, 6.3″ | 402 x 874 |
| `iphone-max` | iPhone, 6.9″ | 440 x 956 |
| `iphone-small` | iPhone with a button, 4.7″ | 375 x 667 |
| `android` | Android, 6.3″ | 412 x 915 |
| `duo` | iPhone Duo, closed | 466 x 678 |
| `duo-open` | iPhone Duo, open | 951 x 669 |
| `duo-tall` | iPhone Duo, open, held upright | 669 x 951 |
| `tablet` | iPad, 11″ | 1210 x 834 |
| `tablet-tall` | iPad, 11″, upright | 834 x 1210 |
| `desktop` | a browser on a computer | 1440 x 900 |
| `own` | the screen it is looked at on | |

## The page

| Keys | |
| --- | --- |
| ← → | the picture before and the next one, in a post with several; otherwise the design |
| ↑ ↓ | the design before, the next one |
| C | compare two. Space goes from one to the other, B shows both |
| L | two posts with several pictures: swiped together, or each by itself |
| 1 to 8 | the tabs, one after the other: feed, opened, story, grid, reel, strip, sheet, what isn't for Instagram. Only those that there is something for |
| F, I, D, M | the device, Instagram's screen, dark, marks |
| S | pick this one |
| V | the sound of a film, on and off |
| Z | closer, and all of it again |
| Esc | one step back: from closer, from the whole screen |

**A film's sound.** A film begins without it: no browser lets a page be heard before somebody has tapped. The speaker in the corner turns it on, and it stays on for the next film. It isn't there for a film that has none.

On a phone, swipe the picture for the next design and tap it to go from A to B. The corner button fills the phone's own screen with Instagram's.

**Closer.** Double-tap a spot on the picture and it comes close enough to read; double-tap again, or tap the X, and all of it is back. In between one finger moves it about. For a size of your own, tap twice and leave the finger there: push it up to come closer, pull it down to go away, as on Apple's maps. Two fingers pinch, and so does a trackpad. Two designs beside each other come closer together and always show the same spot, and so do two that you go between with a tap, or the next one from the row.

### Several pictures in one post

Swipe through them as on Instagram. It is the browser's own scrolling, so it feels like the phone it is on: one picture a swipe, however hard, and it gives way at both ends. All of them are fetched before you get there. With a mouse there are arrows on the picture, or pull it; on a keyboard it is ← and →.

**As large as it really is.** The corner button fills the phone's screen with Instagram's (`full=1`): the post goes from edge to edge, exactly as large as it will be there. That is where to judge how it feels. Safari keeps its own bars; put the page on the Home Screen and open it from there, and they are gone.

**One against another.** Compare two posts, and tap the picture to go from the one to the other. It is there at once, at the same picture, and nothing else moves, so whatever changes is what differs. A and B in the bar do the same, and answer as fast as you tap. Side by side ("Both") the two are swiped together; the link between A and B lets go of them, and then each stays where you leave it.

**The strip** is all of them in a row as one long picture, as you may have drawn it. Push it along with a finger, or double-tap to come closer. "The cuts" in the settings draws a line where one ends and the next begins. Two strips lie one above the other and move together. **The sheet** is all of them small on one page. A tap on a picture in either opens it in the feed, and the star under it picks that one alone: "slide 3 of this one, slide 5 of that one". The star above picks the whole post, and offers "Only slide 3" for a moment.

**Room at the edge** ("Bleed" in the settings) makes the picture's own edge grow outward, so that what is in it sits further in and away from the buttons. "Save it with this" writes the result in the post's own size.

### To post it

Two buttons get a post off the page, under the sheet on a phone and in the settings of every other view: **Save all 10** and **Copy caption**.

On a phone the files go to the phone's own sheet for sharing, where an iPhone offers "Save 10 Images": all of them at once and in their order. They are the files as they lie in the folder, byte for byte, and named so that they sort (`night-01.png` to `night-10.png`); a long picture is cut. A film is saved the same way. On a computer they go into the downloads.

A phone lets a page do that only when its address begins with https, and the one that `--share` prints doesn't. With [Tailscale](https://tailscale.com) on the computer and on the phone it takes one line, and nobody but your own devices gets there:

```sh
tailscale serve --bg --https=8549 http://127.0.0.1:8540          # then https://your-computer.your-tailnet.ts.net:8549
```

Any port that is free will do (`tailscale serve status` lists the ones that aren't), but not 443, 8443 or 10000: those are the three that Tailscale can open to the whole internet, and on your computer one of them may be open already.

**Save this view** writes a PNG of what stands on the stage: the device, or both of them, with the posts in them. Of a strip it is all of it, from the first picture to the last.

## What gets covered

In an opened post, a story and a reel, Instagram's buttons and words stand on the picture itself. Unposted takes their places off its own drawing of the screen, on an iPhone and on a small one, and looks at what is under them:

- **White on something bright, so it can't be seen**: more than 30 % of what is under it is light.
- **Lies on something in the picture**: edges run through what is under it, of a letter or a shape.
- **The profile's grid cuts into something**: a letter or a shape that stands inside the picture reaches into what is cut off on the left or the right.

It shows them on the page, in words and as marks (`marks=1`, blue for what is fine and pink for what isn't), and prints them with `--check`. Of a post with several pictures it looks at every one, and says which. It doesn't look at films.

It knows light from dark, and nothing of what a picture means. A heart on a loaf is worth a look, a name on an address is worth a change.

### The cuts

Where a post's pictures belong together, as one long strip, it also looks at both sides of every cut:

- **Something goes on 8 pixels lower**: a line, a band or an edge runs over the cut, and on the next picture it isn't where it left off. Counted in the pixels of a picture 1080 wide.
- **The cut goes through something fine**: small things of one size that stand on one line, as letters do. If they are words, nobody can read them on either picture. Between two words it says nothing.
- **Nothing runs across from 4 to 5**: only when most of the other cuts have something running over them. It may well be meant: a strip can take a breath.

It sees dots and no meaning, so here is what it can't tell. Letters higher than 130 pixels are drawing to it, and it doesn't mind when they are cut. A photo, or something drawn by hand, may be a little off without its noticing: for that it needs a clear edge. And what goes on where it should isn't yet good to look at. We tried it on cuts that were wrong on purpose: it saw 81 of 84 that went through a word, in five typefaces and six sizes, and it said nothing wrong of 65 cuts in eight strips.

## Pictures from the command line

```sh
npx github:pxlshpr/Unposted ./posts --picture tide.png --view "a=tide&s=story&on=duo"
npx github:pxlshpr/Unposted ./posts --picture shots/
npx github:pxlshpr/Unposted ./posts --picture shots/ --view "on=android&t=dark"
```

With a file, it is the view that `--view` says. With a folder (it ends in `/`, or is there already), one picture of every design in every place it is made for, called `tide-story-iphone.png` (`tide-picture.png` when it isn't for Instagram, `night-home-iphone-4.png` with `i=4`); `--view` then says how all of them are seen, unless it names a design or a screen itself.

A strip is the quickest look at a post with several pictures, all of it in one PNG: `--view "a=three&s=strip&marks=1"`, with a line at every cut. `s=sheet` puts them on one page.

- `--ground`: what is behind the device. `white` (as it is), `black`, `own` (the colour at the picture's edge), any CSS colour, or `none` for nothing.
- `--at`: where a film stands, in seconds. 1, unless you say it.
- A `.jpg` works too.

The page draws them itself, in a browser that is there already and that you don't see: on a Mac the one of the system, elsewhere Chrome, Chromium, Edge, Brave or Firefox. `UNPOSTED_BROWSER=/path/to/it` says which one. One picture takes about a second.

## The page as plain files

```sh
npx github:pxlshpr/Unposted ./posts --out site/ --address https://example.com/choose
```

This writes the page with your posts in it: an `index.html`, and beside it one folder with everything else, named after what is in it (`page-1a2b3c4d`), so that browsers may keep it for good. Put both on any website, or into a folder of one. When you write it again into the same folder, the last page goes. It touches nothing else there, and it doesn't write into a folder that has an `index.html` of somebody else's.

With `--address` it gets a card for when the address is sent in a chat, with three of the designs on it. Search engines are asked to stay away. The names, notes and words of your designs are in it, their file names aren't. PNGs become WebP when `cwebp` is installed and that makes them lighter.

Whoever opens it can look at everything, compare, pick and save, and send you their picks with "Copy my picks".

**What your server should say of them.** Everything in `page-…/` may be kept for good, because the folder gets another name when anything in it changes: `Cache-Control: public, max-age=31536000, immutable`. For `index.html`, browsers have to ask each time: `Cache-Control: no-cache`. Most hosts do the second by themselves. Compressing (gzip or brotli) leaves a third of what has to come before the first picture.

## The whole tool on a website of yours

```sh
git clone https://github.com/pxlshpr/Unposted && cd Unposted && npm install
node demo/publish.mjs /path/to/your/site https://example.com/unposted
cp node_modules/gsap/dist/gsap.min.js /path/to/your/site/unposted/gsap.js
```

This is what stands at [pxlshpr.app/unposted](https://pxlshpr.app/unposted): visitors see the bakery, and put in pictures and films of their own, which stay in their browser. It is a folder of plain files. The page about it is at `/unposted/about`.

Both pages tell the browser that they may only ask for their own files (a content security policy, in the page itself). So what a visitor puts in can't be sent anywhere, on any host, and a script that your host adds to every page doesn't run on these two.

`--hidden` asks search engines to stay away. What has eight letters and digits in its name (`tool-1a2b3c4d.js`) may be kept for good, the rest should be asked for each time. The last line is separate because [GSAP](https://gsap.com/licensing/) isn't ours to hand on; without it nothing moves, and everything works.
