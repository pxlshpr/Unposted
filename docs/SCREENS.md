# How Instagram's screens are drawn, and how sure each part is

Everything is drawn with HTML and CSS in points, at the size the device itself has, and then scaled down to fit the page. Nothing is a picture of
Instagram: no logo, no icon file, no screenshot. The icons in `web/icons.js` are our own drawings, the devices in `web/devices.css` are plain shapes.

When Instagram moves something, find a new picture of it, measure, change the number and write here where it came from.

## Where the numbers come from

| | Source | Read on |
|---|---|---|
| A | Instagram's own pictures in the App Store, version 460 (22 December 2026), measured at 390 x 844 | 30 Dec 2026 |
| B | A photo post opened from a link on an iPhone, 428 x 926, iOS, December 2026 | 30 Dec 2026 |
| C | Instagram's announcement of its iPhone Duo layout, November 2026 | 30 Dec 2026 |
| D | Press pictures of the iPad app (May 2026) and of the Android feed (February 2026) | 30 Dec 2026 |

Meta's own advice for story and reel ads: keep the top 14 % (250 of 1920) and the bottom 20 % (340 of 1920) free of words.

## The feed on a phone (A)

- Header 58 high: "+" at 28 from the left, the name in the middle, the heart on the right.
- Story circles 78.5 across, 92 with the ring, 104 apart, the first one's middle at 55; the name 58 below the middle.
- A post's head 54 high: the face 32 (40 with its ring) at 25 from the left, the name from 52.
- Under the picture: the icons' middle at 26.5 (24 across, the count 4 after it, 17 to the next), the caption at 62, the time at 87, the next post at 107.
- The bar at the foot is glass: 27.7 in from either side, 60 high, 23 from the bottom; the capsule of the chosen tab 68 x 55.5.

- What the feed cuts: a picture is shown from 1.91:1 to 3:4, the shapes Instagram takes (read on several guides, 30 Dec 2026); what is taller loses its
  top and its foot. A film is cut at 4:5. **That one is not seen**: nobody writes how much of a 9:16 reel the feed leaves.

## A photo post opened from a link, a message or the grid (B)

- It fills the screen on black, the picture in the middle; a bar for a comment stands at the foot, 83 high, with a field 48 high and 16 in.
- The white buttons stand **over the picture** on its right: their middles 30.7 from the edge, and 312, 242, 193, 121, 73 and 29 above that bar (heart,
  comment, repost, send, save, more). On a 4:5 picture that is the last tenth of its width, from about 55 % down. White there makes them vanish.
- The face 36 across at 16, the name at 60.

## A story (A)

- The picture is exactly 9:16 at the screen's full width and starts 6 under the status bar. Its corners are round.
- Over it, from the top: the bars 8 down and 7 in, then a face of 32, the name, the time, more and close.
- The field for a message is 44 high, **under** the picture, 16 below it. On a screen shorter than the picture it stands over it.
- The link sticker is put wherever you like by whoever posts: `sticker` in `unposted.json` says where it is drawn.

## A reel (A)

- The buttons' middles 26.6 from the right, 68 apart, with their counts; the name, the words and the sound over the foot of the film.

## iPhone Duo (C)

- Closed (466 x 678): a strip 84 wide on the right has the clock and the pills (48 wide), the picture is 382 wide, the actions stand in a row at the foot.
- Open (951 x 669): the feed is one column of 438 in the middle; an opened reel fills the right half and its words and actions the left.
- **Not seen, worked out from the rest**: a story closed and open, a photo post opened on the closed Duo and on the open one held upright.

## Android (D)

- As the phone's feed, with the bar at the foot full width and the three buttons or the line of the system under it.

## iPad (D)

- A rail on the left, one column of about 485 in the middle, a reel's buttons beside the picture, a story's field under it with its neighbours left and right.
- **Not seen**: a photo post opened on an iPad.

## A browser on a computer

- The rail 72 wide, the feed a column of 470 in a field of 630, the list on the right 320. **From memory**, not measured.

## The profile's grid

- Three across, each 3:4. A 4:5 post loses about 3 % of its width on either side (34 of 1080), a square one an eighth.
