# For AI agents working on this repository

To *use* Unposted for somebody's posts, read [llms.txt](llms.txt). This page is for changing Unposted itself. [CONTRIBUTING.md](CONTRIBUTING.md) is for everybody, and applies to you too.

- `web/` goes to the browser as it is: no build step, no framework, no TypeScript. GSAP is the only dependency, and nothing may need it: without it, or with reduced motion, every change is a plain one.
- Never copy GSAP into this repository. It is free to use, but not ours to hand on; it comes from npm.
- Nothing of Instagram's goes in here: no logo, no icon file, no screenshot, not in a test either. Measure, draw it anew, and write in [docs/SCREENS.md](docs/SCREENS.md) where the number comes from. The devices are our own drawings as well.
- `web/flick.js` is a copy of Flick. Never edit it here.
- Read [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) before you change how something moves. Everything goes by GSAP's one clock, and a spring takes over from where things are: no `setTimeout`, no CSS transition and no animation of its own for anything that moves on the stage. `git log -S` finds the reason for code that looks superfluous.
- The tool and Instagram's screens are on one page. A class of the one that the other has too would dress it wrongly: `test/names.test.mjs` finds it.
- What a visitor puts in on a website stays in the browser. No code in `web/` may send any of it anywhere.
- Check a change with `npm test` (ten seconds), and with `node test/page.mjs webkit …` for what it touches. A timing that fails on a busy machine is run again alone before anything is concluded from it.
- Look at it. `node bin/unposted.mjs examples/bakery --picture /tmp/look/ --view "on=duo"` makes pictures in a second. A picture at rest says nothing about a movement: stop GSAP's clock (`gsap.globalTimeline.pause()`), turn it by hand, and take several.
- When an option, a field, a device or a word of the address changes: the help in `lib/main.mjs`, [docs/REFERENCE.md](docs/REFERENCE.md), `llms.txt` and `CHANGELOG.md` say so. `test/papers.test.mjs` finds what was forgotten.
- Write comments and documentation in plain words, for somebody who hasn't seen this before.
