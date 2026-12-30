# Unposted

<img src="demo/strip.svg" width="440" height="104" alt="The same post on five devices, from a phone to a desktop. A little ship goes along under them and shoots the next one into each.">

[![tests](https://github.com/pxlshpr/Unposted/actions/workflows/test.yml/badge.svg)](https://github.com/pxlshpr/Unposted/actions/workflows/test.yml) [![MIT license](https://img.shields.io/badge/license-MIT-2f7fae)](LICENSE)

See a post before you post it: your picture or film in Instagram's own screens, on any device, one design against another.

```sh
npx github:pxlshpr/Unposted ./posts
```

A page opens with every post in that folder. Save a new version of one, and it is on the screen a moment later. It needs [Node](https://nodejs.org) 20 or later. Nothing is uploaded, and there is nothing to sign up for.

![A made-up bakery's posts: in the feed on an iPhone, as a story on Android, opened on a small iPhone with marks on what gets covered, in the grid of the profile, and on a closed iPhone Duo](docs/look.jpg)

**[Try it in your browser](https://pxlshpr.app/unposted)** with pictures of your own, which stay on your device, or see [what it does](https://pxlshpr.app/unposted/about), with a film of half a minute.

<a href="https://pxlshpr.app/unposted/about#film"><img src="docs/moves.webp" width="270" height="480" alt="A bakery's poster turns into the same post on an iPhone, an Android phone, a foldable that opens, and a desktop, one after the other"></a>

## Why

A post looks right in the program it was made in. Then somebody opens it on a small phone, and the account's name lies across the address. The heart is white, on the one white corner. The grid cuts off the first letter. You are the last to find out, because it looked fine on yours.

- **On any device.** Three sizes of iPhone, an Android phone, the iPhone Duo closed, open and upright, an iPad, a browser on a computer. Each at its own size, with its camera and its bars.
- **In every place.** The feed, a post opened from a link, a story, a reel, the grid on the profile. Each cuts it, or covers it, in a way of its own.
- **This one, or that one?** Two designs beside each other, or one after the other in the same place.
- **Posts to swipe through.** One picture a swipe, as on Instagram, on your phone from edge to edge. See the whole strip as one long picture, or go from one strip to the other at the same slide, with nothing else moving.
- **Not only posts.** A poster, a shirt or a flyer can stand beside the posts, as it is, on [a tab of its own](docs/REFERENCE.md#not-for-instagram).
- **Closer.** Double-tap a spot, and it comes close enough to read; then one finger moves it about. Two designs come closer together, so you always compare the same corner.
- **What gets covered.** It looks at the picture itself and says which of Instagram's buttons and words land on something, and which of them can't be seen. Of a post to swipe through it looks at every picture, and at the cuts between them.
- **Room at the edge.** The picture's own edge grows outward and its words move in. Save it like that.
- **Off the page and into your phone.** All pictures of a post at once, as they are and in their order, and the caption to go with them.
- **A link for every view.** The page's address holds the design, the device and the screen. Or save the view as a picture, the device with the post in it.

Films play the way they do there, under everything that Instagram puts on top.

## The folder

A file's shape says what it is: 4:5, 3:4 or square is a post, 9:16 is a story, a tall film is a reel. Its name says what it goes with.

```
posts/
  tide-post.png       a post,
  tide-story.png      and the story that goes with it
  loaves/1.png        a folder is one design: three pictures make a post to swipe through
  loaves/2.png
  loaves/3.png
  night-post.png      one long picture, 10800 x 1440: it is cut into a post of ten
  waves.mp4           a reel
  avatar.png          the account's picture
  caption.txt         the words under it
```

Of `tide-post-v2.png` and `tide-post-v3.png` only the newest is shown. Names, notes, the account and its numbers, and which two to put side by side can go into an [`unposted.json`](docs/REFERENCE.md#unpostedjson). Nothing has to.

## With an AI

When Claude, or another assistant, makes your posts, it can look at them itself and put each one in front of you. Tell it:

> Show me every post you make in Unposted. Read https://pxlshpr.app/unposted/llms.txt first, then give me a link to each one.

These two are for it, and for scripts. What gets covered, in words:

```console
$ npx github:pxlshpr/Unposted ./posts --check
Tide   #a=tide
  Opened from a link   (--view "a=tide&s=post&on=iphone&marks=1")
    Lies on something in the picture: the heart
  Opened from a link, on a small iPhone   (--view "a=tide&s=post&on=iphone-small&marks=1")
    Lies on something in the picture: the comment button, the name
```

And a picture of any view, or of every design in every place it is made for:

```sh
npx github:pxlshpr/Unposted ./posts --picture tide.png --view "a=tide&s=story&on=duo"
npx github:pxlshpr/Unposted ./posts --picture shots/
```

They work with the browser you have: Safari's engine on a Mac, or Chrome, Edge, Brave, Chromium or Firefox.

## Show it to somebody else

With `--share` it also prints an address for your phone, and for everybody else on your Wi-Fi.

`--out` writes the page with your posts in it as plain files. Put the folder on any website, and send the link to whoever has to choose:

```sh
npx github:pxlshpr/Unposted ./posts --out site/ --address https://example.com/choose
```

They pick with the star, and send you their picks back.

## What it isn't

- **Instagram's.** These screens are drawn in code, by measuring. No logo, icon or picture of theirs is in here, and Instagram has nothing to do with this. [How each part was measured](docs/SCREENS.md), and how sure it is.
- **A way to post.** It shows you things, and that is all it does.
- **Exact to the last dot.** Instagram changes its screens when it likes. These are from December 2026.

## Documentation

- [Reference](docs/REFERENCE.md): the command, the folder, `unposted.json`, the address, the keys
- [How it works](docs/HOW-IT-WORKS.md): how one device turns into another, and how it knows what gets covered
- [The screens](docs/SCREENS.md): where every measure comes from
- [llms.txt](llms.txt): all of it on one page, for AIs

## Contributing

Fixes and improvements are welcome, large and small. When Instagram moves something, a new measure helps most. [CONTRIBUTING.md](CONTRIBUTING.md) says how to run and test it, and has a list of things that would be good to have. If something is wrong, [open an issue](https://github.com/pxlshpr/Unposted/issues).

## License

[MIT](LICENSE). Made by [Ahmed Ragheb Khalaf](https://pxlshpr.app).

Things that aren't ours: [GSAP](https://gsap.com) moves what moves. It is free to use, also in what you sell, under [a license of its own](https://gsap.com/licensing/), and comes from npm; without it everything works and nothing moves. The letters are [Handjet and Space Grotesk](web/fonts/OFL.txt), under the Open Font License. Films are played by [Flick](https://github.com/pxlshpr/Flick), which is ours. Instagram is a trademark of Meta, iPhone and iPad of Apple, Android of Google.
