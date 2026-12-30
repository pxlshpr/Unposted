# Contributing

Fixes and improvements are welcome: a button that Instagram has moved, a word in the documentation, a phone where something looks off, a whole new thing. If it is large, open an issue first and say what you have in mind, so that nobody's work is wasted.

## Run it

There is nothing to build. You need Node 20 or later.

```sh
git clone https://github.com/pxlshpr/Unposted && cd Unposted
npm install
npm start                    # the made-up bakery in examples/, at http://127.0.0.1:8540
npm test                     # the command, the folder, the server, the papers: ten seconds
npx playwright-core install webkit chromium firefox
npm run test:page            # the page itself, in the three engines: a few minutes
```

`node test/page.mjs webkit cold a_visitor` runs one engine, and only the checks whose names begin like this. With `SLOW=6` in front, Chrome is as slow as on a computer of long ago. What you change in `web/` is there when you reload.

## Find your way

- `lib/` is the command: `main.mjs` reads what was asked for, `read.mjs` the folder, `serve.mjs` is the little server, `picture.mjs` makes pictures, `write.mjs` the plain files.
- `web/` is the page, as the browser gets it. `app.js` is what you touch, `view.js` one device with one screen, `instagram.js` and `.css` the screens, `devices.js` and `.css` the devices.
- `demo/` is the page that explains it, and what puts both into a website. `film/` makes the film on it, `demo/strip.mjs` the little moving strip for a link to it.
- [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) says how the parts work together, and why some things look odd.

## When Instagram moves something

This is what helps most, and what nobody can keep up with alone.

1. Find a picture of the new screen whose size you know: your own screenshot, or one from an App Store.
2. Measure it in points: its pixels, divided by what the device has to a point (3 on most iPhones).
3. Change the number in `web/instagram.css` or `web/instagram.js`.
4. Write in [docs/SCREENS.md](docs/SCREENS.md) what you measured, on what, and when.

Please don't put a screenshot of Instagram, its logo or an icon file of theirs into the repository or a pull request. Describe it, or link to where it is public.

## Send it

- One thing per pull request, with a sentence about what was wrong and how you noticed.
- For a fault: a test that fails without your change, if it can be tested at all.
- No framework and no build step for the tool, please, and no new dependencies: it should start in a second.
- When something moves: a tap in the middle of it takes over from where things are, it is over in about half a second, and with reduced motion it is a plain change.
- `web/flick.js` is a copy of [Flick](https://github.com/pxlshpr/Flick). Send changes to it there.

GitHub runs the tests for every pull request, in Chrome and in Firefox.

## What would be good to have

- **More screens**: a comment sheet over the post, search, a post shared in a message, a story's highlights
- **Other networks**, if somebody measures them as carefully: Threads, TikTok, WhatsApp's status
- What gets covered in a film, and on every picture of a post to swipe through: today it looks at still pictures, and at the first one of several
- Newer phones, as they come, and the Android ones that people have most
- What isn't seen yet but worked out, in [docs/SCREENS.md](docs/SCREENS.md): real pictures of it
- Words in other languages, and Instagram as it looks from right to left
- The caption as Instagram cuts it, in more alphabets than Latin

## Be kind

People of every background and every level of experience are welcome here. Assume the best, explain rather than judge.

By contributing you agree that your work is published under the [MIT license](LICENSE).
