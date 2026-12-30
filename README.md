# ps-youtube-player

**Your own design on a YouTube video or a whole playlist**, with chapters people can press. No API key, nothing else to install, and no YouTube player on the page until somebody presses play.

**▶ [Use it live in your browser](https://app.p-stevenson.com/dev-tools/youtube-player/)** on app.p-stevenson.com. No sign-up, and nothing to install.

[Download](https://app.p-stevenson.com/dev-tools/youtube-player/#download) · [Examples](examples) · [All options](#all-options)

![The player with a dark panel, an orange play button, and four chapters listed under the video](screenshots/basic.jpg)

- **Eight finished looks**, and more than 50 settings to make it yours
- **Chapters and playlists**, with your own list or one that follows YouTube
- **Light until it's needed:** a picture and a button, then YouTube
- **Keyboard and screen reader support**
- **Plays by YouTube's rules:** once the video is there, nothing covers it
- One file, 52 KB (18 KB gzipped), with types for TypeScript

## Contents
[Quick start](#quick-start) · [The eight looks](#the-eight-looks) · [Examples](#examples) · [Playlists](#playlists) · [Functions](#functions) · [The player it gives back](#the-player-it-gives-back) · [All options](#all-options) · [Keyboard](#keyboard) · [React](#react) · [Security policy](#content-security-policy) · [Browsers](#browsers-and-testing) · [Questions](#questions)

## Quick start
An empty box, the script, and a few lines:

```html
<div id="tour"></div>
<script src="https://cdn.jsdelivr.net/gh/pstevenson-tools/ps-youtube-player@1.3.2/dist/ps-youtube-player.min.js" integrity="sha384-cM9cJz0K2pWtEbztDH0H1EhZH3xnS7115ycPvzW11tk0dz/6Qw83dcGFlFGkoecE" crossorigin="anonymous"></script>
<script>
PSYouTube.youTubePlayer('#tour', {
  video: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
  title: 'Big Buck Bunny',
  color: '#ff7a1a',
  chapters: '0:00 Good morning\n5:18 Halfway',
});
</script>
```

**Rather keep the file on your own site?** Take `ps-youtube-player.min.js` from [`dist`](dist) and point the script tag at it. The [YouTube Player Maker](https://app.p-stevenson.com/dev-tools/youtube-player/) writes the whole snippet while you try colors.

| File in `dist` | For |
|---|---|
| `ps-youtube-player.min.js` | A normal script tag. Adds one global, `PSYouTube` |
| `ps-youtube-player.js` | The same thing, readable. Works with `require`, too |
| `ps-youtube-player.mjs` | `import { youTubePlayer } from './ps-youtube-player.mjs'` |
| `ps-youtube-player.d.ts` | Types for TypeScript |

> **Open your page from a web address.** YouTube turns down a page opened as a file from your computer. While you're building, `npx serve` is enough.

## The eight looks
Set `look` to a name. Any setting next to it wins.

<table>
<tr><td width="50%" valign="top"><img src="screenshots/look-classic.jpg" alt="dark, with one bright color"><br><b>classic</b>: dark, with one bright color</td><td width="50%" valign="top"><img src="screenshots/look-cinema.jpg" alt="black and gold, like a movie poster"><br><b>cinema</b>: black and gold, like a movie poster</td></tr>
<tr><td width="50%" valign="top"><img src="screenshots/look-paper.jpg" alt="cream, with bookish letters"><br><b>paper</b>: cream, with bookish letters</td><td width="50%" valign="top"><img src="screenshots/look-glass.jpg" alt="light blue, soft corners, a floating bar"><br><b>glass</b>: light blue, soft corners, a floating bar</td></tr>
<tr><td width="50%" valign="top"><img src="screenshots/look-comic.jpg" alt="yellow, with thick black lines"><br><b>comic</b>: yellow, with thick black lines</td><td width="50%" valign="top"><img src="screenshots/look-classroom.jpg" alt="white, with the list on the side"><br><b>classroom</b>: white, with the list on the side</td></tr>
<tr><td width="50%" valign="top"><img src="screenshots/look-bare.jpg" alt="no panel at all, so your page shows through"><br><b>bare</b>: no panel at all, so your page shows through</td><td width="50%" valign="top"><img src="screenshots/look-neon.jpg" alt="purple, with a pink and blue glow"><br><b>neon</b>: purple, with a pink and blue glow</td></tr>
</table>

## Examples
Each one is a working page in [`examples`](examples). To try them, run `npx serve` in this folder and open `/examples/`.

### A playlist with the list on the side
```js
PSYouTube.youTubePlayer('#series', {
  look: 'classroom',
  playlistName: 'Films',
  tab: 'playlist',
  playlist: [
    { video: 'https://youtu.be/aqz-KE-bpKQ', title: 'Big Buck Bunny', length: '10:34', chapters: '0:00 Good morning\n5:18 Halfway' },
    { video: 'https://youtu.be/eRsGyueVLvQ', title: 'Sintel' },
    { video: 'https://youtu.be/R6MlUcmOul8', title: 'Tears of Steel' },
    { video: 'https://youtu.be/TLkA0RELQ1g', title: 'Elephants Dream' },
  ],
});
```
![The classroom look: the video on the left and a numbered list of four films on the right](screenshots/playlist.jpg)

On a phone, the list moves under the video by itself:

<img src="screenshots/phone.jpg" width="320" alt="The same player on a phone, with the list of films under the video">

### Embeds you already have
One line dresses up every YouTube embed on the page. If the script doesn't load, the plain embeds are still there.

```js
PSYouTube.skinYouTubeEmbeds({ color: '#1b6b4a' });
```
![Two YouTube embeds on one page, both with a green play button and a dark bar](screenshots/existing-embeds.jpg)

### A design of your own
Start from the look that's closest.

```js
PSYouTube.youTubePlayer('#film', {
  video: 'https://youtu.be/eRsGyueVLvQ',
  title: 'Sintel',
  look: 'paper',
  color: '#1f5f4a',
  panel: '#eef3ea',
  borderColor: '#b9c9b4',
  tint: '#1f3d2e',
  goText: 'Watch the film',
  goAt: 'bottom',
  cover: true,
  controls: 'play time gap rate sound full',
});
```
![A pale green player with a wide button that says Watch the film](screenshots/own-design.jpg)

### Run it from your own page
Handy for "jump to the good part" links in an article.

```js
const player = PSYouTube.youTubePlayer('#talk', { video: 'aqz-KE-bpKQ', title: 'Big Buck Bunny' });
const on = (id, run) => document.getElementById(id).addEventListener('click', run);

on('play', () => player.play());
on('pause', () => player.pause());
on('green', () => player.set({ color: '#1b6b4a' }));
on('jump', () => { player.seek(318); player.play(); });
```
![The player with Play, Pause and Make it green buttons under it, and a sentence with a link to 5:18](screenshots/remote.jpg)

## Playlists
**Your own list.** You pick the order and the titles, and each video can have its chapters:

```js
playlist: [
  { video: 'https://youtu.be/aqz-KE-bpKQ', title: 'Big Buck Bunny', length: '10:34', chapters: '0:00 Good morning\n5:18 Halfway' },
  { video: 'https://youtu.be/eRsGyueVLvQ', title: 'Sintel', start: 30 },
]
```

Each video can have `video`, `title`, `chapters`, `poster`, `length` (seconds or `10:34`) and `start` (seconds).

**The same thing as text**, if that's easier to keep in a form or a CMS field:

```text
https://youtu.be/aqz-KE-bpKQ | Big Buck Bunny | 10:34
0:00 Good morning
5:18 Halfway
https://youtu.be/eRsGyueVLvQ | Sintel
```

**A playlist on YouTube.** Give it the link, and it's read again on every visit. Add a video there and it shows up on your site:

```js
PSYouTube.youTubePlayer('#channel', {
  playlist: 'https://www.youtube.com/playlist?list=PL6B3937A5D230E335',
  tab: 'playlist',
  rows: 'cards',
});
```
![A playlist read from YouTube, with a small picture and a title for each video](screenshots/youtube-playlist.jpg)

It has to be public or unlisted, and YouTube hands out the first 200 videos. To read it, YouTube's script loads when the player is nearly on screen, **before anybody presses play**. With your own list, it still waits.

## Functions
Everything is on `PSYouTube`, or comes in with `import`.

| Function | What it does |
|---|---|
| `youTubePlayer(at, options)` | Puts a player in `at`: a selector, an element, or a YouTube `<iframe>` you already have. Gives back [the player](#the-player-it-gives-back) |
| `skinYouTubeEmbeds(options, inside)` | Does that to every YouTube embed on the page, or only the ones inside an element. Gives back a list of players |
| `youTubeId(link)` | The 11 letters out of any kind of YouTube link, or an empty string |
| `youTubeListId(link)` | The playlist's id out of a link, or an empty string |
| `youTubePlaylist(link)` | A promise of what's in a public or unlisted playlist: `[{ video, title }]` |
| `playerLooks` | The settings behind the eight looks |

## The player it gives back

```js
const player = PSYouTube.youTubePlayer('#tour', { video: 'aqz-KE-bpKQ' });
player.seek(72);
player.play();
```

| | What it does |
|---|---|
| `play()` `pause()` | Starts and stops it |
| `seek(seconds)` | Goes to a moment |
| `pick(index)` | Plays one from the playlist. The first is 0 |
| `set(options)` | Changes settings while it's running, such as `set({ color: '#1b6b4a' })` |
| `stop()` | Takes the player off the page. An `<iframe>` you handed it comes back |
| `id` `index` | The video that's up, and its place in the playlist |
| `player` | [YouTube's own player object](https://developers.google.com/youtube/iframe_api_reference), or `null` until it has loaded |

Starting one player pauses the others on the page.

## All options
**Nothing is required except a video or a playlist.** An empty default means it's worked out from the other settings.

### The video
| Option | Takes | Default | What it does |
|---|---|---|---|
| `video` | `string` |  | Any YouTube link, or the 11 letters of the video. Not needed when you hand the player an `<iframe>`. |
| `title` | `string` |  | What the video is called. People who listen to the page hear it, so always fill it in. |
| `chapters` | `Chapters` |  | Lines like `1:12 The big idea`, or a list of `{ at, name, still }` with `at` in seconds. A line can end in a picture of yours: `1:12 The big idea \| idea.jpg`. |
| `playlist` | `Playlist` |  | More than one video: a list, lines of text, or the link of a playlist on YouTube. See [Playlists](#playlists). |
| `poster` | `string` |  | Your own still picture. Without one, YouTube's is used. |
| `start` | `number` |  | Seconds in, where it starts. |
| `length` | `number` |  | How long it is in seconds, to show before the video loads. |
| `tab` | `'chapters'` \| `'playlist'` | `'chapters'` | With chapters and a playlist, which tab is open first. |
| `next` | `boolean` | `true` | `false` stops the next video from starting when one ends. |
| `list` | `boolean` | `true` | `false` leaves the list of chapters out. The marks on the progress line stay. |
| `speed` | `boolean` | `true` | `false` leaves the speed button out. |
| `captions` | `boolean` | `false` | `true` asks YouTube to turn captions on, if the video has them. |
| `language` | `string` |  | The language for captions and for YouTube's own words, such as `es`. |
| `muted` | `boolean` | `false` | Starts without sound. |
| `countViews` | `boolean` | `false` | Shows YouTube's own play button first, because only that one counts as a view. See [Views](#will-it-count-as-a-view-on-youtube). |
| `after` | `'poster'` \| `'youtube'` | `'poster'` | What shows at the end: your still picture, or YouTube's own ending with its suggestions. |

### Look and colors
| Option | Takes | Default | What it does |
|---|---|---|---|
| `look` | `'classic'` \| `'cinema'` \| `'paper'` \| `'glass'` \| `'comic'` \| `'classroom'` \| `'bare'` \| `'neon'` | `'classic'` | A finished design to start from. Any setting next to it wins. |
| `color` | `string` | `'#ff7a1a'` | The accent: the play button and the part already played. |
| `color2` | `string` |  | A second accent. It makes a blend with `color`. |
| `panel` | `string` | `'#0e0d10'` | The background. `transparent` for none. |
| `panel2` | `string` |  | A second background color, for a blend. |
| `ink` | `string` |  | Words and icons. Left empty, it turns black or white to suit the panel. |
| `on` | `string` |  | What's drawn on top of the accent. Left empty, it turns black or white. |
| `line` | `string` |  | The thin lines between the parts. |
| `track` | `string` |  | The part of the progress line that hasn't played. |
| `barColor` | `string` |  | Behind the buttons. |

### Words and frame
| Option | Takes | Default | What it does |
|---|---|---|---|
| `font` | `string` | `'system'` | `system`, `serif`, `slab`, `heavy`, `mono`, `rounded`, `narrow`, `page` (the font around it), or any CSS font. |
| `size` | `number` | `15` | Size of the words in px, up to 30. |
| `caps` | `boolean` | `false` | Capital letters. |
| `round` | `number` | `14` | Corners in px. |
| `border` | `number` | `0` | Border in px. |
| `borderColor` | `string` |  | Its color. |
| `shadow` | `'none'` \| `'soft'` \| `'deep'` \| `'hard'` \| `'glow'` | `'none'` | The shadow around it. |
| `inset` | `number` | `0` | Space around the picture in px, up to 80. |
| `pictureRound` | `number` | `0` | The picture's own corners in px. |
| `shape` | `string` | `'16/9'` | Shape of the picture, such as `16/9`, `4/3` or `9/16`. |
| `maxWidth` | `number` | `0` | Widest it gets in px. `0` fills the space. |
| `className` | `string` |  | A class of your own on the player, for your own CSS. |

### Before it plays
| Option | Takes | Default | What it does |
|---|---|---|---|
| `go` | `'circle'` \| `'soft'` \| `'square'` \| `'ring'` \| `'bare'` | `'circle'` | Shape of the big play button. |
| `goSize` | `number` | `84` | Its size in px, 44 to 200. |
| `goAt` | `'center'` \| `'bottom'` \| `'corner'` | `'center'` | Where it sits on the picture. |
| `goText` | `string` |  | Words in it, such as `Watch the film`. |
| `goColor` | `string` |  | Its color, if it shouldn't be the accent. |
| `goImage` | `string` |  | A picture of your own for a button. |
| `pulse` | `boolean` | `false` | A slow ring around the button. It stays still for people who asked for less motion. |
| `tint` | `string` | `'#000000'` | A color over the still picture. |
| `tintBy` | `number` | `0` | How strong the tint is, 0 to 100. |
| `still` | `'plain'` \| `'gray'` \| `'warm'` \| `'soft'` | `'plain'` | How the still picture is treated. |
| `cover` | `boolean` | `false` | Shows the title on the still picture. |

### The buttons
| Option | Takes | Default | What it does |
|---|---|---|---|
| `bar` | `'under'` \| `'over'` \| `'above'` | `'under'` | Where the buttons are. `over` isn't allowed on YouTube, so here it means `under`. |
| `barStyle` | `'flat'` \| `'float'` | `'flat'` | Flat, or a floating strip. |
| `controls` | `string` \| `string[]` | `'play seek time rate words sound volume full'` | Which buttons, in your order: `play` `back` `on` `prev` `next` `title` `time` `seek` `rate` `sound` `volume` `full`, and `gap` for a space. What you leave out isn't there. |
| `buttons` | `'plain'` \| `'round'` \| `'square'` \| `'outline'` | `'plain'` | Shape of the buttons. |
| `buttonSize` | `number` | `44` | Their size in px, 36 to 64. Keep it at 44 or more for thumbs. |
| `playButton` | `'plain'` \| `'filled'` | `'plain'` | `filled` gives the play button the accent color. |
| `icons` | `'solid'` \| `'line'` \| `'bold'` \| `'sharp'` \| `{ [name: string]: string }` | `'solid'` | A set, or drawings of your own on a 24 by 24 grid: `{ play: 'M8 5v14l11-7z' }`. |
| `progress` | `'inline'` \| `'edge'` \| `'row'` | `'inline'` | The line that fills up: between the buttons, along the edge, or in a row of its own. |
| `thick` | `number` | `5` | How thick that line is in px, up to 40. |
| `ends` | `'round'` \| `'flat'` | `'round'` | Its ends. |
| `knob` | `boolean` | `false` | A round handle on it. |
| `time` | `'both'` \| `'now'` \| `'left'` | `'both'` | Time played and the length, only the time played, or the time left. |

### Chapters and playlist
| Option | Takes | Default | What it does |
|---|---|---|---|
| `lists` | `'under'` \| `'side'` \| `'left'` | `'under'` | Where chapters and the playlist go. Beside the video needs room, so on a phone they go under it. |
| `rows` | `'lines'` \| `'cards'` \| `'strip'` \| `'grid'` \| `'pills'` | `'lines'` | How the lists are laid out. |
| `tabs` | `'line'` \| `'pill'` \| `'block'` | `'line'` | Style of the two tabs. |
| `numbers` | `boolean` | `false` | Numbers the rows. |
| `stills` | `boolean` | `true` | Small pictures in the playlist. |
| `chapterStills` | `boolean` | `false` | Small pictures on the chapters that have one. On YouTube they have to be your own. |
| `listHeight` | `number` | `280` | Tallest the list gets in px. `0` shows all of it. |
| `chaptersName` | `string` | `'Chapters'` | What the chapters tab is called. |
| `playlistName` | `string` | `'Playlist'` | What the playlist tab is called. |

## Keyboard
These work while the focus is in the player.

| Key | What it does |
|---|---|
| Space or K | Play and pause |
| J, L | Ten seconds back, ten seconds ahead |
| M | Sound off and on |
| F | Full screen |
| Arrow keys on the progress line | Five seconds back or ahead |
| Page Up, Page Down on the progress line | Thirty seconds ahead or back |
| Home, End on the progress line | The start, the end |

## React
Make it when the component shows up, and `stop()` it when it leaves. This assumes you put `dist` where your build can find it.

```jsx
import { useEffect, useRef } from 'react';
import { youTubePlayer } from './ps-youtube-player.mjs';

export function Video({ video, title, chapters }) {
  const box = useRef(null);
  useEffect(() => {
    const player = youTubePlayer(box.current, { video, title, chapters });
    return () => player.stop();
  }, [video, title, chapters]);
  return <div ref={box} />;
}
```

## Content Security Policy
If your site has one, it needs:

```text
script-src https://www.youtube.com
frame-src  https://www.youtube-nocookie.com
img-src    https://i.ytimg.com
```

A playlist that follows YouTube also needs `connect-src https://www.youtube.com`. If you load the player from jsDelivr, add `https://cdn.jsdelivr.net` to `script-src`. The [security policy maker](https://app.p-stevenson.com/dev-tools/security-policy-maker/) can write the whole line for you.

## Browsers and testing
Made for current versions of Chrome, Edge, Firefox and Safari. The styles use container queries and `color-mix()`, so a browser from before 2023 won't show it right.

- **Tested in:** Chrome on Windows, at desktop and phone sizes.
- **Not tested on:** a real iPhone. If something's off there, [open an issue](https://github.com/pstevenson-tools/ps-youtube-player/issues).
- Where a browser doesn't let a page fill the screen, the full-screen button isn't shown.
- Some phones want a second tap before a video starts. YouTube's own button shows then, and that one works.

## Questions

### Will it count as a view on YouTube?
Not by itself. YouTube [only counts a view](https://developers.google.com/youtube/iframe_api_reference#Playback_controls) when it starts with **YouTube's own play button**. If you're growing a channel, set `countViews: true`. YouTube's button starts the video, and your bar takes over from there. The price: YouTube's player loads as soon as the video is nearly on screen.

### Why don't the buttons sit on top of the video?
YouTube's [rules for players](https://developers.google.com/youtube/terms/required-minimum-functionality) don't let you put anything in front of it. They also want the player to be at least 200 by 200 pixels.

### Can I hide the YouTube logo?
No. YouTube's rules protect it. If you want no logo, host the video file yourself.

### Why does it say "The owner only lets this one play on YouTube"?
Whoever put it up turned embedding off. If it's your video, turn it on in YouTube Studio.

### What about privacy?
Before play, the page only gets the still picture from YouTube. The player itself comes from YouTube's [privacy-enhanced address](https://support.google.com/youtube/answer/171780). Once a video plays, YouTube knows.

## Help and changes
Found a mistake? [Open an issue](https://github.com/pstevenson-tools/ps-youtube-player/issues), with a link to a page that shows it if you can. I answer when I'm able to.

These files are built from the source of my website, so I carry fixes over by hand instead of merging them here.

## More like this
- [YouTube Player Maker](https://app.p-stevenson.com/dev-tools/youtube-player/): set up this player on a page and copy the code
- [Audio Player Maker](https://app.p-stevenson.com/dev-tools/audio-player/): the same idea for songs, sermons and podcasts
- [All the free developer tools](https://app.p-stevenson.com/dev-tools/) and [free courses](https://app.p-stevenson.com/courses/)

## License
[MIT](LICENSE). **Free for any project, paid client work included.** Keep the comment at the top of the file. That's my credit, and you don't have to show it on your page.

The films in the pictures are [Big Buck Bunny](https://peach.blender.org/about/), [Sintel](https://durian.blender.org/about/), [Tears of Steel](https://mango.blender.org/about/) and [Elephants Dream](https://orange.blender.org/) by the Blender Foundation, shared under Creative Commons Attribution. YouTube is a trademark of Google. This project isn't made or endorsed by either of them.

Made by [Peter Stevenson](https://app.p-stevenson.com/).
