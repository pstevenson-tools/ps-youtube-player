/*! ps-youtube-player 1.3.2 | (c) 2026 Peter Stevenson | MIT License | https://app.p-stevenson.com/dev-tools/youtube-player/ */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make();
  else root.PSYouTube = make();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const SVG = 'http://www.w3.org/2000/svg';
// [the path, filled or drawn as a line]
const ICONS = {
  play: ['M8 5.6v12.800a1 1 0 0 0 1.520.850l10.400-6.400a1 1 0 0 0 0-1.700L9.520 4.750A1 1 0 0 0 8 5.600z', 1],
  pause: ['M7 5h3.400v14H7zM13.600 5H17v14h-3.400z', 1],
  loud: ['M11.500 5 7 9H4v6h3l4.500 4zM15.500 9a4.200 4.200 0 0 1 0 6M18.200 6.500a8 8 0 0 1 0 11', 0],
  quiet: ['M11.500 5 7 9H4v6h3l4.500 4zM16 9.500l5 5M21 9.500l-5 5', 0],
  full: ['M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5', 0],
  small: ['M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5', 0],
  words: ['M3.500 5.500h17v13h-17zM10.500 10.500a2 2 0 1 0 0 3M17 10.500a2 2 0 1 0 0 3', 0],
  prev: ['M17.500 6v12L8.500 12zM6.500 6v12', 0],
  next: ['M6.500 6v12l9-6zM17.500 6v12', 0],
  back: ['M4 12a8 8 0 1 0 2.600-5.900M4 4v4.500h4.500', 0],
  on: ['M20 12a8 8 0 1 1-2.600-5.900M20 4v4.500h-4.500', 0],
};

const el = (tag, name, ...kids) => {
  const e = document.createElement(tag);
  if (name) e.className = name;
  e.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return e;
};
/** art: other drawings to use, by the same names */
function icon(name, art) {
  const [path, solid] = art?.[name] || ICONS[name];
  const s = document.createElementNS(SVG, 'svg'), p = document.createElementNS(SVG, 'path');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', path);
  if (!solid) for (const [k, v] of [['fill', 'none'], ['stroke', 'currentColor'], ['stroke-width', '2'], ['stroke-linecap', 'round'], ['stroke-linejoin', 'round']]) p.setAttribute(k, v);
  s.append(p);
  return s;
}
function button(name, label, press) {
  const b = el('button', 'psp-btn', icon(name));
  b.type = 'button';
  b.addEventListener('click', press);
  b.is = (n, l) => { if (b.now !== n) { b.now = n; b.firstChild.replaceWith(icon(n, b.art)); } if (b.said !== l) { b.said = l; b.setAttribute('aria-label', l); b.title = l; } };
  b.redo = () => b.firstChild.replaceWith(icon(b.now, b.art));
  b.is(name, label);
  return b;
}

/** 75 is 1:15, 3675 is 1:01:15 */
function clock(s) {
  if (!Number.isFinite(s) || s < 0) return '0:00';
  const t = Math.floor(s), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), ss = String(t % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
/**
 * Chapters can be a list, or lines of text the way people write them under a video: "1:12 The big idea"
 * A line can end in a picture of its own: "1:12 The big idea | idea.jpg". In a list that's { at, name, still }.
 */
function readChapters(from) {
  const list = typeof from === 'string'
    ? from.split(/\r?\n/).map((l) => /^\s*((?:\d+:)?\d{1,3}:\d{2})\s*[-\u2013\u2014|:]?\s*(.+?)\s*$/.exec(l)).filter(Boolean).map((m) => { const p = /^(.*?)\s*\|\s*(\S+\.(?:jpe?g|png|webp|avif|gif)(?:\?\S*)?)$/i.exec(m[2]); return { at: m[1].split(':').reduce((n, x) => n * 60 + +x, 0), name: p ? p[1] : m[2], ...(p ? { still: p[2] } : {}) }; })
    : (from || []).filter((c) => c && Number.isFinite(c.at)).map((c) => ({ at: Math.max(0, c.at), name: String(c.name || ''), ...(c.still ? { still: String(c.still) } : {}) }));
  return list.sort((a, b) => a.at - b.at);
}
/**
 * A playlist can be a list, or lines of text: a link starts a video, and the times under it are its chapters.
 *   https://youtu.be/aqz-KE-bpKQ | Big Buck Bunny | 10:34
 *   0:00 Good morning
 * After the title, a line can also name a still picture: talk.mp4 | Our first talk | talk.jpg
 * In a list, each one is { video or src, title, chapters, length, poster, start }.
 */
function readPlaylist(from) {
  if (typeof from !== 'string') return (from || []).filter(Boolean).map((x) => ({ ...x, link: String(x.video || x.src || x.link || ''), title: String(x.title || ''), chapters: readChapters(x.chapters), length: typeof x.length === 'string' ? x.length.split(':').reduce((n, t) => n * 60 + +t, 0) : +x.length || 0, raw: x }));
  const all = [];
  for (const line of from.split(/\r?\n/)) {
    const l = line.trim(), last = all[all.length - 1];
    if (!l) continue;
    if (/^(?:\d+:)?\d{1,3}:\d{2}(?!\S)/.test(l)) { if (last) last.chapters.push(l); continue; }
    const m = /^(\S*[./]\S*)\s*[-\u2013\u2014|]?\s*(.*)$/.exec(l);
    if (!m) continue;
    const x = { link: m[1], title: '', chapters: [], length: 0 }, bits = m[2].split('|').map((b) => b.trim());
    // After the title, in any order: how long it is, and a still picture
    for (let i = bits.length - 1; i > 0; i--) {
      if (/^(?:\d+:)?\d{1,3}:\d{2}$/.test(bits[i])) x.length = bits.pop().split(':').reduce((n, t) => n * 60 + +t, 0);
      else if (/^\S+\.(jpe?g|png|webp|avif|gif)(\?\S*)?$/i.test(bits[i])) x.poster = bits.pop();
      else break;
    }
    x.title = bits.join(' | ');
    all.push(x);
  }
  return all.map((x) => ({ ...x, chapters: readChapters(x.chapters.join('\n')) }));
}
/** Only addresses that lead somewhere, never script */
const safeUrl = (u) => { try { return /^(https?|mailto|tel|blob|data):$/.test(new URL(u, location.href).protocol) ? u : undefined; } catch { return undefined; } };

/** Black or white, whichever is easier to read on this color */
function inkOn(color) {
  const m = /^#([\da-f]{3}|[\da-f]{6})$/i.exec(String(color).trim());
  if (!m) return '#fff';
  const h = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.040 ? c / 12.920 : ((c + 0.055) / 1.055) ** 2.400; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.180 ? '#1b1a1e' : '#fff';
}

const CSS = `
.psp{--psp-color:#ff7a1a;--psp-panel:#0e0d10;--psp-ink:#fff;--psp-on:#1b1a1e;box-sizing:border-box;container-type:inline-size;position:relative;overflow:hidden;border-radius:14px;background:var(--psp-panel);color:var(--psp-ink);font:400 15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left}
.psp *,.psp *::before,.psp *::after{box-sizing:border-box}
.psp button{font:inherit;color:inherit;background:none;border:0;margin:0;padding:0;cursor:pointer;min-width:0;text-transform:none;letter-spacing:normal;box-shadow:none}
.psp :focus-visible{outline:2px solid var(--psp-ink);outline-offset:2px;border-radius:6px}
.psp [hidden],[data-psp-off]{display:none!important}
.psp-stage{position:relative;aspect-ratio:var(--psp-shape,16/9);background:#000;overflow:hidden}
.psp-stage>video,.psp-stage>iframe,.psp-stage>.psp-yt,.psp-stage>.psp-yt>iframe,.psp-stage .psp-poster{position:absolute;inset:0;width:100%!important;height:100%!important;max-width:none;margin:0;border:0;display:block}
.psp-stage>video{object-fit:contain;cursor:pointer}
.psp-stage .psp-poster{object-fit:cover}
.psp .psp-start{position:absolute;inset:0;width:100%;display:grid;place-items:center}
.psp .psp-start:focus-visible{outline-offset:-4px}
.psp-go{position:relative;display:grid;place-items:center;width:clamp(60px,12cqw,84px);aspect-ratio:1;border-radius:50%;background:var(--psp-color);color:var(--psp-on);box-shadow:0 12px 36px rgb(0 0 0/.5);transition:transform .2s,filter .2s}
.psp-go svg{width:52%;height:52%;fill:currentColor}
.psp-start:hover .psp-go,.psp-start:focus-visible .psp-go{transform:scale(1.06);filter:brightness(1.08)}
.psp-bar{display:flex;align-items:center;gap:4px;padding:4px 8px}
.psp .psp-btn{flex:none;position:relative;display:grid;place-items:center;width:44px;height:44px;border-radius:10px}
.psp .psp-btn:hover{background:color-mix(in srgb,var(--psp-ink) 14%,transparent)}
.psp-btn svg{width:24px;height:24px;fill:currentColor}
.psp-btn[aria-pressed=true]{color:var(--psp-color)}
.psp-btn small{position:absolute;font-size:8px;font-weight:800;line-height:1}
.psp .psp-rate{width:auto;min-width:44px;padding:0 6px;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}
.psp[data-waiting] .psp-play{animation:psp-wait 1s ease-in-out infinite alternate}
@keyframes psp-wait{to{opacity:.35}}
.psp-seek{position:relative;flex:1;min-width:60px;height:44px;display:flex;align-items:center;gap:3px;margin:0 4px;cursor:pointer;touch-action:pan-y;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
.psp-seg{height:5px;border-radius:9px;overflow:hidden;background:color-mix(in srgb,var(--psp-ink) 24%,transparent);transition:height .15s}
.psp-seek:hover .psp-seg{height:7px}
.psp-seg i{display:block;height:100%;background:var(--psp-color);transform-origin:left;transform:scaleX(0)}
.psp-tip{position:absolute;bottom:35px;left:0;max-width:220px;padding:3px 8px;border-radius:7px;background:var(--psp-ink);color:var(--psp-panel);font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:none;opacity:0;transition:opacity .12s;z-index:2}
.psp-seek:hover .psp-tip,.psp-wave:hover .psp-tip{opacity:1}
.psp-time{font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap;opacity:.8}
.psp-vol{width:70px;height:44px;accent-color:var(--psp-color);cursor:pointer;margin:0 6px 0 0}
.psp-list{list-style:none;margin:0;padding:0 0 6px;max-height:280px;overflow:auto}
.psp-list li{margin:0;padding:0;border-top:1px solid color-mix(in srgb,var(--psp-ink) 14%,transparent)}
.psp .psp-list button{display:flex;gap:12px;width:100%;min-height:44px;align-items:center;padding:8px 16px;text-align:left;font-weight:600}
.psp .psp-list button:focus-visible{outline-offset:-3px}
.psp .psp-list button:hover{background:color-mix(in srgb,var(--psp-ink) 7%,transparent)}
.psp .psp-list [aria-current=true]{background:color-mix(in srgb,var(--psp-ink) 9%,transparent);box-shadow:inset 3px 0 0 var(--psp-color)}
.psp-list span{flex:1;min-width:0}
.psp-list small{display:block;font-size:13px;font-weight:400;opacity:.75}
.psp-list time{font-size:13px;font-weight:500;opacity:.8;font-variant-numeric:tabular-nums}
.psp-head{display:flex;align-items:center;gap:4px;padding:0 8px;border-top:1px solid color-mix(in srgb,var(--psp-ink) 14%,transparent)}
.psp-tabs{display:flex;flex:1;min-width:0}
.psp .psp-tab{position:relative;min-height:46px;padding:0 12px;font-weight:700;opacity:.72}
.psp .psp-tab:hover{opacity:1}
.psp .psp-tab[aria-selected=true]{opacity:1}
.psp-tab[aria-selected=true]::after{content:"";position:absolute;inset:auto 12px 0;height:3px;border-radius:3px 3px 0 0;background:var(--psp-color)}
.psp .psp-tab:focus-visible{outline-offset:-4px}
.psp-count{font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap;opacity:.8}
.psp .psp-btn:disabled{opacity:.35;cursor:default;background:none}
.psp-list :is(img,canvas){flex:none;display:block;width:80px;aspect-ratio:16/9;object-fit:cover;border-radius:6px;background:#000}
.psp-panel .psp-list{position:relative}
.psp:fullscreen .psp-head{display:none}
.psp-oops{margin:0;padding:10px 16px 14px;font-size:14px}
.psp .psp-oops button,.psp .psp-oops a{color:inherit;font-weight:700;text-decoration:underline;min-height:28px}
.psp:fullscreen{display:flex;flex-direction:column;border-radius:0;width:100%;height:100%}
.psp:fullscreen .psp-stage{flex:1;min-height:0;aspect-ratio:auto}
.psp:fullscreen .psp-list{display:none}
@container (max-width:560px){.psp-vol{display:none}}
@container (max-width:400px){.psp-bar{gap:0;padding:4px 2px}.psp-bar .psp-btn{width:40px}.psp-bar .psp-rate{min-width:38px;padding:0 2px}.psp-time i{display:none}}
@media (pointer:coarse){.psp-vol{display:none}.psp-tip{display:none}}
@media (prefers-reduced-motion:reduce){.psp *{animation:none!important;transition:none!important}}
`;
// Added this way, the styles work even on a site whose security policy turns away <style> tags.
function addCss(text) {
  const key = Symbol.for('ps-player-css'), had = document[key] || (document[key] = new Set());
  if (had.has(text)) return;
  had.add(text);
  try {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(text);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  } catch { document.head.append(el('style', '', text)); }
}

const find = (at) => {
  const e = typeof at === 'string' ? document.querySelector(at) : at && at.jquery ? at[0] : at;
  if (!e || !e.nodeType) throw new Error(`The player has nowhere to go. Nothing on the page matches ${typeof at === 'string' ? `"${at}"` : 'what it was given'}.`);
  return e;
};
/** The box everything sits in, wearing your colors */
function panel(o, name) {
  addCss(CSS);
  const box = el('section', 'psp');
  box.setAttribute('aria-label', name);
  const paint = (s) => {
    if (s.color) { box.style.setProperty('--psp-color', s.color); box.style.setProperty('--psp-on', inkOn(s.color)); }
    if (s.panel) { box.style.setProperty('--psp-panel', s.panel); box.style.setProperty('--psp-ink', inkOn(s.panel)); }
    if (s.round !== undefined) box.style.borderRadius = `${+s.round || 0}px`;
    if (s.shape) box.style.setProperty('--psp-shape', String(s.shape).replace(/[^\d./ ]/g, ''));
  };
  paint(o);
  return { box, paint };
}

/** When one player starts, the others on the page stop. Works across all three kinds. */
const SAY = 'ps-player-start';
const speakUp = (box) => document.dispatchEvent(new CustomEvent(SAY, { detail: box }));

/**
 * A place you can drag along. `where(event, box)` gives 0 to 1.
 * It's a slider to the keyboard and to screen readers, too.
 */
function slider(bar, deck, label, where) {
  bar.tabIndex = 0;
  bar.setAttribute('role', 'slider');
  bar.setAttribute('aria-label', label);
  bar.setAttribute('aria-valuemin', '0');
  let held = false;
  const go = (e) => { const { length } = deck.now(); if (length) deck.seek(where(e, bar.getBoundingClientRect()) * length); };
  bar.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    held = true;
    try { bar.setPointerCapture(e.pointerId); } catch { /* the pointer is already gone */ }
    go(e);
  });
  bar.addEventListener('pointermove', (e) => { if (held) go(e); });
  for (const n of ['pointerup', 'pointercancel']) bar.addEventListener(n, () => { held = false; });
  bar.addEventListener('keydown', (e) => {
    const { time, length } = deck.now();
    const to = { ArrowRight: time + 5, ArrowUp: time + 5, ArrowLeft: time - 5, ArrowDown: time - 5, PageUp: time + 30, PageDown: time - 30, Home: 0, End: length }[e.key];
    if (to === undefined || !length) return;
    e.preventDefault();
    deck.seek(Math.min(length, Math.max(0, to)));
  });
  return (time, length, chapter) => {
    bar.setAttribute('aria-valuemax', String(Math.round(length || 0)));
    bar.setAttribute('aria-valuenow', String(Math.round(time)));
    bar.setAttribute('aria-valuetext', `${clock(time)}${length ? ` of ${clock(length)}` : ''}${chapter ? `, ${chapter}` : ''}`);
  };
}
/** The little label that follows the mouse */
function tipFor(bar, deck, chapters, where) {
  const tip = el('span', 'psp-tip');
  tip.setAttribute('aria-hidden', 'true');
  bar.append(tip);
  bar.addEventListener('pointermove', (e) => {
    const { length } = deck.now(), r = bar.getBoundingClientRect(), t = where(e, r) * (length || 0);
    const c = chapters().findLast((x) => x.at <= t);
    tip.textContent = `${clock(t)}${c && c.name ? `  ${c.name}` : ''}`;
    tip.style.left = `${Math.max(0, Math.min(r.width - tip.offsetWidth, e.clientX - r.left - tip.offsetWidth / 2))}px`;
  });
}
const across = (e, r) => Math.min(1, Math.max(0, (e.clientX - r.left) / (r.width || 1)));

/** Space or K plays, J and L jump ten seconds, M mutes, F fills the screen. Only while the player has the focus. */
function hotkeys(box, deck, full) {
  box.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT|A)$/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase(), s = deck.now();
    if (k === ' ' && e.target.tagName === 'BUTTON') return;
    if (k === ' ' || k === 'k') s.playing ? deck.pause() : deck.play();
    else if (k === 'j') deck.seek(Math.max(0, s.time - 10));
    else if (k === 'l') deck.seek(s.length ? Math.min(s.length, s.time + 10) : s.time);
    else if (k === 'm' && deck.mute) deck.mute(!s.muted);
    else if (k === 'f' && full) full();
    else return;
    e.preventDefault();
  });
}

/** The speeds, stepped through with one button */
function rateButton(deck) {
  const b = el('button', 'psp-btn psp-rate', '1×');
  b.type = 'button';
  b.addEventListener('click', () => { const all = deck.rates(), at = deck.now().rate || 1; deck.rate(all[(all.indexOf(at) + 1) % all.length] || 1); });
  b.show = (r) => { const t = `${r || 1}×`; if (b.textContent !== t) b.textContent = t; b.setAttribute('aria-label', `Speed: ${r || 1} times`); b.title = 'Speed'; };
  b.show(1);
  return b;
}

/** Rows to press: chapters, or tracks */
function rows(items, pick) {
  const list = el('ol', 'psp-list');
  items.forEach((c, i) => {
    // A still is an address, or something drawn already
    const drawn = typeof c.still === 'object' && c.still, still = drawn || (c.still ? el('img') : null);
    if (still && !drawn) Object.assign(still, { alt: '', loading: 'lazy', decoding: 'async', src: c.still });
    const b = el('button', '', still, el('span', '', c.name, c.more ? el('small', '', c.more) : null), c.side ? el('time', '', c.side) : null);
    b.type = 'button';
    b.addEventListener('click', () => pick(i));
    list.append(el('li', '', b));
  });
  list.mark = (at) => [...list.querySelectorAll('button')].forEach((b, i) => { if (i === at) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  return list;
}


// How the players look, and the bar and the lists that go with them. scripts/dev-tools.mjs puts it under player-core.js at
// the top of all three downloads. The audio player adds its own settings and designs (audio-look.js) and its own wave.

/** Every setting, with what it is when you leave it out */
const PLAIN = {
  // Colors. An empty one is worked out from the others. color2 and panel2 make a blend.
  color: '#ff7a1a', color2: '', panel: '#0e0d10', panel2: '', ink: '', on: '', line: '', track: '', barColor: '',
  // Words: system, serif, slab, heavy, mono, rounded, narrow, page (the font around it), or any CSS font
  font: 'system', size: 15, caps: false,
  // The frame. shadow: none, soft, deep, hard, glow. inset is the space around the picture.
  round: 14, border: 0, borderColor: '', shadow: 'none', inset: 0, pictureRound: 0, shape: '16/9', fit: 'contain', maxWidth: 0,
  // Before it plays. go: circle, soft, square, ring, bare. goAt: center, bottom, corner. still: plain, gray, warm, soft.
  go: 'circle', goSize: 84, goAt: 'center', goText: '', goColor: '', goImage: '', pulse: false, tint: '#000000', tintBy: 0, still: 'plain', cover: false,
  // The bar. bar: under, over, above. barStyle: flat, float. controls is the order, and what you leave out isn't there.
  bar: 'under', barStyle: 'flat', controls: 'play seek time rate words sound volume full', buttons: 'plain', buttonSize: 44, playButton: 'plain', icons: 'solid',
  // The line that fills up. progress: inline, edge, row. time: both, now, left.
  progress: 'inline', thick: 5, ends: 'round', knob: false, time: 'both',
  // The lists. lists: under, side, left. rows: lines, cards, strip, grid, pills. tabs: line, pill, block.
  lists: 'under', rows: 'lines', tabs: 'line', numbers: false, stills: true, chapterStills: false, listHeight: 280, chaptersName: 'Chapters', playlistName: 'Playlist',
};

/** Finished looks to start from: { look: 'cinema' }. Any setting next to it wins. */
const playerLooks = {
  classic: {},
  cinema: {
    color: '#f2b84b', panel: '#000000', ink: '#f5f1e8', font: 'narrow', size: 16, caps: true, round: 0, go: 'ring', goSize: 92, goAt: 'corner', tint: '#000000', tintBy: 45, cover: true,
    bar: 'over', progress: 'edge', thick: 4, ends: 'flat', controls: 'play back on time gap prev next rate words sound volume full', icons: 'line', rows: 'strip', chapterStills: true, tabs: 'line',
  },
  paper: {
    color: '#9a3b22', panel: '#f8f2e7', ink: '#2c2219', line: '#d8cbb5', font: 'serif', size: 16, round: 2, border: 1, borderColor: '#cdbda2', shadow: 'soft', inset: 16,
    go: 'square', goSize: 76, goColor: '#f8f2e7', tint: '#5a3a1c', tintBy: 18, still: 'warm', progress: 'row', thick: 2, ends: 'flat', knob: true, controls: 'play seek time gap rate words sound full', icons: 'line', numbers: true, stills: false,
  },
  glass: {
    color: '#3558e6', panel: '#eef2fb', panel2: '#c9d8f7', ink: '#16223f', font: 'rounded', round: 28, shadow: 'deep', inset: 12, pictureRound: 18, go: 'circle', goSize: 88, goColor: '#ffffff',
    bar: 'over', barStyle: 'float', barColor: 'rgba(255,255,255,.78)', thick: 6, knob: true, buttons: 'round', buttonSize: 40, playButton: 'filled', rows: 'cards', chapterStills: true, tabs: 'pill',
  },
  comic: {
    color: '#d62828', panel: '#ffd23f', ink: '#141414', line: '#141414', track: '#ffffff', font: 'heavy', size: 15, caps: true, round: 0, border: 4, borderColor: '#141414', shadow: 'hard', go: 'square', goSize: 96,
    progress: 'row', thick: 14, ends: 'flat', controls: 'play prev next time gap rate words sound full', buttons: 'outline', buttonSize: 44, playButton: 'filled', icons: 'sharp', rows: 'grid', chapterStills: true, tabs: 'block',
  },
  classroom: {
    color: '#0b7a6f', panel: '#ffffff', ink: '#1c2b33', line: '#d9e2e1', round: 12, border: 1, borderColor: '#d3dedc', shadow: 'soft', go: 'soft', goSize: 80, tint: '#06302c', tintBy: 25,
    progress: 'edge', thick: 6, controls: 'play back on time gap rate words sound full', playButton: 'filled', lists: 'side', numbers: true, stills: false, tabs: 'line', playlistName: 'Lessons',
  },
  bare: {
    color: '#1b1a1e', panel: 'transparent', ink: '#1b1a1e', font: 'page', round: 0, pictureRound: 18, go: 'circle', goSize: 58, goText: 'Watch the film', goColor: '#ffffff', goAt: 'bottom', thick: 3, buttonSize: 40, controls: 'play time seek sound full', time: 'left', icons: 'line', rows: 'pills', tabs: 'pill',
  },
  neon: {
    color: '#ff3dbb', color2: '#3de8ff', panel: '#120b2e', panel2: '#2a0f4f', ink: '#f3e9ff', font: 'mono', size: 14, caps: true, round: 18, border: 1, borderColor: '#ff3dbb', shadow: 'glow', inset: 10, pictureRound: 10, go: 'ring', goSize: 92, pulse: true, tint: '#2a0f4f', tintBy: 40,
    progress: 'row', thick: 8, knob: true, controls: 'play prev next gap time gap rate words sound full', buttons: 'round', rows: 'cards', chapterStills: true, tabs: 'pill',
  },
};

const FONTS = {
  system: 'system-ui,-apple-system,"Segoe UI",sans-serif', serif: 'Georgia,"Iowan Old Style","Times New Roman",serif', slab: 'Rockwell,"Rockwell Nova","Roboto Slab","Sitka Text",Georgia,serif', heavy: '"Arial Black","Avenir Next Heavy","Avenir Black",Impact,sans-serif',
  mono: 'ui-monospace,"Cascadia Code","SF Mono",Menlo,Consolas,monospace', rounded: 'ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold",Nunito,"Segoe UI",system-ui,sans-serif', narrow: '"Arial Narrow","Roboto Condensed","Avenir Next Condensed","Helvetica Neue",Arial,sans-serif', page: 'inherit',
};
// The same drawings with hard corners
const SHARP = { play: ['M7 4v16l14-8z', 1], prev: ['M18.500 5v14L8 12zM5 5h2.500v14H5z', 1], next: ['M5.500 5v14L16 12zM16.500 5H19v14h-2.500z', 1] };

/** The settings a player ends up with: the plain ones, then the look, then yours. */
function playerLook(options = {}) {
  const mine = Object.fromEntries(Object.entries(options).filter(([k, v]) => k in PLAIN && v !== undefined && v !== null));
  return { ...PLAIN, ...(Object.hasOwn(playerLooks, options.look || '') ? playerLooks[options.look] : {}), ...mine };
}

const LOOK_CSS = `
.psp-in{display:grid;grid-template-columns:minmax(0,1fr);height:100%}
.psp-main{position:relative;min-width:0;display:flex;flex-direction:column}
.psp-side{position:relative;min-width:0}
.psp.is-look{border:var(--psp-border) solid var(--psp-edge);max-width:var(--psp-max);margin-inline:auto;box-shadow:var(--psp-shadow);font-family:var(--psp-font);font-size:var(--psp-size)}
.is-look .psp-stage{margin:var(--psp-inset) var(--psp-inset) 0;border-radius:var(--psp-pic);transform:translateZ(0)}
.is-look .psp-stage>video{object-fit:var(--psp-fit)}
.is-look[data-bar=above] .psp-bar{order:-1}
.is-look[data-bar=above] .psp-stage{margin:0 var(--psp-inset) var(--psp-inset)}
.is-look[data-bar=over] .psp-stage{margin-bottom:var(--psp-inset)}
.is-look[data-caps=yes]{letter-spacing:.05em}
.is-look[data-caps=yes] :is(.psp-tab,.psp-go b,.psp-cover,.psp-name,.psp-list span){text-transform:uppercase}

.is-look .psp-start::after{content:"";position:absolute;inset:0;background:var(--psp-tint);opacity:var(--psp-tint-by);pointer-events:none}
.is-look[data-still=gray] .psp-start{backdrop-filter:grayscale(1)}.is-look[data-still=gray] .psp-poster{filter:grayscale(1)}
.is-look[data-still=warm] .psp-start{backdrop-filter:sepia(.55)}.is-look[data-still=warm] .psp-poster{filter:sepia(.55)}
.is-look[data-still=soft] .psp-start{backdrop-filter:blur(5px)}.is-look[data-still=soft] .psp-poster{filter:blur(5px);transform:scale(1.04)}
.psp-hello{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:16px;max-width:100%;padding:clamp(14px,4cqw,34px)}
.is-look[data-go-at=bottom] .psp-start{place-items:end center}
.is-look[data-go-at=corner] .psp-start{place-items:end start}
.is-look[data-go-at=corner] .psp-hello{flex-direction:row;text-align:left}
.psp-cover{font-size:clamp(18px,4.4cqw,34px);font-weight:800;line-height:1.12;color:#fff;text-shadow:0 2px 14px rgb(0 0 0/.6);text-wrap:balance}
.is-look .psp-go{width:clamp(48px,calc(var(--psp-go)*.16cqw),calc(var(--psp-go)*1px));flex:none;background:var(--psp-go-bg);color:var(--psp-go-ink)}
.is-look[data-go=soft] .psp-go{border-radius:24%}
.is-look[data-go=square] .psp-go{border-radius:0}
.is-look[data-go=ring] .psp-go{background:rgb(0 0 0/.32);color:var(--psp-go-line);border:3px solid currentColor;box-shadow:none}
.is-look[data-go=bare] .psp-go{background:none;color:var(--psp-go-line);box-shadow:none;filter:drop-shadow(0 4px 14px rgb(0 0 0/.55))}
.is-look[data-go=bare] .psp-go svg{width:100%;height:100%}
.is-look .psp-go.has-words{width:auto;aspect-ratio:auto;display:flex;align-items:center;gap:10px;min-height:calc(var(--psp-go)*1px);padding:0 calc(var(--psp-go)*.42px) 0 calc(var(--psp-go)*.32px)}
.is-look[data-go=circle] .psp-go.has-words,.is-look[data-go=ring] .psp-go.has-words{border-radius:999px}
.is-look[data-go=soft] .psp-go.has-words{border-radius:16px}
.is-look .psp-go.has-words svg{width:calc(var(--psp-go)*.42px);height:calc(var(--psp-go)*.42px)}
.psp-go b{font-size:clamp(14px,2.4cqw,18px);font-weight:700;white-space:nowrap}
.is-look .psp-go.has-art{background:none;border:0;box-shadow:none;border-radius:0;aspect-ratio:auto}
.psp-go.has-art img{display:block;width:100%;height:auto}
.is-look[data-pulse=yes] .psp-go{animation:psp-pulse 2.200s ease-out infinite}
@keyframes psp-pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--psp-go-line) 65%,transparent)}70%,100%{box-shadow:0 0 0 26px transparent}}

.is-look .psp-bar{flex-wrap:wrap;color:var(--psp-bar-ink);background:var(--psp-bar)}
.is-look .psp-btn{width:var(--psp-btn);height:var(--psp-btn)}
.is-look .psp-rate{width:auto;min-width:var(--psp-btn)}
.is-look .psp-bar .psp-btn:hover{background:color-mix(in srgb,var(--psp-bar-ink) 14%,transparent)}
.is-look[data-buttons=round] .psp-btn{border-radius:99px;background:color-mix(in srgb,currentColor 9%,transparent)}
.is-look[data-buttons=square] .psp-btn{border-radius:0;background:color-mix(in srgb,currentColor 9%,transparent)}
.is-look[data-buttons=outline] .psp-btn{border-radius:0;border:2px solid currentColor}
.is-look[data-buttons=outline] .psp-bar,.is-look[data-buttons=round] .psp-bar,.is-look[data-buttons=square] .psp-bar{gap:7px;padding:8px 10px}
.is-look[data-play=filled] .psp-play,.is-look[data-play=filled] .psp-play:hover{background:var(--psp-fill);color:var(--psp-on)}
.is-look[data-play=filled] .psp-play{border-radius:50%;margin-right:4px}
.is-look[data-play=filled][data-buttons=outline] .psp-play{border-color:var(--psp-ink)}
.is-look[data-play=filled]:is([data-buttons=outline],[data-buttons=square]) .psp-play{border-radius:0}
.psp-gap{flex:1;min-width:0}
.psp-name{flex:0 1 auto;min-width:0;padding:0 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700;font-size:.930em}
.is-look[data-icons=line] svg path{fill:none;stroke:currentColor;stroke-width:1.600;stroke-linejoin:round;stroke-linecap:round}
.is-look[data-icons=bold] svg path[fill=none]{stroke-width:3}
.is-look[data-icons=sharp] svg path{stroke-linejoin:miter;stroke-linecap:butt}
.is-look[data-icons=sharp] svg path[fill=none]{stroke-width:2.600}

.is-look .psp-seg{height:var(--psp-thick);background:var(--psp-track)}
.is-look .psp-seek:hover .psp-seg{height:calc(var(--psp-thick) + 2px)}
.is-look .psp-seg i{background:var(--psp-fill) no-repeat;transform:none;clip-path:inset(0 100% 0 0)}
.is-look[data-ends=flat] .psp-seg{border-radius:0}
.is-look:is([data-progress=edge],[data-progress=row]) .psp-seek{order:-1;flex:0 0 100%;margin:0}
.is-look[data-progress=row] .psp-seek{height:max(30px,calc(var(--psp-thick) + 18px));padding:0 6px}
.is-look[data-progress=edge] .psp-bar{padding-top:0;padding-inline:0}
.is-look[data-progress=edge] .psp-seek{height:max(22px,calc(var(--psp-thick) + 14px));align-items:flex-start}
.is-look[data-progress=edge] .psp-seek .psp-seg{border-radius:0}
.is-look[data-progress=edge] .psp-seek+*{margin-left:8px}
.is-look[data-progress=edge] .psp-bar>:last-child{margin-right:8px}
.psp-knob{display:none;position:absolute;top:50%;left:calc(var(--psp-at,0)*100%);width:calc(var(--psp-thick) + 9px);aspect-ratio:1;margin:calc((var(--psp-thick) + 9px)/-2) 0 0 calc((var(--psp-thick) + 9px)/-2);border-radius:50%;background:var(--psp-knob);box-shadow:0 1px 4px rgb(0 0 0/.35);pointer-events:none}
.is-look[data-knob=yes] .psp-knob{display:block}
.is-look[data-ends=flat] .psp-knob{border-radius:0;width:7px;margin-left:-3px;aspect-ratio:auto;height:calc(var(--psp-thick) + 14px);margin-top:calc((var(--psp-thick) + 14px)/-2)}
.is-look[data-progress=edge] .psp-knob{top:calc(var(--psp-thick)/2)}
.is-look[data-progress=row] .psp-knob{left:calc(6px + (100% - 12px)*var(--psp-at,0))}
.is-look .psp-tip{color:var(--psp-tip);z-index:3}
.is-look .psp-vol{accent-color:var(--psp-color)}

.is-look[data-bar-style=float] .psp-bar{margin:10px;border-radius:calc(var(--psp-btn)/2 + 8px);box-shadow:0 6px 24px rgb(0 0 0/.18);backdrop-filter:blur(16px) saturate(1.400)}
.is-look[data-bar-style=float]:is([data-buttons=square],[data-buttons=outline]) .psp-bar{border-radius:0}
.is-look[data-bar=over] .psp-bar{position:absolute;inset:auto 0 0;z-index:2;transition:opacity .25s,transform .25s}
.is-look[data-bar=over][data-bar-style=flat] .psp-bar{padding-top:30px}
.is-look[data-bar=over][data-bar-style=flat][data-progress=edge] .psp-seek{margin-top:-4px}
.is-look[data-bar=over]:is([data-go-at=bottom],[data-go-at=corner]) .psp-hello{padding-bottom:calc(var(--psp-btn) + 46px)}
.is-look[data-idle]:not(:has(.psp-bar :focus-visible)) .psp-bar{opacity:0;transform:translateY(8px);pointer-events:none}
.is-look[data-idle] .psp-stage>video{cursor:none}
.is-look[data-bar=over]:not([data-idle]) video::-webkit-media-text-track-container{transform:translateY(-68px)}

.is-look :is(.psp-head,.psp-list li){border-color:var(--psp-line)}
.is-look .psp-list{max-height:var(--psp-list)}
.is-look .psp-list :is(small,time),.is-look :is(.psp-count,.psp-time){font-size:.870em}
.is-look .psp-list [aria-current=true]{box-shadow:inset 3px 0 0 var(--psp-color)}
/* YouTube's rules: its player is 200 by 200 at least, and a picture that starts a video 120 by 70 */
.is-youtube .psp-stage{min-height:200px}
.is-youtube .psp-list :is(img,canvas){width:126px;min-height:70px}
.is-look[data-stills=no] .is-playlist .psp-list img{display:none}
.psp-list canvas{background:color-mix(in srgb,var(--psp-ink) 10%,transparent)}
.is-look[data-numbers=yes] .psp-list{counter-reset:psp}
.is-look[data-numbers=yes] .psp-list button::before{counter-increment:psp;content:counter(psp);flex:none;min-width:1.500em;font-size:.930em;font-weight:700;font-variant-numeric:tabular-nums;color:var(--psp-accent)}
.is-look:is([data-rows=cards],[data-rows=grid],[data-rows=strip],[data-rows=pills]) .psp-list{padding:10px}
.is-look:is([data-rows=cards],[data-rows=grid],[data-rows=strip],[data-rows=pills]) .psp-list li{border:0}
.is-look:is([data-rows=cards],[data-rows=grid],[data-rows=strip]) .psp-list button{background:color-mix(in srgb,var(--psp-ink) 7%,transparent);border-radius:min(12px,var(--psp-round))}
.is-look:is([data-rows=cards],[data-rows=grid],[data-rows=strip]) .psp-list button:hover{background:color-mix(in srgb,var(--psp-ink) 13%,transparent)}
.is-look:is([data-rows=cards],[data-rows=grid],[data-rows=strip]) .psp-list [aria-current=true]{box-shadow:inset 0 0 0 2px var(--psp-color)}
.is-look[data-rows=cards] .psp-list{display:grid;gap:8px}
.is-look[data-rows=strip] .psp-list{display:flex;gap:10px;overflow:auto hidden;max-height:none;scrollbar-width:thin;scroll-snap-type:x proximity}
.is-look[data-rows=strip] .psp-list li{flex:0 0 clamp(150px,27cqw,210px);scroll-snap-align:start}
.is-look[data-rows=grid] .psp-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
.is-look:is([data-rows=strip],[data-rows=grid]) .psp-list button{flex-direction:column;align-items:stretch;gap:8px;height:100%;padding:8px 8px 10px}
.is-look:is([data-rows=strip],[data-rows=grid]) .psp-list :is(img,canvas){width:100%;border-radius:min(8px,var(--psp-round))}
.is-look:is([data-rows=strip],[data-rows=grid]) .psp-list span{flex:1 0 auto}
.is-look[data-rows=pills] .psp-list{display:flex;flex-wrap:wrap;gap:8px}
.is-look[data-rows=pills] .psp-list button{width:auto;gap:9px;min-height:40px;padding:6px 15px;border-radius:99px;border:1px solid var(--psp-line)}
.is-look[data-rows=pills] .psp-list [aria-current=true]{box-shadow:none;background:var(--psp-ink);color:var(--psp-tip);border-color:var(--psp-ink)}
.is-look[data-rows=pills] .psp-list :is(img,canvas){display:none}
.is-look .psp-tab[aria-selected=true]::after{background:var(--psp-color)}
.is-look:is([data-tabs=pill],[data-tabs=block]) .psp-tab::after{display:none}
.is-look[data-tabs=pill] .psp-head{padding:8px 10px 0;border-top-color:transparent}
.is-look[data-tabs=pill] .psp-tab{min-height:40px;padding:0 16px;border-radius:99px}
.is-look[data-tabs=pill] .psp-tab[aria-selected=true]{background:color-mix(in srgb,var(--psp-ink) 13%,transparent)}
.is-look[data-tabs=block] .psp-head{padding:0;gap:0;border-top-width:max(1px,var(--psp-border));border-bottom:max(1px,var(--psp-border)) solid var(--psp-line)}
.is-look[data-tabs=block] .psp-tab{min-height:48px;padding:0 20px;opacity:1}
.is-look[data-tabs=block] .psp-tab[aria-selected=true]{background:var(--psp-color);color:var(--psp-on)}
.is-look[data-tabs=block] .psp-tab:focus-visible{outline-color:currentColor}
.is-look[data-tabs=block] .psp-count{padding:0 12px}
.is-look .psp-tab{flex:none;white-space:nowrap}
.psp-head>.is-twice{display:none!important}
@container (max-width:480px){
.is-look .psp-stage{--psp-inset:var(--psp-inset-small)}
.is-look:not([data-has=none]) .psp-bar .is-twin{display:none}
.psp .psp-head>.is-twice{display:grid!important}
.is-look .psp-bar{gap:2px}
.is-look:is([data-buttons=round],[data-buttons=outline],[data-buttons=square]) .psp-bar{gap:5px;padding-inline:8px}
.is-look .psp-bar .psp-btn{width:min(var(--psp-btn),40px);height:min(var(--psp-btn),40px);min-width:0}
.is-look .psp-count{display:none}
.is-look .psp-tab{padding-inline:10px}
.is-look:not([data-tabs=line]) .psp-tab{padding-inline:11px}
.is-look[data-tabs=block] .psp-tab{padding-inline:9px}
.is-look .psp-head .psp-btn{width:38px;height:38px}
.is-look[data-rows=grid] .psp-list{grid-template-columns:repeat(auto-fill,minmax(126px,1fr))}
.is-look .psp-time i{display:none}
}
@container (max-width:340px){.is-look .psp-bar .psp-rate{display:none}.is-look .psp-bar .psp-btn{width:min(var(--psp-btn),38px);height:min(var(--psp-btn),38px)}.is-look[data-bar-style=float] .psp-bar{margin:6px;padding-inline:6px}}
@container (max-width:820px){.is-look:is([data-lists=side],[data-lists=left]) .psp-vol{display:none}}
@container (min-width:620px){
.is-look:is([data-lists=side],[data-lists=left])[data-has=lists] .psp-in{grid-template-columns:minmax(0,1fr) minmax(210px,34%)}
.is-look[data-lists=left][data-has=lists] .psp-in{grid-template-columns:minmax(210px,34%) minmax(0,1fr)}
.is-look[data-lists=left] .psp-side{order:-1}
.is-look:is([data-lists=side],[data-lists=left]) .psp-sheet{position:absolute;inset:0;display:flex;flex-direction:column}
.is-look[data-lists=side] .psp-side{border-left:1px solid var(--psp-line)}
.is-look[data-lists=left] .psp-side{border-right:1px solid var(--psp-line)}
.is-look:is([data-lists=side],[data-lists=left]) .psp-head{border-top:0;flex:none;border-bottom:1px solid var(--psp-line)}
.is-look:is([data-lists=side],[data-lists=left]) .psp-tab{padding-inline:9px}
.is-look:is([data-lists=side],[data-lists=left]) .psp-tab[aria-selected=true]::after{inset-inline:9px}
.is-look:is([data-lists=side],[data-lists=left]) :is(.psp-count,.psp-head>.psp-btn){display:none}
.is-look:is([data-lists=side],[data-lists=left]) .psp-panel{flex:1;min-height:0;overflow:auto}
.is-look:is([data-lists=side],[data-lists=left]) .psp-panel .psp-list{max-height:none}
.is-look:is([data-lists=side],[data-lists=left])[data-rows=strip] .psp-list{display:grid}
}
.is-look:fullscreen{border:0;max-width:none}
.is-look:fullscreen .psp-in{display:flex;flex-direction:column}
.is-look:fullscreen .psp-main{flex:1;min-height:0}
.is-look:fullscreen .psp-side{display:none}
.is-look:fullscreen .psp-stage{margin:0;border-radius:0}
@media (pointer:coarse){.is-look[data-progress=edge] .psp-seek{height:max(28px,calc(var(--psp-thick) + 20px))}}
`;

const some = (v, list, or) => (list.includes(v) ? v : or);
const hexIn = (c) => (/#[\da-f]{6}|#[\da-f]{3}(?![\da-f])/i.exec(String(c)) || [''])[0];
const px = (n, most = 2000) => `${Math.min(most, Math.max(0, +n || 0))}px`;

/** The box, wearing its look. `under`: nothing may go over the picture (YouTube's rule). `read`: fills in the settings. */
function videoPanel(o, name, under, read = playerLook) {
  const { box } = panel({}, name), given = { ...o };
  addCss(LOOK_CSS);
  box.classList.add('is-look');
  if (under) box.classList.add('is-youtube');
  if (o.className) box.classList.add(...String(o.className).split(/\s+/).filter(Boolean));
  box.main = el('div', 'psp-main');
  box.sheet = el('div', 'psp-sheet');
  box.append(el('div', 'psp-in', box.main, el('div', 'psp-side', box.sheet)));
  const again = [];
  const paint = (next = {}) => {
    Object.assign(given, next);
    const s = read(given), v = (k, x) => box.style.setProperty(`--psp-${k}`, x), d = (k, x) => { box.dataset[k] = x; };
    if (under && s.bar === 'over') s.bar = 'under';
    const ink = s.ink || inkOn(hexIn(s.panel) || '#000'), on = s.on || inkOn(hexIn(s.color)), float = s.barStyle === 'float', over = s.bar === 'over';
    const barInk = s.barColor ? s.ink || ink : over ? '#fff' : ink, goBg = s.goColor || s.color;
    box.look = s;
    v('color', s.color);
    v('fill', s.color2 ? `linear-gradient(90deg,${s.color},${s.color2})` : s.color);
    v('knob', s.color2 || s.color);
    v('on', on);
    v('ink', ink);
    v('panel', s.panel2 ? `linear-gradient(150deg,${s.panel},${s.panel2})` : s.panel);
    v('tip', inkOn(hexIn(ink)));
    v('accent', s.color);
    v('line', s.line || 'color-mix(in srgb,var(--psp-ink) 14%,transparent)');
    v('track', s.track || 'color-mix(in srgb,var(--psp-bar-ink) 26%,transparent)');
    v('bar', s.barColor || (over ? float ? 'rgb(14 13 16/.72)' : 'linear-gradient(transparent,rgb(0 0 0/.8))' : float ? 'color-mix(in srgb,var(--psp-ink) 8%,transparent)' : 'none'));
    v('bar-ink', barInk);
    v('font', FONTS[s.font] || s.font);
    v('size', px(s.size, 30));
    v('round', px(s.round, 200));
    box.style.borderRadius = px(s.round, 200);
    v('border', px(s.border, 40));
    v('edge', s.borderColor || ink);
    v('shadow', { soft: '0 10px 24px -8px rgb(0 0 0/.24)', deep: '0 22px 40px -14px rgb(0 0 0/.45)', hard: `8px 8px 0 ${s.borderColor || ink}`, glow: `0 0 30px color-mix(in srgb,${s.color} 60%,transparent)` }[s.shadow] || 'none');
    v('inset', px(s.inset, 80));
    v('inset-small', px(Math.min(8, +s.inset || 0)));
    v('pic', px(s.pictureRound, 200));
    v('shape', String(s.shape).replace(/[^\d./ ]/g, '') || '16/9');
    v('fit', some(s.fit, ['contain', 'cover'], 'contain'));
    v('max', +s.maxWidth ? px(s.maxWidth, 4000) : 'none');
    v('go', String(Math.min(200, Math.max(44, +s.goSize || 84))));
    v('go-bg', s.goColor ? s.goColor : 'var(--psp-fill)');
    v('go-ink', s.goColor ? inkOn(hexIn(goBg)) : on);
    v('go-line', goBg);
    v('tint', s.tint);
    v('tint-by', String(Math.min(100, Math.max(0, +s.tintBy || 0)) / 100));
    v('btn', px(Math.min(64, Math.max(36, +s.buttonSize || 44))));
    v('thick', px(Math.min(40, Math.max(1, +s.thick || 5))));
    v('list', +s.listHeight ? px(s.listHeight) : 'none');
    d('go', some(s.go, ['circle', 'soft', 'square', 'ring', 'bare'], 'circle'));
    d('goAt', some(s.goAt, ['center', 'bottom', 'corner'], 'center'));
    d('still', s.still);
    d('bar', some(s.bar, ['under', 'over', 'above'], 'under'));
    d('barStyle', float ? 'float' : 'flat');
    d('buttons', s.buttons);
    d('play', s.playButton);
    d('icons', typeof s.icons === 'string' ? s.icons : 'own');
    d('progress', some(s.progress, ['inline', 'edge', 'row'], 'inline'));
    d('ends', s.ends);
    d('lists', s.lists);
    d('rows', s.rows);
    d('tabs', s.tabs);
    d('shadow', s.shadow);
    for (const [k, x] of [['caps', s.caps], ['pulse', s.pulse], ['knob', s.knob], ['numbers', s.numbers], ['stills', s.stills]]) d(k, x ? 'yes' : 'no');
    for (const f of again) f(s);
  };
  paint();
  /** f(settings) runs now and after every change */
  const onLook = (f) => { again.push(f); f(box.look); };
  return { box, paint, onLook };
}
/** Your own drawings: { play: 'M8 5v14l11-7z' }, each one a path on a 24 by 24 grid */
const artOf = (s) => (s.icons === 'sharp' ? SHARP : typeof s.icons === 'object' ? Object.fromEntries(Object.entries(s.icons).map(([k, p]) => [k, Array.isArray(p) ? p : [String(p), 1]])) : undefined);

/** What sits on the still picture before it plays: the big button, and the title if you want it. Fills `start`. */
function greet(start, onLook, title) {
  const hello = el('span', 'psp-hello');
  start.append(hello);
  const draw = (s) => {
    const art = s.goImage && safeUrl(s.goImage) ? Object.assign(el('img'), { src: s.goImage, alt: '' }) : null, words = art ? '' : String(s.goText || '');
    const go = el('span', `psp-go${words ? ' has-words' : ''}${art ? ' has-art' : ''}`, art || icon('play', artOf(s)), words ? el('b', '', words) : null);
    const name = s.cover && title() ? el('span', 'psp-cover', title()) : null;
    hello.replaceChildren(...(s.goAt === 'corner' ? [go, name] : [name, go]).filter(Boolean));
  };
  let last;
  onLook((s) => { last = s; draw(s); });
  return () => draw(last);
}

/**
 * The bar and the lists of a video. `deck` is what plays:
 *   play() pause() seek(seconds) mute(on) volume(0 to 1) rate(n) rates() now()
 *   now() gives { time, length, playing, waiting, muted, volume, rate }
 *   pick(i) if there's a playlist: it loads that one and plays it
 *   film() gives the address of the video, null if it has no pictures to take, and shoot() draws moments of it, if it can
 *   words() and hasWords() if it has captions, bigger() if only the video itself can fill the screen
 */
function controls(box, onLook, deck, o) {
  let chapters = readChapters(o.chapters), drawn = '', segs = [], list = null, at = -2, look = box.look, idle = 0, type = '', slept = false;
  const play = button('play', 'Play', () => (deck.now().playing ? deck.pause() : deck.play()));
  play.classList.add('psp-play');
  // The audio player brings its own place to drag: the wave
  const seek = o.seek || el('div', 'psp-seek'), knob = el('span', 'psp-knob'), where = o.where || across;
  const say = slider(seek, deck, `Place in the ${o.noun ? 'audio' : 'video'}`, where);
  const time = el('span', 'psp-time'), name = el('span', 'psp-name');
  const rate = o.speed === false ? null : rateButton(deck);
  const sound = button('loud', 'Mute', () => deck.mute(!deck.now().muted));
  const vol = el('input', 'psp-vol');
  Object.assign(vol, { type: 'range', min: 0, max: 100, value: 100 });
  vol.setAttribute('aria-label', 'Volume');
  vol.addEventListener('input', () => { deck.volume(vol.value / 100); if (deck.now().muted && +vol.value) deck.mute(false); });
  const words = deck.words ? button('words', 'Captions', () => { deck.words(); draw(); }) : null;
  const what = o.noun || 'video', jump = (n) => { const s = deck.now(), to = Math.max(0, s.time + n); deck.seek(s.length ? Math.min(s.length, to) : to); };
  const skip = (name, n, say2) => { if (!n) return null; const b = button(name, `${say2} ${Math.abs(n)} seconds`, () => jump(n)), s = el('small', '', String(Math.abs(n))); s.setAttribute('aria-hidden', 'true'); b.append(s); return b; };
  const back = skip('back', -(o.back ?? 10), 'Back'), on = skip('on', +(o.forward ?? 10), 'Ahead');
  const full = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else if (document.fullscreenEnabled) box.requestFullscreen().catch(() => {});
    else if (deck.bigger) deck.bigger();
  };
  const canFill = o.stage && (document.fullscreenEnabled || deck.bigger);
  const big = canFill ? button('full', 'Full screen', full) : null;
  const step = (way) => button(way < 0 ? 'prev' : 'next', `${way < 0 ? 'Previous' : 'Next'} ${what}`, () => deck.pick(playing + way));
  const barPrev = step(-1), barNext = step(1);
  const bar = el('div', 'psp-bar'), stage = box.querySelector('.psp-stage');
  const parts = { play, seek, time, rate, words, sound, volume: vol, full: big, back, on, prev: barPrev, next: barNext, title: name };
  tipFor(seek, deck, () => chapters, where);
  if (!o.seek) seek.append(knob);
  hotkeys(box, deck, canFill && full);
  const seeFull = () => big && big.is(document.fullscreenElement === box ? 'small' : 'full', document.fullscreenElement === box ? 'Leave full screen' : 'Full screen');
  document.addEventListener('fullscreenchange', seeFull);

  const cut = (length) => {
    if (o.seek) return;
    const key = `${length}|${chapters.map((c) => c.at).join()}`;
    if (key === drawn) return;
    drawn = key;
    for (const s of segs) s.box.remove();
    const cuts = length ? [0, ...chapters.map((c) => c.at).filter((x) => x > 0 && x < length)] : [0];
    const before = seek.firstChild;
    segs = cuts.map((from, i) => {
      const to = cuts[i + 1] ?? (length || 1), fill = el('i'), b = el('span', 'psp-seg', fill);
      b.style.flex = `${to - from} 1 0`;
      // A blend runs across the whole line, not once for every chapter
      const all = length || 1, len = to - from;
      fill.style.backgroundSize = `${(all / len) * 100}% 100%`;
      fill.style.backgroundPosition = `${all > len ? (from / (all - len)) * 100 : 0}% 0`;
      seek.insertBefore(b, before);
      return { from, to, fill, box: b };
    });
  };
  // With a playlist, the chapters and the playlist share the space, each behind a tab
  let shows = [], playing = 0, listRows = null, tab = o.tab === 'playlist' ? 'playlist' : 'chapters';
  const n = (controls.count = (controls.count || 0) + 1), side = {};
  for (const k of ['chapters', 'playlist']) {
    const t = el('button', 'psp-tab'), p = el('div', 'psp-panel');
    t.type = 'button';
    t.id = `psp-${n}-${k}-tab`;
    p.id = `psp-${n}-${k}`;
    p.classList.add(`is-${k}`);
    t.setAttribute('role', 'tab');
    t.setAttribute('aria-controls', p.id);
    t.addEventListener('click', () => { tab = k; seeTabs(); });
    side[k] = { t, p };
  }
  const tabs = el('div', 'psp-tabs', side.chapters.t, side.playlist.t), count = el('span', 'psp-count');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Chapters and playlist');
  tabs.addEventListener('keydown', (e) => {
    const to = { ArrowRight: 'playlist', ArrowLeft: 'chapters', Home: 'chapters', End: 'playlist' }[e.key];
    if (!to || side[to].t.hidden) return;
    e.preventDefault();
    e.stopPropagation();
    tab = to;
    seeTabs();
    side[to].t.focus();
  });
  const prev = step(-1), next = step(1), head = el('div', 'psp-head', tabs, count, prev, next);
  function seeTabs() {
    const many = shows.length > 1 && !!deck.pick;
    head.hidden = !many;
    const open = many && (tab === 'playlist' || !list) ? 'playlist' : 'chapters';
    side.chapters.t.hidden = !list;
    for (const k of ['chapters', 'playlist']) {
      const { t, p } = side[k];
      t.setAttribute('aria-selected', String(k === open));
      t.tabIndex = k === open ? 0 : -1;
      p.hidden = k !== open;
      if (many) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', t.id); } else { p.removeAttribute('role'); p.removeAttribute('aria-labelledby'); }
    }
    box.dataset.has = many || list ? 'lists' : 'none';
    if (many) count.textContent = `${playing + 1} of ${shows.length}`;
    for (const b of [prev, barPrev]) b.disabled = playing < 1;
    for (const b of [next, barNext]) b.disabled = playing >= shows.length - 1;
    barPrev.hidden = barNext.hidden = !many;
    // Once is enough. On a phone the ones by the tabs show, because the bar is short of room.
    const twice = !!barPrev.parentNode && !!barNext.parentNode;
    for (const b of [prev, next]) b.classList.toggle('is-twice', twice);
    for (const b of [barPrev, barNext]) b.classList.toggle('is-twin', twice);
    // Keep the one that's playing in sight, without moving the page
    const row = listRows && !side.playlist.p.hidden ? listRows.children[playing] : null;
    for (const box2 of row ? [listRows, side.playlist.p] : []) {
      if (row.offsetTop < box2.scrollTop || row.offsetTop + row.offsetHeight > box2.scrollTop + box2.clientHeight) box2.scrollTop = row.offsetTop - 12;
      if (row.offsetLeft < box2.scrollLeft || row.offsetLeft + row.offsetWidth > box2.scrollLeft + box2.clientWidth) box2.scrollLeft = row.offsetLeft - 12;
    }
  }
  box.sheet.append(head, side.chapters.p, side.playlist.p);
  // Little pictures on the chapters: yours, or the moment itself, drawn from the video once the list is nearly on screen
  let blanks = [], taking = null, near = false, pictured = null, missing = false, retried = false;
  const kept = new Map();
  const drop = () => { taking?.abort(); taking = null; for (const b of blanks) b.canvas.remove(); blanks = []; };
  const sight = new IntersectionObserver((all) => { near = all.at(-1).isIntersecting; if (near) shoot(); }, { rootMargin: '300px' });
  sight.observe(side.chapters.p);
  const frames = () => {
    taking?.abort();
    taking = null;
    blanks = [];
    const wanted = look.chapterStills && look.rows !== 'pills' && deck.film, film = wanted && deck.film() !== null && (!navigator.connection?.saveData || retried);
    missing = wanted && !film && chapters.some((c) => !c.still);
    return chapters.map((c, i) => {
      if (!look.chapterStills) return undefined;
      if (c.still) return safeUrl(c.still) && c.still;
      if (!film) return undefined;
      // A moment into the chapter, past the cut that starts it
      const at = c.at + Math.min(1, ((chapters[i + 1]?.at ?? c.at + 2) - c.at) / 2);
      if (kept.has(at)) return kept.get(at);
      const canvas = el('canvas');
      Object.assign(canvas, { width: 320, height: 180 });
      blanks.push({ canvas, at, drawn: () => kept.set(at, canvas) });
      return canvas;
    });
  };
  function shoot() {
    if (taking || !near || !blanks.length || !deck.now().length) return;
    const url = deck.film();
    if (!url) return;
    const stop = (taking = new AbortController());
    deck.shoot(url, blanks, stop.signal).then(() => { if (!stop.signal.aborted) drop(); }, () => { if (!stop.signal.aborted) { missing = true; drop(); } });
  }
  const chapterList = () => {
    list?.remove();
    pictured = `${look.chapterStills} ${look.rows === 'pills'}`;
    const stills = o.list !== false && chapters.length ? frames() : [];
    list = o.list !== false && chapters.length ? rows(chapters.map((c, i) => ({ name: c.name, side: clock(c.at), still: stills[i] })), (i) => { deck.seek(chapters[i].at); deck.play(); }) : null;
    if (list) { list.setAttribute('aria-label', look.chaptersName); side.chapters.p.append(list); }
    at = -2;
    seeTabs();
  };

  // Over the picture, the bar steps aside while the video plays and nobody moves
  const wake = () => {
    clearTimeout(idle);
    box.removeAttribute('data-idle');
    if (look.bar === 'over') idle = setTimeout(() => { if (deck.now().playing && !bar.matches(':hover')) box.setAttribute('data-idle', ''); }, 2600);
  };
  box.addEventListener('pointerdown', (e) => { type = e.pointerType; slept = box.hasAttribute('data-idle'); }, true);
  for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) box.addEventListener(e, wake);
  box.addEventListener('pointerleave', () => { if (look.bar === 'over' && deck.now().playing && type !== 'touch') box.setAttribute('data-idle', ''); });

  onLook((s) => {
    look = s;
    const want = (Array.isArray(s.controls) ? s.controls : String(s.controls).split(/[\s,]+/)).filter((k, i, all) => k === 'gap' || (parts[k] && all.indexOf(k) === i));
    // Something has to start it, by keyboard, too
    const away = s.playAt === 'cover'; // on the cover of an audio player
    if (!want.includes('play') && !o.stage && !away) want.unshift('play');
    if (away && want.includes('play')) want.splice(want.indexOf('play'), 1);
    const kids = want.map((k) => (k === 'gap' ? el('span', 'psp-gap') : parts[k]));
    if (look.progress !== 'inline' && kids.includes(seek)) { kids.splice(kids.indexOf(seek), 1); }
    if (look.progress !== 'inline' && !(o.seek && look.progress !== 'row')) kids.unshift(seek);
    const key = `${look.progress} ${want}`;
    if (bar.key !== key) { bar.key = key; bar.replaceChildren(...kids); }
    const home = o.home || (look.bar === 'over' && stage ? stage : box.main);
    if (o.home) { if (bar.parentNode !== home) home.append(bar); } else if (bar.parentNode !== home) { if (home === stage) stage.append(bar); else if (stage) stage.after(bar); else box.main.append(bar); }
    const art = artOf(s);
    for (const b of [play, sound, words, back, on, barPrev, barNext, prev, next, big]) if (b) { b.art = art; b.redo(); }
    side.chapters.t.textContent = s.chaptersName;
    side.playlist.t.textContent = s.playlistName;
    list?.setAttribute('aria-label', s.chaptersName);
    listRows?.setAttribute('aria-label', s.playlistName);
    if (pictured !== null && pictured !== `${s.chapterStills} ${s.rows === 'pills'}`) chapterList();
    time.said = '';
    seeTabs();
    draw();
    wake();
  });
  chapterList();
  function draw() {
    const s = deck.now();
    cut(s.length);
    if (blanks.length && !taking) shoot();
    // No pictures yet, because the browser held the video back or is saving data? Once it plays, there's a second try.
    if (missing && !retried && s.playing && s.time > 0.3) { retried = true; chapterList(); }
    for (const g of segs) g.fill.style.clipPath = `inset(0 ${100 - (s.length ? Math.min(1, Math.max(0, (s.time - g.from) / (g.to - g.from))) : 0) * 100}% 0 0)`;
    seek.style.setProperty('--psp-at', s.length ? Math.min(1, s.time / s.length).toFixed(4) : '0');
    play.is(s.playing ? 'pause' : 'play', s.playing ? 'Pause' : 'Play');
    const left = look.time === 'left' && s.length ? `-${clock(Math.ceil(s.length - s.time))}` : clock(s.time), right = s.length && look.time === 'both' ? ` / ${clock(s.length)}` : '';
    if (time.said !== left + right) { time.said = left + right; time.replaceChildren(left, el('i', '', right)); time.lastChild.style.fontStyle = 'normal'; }
    if (name.textContent !== (o.title || '')) name.textContent = o.title || '';
    sound.is(s.muted || !s.volume ? 'quiet' : 'loud', s.muted ? 'Turn the sound on' : 'Mute');
    if (document.activeElement !== vol) vol.value = s.muted ? 0 : Math.round(s.volume * 100);
    if (rate) rate.show(s.rate);
    if (words) { words.hidden = !deck.hasWords(); words.setAttribute('aria-pressed', String(!!s.words)); }
    const now = chapters.findLastIndex((c) => c.at <= s.time + 0.050);
    say(s.time, s.length, chapters[now]?.name);
    if (now !== at) { at = now; list?.mark(now); }
    box.toggleAttribute('data-waiting', !!s.waiting);
    if (box.hasAttribute('data-playing') !== !!s.playing) { box.toggleAttribute('data-playing', !!s.playing); wake(); }
  }
  let oops = null;
  /** Says what went wrong under the picture, with a way out */
  const fail = (text, action) => { if (text) drop(); oops?.remove(); oops = text ? el('p', 'psp-oops', `${text} `, action || '') : null; if (oops) { oops.setAttribute('role', 'alert'); box.main.append(oops); } };
  draw();
  return {
    draw, fail, bar, play,
    /** A finger on the picture wakes a sleeping bar first, and the next one pauses */
    justWoke: () => type === 'touch' && slept,
    /** The videos in the playlist: [{ name, side, still }], and which one is on */
    playlist(all, i = 0) {
      shows = all;
      playing = i;
      listRows?.remove();
      listRows = all.length > 1 ? rows(all, (k) => deck.pick(k)) : null;
      if (listRows) { listRows.setAttribute('aria-label', look.playlistName); side.playlist.p.append(listRows); listRows.mark(i); }
      seeTabs();
    },
    /** Another one is on now */
    on(i) { playing = i; listRows?.mark(i); seeTabs(); },
    /** another: they belong to another video */
    chapters(more, another) { if (another) kept.clear(); chapters = readChapters(more); drawn = ''; chapterList(); draw(); },
    stop() { drop(); sight.disconnect(); clearTimeout(idle); document.removeEventListener('fullscreenchange', seeFull); },
  };
}


/** The 11 letters YouTube calls a video by, out of any kind of YouTube link. Empty when there isn't one. */
function youTubeId(from) {
  const t = String(from || '').trim();
  if (/^[\w-]{11}$/.test(t)) return t;
  let u;
  try { u = new URL(/^[a-z]+:\/\//i.test(t) ? t : t.startsWith('//') ? `https:${t}` : `https://${t}`); } catch { return ''; }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  const id = host === 'youtu.be' ? u.pathname.split('/')[1]
    : /^youtube(-nocookie)?\.com$/.test(host) ? u.searchParams.get('v') || /^\/(?:embed|shorts|live|v)\/([\w-]{11})/.exec(u.pathname)?.[1] : '';
  return /^[\w-]{11}$/.test(id || '') ? id : '';
}

/** The name YouTube gives a playlist, out of its link. Empty when there isn't one. */
function youTubeListId(from) {
  const t = String(from || '').trim(), good = (x) => (/^(PL|UU|FL|OL)[\w-]{10,}$/.test(x || '') ? x : '');
  if (good(t)) return t;
  if (/\s/.test(t)) return '';
  let u;
  try { u = new URL(/^[a-z]+:\/\//i.test(t) ? t : `https://${t}`); } catch { return ''; }
  return /^((www|m|music)\.)?(youtube(-nocookie)?\.com|youtu\.be)$/.test(u.hostname) ? good(u.searchParams.get('list')) : '';
}
/** The videos in one, with YouTube's own titles. YouTube hands out the first 200, and private ones are left out. */
async function youTubePlaylist(from) {
  const list = youTubeListId(from);
  if (!list) throw new Error('That isn’t a link to a YouTube playlist.');
  const YT = await getApi(), seat = el('div'), away = el('div', '', seat);
  Object.assign(away.style, { position: 'fixed', left: '-9999px', top: '0', width: '200px', height: '200px' });
  away.setAttribute('aria-hidden', 'true');
  away.inert = true;
  document.body.append(away);
  let p, ids;
  try {
    ids = await new Promise((done, bad) => {
      const no = () => bad(new Error('YouTube wouldn’t open that playlist. Is it public or unlisted?'));
      const late = setTimeout(no, 15000);
      p = new YT.Player(seat, {
        width: 200, height: 200, host: 'https://www.youtube-nocookie.com', playerVars: { listType: 'playlist', list, origin: /^http/.test(location.origin) ? location.origin : undefined },
        events: {
          onError: () => { clearTimeout(late); no(); },
          onReady: () => { let i = 0; const look = () => { const got = p.getPlaylist() || []; if (got.length) { clearTimeout(late); done([...got]); } else if (i++ < 20) setTimeout(look, 250); }; look(); },
        },
      });
    });
  } finally { try { p?.destroy(); } catch { /* it never got going */ } away.remove(); }
  const out = ids.map((video) => ({ video, title: '' }));
  let i = 0;
  const work = async () => {
    while (i < out.length) {
      const x = out[i++];
      try {
        const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${x.video}`)}`);
        if (r.ok) x.title = String((await r.json()).title || ''); else if (r.status >= 400 && r.status < 500 && r.status !== 429) x.gone = true;
      } catch { /* it keeps its number instead of a name */ }
    }
  };
  await Promise.all(Array.from({ length: 6 }, work));
  return out.filter((x) => !x.gone).map(({ video, title }) => ({ video, title }));
}

// YouTube's own script. It only loads once somebody presses play.
let api;
function getApi() {
  return api ||= new Promise((done, bad) => {
    if (window.YT?.Player) return done(window.YT);
    const before = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { before?.(); done(window.YT); };
    if (document.querySelector('script[src*="youtube.com/iframe_api"]')) return;
    const s = el('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { s.remove(); api = undefined; bad(new Error('YouTube didn’t load.')); };
    document.head.append(s);
  });
}
const WHY = {
  2: 'That isn’t a video YouTube knows.', 5: 'YouTube couldn’t play this one here.', 100: 'This video was taken down or is private.',
  101: 'The owner only lets this one play on YouTube.', 150: 'The owner only lets this one play on YouTube.', 153: 'YouTube needs to see which site is asking. Open the page from a web address, and don’t hide the referrer.',
};

/**
 * A YouTube video with your colors around it and your own bar under it. No API key needed.
 * `at` is an empty box, or a YouTube <iframe> you already have.
 * One video: { video, title, chapters }. More than one: { playlist }, with your own list, lines of text (see readPlaylist),
 * or the link of a playlist on YouTube. A linked one is read when the player is nearly on screen, so it's always up to date.
 * How it looks: { look: 'paper' } and any setting from PLAIN in player-look.js.
 * YouTube's rules say nothing may cover its player, so nothing here does. A look that floats its bar puts it underneath.
 */
function youTubePlayer(at, options = {}) {
  const spot = find(at), frame = spot.tagName === 'IFRAME';
  const o = { ...options, stage: true }, single = { title: o.title, chapters: o.chapters, start: o.start };
  const listed = (from) => readPlaylist(from).map((x) => ({ ...x, id: youTubeId(x.link) })).filter((x) => x.id);
  const linked = typeof o.playlist === 'string' ? youTubeListId(o.playlist) : '';
  let items = o.playlist && !linked ? listed(o.playlist) : [], nth = 0;
  let id = youTubeId(o.video || (items.length || linked ? '' : frame ? spot.src : spot.dataset.video));
  // With a playlist and a video, the video says where to start
  if (items.length) { nth = Math.max(0, items.findIndex((x) => x.id === id)); id = items[nth].id; }
  if (!id && !linked) throw new Error(o.playlist ? 'There’s no YouTube link in that playlist.' : 'Give it a YouTube link, or the 11 letters of the video.');
  const its = () => items[nth] || single;
  if (items.length) { o.title = its().title; o.chapters = its().chapters; }
  const { box, paint, onLook } = videoPanel(o, o.title ? `Video: ${o.title}` : (frame && spot.title) || 'YouTube video', true);
  let from = Math.max(0, +(its().start ?? o.start) || 0);
  let yt = null, ready = false, opening = false, state = -1, waitFor = null, timer = 0, muted = !!o.muted, loud = 1, rate = 1, gone = false, held = false;

  const stage = el('div', 'psp-stage'), poster = el('img', 'psp-poster');
  poster.alt = '';
  poster.decoding = 'async';
  poster.loading = 'lazy';
  // Not every video has the big still, and YouTube answers with a tiny gray one when it's missing.
  let stills = [];
  const nextStill = () => { const s = stills.shift(); if (s) poster.src = s; };
  poster.addEventListener('error', nextStill);
  poster.addEventListener('load', () => { if (poster.naturalWidth <= 120) nextStill(); });
  const start = el('button', 'psp-start', poster);
  start.type = 'button';
  const hello = greet(start, onLook, () => o.title);
  /** The still picture and the names of the video that's up */
  const dress = () => {
    const mine = its().poster || (items.length ? '' : o.poster);
    stills = mine && safeUrl(mine) ? [mine] : id ? ['maxresdefault', 'hqdefault'].map((n) => `https://i.ytimg.com/vi/${id}/${n}.jpg`) : [];
    nextStill();
    start.setAttribute('aria-label', `Play the video${o.title ? `: ${o.title}` : ''}`);
    if (o.title) box.setAttribute('aria-label', `Video: ${o.title}`);
    hello();
  };
  dress();
  start.addEventListener('click', () => deck.play());
  stage.append(start);
  box.main.append(stage);
  if (frame) spot.replaceWith(box); else spot.replaceChildren(box);

  const live = () => yt && ready;
  const deck = {
    pick(i) { if (items[i]) swap(i, true); },
    play() { bar.fail(''); held = false; if (!id) { wanted = true; opening = true; bar.draw(); return; } if (live()) yt.playVideo(); else open(true); },
    pause() { held = true; if (live()) yt.pauseVideo(); bar.draw(); }, // still loading after a jump counts as paused, too
    seek(s) { if (live()) { yt.seekTo(s, true); waitFor = { at: s, until: Date.now() + 1500 }; } else waitFor = { at: s, until: Infinity }; bar.draw(); },
    mute(m) { muted = m; if (live()) { m ? yt.mute() : yt.unMute(); if (!m && !loud) deck.volume(0.5); } bar.draw(); },
    volume(n) { loud = Math.min(1, Math.max(0, n)); if (live()) yt.setVolume(Math.round(loud * 100)); bar.draw(); },
    rate(n) { rate = n; if (live()) yt.setPlaybackRate(n); bar.draw(); },
    rates() { const can = live() ? yt.getAvailablePlaybackRates() : [1]; return [1, 1.25, 1.5, 1.75, 2, 0.75].filter((r) => can.includes(r)); },
    now() {
      let time = live() ? yt.getCurrentTime() || 0 : from;
      // YouTube takes a moment to catch up after a jump. Show where it's going, not where it was.
      if (waitFor) { if (Date.now() > waitFor.until || (live() && Math.abs(time - waitFor.at) < 1)) waitFor = null; else time = waitFor.at; }
      return { time, length: (live() && yt.getDuration()) || +(items.length ? its().length : o.length) || 0, playing: !held && (state === 1 || state === 3 || opening), waiting: opening || state === 3, muted, volume: loud, rate };
    },
  };
  const bar = controls(box, onLook, deck, o);
  let wanted = false;
  const names = () => items.map((x, i) => ({ name: x.title || `Video ${i + 1}`, side: x.length ? clock(x.length) : '', still: `https://i.ytimg.com/vi/${x.id}/mqdefault.jpg` }));
  if (items.length) bar.playlist(names(), nth);
  /** Puts another video of the playlist in */
  function swap(i, play) {
    nth = i;
    ({ id } = items[i]);
    Object.assign(o, { title: items[i].title, chapters: items[i].chapters });
    from = Math.max(0, +items[i].start || 0);
    waitFor = null;
    bar.fail('');
    bar.chapters(o.chapters, true);
    bar.on(i);
    if (live() && play) { opening = true; held = false; state = -1; yt.loadVideoById({ videoId: id, startSeconds: from }); if (o.title) yt.getIframe().title = o.title; dress(); beat(); setTimeout(() => { if (opening) { opening = false; beat(); } }, 4000); return; }
    close();
    dress();
    if (play) { held = false; open(true); } else if (o.countViews) open(false);
  }
  /** A new list. The video that's on stays on, if it's still in there. */
  function refill(next) {
    if (!next.length) return;
    const same = next.findIndex((x) => x.id === id), was = !!items.length;
    items = next;
    if (same >= 0 && was) { nth = same; o.title = its().title; o.chapters = its().chapters; bar.playlist(names(), nth); bar.chapters(o.chapters); if (!live()) dress(); return; }
    bar.playlist(names(), Math.max(0, same));
    const play = wanted;
    wanted = false;
    opening = false;
    swap(Math.max(0, same), play);
  }
  const beat = () => { clearInterval(timer); if (state === 1 || state === 3) timer = setInterval(() => { if (live()) { muted = yt.isMuted(); loud = yt.getVolume() / 100; } bar.draw(); }, 200); bar.draw(); };
  const oops = (text) => {
    opening = false;
    state = -1;
    const a = el('a', '', 'Watch it on YouTube');
    a.href = id ? `https://www.youtube.com/watch?v=${id}` : `https://www.youtube.com/playlist?list=${linked}`;
    a.target = '_blank';
    a.rel = 'noopener';
    bar.fail(text, a);
    beat();
  };
  /** Takes YouTube's player away and puts the still picture back */
  const close = () => { clearInterval(timer); try { yt?.destroy(); } catch { /* it never finished loading */ } stage.querySelector('.psp-yt')?.remove(); yt = null; ready = false; opening = false; state = -1; waitFor = null; start.hidden = false; bar.draw(); };

  /** go: play right away. Without it YouTube shows its own play button, the only one that counts as a view. */
  async function open(go) {
    if (opening) return;
    opening = true;
    bar.draw();
    let YT;
    try { YT = await getApi(); } catch (e) { return oops(`${e.message} An ad blocker or the connection may be in the way.`); }
    if (gone) return;
    close();
    opening = go;
    const seat = el('div');
    stage.append(el('div', 'psp-yt', seat));
    start.hidden = true;
    yt = new YT.Player(seat, {
      videoId: id, width: '100%', height: '100%', host: 'https://www.youtube-nocookie.com',
      playerVars: { autoplay: go ? 1 : 0, controls: 0, playsinline: 1, rel: 0, disablekb: 1, fs: 0, start: Math.floor(from) || undefined, cc_load_policy: o.captions ? 1 : undefined, cc_lang_pref: o.language, hl: o.language, origin: /^http/.test(location.origin) ? location.origin : undefined },
      events: {
        onReady() {
          ready = true;
          if (o.title) yt.getIframe().title = o.title;
          if (muted) yt.mute();
          if (loud !== 1) yt.setVolume(Math.round(loud * 100));
          if (waitFor) { yt.seekTo(waitFor.at, true); waitFor.until = Date.now() + 1500; }
          if (!go) { bar.draw(); return; }
          yt.playVideo();
          // Some phones want a second tap. Then YouTube's own button shows, and that one works.
          setTimeout(() => { if (opening) { opening = false; beat(); } }, 4000);
        },
        onStateChange(e) {
          state = e.data;
          if (state === 1) { opening = false; held = false; speakUp(box); }
          if (state === 0 && items[nth + 1] && o.next !== false) { swap(nth + 1, true); return; }
          if (state === 0 && o.after !== 'youtube') { close(); beat(); if (o.countViews) open(false); else start.focus({ preventScroll: true }); return; }
          beat();
        },
        onPlaybackRateChange(e) { rate = e.data; bar.draw(); },
        onError(e) { close(); oops(WHY[e.data] || 'YouTube couldn’t play this one.'); },
      },
    });
  }
  const others = (e) => { if (e.detail !== box) deck.pause(); };
  document.addEventListener(SAY, others);
  // A playlist on YouTube: look what's in it, once the player is nearly on screen
  const readOn = () => youTubePlaylist(linked).then((l) => { if (!gone) refill(listed(l)); }, (e) => { if (!gone) { wanted = false; oops(e.message); } });
  const nearList = linked ? new IntersectionObserver(([e]) => { if (e.isIntersecting) { nearList.disconnect(); readOn(); } }, { rootMargin: '400px' }) : null;
  nearList?.observe(box);
  // To count views, YouTube's player has to be there before the click. It still waits until the video is nearly on screen.
  const near = o.countViews && id ? new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); if (!yt) open(false); } }, { rootMargin: '200px' }) : null;
  near?.observe(box);
  return {
    play: deck.play, pause: deck.pause, seek: deck.seek,
    /** The video that's up, and its place in the playlist */
    get id() { return id; },
    get index() { return nth; },
    pick: deck.pick,
    /** YouTube's own player object, once it's playing: https://developers.google.com/youtube/iframe_api_reference */
    get player() { return live() ? yt : null; },
    set({ playlist, ...next }) {
      if (items.length) { delete next.chapters; delete next.title; }
      Object.assign(o, next);
      paint(next);
      if (playlist !== undefined && !linked && items.length) refill(listed(playlist));
      if ('title' in next) dress();
      if ('chapters' in next || 'list' in next) bar.chapters(o.chapters);
    },
    stop() { gone = true; near?.disconnect(); nearList?.disconnect(); close(); bar.stop(); document.removeEventListener(SAY, others); if (frame) box.replaceWith(spot); else box.remove(); },
  };
}

/** Every YouTube embed on the page, all at once. Gives back the players. */
function skinYouTubeEmbeds(options = {}, inside = document) {
  return [...inside.querySelectorAll('iframe[src*="youtube.com/embed/"], iframe[src*="youtube-nocookie.com/embed/"]')]
    .filter((f) => youTubeId(f.src) && !f.closest('.psp')).map((f) => youTubePlayer(f, { ...options }));
}

return { playerLooks, youTubeId, youTubeListId, youTubePlaylist, youTubePlayer, skinYouTubeEmbeds };
});
