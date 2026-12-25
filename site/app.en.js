(() => {
'use strict';
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const mk = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STACK = matchMedia('(hover: none) and (pointer: coarse), (max-width: 559px)');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ez = (v) => v * v * (3 - 2 * v);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let holding = false;
const IMGS = new Proxy({}, { get: (_, k) => `/site/img/${String(k)}.webp` });
$$('img').forEach((im) => { im.draggable = false; });
/* 换语言：记住选择，并停在同一个板块 */
$$('.lang').forEach((a) => a.addEventListener('click', () => { try { localStorage.setItem('portfolio-locale', a.hreflang); } catch {} const c = ['study', 'contact', 'off', 'lead', 'work'].find((id) => { const r = document.getElementById(id).getBoundingClientRect(); return r.top < innerHeight * .5 && r.bottom > 0; }); a.href = a.getAttribute('href').split('#')[0] + (c ? '#' + c : ''); }));
addEventListener('dragstart', (e) => e.preventDefault());
const probe = mk('<i class="probe"></i>'); document.body.append(probe);
const unit = () => probe.getBoundingClientRect().width / 100;
/* 从 0 到 1 走一遍 */
const run01 = (ms, f, done) => { let t0 = 0; const g = (t) => { t0 ||= t; const q = clamp((t - t0) / ms, 0, 1); f(q); if (q < 1) requestAnimationFrame(g); else done?.(); }; requestAnimationFrame(g); };

/* ───── 提示条 ───── */
const toastEl = $('.toast'); let toastT;
const toast = (t) => { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2400); };
$$('[data-toast]').forEach((b) => b.addEventListener('click', () => toast(b.dataset.toast)));
const MAIL = 'chen-zm25@mails.tsinghua.edu.cn';
const copyMail = async () => {
  try { await navigator.clipboard.writeText(MAIL); } catch {
    const a = mk('<textarea style="position:fixed;opacity:0"></textarea>'); a.value = MAIL; document.body.append(a); a.select(); document.execCommand('copy'); a.remove();
  }
  toast(innerWidth < 560 ? 'Email copied' : 'Email copied: ' + MAIL);
};
document.addEventListener('click', (e) => { if (e.target.closest('.mail')) copyMail(); });

/* ───── 导航和随手可点的简历 ───── */
const nav = $('.nav'), cvp = $('.cvp'), endEl = $('.end'); let lastY = scrollY;
const onScroll = () => {
  const y = scrollY, past = y > innerHeight * .6; nav.classList.toggle('bg', y > 300);
  if (Math.abs(y - lastY) > 6) { nav.classList.toggle('up', y > 300 && y > lastY); lastY = y; }
  cvp.classList.toggle('on', past && nav.classList.contains('up') && endEl.getBoundingClientRect().top > innerHeight * .7);
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();
$$('.nav a.h').forEach((a) => a.addEventListener('click', () => { const f = () => { nav.classList.add('up'); onScroll(); }; 'onscrollend' in window ? addEventListener('scrollend', f, { once: true }) : setTimeout(f, 1000); }));

/* ───── 首屏：像在话筒前把话说出来 ───── */
const hero = $('.hero'), say = $('.say');
const LINES = [['I’d rather build with AI ', 'than talk about it.'], ['From know it all ', 'to learn it all.'], ['I collect how cities live, ', 'not fridge magnets.']];
let li = 0, talkId = 0, talkT = 0;
const speak = async (k) => {
  const id = ++talkId, txt = LINES[k].join('');
  say.innerHTML = LINES[k].map((l) => '<span style="display:inline-block">' + [...l].map((c) => c === ' ' ? '&nbsp;' : `<i>${c}</i>`).join('') + '</span>').join('');
  say.setAttribute('aria-label', txt);
  const cs = $$('i', say);
  if (calm) { cs.forEach((c) => c.classList.add('in')); return; }
  hero.classList.add('talk');
  for (const c of cs) { if (id !== talkId) return; c.classList.add('in'); await wait('，。、'.includes(c.textContent) ? 230 : 62); }
  if (id === talkId) hero.classList.remove('talk');
};
const nextLine = () => { li = (li + 1) % LINES.length; speak(li); };
/* 自己把三句说完一轮，回到第一句就停；点他，他接着说 */
const round = (n) => { talkT = setTimeout(() => { if (scrollY < innerHeight * .5) nextLine(); if (n > 1) round(n - 1); }, 6500); };
setTimeout(() => { speak(0); if (!calm) round(3); }, calm ? 0 : 350);
$('.pic').addEventListener('click', () => { clearTimeout(talkT); nextLine(); });

/* ───── 横滑长幅 ───── */
const strips = $$('.strip').map((el) => {
  const track = $('.track', el), slides = $$('.slide', el), cards = slides.map((s) => $('.card', s));
  const tabs = $$('.tab', el), tl = $('.tabs', el), prev = $('.prev', el), next = $('.next', el), last = slides.length - 1, subs = [];
  let i = -1, x = -1, raf = 0, anim = 0, goal = 0, d = null, press = null, dragged = -1e3, ov = 0, touched = false, fades = [];
  const step = () => slides[1].offsetLeft - slides[0].offsetLeft;
  const sync = () => slides.forEach((s, k) => { s.inert = !STACK.matches && k !== i; });
  const set = (n) => {
    if (n === i) return; i = n; if (!STACK.matches) cards.forEach((c, k) => { if (k !== n && c.classList.contains('open')) toggleSheet(c, false); });
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === n); t.tabIndex = k === n ? 0 : -1; });
    prev.disabled = n === 0; next.disabled = n === last; sync();
  };
  const paint = () => {
    raf = 0;
    if (STACK.matches) { if (i < 0) set(0); cards.forEach((c) => { c.style.transform = ''; }); fades.flat().forEach((e) => { e.style.opacity = ''; }); return; }
    const v = track.scrollLeft / step(); if (!isFinite(v)) return;
    if (v !== x) {
      x = v; tl.style.setProperty('--s', x);
      cards.forEach((c, k) => { const a = Math.min(1, Math.abs(k - x)), o = clamp(1 - 1.15 * a, 0, 1); c.style.transform = a < .002 ? '' : `scale(${1 - .03 * a})`; fades[k]?.forEach((e) => { e.style.opacity = o > .995 ? '' : o; }); });
      prev.style.scale = next.style.scale = clamp(1 - Math.abs(x - Math.round(x)) * 9, 0, 1);
      subs.forEach((f) => f(x));
    }
    set(clamp(Math.round(x), 0, last));
  };
  const req = () => { if (!raf) raf = requestAnimationFrame(paint); };
  track.addEventListener('scroll', req, { passive: true });
  const stop = () => { cancelAnimationFrame(anim); anim = 0; };
  const rest = () => { anim = 0; track.classList.remove('free'); };
  /* 临界阻尼：接住松手那一下的速度，停得稳 */
  const W = .0105;
  const glide = (to, v0 = 0) => {
    stop(); const from = track.scrollLeft; track.classList.add('free');
    if (calm || Math.abs(to - from) < 1) { track.scrollLeft = to; rest(); return; }
    const A = from - to, B = v0 + W * A; let t0 = 0;
    const f = (t) => { t0 ||= t - 8; const s = t - t0, p = to + (A + B * s) * Math.exp(-W * s); if (s < 1500 && Math.abs(p - to) > .5) { track.scrollLeft = p; anim = requestAnimationFrame(f); } else { track.scrollLeft = to; rest(); } };
    anim = requestAnimationFrame(f);
  };
  const pull = (v) => { ov = v; slides.forEach((s) => { s.style.translate = v ? v + 'px 0' : ''; }); };
  const back = () => { stop(); const from = ov; let t0 = 0; const f = (t) => { t0 ||= t - 8; const s = t - t0, p = from * (1 + W * s) * Math.exp(-W * s); if (Math.abs(p) > .5) { pull(p); anim = requestAnimationFrame(f); } else { pull(0); rest(); } }; anim = requestAnimationFrame(f); };
  const go = (n) => {
    goal = clamp(n, 0, last); touched = true; if (ov) pull(0);
    const r = el.getBoundingClientRect(); if (r.top < -60 && cards[goal].offsetHeight > innerHeight - 90) scrollTo({ top: scrollY + r.top, behavior: calm ? 'auto' : 'smooth' });
    glide(goal * step());
  };
  const cur = () => (anim ? goal : i);
  prev.addEventListener('click', () => go(cur() - 1)); next.addEventListener('click', () => go(cur() + 1));
  tabs.forEach((t, k) => t.addEventListener('click', () => go(k)));

  /* 鼠标拖：动了 6 像素才算拖，按一下不会打断滑动 */
  track.addEventListener('pointerdown', (e) => {
    press = e.target === track ? { n: cur() } : null;
    if (e.pointerType !== 'mouse' || e.button || STACK.matches || e.target.closest('.line,.sheet')) return;
    d = { x: e.clientX, l: 0, n: 0, v: 0, lx: e.clientX, lt: performance.now(), on: false };
  });
  track.addEventListener('mousedown', (e) => { if (!e.target.closest('button,a,.line,.sheet')) e.preventDefault(); });
  const up = () => {
    if (!d) return; const o = d; d = null; if (!o.on) return; dragged = performance.now(); holding = false;
    if (performance.now() - o.lt > 90) o.v = 0;
    const p = track.scrollLeft / step(), moved = track.scrollLeft - o.l, dir = o.v < 0 ? 1 : -1; let n = o.n;
    if (Math.abs(o.v) > .35) { if (!moved || Math.sign(moved) === dir) n += dir; } else if (Math.abs(p - o.n) > .22) n += Math.sign(p - o.n);
    goal = clamp(n, 0, last); if (ov) back(); else glide(goal * step(), -clamp(o.v, -4, 4));
  };
  addEventListener('pointermove', (e) => {
    if (!d) return; if (!e.buttons) { up(); return; }
    if (!d.on) { if (Math.abs(e.clientX - d.x) < 6) return; stop(); d.x = e.clientX; d.l = track.scrollLeft - Math.sign(ov) * Math.abs(ov) / .28; d.n = clamp(Math.round(track.scrollLeft / step()), 0, last); d.on = true; touched = true; holding = true; track.classList.add('free'); getSelection()?.removeAllRanges(); }
    const now = performance.now(); if (now > d.lt) { d.v = .7 * d.v + .3 * ((e.clientX - d.lx) / (now - d.lt)); d.lx = e.clientX; d.lt = now; }
    const max = last * step(), want = d.l - (e.clientX - d.x); track.scrollLeft = clamp(want, 0, max); pull((want < 0 ? -want : want > max ? max - want : 0) * .28);
  });
  addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('blur', up);
  track.addEventListener('click', (e) => {
    if (performance.now() - dragged < 80) { e.preventDefault(); e.stopPropagation(); return; }
    if (STACK.matches || !e.detail || !press || e.target !== track) return;
    const r = slides[i].getBoundingClientRect(); if (e.clientX > r.right) go(press.n + 1); else if (e.clientX < r.left) go(press.n - 1);
  }, true);
  /* 触控板走浏览器自带的跟手滑动；带格子的滚轮横着一格就翻一张；竖着滚永远是滚页面 */
  let wt = 0, notch = true;
  track.addEventListener('wheel', (e) => {
    if (STACK.matches) return; const side = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!side) { if (e.deltaX && e.cancelable && !e.ctrlKey && !e.target.closest('.sheet')) { e.preventDefault(); scrollBy({ top: e.deltaY, behavior: 'instant' }); } return; }
    touched = true; const now = performance.now(); if (now - wt > 260) notch = true; wt = now;
    if (!e.wheelDeltaX || e.wheelDeltaX % 120) notch = false;
    if (notch) { e.preventDefault(); if (!anim) go(i + Math.sign(e.deltaX)); return; }
    if (anim) { stop(); if (ov) pull(0); rest(); }
  }, { passive: false });
  tl.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = clamp(cur() + (e.key === 'ArrowRight' ? 1 : -1), 0, last); go(n); tabs[n].focus({ preventScroll: true }); e.preventDefault(); e.stopPropagation(); } });

  /* 第一次看到：旁边那张往里探一下 */
  const hint = () => { if (!touched && !calm && !STACK.matches && i === 0 && !d) { el.classList.add('nudge'); setTimeout(() => el.classList.remove('nudge'), 1100); } };
  const re = () => { if (!STACK.matches) { stop(); pull(0); track.classList.add('free'); track.scrollLeft = Math.max(0, i) * step(); track.classList.remove('free'); } x = -1; sync(); req(); };
  addEventListener('resize', re); STACK.addEventListener('change', re); paint(); sync();
  return { el, track, slides, cards, go, cur, hint, on: (f) => { subs.push(f); f(Math.max(0, x)); }, ready: () => { fades = slides.map((s) => $$('[data-f]', s)); x = -1; paint(); }, get x() { return Math.max(0, x); } };
});
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const all = $$('.card.open'), c = document.activeElement?.closest?.('.card.open') || all.find((q) => { const r = q.getBoundingClientRect(); return r.top < innerHeight / 2 && r.bottom > innerHeight / 2; }) || all[0];
    if (c) toggleSheet(c, false); return;
  }
  if ((e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') || e.metaKey || e.ctrlKey || e.altKey || STACK.matches) return;
  if (e.target.closest?.('input,textarea,[data-keys]')) return;
  const mid = innerHeight / 2, s = strips.find((q) => { const r = q.track.getBoundingClientRect(); return r.top < mid && r.bottom > mid; });
  if (s) { s.go(s.cur() + (e.key === 'ArrowRight' ? 1 : -1)); e.preventDefault(); }
});

/* ───── 「怎么做到的」 ───── */
function toggleSheet(card, on) {
  const sh = $('.sheet', card); if (!sh) return; card.classList.toggle('open', on);
  $('.front', card).inert = on; sh.inert = !on;
  if (on) {
    $('.x', sh).focus({ preventScroll: true }); sh.scrollTop = 0;
    const b = card.getBoundingClientRect().bottom, top = b - sh.offsetHeight, dy = b > innerHeight ? Math.min(b - innerHeight + 16, top - 80) : top < 70 && card.getBoundingClientRect().top < 0 ? top - 80 : 0;
    if (dy) scrollBy({ top: dy, behavior: calm ? 'auto' : 'smooth' });
  } else if (sh.contains(document.activeElement) || document.activeElement === document.body) $('button.more', card)?.focus({ preventScroll: true });
}
$$('.card').forEach((c) => { const sh = $('.sheet', c); if (!sh) return; sh.inert = true; $('button.more', c).addEventListener('click', () => toggleSheet(c, true)); $('.x', sh).addEventListener('click', () => toggleSheet(c, false)); $('.scrim', c).addEventListener('click', () => toggleSheet(c, false)); });
/* 弹层里的小画 */
{
  const I = '#0b1a2b', O = '#e5562a', P = '#c5d5e5', svg = (h, w = 320) => `<svg viewBox="0 0 ${w} 112" aria-hidden="true" stroke-width="5">${h}</svg>`, rep = (n, f) => Array.from({ length: n }, (_, k) => f(k)).join('');
  const star = (x, y, r, c) => `<path fill="${c}" d="M${rep(10, (k) => { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? r * .45 : r; return `${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}${k < 9 ? 'L' : 'Z'}`; })}"/>`;
  const man = (x, y, c, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><circle r="11"/><path d="M-17 40a17 24 0 0 1 34 0z"/></g>`;
  const V = {
    dots: svg(rep(100, (k) => `<circle cx="${10 + (k % 20) * 15.5}" cy="${14 + Math.floor(k / 20) * 21}" r="5.6" fill="${k % 20 > 7 && k % 20 < 12 ? O : P}"/>`)),
    lanes: svg(`<path stroke="${I}" d="M14 34H206M14 86H290"/>${[14, 110, 206].map((x) => `<circle cx="${x}" cy="34" r="10" fill="#fff" stroke="${I}"/>`).join('')}${[14, 106, 198, 290].map((x) => `<circle cx="${x}" cy="86" r="10" fill="#fff" stroke="${I}"/>`).join('')}<path stroke="${I}" d="M206 34V2M290 86V50"/><path fill="${O}" d="M208 2h34l-9 10 9 10h-34zM292 48h28l-8 9 8 9h-28z"/>`, 330),
    cells: svg(rep(14, (k) => `<g transform="translate(${2 + (k % 7) * 46} ${8 + Math.floor(k / 7) * 50})"><rect width="38" height="42" rx="9" fill="${k === 13 ? O : I}"/><path stroke="#fff" d="M11 21l6 7 11-14"/></g>`), 324),
    shop: svg(`<path fill="#fff" stroke="${I}" d="M24 50v56h112V50"/><path fill="${O}" d="M14 14h26v30a13 13 0 0 1-26 0zM66 14h26v30a13 13 0 0 1-26 0zM118 14h28v30a14 13 0 0 1-28 0z"/><path fill="${P}" d="M40 14h26v30a13 13 0 0 1-26 0zM92 14h26v30a13 13 0 0 1-26 0z"/><path fill="${I}" d="M66 106V74h28v32z"/><circle cx="222" cy="52" r="34" stroke="${I}" fill="#fff"/><path stroke="${I}" stroke-width="9" d="M247 77l25 26"/><path stroke="${O}" d="M208 60l10-12 9 8 11-16"/>`),
    steps: svg(`<path stroke="${I}" d="M44 92H276"/>${[44, 160, 276].map((x, k) => `<circle cx="${x}" cy="92" r="11" fill="#fff" stroke="${I}"/><path fill="${k === 1 ? O : I}" d="M${x - 36} 12a8 8 0 0 1 8-8h56a8 8 0 0 1 8 8v32a8 8 0 0 1-8 8h-20l-8 13-8-13h-20a8 8 0 0 1-8-8z"/><path stroke="#fff" d="M${x - 18} 22h36M${x - 18} 35h20"/>`).join('')}`),
    phone: svg(`<rect x="4" y="4" width="216" height="104" rx="15" fill="#fff" stroke="${I}"/><path fill="${P}" d="M20 20h184v22H20zM20 52h54v42H20zM84 52h54v42H84zM150 52h54v42h-54z"/>${[[46, 31], [186, 31], [47, 74], [111, 74], [177, 74]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="${O}" stroke="#fff"/>`).join('')}`, 226),
    arc: svg(`<path stroke="${P}" stroke-width="6" stroke-dasharray="1 14" d="M24 96C70 2 240 2 292 96"/><circle cx="24" cy="96" r="11" fill="#fff" stroke="${I}"/><circle cx="292" cy="96" r="13" fill="${O}"/><path fill="${I}" d="M130 12l66 16-66 16 9-16z"/>`),
    guide: svg(`<path stroke="${I}" d="M52 64V6"/><path fill="${O}" d="M54 4h44l-11 12 11 12H54z"/>${man(28, 62, I, 1.15)}${[104, 148, 192, 236, 280].map((x) => man(x, 70, P)).join('')}`),
    papers: svg(rep(22, (k) => `<rect x="${4 + k * 13}" y="${18 + (k % 2) * 4}" width="40" height="78" rx="6" fill="${k === 21 ? O : '#fff'}" stroke="${I}" stroke-width="3"/>`) + `<path stroke="#fff" d="M288 42h18M288 56h18M288 70h10"/>`, 324),
    cable: svg(`<path stroke="${I}" d="M4 40L300 4"/><path stroke="${I}" d="M150 23v24"/><rect x="104" y="47" width="92" height="58" rx="13" fill="${P}" stroke="${I}"/><path stroke="${I}" d="M104 74h92"/><path stroke="${O}" stroke-width="11" d="M236 52l40 40M276 52l-40 40"/>`),
    chat: '<div class="chat"><span>Tomorrow: rain in Interlaken. Zermatt is clear. Swap the days?</span><span>Yes, swap them.</span></div>',
    ok: svg(`<rect x="4" y="4" width="118" height="104" rx="13" fill="#fff" stroke="${I}"/><path stroke="${P}" stroke-width="8" d="M24 30h78M24 52h78M24 74h46"/><path stroke="${I}" stroke-dasharray="1 12" d="M140 56h44"/><circle cx="238" cy="56" r="42" fill="${O}"/><path stroke="#fff" stroke-width="9" d="M219 57l13 15 26-31"/>`, 284),
    count: svg(rep(8, (k) => `<rect x="${4 + k * 31}" y="4" width="23" height="23" rx="5" fill="${I}"/>`) + rep(10, (k) => `<circle cx="${15 + k * 31}" cy="56" r="11.5" fill="#75aee3"/>`) + rep(5, (k) => star(16 + k * 31, 97, 15, O)), 320),
    team: svg(`${man(20, 58, I)}${man(64, 58, P)}${man(108, 58, P)}<path stroke="${O}" d="M144 70h40M172 58l14 12-14 12"/><path fill="${I}" d="M262 4l58 104H204z"/><path fill="${O}" d="M262 44l22 64h-44z"/>`),
    pick: svg([['#75aee3', 210], ['#75aee3', 150], [O, 250]].map(([c, w], k) => `<rect x="4" y="${6 + k * 37}" width="300" height="24" rx="12" fill="${P}"/><rect x="4" y="${6 + k * 37}" width="${w}" height="24" rx="12" fill="${c}"/><circle cx="${w}" cy="${18 + k * 37}" r="15" fill="#fff" stroke="${I}"/>`).join('')),
    sub: svg(`<rect x="4" y="4" width="216" height="104" rx="14" fill="${I}"/>${rep(17, (k) => { const q = [10, 22, 34, 16, 42, 28][k % 6]; return `<path stroke="#fff" d="M${28 + k * 10.500} ${40 - q / 2}v${q}"/>`; })}<rect x="34" y="74" width="156" height="20" rx="10" fill="${O}"/>`, 224),
    ask: svg(rep(13, (k) => man(18 + (k % 7) * 46 + (k > 6 ? 23 : 0), k > 6 ? 72 : 14, k % 5 === 2 ? O : k % 2 ? '#75aee3' : I, .78))),
    days: svg(rep(10, (k) => `<rect x="${4 + (k % 5) * 62}" y="${6 + Math.floor(k / 5) * 54}" width="48" height="44" rx="9" fill="${k === 9 ? O : k ? P : I}"/>`)),
    fire: svg(`<rect x="10" y="22" width="112" height="72" rx="30" fill="#dceaf7" stroke="${I}" stroke-width="8"/><rect x="154" y="22" width="112" height="72" rx="30" fill="#dceaf7" stroke="${I}" stroke-width="8"/><path stroke="${I}" stroke-width="8" d="M122 48q16-15 32 0"/><path fill="${O}" d="M210 80c-24 0-26-24-8-42 0 10 6 12 10 6 16 14 20 36-2 36z"/><path stroke="${I}" d="M44 50h44M44 66h28"/>`, 280),
    web: svg(`<rect x="4" y="4" width="190" height="104" rx="14" fill="#fff" stroke="${I}"/><path stroke="${I}" d="M4 30h190"/><path fill="${P}" d="M22 46h70v44H22z"/><path stroke="${P}" stroke-width="8" d="M108 52h66M108 70h66"/><path fill="${O}" d="M150 62l46 20-20 6-8 19z"/>`, 204),
    glass: svg(`<rect x="14" y="26" width="108" height="66" rx="29" fill="#dceaf7" stroke="${I}" stroke-width="8"/><rect x="156" y="26" width="108" height="66" rx="29" fill="#dceaf7" stroke="${I}" stroke-width="8"/><path stroke="${I}" stroke-width="8" d="M122 50q17-15 34 0M14 46L2 36M264 46l14-10"/><circle cx="238" cy="26" r="9" fill="${O}"/>`, 282),
  };
  $$('.sheet [data-v]').forEach((e) => { e.innerHTML = V[e.dataset.v]; });
}

/* ───── 每张进场时才开始动 ───── */
const enter = new Map(), leave = new Map();
const seen = new IntersectionObserver((es) => es.forEach((e) => {
  const q = e.intersectionRect, z = e.boundingClientRect, on = q.width > z.width * .6 && q.height >= Math.min(z.height * .58, innerHeight * .46);
  if (on === !!e.target._on) return; e.target._on = on; (on ? enter : leave).get(e.target)?.();
}), { threshold: [0, .1, .2, .3, .4, .5, .58, .7, .85] });
const add = (m, el, f) => { const o = m.get(el); m.set(el, o ? () => { o(); f(); } : f); };
const onView = (el, a, b) => { add(enter, el, a); if (b) add(leave, el, b); seen.observe(el); };

/* 1 画布：生成完还能接着改 */
let placeHead = () => {};
{
  const s = $('.tx'), cv = $('.cv', s), st = $('.stg', cv), cap = $('.cap', cv), dock = $('.dock', cv), kn = $('.kn b', cv), tip = $('.tip', cv);
  const ic = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const T = [
    ['light', 'Relight', 'You choose where the light comes from', '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19"/>'],
    ['color', 'Color', 'New mood, no need to regenerate', '<path d="M12 3s7 7.2 7 11.5A7 7 0 0 1 5 14.500C5 10.200 12 3 12 3z"/>'],
    ['mask', 'Mask', 'Change only what is inside the ring', '<circle cx="12" cy="12" r="8.500" stroke-dasharray="3 4"/><circle cx="12" cy="12" r="2.500"/>'],
    ['cam', 'Camera', 'Pick a lens like a real camera', '<path d="M3 7h12v11H3zM15 11l6-3.500v10L15 14"/>'],
    ['crop', 'Crop', 'Try another framing', '<path d="M6 2v16h16M2 6h16v16"/>'],
    ['tone', 'Tone', 'Tune lights and shadows apart', '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 8h7M12 13h8M12 18h5"/>'],
    ['cut', 'Frame', 'Pull one frame out of a video', '<path d="M3 5h18v14H3zM3 9.500h18M8 5v4.500M13 5v4.500M18 5v4.500"/>'],
    ['mus', 'Music', 'Give the film a soundtrack', '<path d="M9 18V5l11-2v13"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="17.500" cy="16" r="2.500"/>']];
  const bt = T.map(([k, n, , d], i) => { const b = mk(`<button type="button">${ic(d)}<span>${n}</span></button>`); $('.tools', dock).append(b); b.addEventListener('click', () => { hand(); set(i); }); return b; });
  $('.wv2', st).innerHTML = Array.from({ length: 40 }, (_, k) => `<i style="--k:${k};--a:${[26, 44, 62, 38, 74, 50, 90, 64, 42, 96, 58, 34][k % 12]}"></i>`).join('');
  let cur = -1, own = false, T1 = 0, raf = 0, ptr = false, t0 = 0;
  const xy = (x, y) => { st.style.setProperty('--x', x + '%'); st.style.setProperty('--y', y + '%'); };
  const orbit = (t) => { raf = 0; if (!s._on || !(cur === 0 || cur === 2)) return; if (!ptr) { t0 ||= t; const q = (t - t0) / 1000; cur ? xy(26 + 20 * Math.sin(q * .9), 34 + 8 * Math.cos(q * .7)) : xy(50 + 34 * Math.sin(q * 1.1), 26 + 12 * Math.cos(q * .8)); } raf = requestAnimationFrame(orbit); };
  const set = (i) => { cur = i; cv.className = 'cv m-' + T[i][0]; cap.textContent = T[i][2]; bt.forEach((b, k) => b.classList.toggle('on', k === i)); kn.style.left = (i + .5) / T.length * 100 + '%'; t0 = 0; if (calm) xy(62, 28); else if (!raf) raf = requestAnimationFrame(orbit); };
  const hand = () => { own = true; clearTimeout(T1); };
  st.addEventListener('pointermove', (e) => { if (holding) return; const r = st.getBoundingClientRect(); ptr = true; xy((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100); });
  st.addEventListener('pointerleave', () => { ptr = false; t0 = 0; });
  tip.addEventListener('click', () => { hand(); set((cur + 1) % T.length); });
  const auto = (i, n) => { if (own || !s._on) return; set(i); if (n) T1 = setTimeout(() => auto((i + 1) % T.length, n - 1), 2300); };
  set(0);
  if (!calm) { let left = T.length; onView(s, () => { if (!own && left) { T1 = setTimeout(() => { auto(0, T.length); left = 0; }, 2600); } if (!raf) raf = requestAnimationFrame(orbit); }, () => { clearTimeout(T1); if (!own) { left = left || 0; } }); }
}

/* 像放 PPT：一段一段出来；点一下卡片就全部显示 */
const count = (el, to, f) => run01(850, (q) => { el.textContent = f(Math.round(to * (1 - Math.pow(1 - q, 3)))); });
const present = (s, steps, gap = 330) => {
  const G = steps.map((q) => (Array.isArray(q) ? q : [q]).flatMap((k) => typeof k === 'string' ? $$(k, s) : typeof k === 'function' ? [] : [k]));
  const fn = steps.map((q) => (Array.isArray(q) ? q.find((k) => typeof k === 'function') : null)); let at = 0, T = 0, go = false;
  if (calm) return { rest: () => {} };
  G.flat().forEach((e) => e.classList.add('pz'));
  const one = (i, quick) => { G[i].forEach((e) => { if (e.classList.contains('pz')) { e.classList.remove('pz'); if (!quick) e.classList.add('pin'); } }); if (!quick) fn[i]?.(); };
  const next = () => { if (at >= G.length) return; one(at++); T = setTimeout(next, gap); };
  const all = () => { clearTimeout(T); while (at < G.length) one(at++, true); };
  onView(s, () => { if (go) return; go = true; T = setTimeout(next, 120); });
  s.addEventListener('pointerdown', () => { if (go) all(); }); s.addEventListener('focusin', all);
  return { all };
};

/* 2 Shopee */
let rollTo = () => {}, rolled = 0;
{
  const s = $('.sp'), p = $('.path', s), N = ['Data', 'Sync', 'Review', 'Design', 'Tech', 'Live'];
  const st = N.map((n, k) => { const e = mk(`<div class="st${k ? k === 5 ? ' z' : '' : ' a'}" style="--x:${k / 5}"><i></i><b data-f>${n}</b></div>`); p.append(e); return e; });
  p.append(mk('<div class="ball"><i></i></div>'));
  const g = (v) => { rolled = v; p.style.setProperty('--g', v); st.forEach((e, k) => e.classList.toggle('ok', v >= k / 5 - .004)); rollTo(); };
  const tk = $('.tk', s), bar = $('.bar', tk), go = $('.tk>.go', s); let ph = 0, own = false, T = 0, did = calm;
  const state = (n) => { ph = n; tk.className = 'tk p' + n; bar.style.setProperty('--v', [0, 36, 36, 100, 100][n]); go.textContent = ['Claim task', 'Do the task', 'Do the task', 'Get reward', ''][n]; go.inert = n === 2 || n === 4; $('.pop', tk).inert = n !== 2; $('.win', tk).inert = n !== 4; };
  state(calm ? 4 : 0); g(calm ? 1 : 0);
  const step1 = () => { state(1); T = setTimeout(() => { if (ph === 1) state(2); }, calm ? 0 : 1250); };
  const hand = () => { own = true; clearTimeout(T); };
  tk.addEventListener('pointerdown', hand); tk.addEventListener('keydown', hand);
  go.addEventListener('click', () => { hand(); if (ph === 0) step1(); else if (ph === 1) state(2); else if (ph === 3) state(4); });
  $('.pop .go', tk).addEventListener('click', () => { hand(); state(3); }); $('.again', tk).addEventListener('click', () => { hand(); state(0); });
  /* 球到「上线」，数字才一个个出来 */
  const nb = ['.a', '.b1', '.b2', '.more'].map((q) => $('.nums ' + q, s)); let out = calm; if (!calm) nb.forEach((e) => e.classList.add('pz'));
  const numIn = (quick) => { if (out) return; out = true; nb.forEach((e, k) => setTimeout(() => { e.classList.remove('pz'); e.classList.add('pin'); const t = k < 3 && $('b', e).lastChild; if (t && !quick) { const v = [30, 17, 10][k]; count(t, v, (n) => (k < 2 ? '+' : '') + n + '%'); } }, quick ? 0 : k * 380)); };
  s.addEventListener('pointerdown', () => { if (did) numIn(true); });
  /* 球滚到「上线」，任务卡自己走一遍 */
  const show = () => { if (own || !s._on || ph === 4) return; const nx = [1, 2, 3, 4][ph]; state(nx); T = setTimeout(show, [0, 1300, 1700, 1200, 0][nx]); };
  let rolling = false;
  onView(s, () => { if (did) { if (!own && ph < 4 && !calm && !rolling) T = setTimeout(show, 900); return; } did = rolling = true; run01(2100, (q0) => { const q = clamp((q0 - .1) / .9, 0, 1), k = Math.min(4, Math.floor(q * 5)), w = clamp((q * 5 - k) / .72, 0, 1); g(q >= 1 ? 1 : (k + (1 - Math.pow(1 - w, 3))) / 5); }, () => { rolling = false; numIn(); T = setTimeout(show, 1500); }); }, () => clearTimeout(T));
}

/* 3 一只大表 */
{
  const s = $('.tr3'), S = strips[0], box = $('.clk', s), rows = $('.rows', s), C = 2 * Math.PI * 39;
  const D = [[7, '~7 hours a week', 'VF', 'Python collects the sales data'], [3, '3+ hours a week', 'Shopee', 'AI-written code runs the analysis'], [2, '~2 hours each time', 'Tencent Video', 'Rivals tracked on a schedule']];
  const ticks = Array.from({ length: 12 }, (_, k) => `<path class="tk1" d="M100 ${k % 3 ? 14 : 12}v${k % 3 ? 7 : 13}" transform="rotate(${k * 30} 100 100)"/>`).join('');
  box.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="98" fill="#fff"/><circle class="pie" cx="100" cy="100" r="39" transform="rotate(-90 100 100)" stroke-dasharray="${C} 999"/>${ticks}<path class="hand" d="M100 100V30" style="transform:none"/><path class="hand h2" d="M100 100V30"/><circle cx="100" cy="100" r="9" fill="#0b1a2b"/><circle class="hub" cx="100" cy="100" r="5.5" fill="#e5562a"/></svg>`;
  const pie = $('.pie', box), hand = $('.h2', box), hub = $('.hub', box);
  const at = (h) => { pie.style.strokeDashoffset = C * (1 - h / 12); hand.style.transform = `rotate(${h * 30}deg)`; };
  const rw = D.map(([h, a, c, b]) => { const e = mk(`<button class="rw" type="button"><b class="s big">${a}</b><span class="c">${c}</span><span class="d">${b}</span></button>`); rows.append(e);
    const pick = () => { box.classList.add('tr'); rows.classList.add('pick'); rw.forEach((q) => q.classList.toggle('on', q === e)); at(h); };
    e.addEventListener('pointerenter', (v) => { if (v.pointerType === 'mouse') pick(); }); e.addEventListener('focus', () => { if (e.matches(':focus-visible')) pick(); }); e.addEventListener('click', pick); return e; });
  const off = () => { rows.classList.remove('pick'); at(7); }; rows.addEventListener('pointerleave', off); rows.addEventListener('focusout', (e) => { if (!rows.contains(e.relatedTarget)) off(); });
  const prog = (q) => { box.classList.remove('tr'); at(7 * q); };
  if (calm) prog(1); else {
    S.on((x) => { if (STACK.matches) return; prog(clamp((x - 1.5) / .46, 0, 1)); hub.style.opacity = x > 1.54 ? 1 : 0; });
    let did = false; onView(s, () => { if (did || !STACK.matches) return; did = true; hub.style.opacity = 1; run01(1300, (q) => prog(1 - Math.pow(1 - q, 3))); });
  }
}

/* 一个橙色小球，把三张串起来：播放头 → 上线 → 表心 */
{
  const S = strips[0], tr = S.track, sl = S.slides, cd = S.cards, b = mk('<div class="baton" aria-hidden="true"><i></i></div>'); if (!calm) tr.append(b);
  const head = $('.tx .kn b'), sa = $('.path .st.a i'), sz = $('.path .st.z i'), clk = $('.clk svg'); let x = 0, u = 1, L = [], W = 0, H = 0, T = 0, A = [0, 0], F = [0, 0], G = [0, 0], C = [0, 0];
  const at = (k, el) => { const c = cd[k].getBoundingClientRect(), r = el.getBoundingClientRect(), z = c.width / cd[k].offsetWidth || 1; return [L[k] + (r.left + r.width / 2 - c.left) / z, T + (r.top + r.height / 2 - c.top) / z]; };
  const sc = (k, p) => { const q = 1 - .03 * Math.min(1, Math.abs(k - x)), cx = L[k] + W / 2, cy = T + H / 2; return [cx + (p[0] - cx) * q, cy + (p[1] - cy) * q]; };
  const lay = () => { if (STACK.matches) return; u = unit(); L = sl.map((s) => s.offsetLeft); T = sl[0].offsetTop; W = cd[0].offsetWidth; H = cd[0].offsetHeight; placeHead(); A = at(0, head); F = at(1, sa); G = at(1, sz); C = at(2, clk); draw(); };
  const draw = () => {
    if (!L.length) return; const P = sc(1, [F[0] + (G[0] - F[0]) * rolled, F[1]]); let X, Y, s = 1, st = 0, o = 1;
    if (x < .015) o = 0; else if (x <= 1) {
      if (rolled > .01 || x > .98) [X, Y] = P; else { const a = sc(0, A), q = ez(clamp((x - .06) / .74, 0, 1)); X = a[0] + (P[0] - a[0]) * q; Y = a[1] + (P[1] - a[1]) * q - 110 * u * 4 * q * (1 - q); s = .42 + .58 * clamp(q / .3, 0, 1); st = Math.sin(q * Math.PI) * .14; }
    } else { const c = sc(2, C), q = ez(clamp((x - 1.05) / .5, 0, 1)); X = P[0] + (c[0] - P[0]) * q; Y = P[1] + (c[1] - P[1]) * q - 120 * u * 4 * q * (1 - q); st = Math.sin(q * Math.PI) * .14; if (q >= 1) o = 0; }
    b.style.opacity = o; if (o) b.style.transform = `translate3d(${X}px,${Y}px,0) scale(${(1 + st) * s},${(1 - st) * s})`;
  };
  rollTo = draw; S.on((v) => { if (x < .015 && v >= .015 && L.length) A = at(0, head); x = v; draw(); }); new ResizeObserver(lay).observe(cd[0]); addEventListener('resize', () => setTimeout(lay, 60)); lay();
}

/* 4 信不信 */
{
  const s = $('.q4'), card = $('.card', s), [fog, tkt] = $$('.g', s); let auto = 0, hand = false;
  const TXT = new Map([[fog, ['Too bad, it did lift', 'A sea of clouds', 'It really did lift']], [tkt, ['It made up the 30', 'Right, it made that up', 'It made up the 30']]]);
  const isO = (g) => g.classList.contains('open');
  const open = (g, v) => { if (isO(g)) return; $('.an', g).textContent = TXT.get(g)[v]; g.classList.add('open'); if (isO(fog) && isO(tkt)) setTimeout(() => s.classList.add('done'), calm ? 0 : 700); };
  const arm = (ms) => { clearTimeout(auto); if (hand) return; auto = setTimeout(() => { if (!s._on) return; if (card.classList.contains('open')) { arm(4000); return; } const g = [fog, tkt].find((q) => !isO(q)); if (g) { open(g, 2); arm(6000); } }, ms); };
  [fog, tkt].forEach((g) => $$('.yn button', g).forEach((b) => b.addEventListener('click', () => { hand = true; clearTimeout(auto); open(g, +b.dataset.v); const o = g === fog ? tkt : fog; if (!isO(o)) setTimeout(() => { const y = $('.yn', o); y.classList.add('hop'); setTimeout(() => y.classList.remove('hop'), 600); }, 900); })));
  s.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && s._on) arm(12000); });
  if (calm) { open(fog, 2); open(tkt, 2); } else onView(s, () => arm(12000), () => clearTimeout(auto));
}

/* 5 十次旅行：跟着滑动画出来的一条路 */
{
  const s = $('.t10'), S = strips[1], line = $('.line', s), ph = $('.ph', s), rd = $('.rd', line), no = $('.no', ph), nm = $('.lb .nm', ph);
  const T = [['Barcelona', 'planned with ChatGPT only', 't1'], ['Vienna, Czechia', 'cross-border, first prototype', 0], ['Türkiye', 'reads weather, replans live', 't3'], ['Naples', 'looks up local transport', 0], ['Switzerland', 'many cities, one meeting point', 't5'], ['Montenegro', 'finds local events', 0], ['St. Gallen', 'day trips, a small test', 0], ['Dolomites', 'checks weather and transport', 't8'], ['Norway, Iceland', 'searches day trips and tours', 't9'], ['Tenerife', 'day routes, planned for you', 't10']];
  const keys = ['stage', ...T.map((x) => x[2]).filter(Boolean)], im = {};
  keys.forEach((k) => { const m = new Image(); m.loading = 'lazy'; m.src = IMGS[k]; m.alt = ''; m.draggable = false; if (k === 'stage') { m.style.objectPosition = '0 50%'; m.classList.add('on'); m.alt = 'Zeming Chen presenting SenseTrip on stage'; } ph.prepend(m); im[k] = m; });
  const svg = mk('<svg preserveAspectRatio="none" aria-hidden="true"><path class="gl"/><path class="ol"/></svg>'), ol = $('.ol', svg); line.append(svg);
  const pts = T.map(([n], k) => { const e = mk(`<div class="sp1${k ? k === 9 ? ' z' : '' : ' a'}"><i></i><b>${n}</b></div>`); line.append(e); return e; });
  let P = [], L = 0, cur = 9, own = false, T1 = 0, q0 = calm ? 1 : 0, did = calm; const lens = [];
  const img = (key) => Object.entries(im).forEach(([q, m]) => m.classList.toggle('on', q === key));
  const tag = (k) => { rd.firstElementChild.textContent = `Trip ${k + 1}`; rd.lastElementChild.textContent = T[k][1]; const w = rd.offsetWidth, h = rd.offsetHeight; rd.style.transform = `translate(${clamp(P[k][0] - w / 2, 0, Math.max(0, line.clientWidth - w))}px,${P[k][1] - h * 1.62}px)`; };
  const mark = (k) => { cur = k; pts.forEach((e, j) => { e.classList.toggle('ok', j <= k); e.classList.toggle('cur', j === k); }); tag(k); line.setAttribute('aria-valuenow', k + 1); line.setAttribute('aria-valuetext', `Trip ${k + 1}, ${T[k][0]}, ${T[k][1]}`); };
  const prog = (q) => { q0 = q; const l = L * q; ol.style.strokeDashoffset = L + 1 - l; let k = 0; lens.forEach((v, j) => { if (v <= l + 1) k = j; }); mark(k); rd.style.opacity = q > .97 ? 1 : 0; };
  const lay = () => {
    const w = line.clientWidth, h = line.clientHeight, x0 = w * .012, x1 = w * .988, top = h * .3, bot = h * .74; if (!w) return;
    P = T.map((_, k) => { const q = k / 9; return [x0 + (x1 - x0) * q, bot - (bot - top) * (q * .72 + .28 * q * q) + (k % 2 && k < 9 ? h * .035 : 0)]; });
    const dd = P.map((p, k) => k ? `C${(P[k - 1][0] + p[0]) / 2} ${P[k - 1][1]} ${(P[k - 1][0] + p[0]) / 2} ${p[1]} ${p[0]} ${p[1]}` : `M${p[0]} ${p[1]}`);
    svg.setAttribute('viewBox', `0 0 ${w} ${h}`); const tmp = $('.gl', svg); lens.length = 0; dd.forEach((_, k) => { tmp.setAttribute('d', dd.slice(0, k + 1).join('')); lens.push(k ? tmp.getTotalLength() : 0); });
    ol.setAttribute('d', dd.join('')); L = ol.getTotalLength(); ol.style.strokeDasharray = L + 1;
    pts.forEach((e, k) => { e.style.left = P[k][0] + 'px'; e.style.top = P[k][1] + 'px'; }); if (own) show(cur); else prog(q0);
  };
  const show = (k) => { own = true; clearTimeout(T1); line.classList.add('hv'); mark(k); ol.style.strokeDashoffset = L + 1 - lens[k]; rd.style.opacity = 1; const key = T[k][2]; ph.classList.toggle('nop', !key); no.textContent = k + 1; img(key); nm.innerHTML = T[k][0].replace('<br>', ' + '); };
  const stage = () => { own = false; line.classList.remove('hv'); ph.classList.remove('nop'); nm.textContent = ''; img('stage'); prog(1); };
  const pick = (x) => { const w = line.getBoundingClientRect(), q = (x - w.left) / w.width * line.clientWidth; let b = 0; P.forEach((p, k) => { if (Math.abs(p[0] - q) < Math.abs(P[b][0] - q)) b = k; }); return b; };
  const grab = (e) => { clearTimeout(T1); const n = pick(e.clientX); if (n !== cur || !own) show(n); };
  let t0 = null;
  line.addEventListener('pointerdown', (e) => { t0 = [e.clientX, e.clientY]; if (e.pointerType === 'mouse') grab(e); });
  line.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { grab(e); return; } if (t0 && (own || Math.abs(e.clientX - t0[0]) > 8 && Math.abs(e.clientX - t0[0]) > Math.abs(e.clientY - t0[1]))) grab(e); });
  line.addEventListener('click', grab); line.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && own) { clearTimeout(T1); T1 = setTimeout(stage, 1600); } });
  Object.entries({ tabindex: 0, role: 'slider', 'aria-label': 'Which trip', 'aria-valuemin': 1, 'aria-valuemax': 10, 'data-keys': '' }).forEach(([k, v]) => line.setAttribute(k, v));
  line.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { show(clamp(cur + (e.key === 'ArrowRight' ? 1 : -1), 0, 9)); e.preventDefault(); e.stopPropagation(); } }); line.addEventListener('blur', () => { if (own) T1 = setTimeout(stage, 1600); });
  lay(); new ResizeObserver(lay).observe(line);
  if (!calm) {
    S.on((x) => { if (own || STACK.matches || x > 1.02 && q0 === 1) return; prog(clamp((x - .3) / .66, 0, 1)); });
    onView(s, () => { if (did || !STACK.matches) return; did = true; run01(1700, (q) => { if (!own) prog(ez(q)); }); });
  }
}

/* 6 创造营：61 顶帐篷，滑过去就一顶一顶亮 */
{
  const s = $('.cp'), S = strips[1], box = $('.night', s), rnd = (n) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); };
  let el = [], order = [], wide = null, q0 = calm ? 1 : 0, did = calm;
  const lit = (q) => { q0 = q; const m = Math.round(61 * q); order.forEach((o, k) => el[o].classList.toggle('on', k < m)); };
  const build = () => {
    const w = box.clientWidth, nw = w / box.clientHeight > 2.4; if (!w || nw === wide) return; wide = nw;
    const VW = wide ? 1160 : 440, VH = wide ? 300 : 250, rows = wide ? [[15, 20, 92], [13, 27, 126], [12, 36, 166], [11, 46, 214], [10, 60, 272]] : [[16, 13, 62], [14, 18, 92], [12, 24, 130], [10, 32, 176], [9, 40, 228]];
    let h = '', id = 0;
    for (let k = 0; k < 42; k++) h += `<circle cx="${(rnd(k) * (VW + 120) - 60).toFixed(0)}" cy="${(rnd(k + 99) * 66 - 6).toFixed(0)}" r="${(.9 + rnd(k + 7) * 1.5).toFixed(1)}" fill="#e9f6ee" opacity="${(.25 + rnd(k + 3) * .55).toFixed(2)}"/>`;
    h += wide ? '<path d="M-300 100L0 92C180 62 330 84 520 76S900 56 1160 84L1460 96V300H-300Z" fill="#12392f"/><path d="M-300 140L0 134C230 108 420 132 640 122S980 112 1160 130L1460 138V300H-300Z" fill="#0f3229"/><path d="M-300 190L0 188C250 166 520 190 760 176S1040 170 1160 182L1460 188V300H-300Z" fill="#0b2822"/>'
      : '<path d="M-400 60C-100 40 100 66 240 50S500 60 900 54V250H-400Z" fill="#12392f"/><path d="M-400 100C-60 84 160 106 300 92S540 100 900 96V250H-400Z" fill="#0f3229"/><path d="M-400 144C-20 130 180 150 320 138S600 146 900 140V250H-400Z" fill="#0b2822"/>';
    const T = []; rows.forEach(([n, z, y]) => { for (let k = 0; k < n; k++) { T.push([(k + .5 + (rnd(id + 5) - .5) * .42) * VW / n, y + (rnd(id + 31) - .5) * (wide ? 14 : 9), z * (.9 + rnd(id) * .22)]); id++; } }); T.sort((a, b) => a[1] - b[1]);
    const f = (v) => v.toFixed(1);
    T.forEach(([x, y, z], k) => { const w = z * .78; h += `<g class="tent${k % 7 === 2 ? ' tw' : ''}" style="--dl:${(rnd(k) * 5).toFixed(1)}s"><g transform="translate(${f(x)} ${f(y)})"><path class="off" d="M0 ${f(-z)}L${f(w)} 0H${f(-w)}Z"/><path class="of2" d="M0 ${f(-z)}L${f(w * .34)} 0H${f(-w * .34)}Z"/><g class="lit"><ellipse cx="0" cy="2" rx="${f(w * 1.5)}" ry="${f(z * .2)}" fill="#ffcf73" opacity=".2"/><path d="M0 ${f(-z)}L${f(w)} 0H${f(-w)}Z" fill="#f6b04c"/><path d="M0 ${f(-z)}L${f(w * .34)} 0H${f(-w * .34)}Z" fill="#fff0c2"/></g></g></g>`; });
    box.innerHTML = `<svg viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="61 glowing tents">${h}</svg>`;
    el = $$('.tent', box); order = el.map((_, k) => k).sort((a, b) => T[a][0] - T[b][0]); lit(q0);
  };
  build(); new ResizeObserver(build).observe(box);
  if (!calm) S.on((x) => { if (!STACK.matches) lit(clamp((x - 1.22) / .74, 0, 1)); });
  onView(s, () => { s.classList.add('live'); if (did || !STACK.matches) return; did = true; run01(2200, (q) => lit(q)); }, () => s.classList.remove('live'));
}
/* 每张的出场顺序 */
{
  const S = (q) => $('.slide' + q), l = $$('h3 .nb', S('.sp')), c1 = $('.n14 b', S('.tx'));
  present(S('.tx'), ['.co', '.sub', '.l1', ['.n14', () => count(c1, 14, (n) => n)], '.l3', '.foot>div', '.foot .more', '.cap']);
  present(S('.sp'), [['.co', '.path'], [l[0], l[1]], [l[2], l[3]], '.tk']);
  present(S('.tr3'), ['h3 .nb:nth-of-type(1)', 'h3 .nb:nth-of-type(2)', '.rw:nth-child(1)', '.rw:nth-child(2)', '.rw:nth-child(3)', '.more']);
  present(S('.q4'), ['.co', 'h3', '.rl', '.fog', '.tkf', '.more']);
  present(S('.t10'), ['.co', 'h3', '.me2', '.aw div:nth-child(1)', '.aw div:nth-child(2)']);
  present(S('.cp'), ['.co', 'h3', '.wh', '.more', '.wk']);
  present(S('.mc'), ['.co', 'h3', '.me2', '.aw div:nth-child(1)', '.aw div:nth-child(2)', '.more']);
}
strips.forEach((s) => s.ready());

/* 照片转盘 */
{
  const ring = $('.ring'), r = $('.r', ring), R = [['r1', 'Barcelona'], ['r3', 'Istanbul'], ['r10', 'Zermatt'], ['r4', 'Dolomites'], ['r14', 'Athens'], ['r12', 'Iceland'], ['r11', 'Barcelona'], ['r7', 'Tenerife'], ['r5', 'Iceland'], ['r8', 'Tenerife'], ['r13', 'Switzerland'], ['r9', 'Athens'], ['r6', 'Iceland'], ['r2', 'Tossa de Mar']];
  const n = R.length, el = R.map(([k, t], i) => { const b = mk(`<button type="button" aria-label="${t}"><img src="${IMGS[k]}" alt="" draggable="false" loading="lazy" decoding="async"><span>${t}</span></button>`); r.append(b); b.addEventListener('click', (e) => { if (!moved || !e.detail) aim(-i * 360 / n); }); return b; });
  const RK = 1.22, RZ = .52, RX = -12; let a = 0, v = calm ? 0 : -.055, base = v, d = null, moved = false, raf = 0, vis = false, rad = 0, goal = null, hold = false, lt = 0;
  const size = () => { const w = el[0].offsetWidth; rad = w / 2 / Math.tan(Math.PI / n) * RK; draw(); };
  const draw = () => { r.style.transform = `translateZ(${-rad * RZ}px) rotateX(${RX}deg) rotateY(${a}deg)`; el.forEach((e, i) => { const q = (((i * 360 / n + a) % 360) + 540) % 360 - 180; e.classList.toggle('f', Math.abs(q) < 180 / n); const z = Math.cos(q * Math.PI / 180); if (Math.abs((e._z ?? 9) - z) > .02) { e._z = z; e.style.filter = z > .55 ? '' : `brightness(${(.62 + .38 * clamp((z + 1) / 1.55, 0, 1)).toFixed(2)})`; e.tabIndex = z > .3 ? 0 : -1; e.classList.toggle('bk', z < 0); } }); };
  const setR = () => el.forEach((e, i) => { e.style.transform = `rotateY(${i * 360 / n}deg) translateZ(${rad}px)`; });
  const aim = (t) => { goal = a + ((t - a) % 360 + 540) % 360 - 180; if (calm) { a = goal; goal = null; draw(); return; } kick(); };
  const tick = (t) => {
    raf = 0; const dt = lt ? Math.min(3, (t - lt) / 16.7) : 1; lt = t; if (!vis) { lt = 0; return; }
    if (!d) { if (goal !== null) { a += (goal - a) * (1 - Math.pow(.9, dt)); if (Math.abs(goal - a) < .05) { a = goal; goal = null; hold = true; v = 0; } } else { v += ((hold ? 0 : base) - v) * (1 - Math.pow(.96, dt)); a += v * dt; } }
    draw(); if (d || goal !== null || Math.abs(v) > .002) raf = requestAnimationFrame(tick); else lt = 0;
  };
  const kick = () => { if (!raf) { lt = 0; raf = requestAnimationFrame(tick); } };
  new ResizeObserver(() => { size(); setR(); }).observe(ring); size(); setR();
  new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (vis) kick(); }).observe(ring);
  ring.addEventListener('pointerdown', (e) => { if (e.button) return; d = { x: e.clientX, a, l: e.clientX, t: performance.now() }; moved = false; goal = null; hold = false; kick(); });
  const up = () => { if (!d) return; d = null; holding = false; v = clamp(v, -4, 4); if (v) base = Math.sign(v) * .055; if (calm) base = 0; kick(); };
  addEventListener('pointermove', (e) => { if (!d) return; if (!e.buttons) { up(); return; } const dx = e.clientX - d.x; if (Math.abs(dx) > 5) moved = holding = true; a = d.a + dx * .11; const n2 = performance.now(); if (n2 > d.t) { v = (e.clientX - d.l) * .11 / Math.max(1, (n2 - d.t) / 16); d.l = e.clientX; d.t = n2; } });
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  ring.addEventListener('pointerleave', () => { if (hold) { hold = false; kick(); } });
}

/* 400 米栏：10 个栏，跑的是穿蓝卫衣的小人 */
{
  const box = $('.run'), cv = $('canvas', box), msg = $('.msg', box), c = cv.getContext('2d'); let W = 0, H = 0, vis = false, raf = 0, last = 0, endAt = 0;
  let mode = 'demo', x = 0, y = 0, vy = 0, hit = [], n = 0, sq = 0, clean = false;
  const GR = .7, GAP = () => Math.max(330, W * .52), START = () => W * .8, hh = () => clamp(Math.min(H * .17, W * .19), 58, 96), JA = () => hh() * 1.35, rx = () => W * .24, gy = () => H * .87, hx = (k) => START() + k * GAP() - x, V0 = () => Math.sqrt(2 * GR * JA());
  const size = () => { const q = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * q; cv.height = H * q; c.setTransform(q, 0, 0, q, 0, 0); draw(); };
  const limb = (p, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); };
  const mix = (a, b, q) => a + (b - a) * q, chain = (o, a, k, A, B) => { const m = [o[0] + Math.sin(a) * A, o[1] + Math.cos(a) * A], e = a - k; return [o, m, [m[0] + Math.sin(e) * B, m[1] + Math.cos(e) * B], e]; };
  const man = (px, py, h, ph, air) => {
    const end = mode === 'end', run = end ? 0 : 1, hip = [0, -h * (.5 - .03 * run - .02 * Math.abs(Math.sin(ph)) * run + (end ? -.01 : 0))], ln = mix(.2 * run, .5, air) + sq * .25, neck = [Math.sin(ln) * h * .3, hip[1] - Math.cos(ln) * h * .3], sh = [mix(neck[0], hip[0], .14), mix(neck[1], hip[1], .14)];
    const leg = (o, lead) => { const a = end ? (lead ? .12 : -.12) : .8 * Math.sin(ph + o), k = end ? 0 : .3 + 1.1 * Math.max(0, Math.cos(ph + o)); return chain(hip, mix(a, lead ? 1.5 : -.75, air), mix(k, lead ? .12 : 1.35, air), h * .25, h * .24); };
    const arm = (o, lead) => { if (end) return clean ? chain(sh, lead ? 2.7 : -2.7, 0, h * .16, h * .16) : chain(sh, lead ? .15 : -.15, 0, h * .16, h * .16); return chain(sh, mix(-.95 * Math.sin(ph + o), lead ? -.9 : 1.35, air), mix(-1.5, lead ? -1.1 : -.2, air), h * .16, h * .16); };
    const LG = (l, col) => { limb(l.slice(0, 3), h * .092, col); const f = l[2], e = l[3]; limb([f, [f[0] + Math.cos(e) * h * .075, f[1] - Math.sin(e) * h * .075]], h * .07, '#fff'); }, AR = (l, col) => { limb(l.slice(0, 3), h * .08, col); c.fillStyle = '#f2c7a0'; c.beginPath(); c.arc(l[2][0], l[2][1], h * .043, 0, 7); c.fill(); };
    c.save(); c.translate(px, py); c.lineCap = c.lineJoin = 'round';
    AR(arm(Math.PI, false), '#1d3390'); LG(leg(Math.PI, false), '#1b2c40');
    limb([hip, neck], h * .2, '#2f4fd0'); c.fillStyle = '#1d3390'; c.beginPath(); c.arc(neck[0] - h * .035, neck[1] + h * .01, h * .085, 0, 7); c.fill();
    const hd = [neck[0] + h * .035, neck[1] - h * .115], R = h * .105;
    c.fillStyle = '#0b1a2b'; c.beginPath(); c.arc(hd[0] - R * .14, hd[1] - R * .16, R * 1.1, 0, 7); c.fill();
    c.fillStyle = '#f2c7a0'; c.beginPath(); c.ellipse(hd[0] + R * .2, hd[1] + R * .2, R * .82, R * .82, 0, 0, 7); c.fill();
    c.fillStyle = '#0b1a2b'; c.beginPath(); c.moveTo(hd[0] - R * .7, hd[1] - R * .1); c.quadraticCurveTo(hd[0] + R * .2, hd[1] - R * .75, hd[0] + R * 1.05, hd[1] - R * .2); c.lineTo(hd[0] + R * .5, hd[1] - R * 1.05); c.lineTo(hd[0] - R * .6, hd[1] - R * .9); c.fill();
    c.strokeStyle = '#0b1a2b'; c.lineWidth = Math.max(1.6, h * .016); c.fillStyle = '#fff'; c.beginPath(); c.arc(hd[0] + R * .58, hd[1] + R * .16, R * .34, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(hd[0] + R * .24, hd[1] + R * .12); c.lineTo(hd[0] - R * .4, hd[1] + R * .02); c.stroke();
    LG(leg(0, true), '#0b1a2b'); AR(arm(0, true), '#2743b5'); c.restore();
  };
  const draw = () => {
    if (!W) return; c.clearRect(0, 0, W, H); const g = gy(), h0 = hh();
    c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(0, g, W, H - g); c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, g); c.lineTo(W, g); c.moveTo(0, g + (H - g) * .55); c.lineTo(W, g + (H - g) * .55); c.stroke();
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (let k = 0; k < 10; k++) { const X = hx(k); if (X < -80 || X > W + 80) continue; const f = hit[k] || 0; c.save(); c.translate(X, g - 3); c.rotate(f * 1.35); limb([[-26, 0], [6, 0], [6, -h0]], 9, '#0b1a2b'); limb([[-22, -h0], [34, -h0]], 17, '#fff'); c.restore(); }
    const E = START() + 10 * GAP() - x; if (E < W + 40) { c.fillStyle = '#fff'; for (let r = 0; r < 10; r++) for (let q = 0; q < 2; q++) if ((r + q) % 2) c.fillRect(E + q * 14, g - 140 + r * 14, 14, 14); }
    const h = h0 * 1.75, air = clamp(y / (JA() * .45), 0, 1);
    c.fillStyle = 'rgba(11,26,43,.28)'; c.beginPath(); c.ellipse(rx(), g + 7, h * .2 * (1 - air * .35), 5, 0, 0, 7); c.fill();
    if (mode !== 'end') { c.globalAlpha = .4; [[.72, 58], [.5, 84], [.3, 46]].forEach(([q, l], k) => { const o = (x * .6 + k * 31) % 24; limb([[rx() - h * .36 - o, g - y - h * q], [rx() - h * .36 - o - l * h / 170, g - y - h * q]], 4, '#fff'); }); c.globalAlpha = 1; }
    man(rx(), g - y + 2, h, x / (h * .2), air);
  };
  const jump = () => { if (y <= 0) vy = V0(); };
  const start = () => { mode = 'play'; x = 0; y = 0; vy = 0; hit = []; n = 0; clean = false; msg.textContent = '0 / 10'; };
  const tick = (t) => {
    raf = 0; if (!vis) return; const dt = Math.min(2.2, (t - (last || t)) / 16.7); last = t;
    const sp = Math.max(5.4, W * .0088) * (mode === 'demo' ? .8 : 1); if (y > 0 || vy > 0) { y += vy * dt; vy -= GR * dt; if (y <= 0) { y = 0; vy = 0; } } sq = Math.max(0, sq - .06 * dt);
    if (mode !== 'end') {
      x += sp * dt; const air = 2 * V0() / GR * sp;
      for (let k = 0; k < 10; k++) { const X = hx(k); if (hit[k] > 0) hit[k] = Math.min(1, hit[k] + .09 * dt);
        if (mode === 'demo' && X > rx() && X - rx() < air * .5) jump();
        if (hit[k] === undefined && X < rx() + 8) { if (y < hh() * .74) { hit[k] = .01; sq = 1; } else hit[k] = 0; if (mode === 'play') { n = k + 1; msg.textContent = n + ' / 10'; } } }
      if (START() + 10 * GAP() - x < rx()) { if (mode === 'demo') { x = 0; hit = []; } else { mode = 'end'; endAt = performance.now(); const f = hit.filter((v) => v > 0).length; clean = !f; msg.textContent = f ? `${f} down. Again?` : '10 out of 10'; } }
    }
    draw(); if (mode !== 'end' || y > 0) raf = requestAnimationFrame(tick);
  };
  const kick = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  const begin = () => { if (mode === 'end' && performance.now() - endAt < 700) return; start(); vis = true; kick(); };
  /* 手指划过不会开跑，点一下才开；跑起来以后按下就跳 */
  let started = 0; box.addEventListener('pointerdown', (e) => { if (!e.button && mode === 'play') { jump(); kick(); } });
  box.addEventListener('click', () => { if (mode !== 'play') { begin(); started = performance.now(); } });
  box.dataset.keys = ''; box.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp') { e.preventDefault(); if (e.repeat) return; if (mode === 'play') { jump(); kick(); } else begin(); } });
  new ResizeObserver(size).observe(cv); new IntersectionObserver((e) => { vis = e[0].isIntersecting; if (!vis && document.activeElement === box) box.blur(); if (vis && !(calm && mode !== 'play')) kick(); }, { threshold: .15 }).observe(box);
}

/* Bingo */
{
  const Q = [['Seen the<br>aurora', 1], ['Play an<br>instrument'], ['Introvert'], ['Gym<br>this week'], ['Worked<br>in AI', 1], ['Asleep by<br>midnight'], ['Can code'], ['Exchange<br>outside<br>Europe'], ['Tried a<br>startup']];
  const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], box = $('.sq'), rs = $('.bgo .rs');
  const el = Q.map(([t, me]) => { const b = mk(`<button type="button" aria-pressed="false">${t}</button>`); box.append(b);
    b.addEventListener('click', () => {
      const on = b.classList.toggle('on'); b.setAttribute('aria-pressed', on); $('em', b)?.remove(); if (on && me) b.append(mk('<em>Me too</em>'));
      const w = L.filter((l) => l.every((k) => el[k].classList.contains('on'))); el.forEach((e, k) => e.classList.toggle('win', w.some((l) => l.includes(k))));
      rs.innerHTML = w.length ? '<span>Bingo! Let’s talk?</span><button class="btn k mail" type="button">Copy email</button>' : on && me ? '<span>Same here</span>' : '<span>Tap what fits, get a line</span>';
    }); return b; });
}

/* 第一次看到长幅：旁边那张探一下，提示能滑 */
strips.slice(0, 1).forEach((s) => { const o = new IntersectionObserver((e) => { if (e[0].intersectionRatio > .7) { o.disconnect(); setTimeout(s.hint, 700); } }, { threshold: [.7, .9] }); o.observe(s.track); });

/* 7 Mira Care：戴上眼镜，看见没关的火 */
{
  const s = $('.mc'), kt = $('.kt', s), tip = $('.tip span', kt), LB = ['Demo: put them on', 'Turn it off', 'Play again']; let k = 0, own = false, T = 0;
  const st = (n) => { k = n; kt.className = 'kt k' + n; tip.textContent = LB[n]; };
  st(calm ? 1 : 0);
  $('.tip', kt).addEventListener('click', () => { own = true; clearTimeout(T); st((k + 1) % 3); });
  $('svg.room', kt).addEventListener('click', () => { own = true; clearTimeout(T); st((k + 1) % 3); });
  if (!calm) onView(s, () => { if (own || k) return; T = setTimeout(() => { if (own) return; st(1); T = setTimeout(() => { if (!own) st(2); }, 3400); }, 1300); }, () => clearTimeout(T));
}

/* 8 五份会员，一个月冲满 */
{
  const s = $('.fuel'), li = $$('li', s); let id = 0, did = false;
  const rise = async () => { const me = ++id; li.forEach((e) => { e.className = ''; }); await wait(350); for (const e of li) { if (me !== id) return; e.className = 'go'; await wait(420); if (me !== id) return; e.className = 'go top'; } };
  if (calm) li.forEach((e) => { e.className = 'go top'; }); else onView(s, () => { if (!did) { did = true; rise(); } });
  s.addEventListener('click', () => { if (!calm) rise(); });
  s.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!calm) rise(); } });
}

/* 9 保持输入：播客进，想法出 */
{
  const s = $('.pod'), fl = $('.flow', s), b = $$('.in button', s), o = $$('.outs span', s), me = $('.me0', s), pa = $$('path', fl), dots = $('.dts', s); let T = 0, k = 0, raf = 0, P = [];
  const send = (path, col, t0) => { for (let i = 0; i < 6; i++) { const e = mk(`<i style="background:${col}"></i>`); dots.append(e); P.push({ e, path, len: path.getTotalLength(), t0: t0 + i * 90 }); } if (!raf) raf = requestAnimationFrame(tick); };
  const tick = (t) => { raf = 0; P = P.filter((p) => { const q = (t - p.t0) / 780; if (q >= 1) { p.e.remove(); return false; } if (q >= 0) { const z = p.path.getPointAtLength(p.len * ez(q)); p.e.style.cssText += `;left:${z.x}%;top:${z.y}%;opacity:${Math.min(1, 6 * Math.min(q, 1 - q))}`; } return true; }); if (P.length) raf = requestAnimationFrame(tick); };
  const hit = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
  const play = (n) => { const now = performance.now(); b.forEach((e, j) => e.classList.toggle('on', j === n)); send(pa[n], '#e5562a', now); setTimeout(() => hit(me, 'nod'), 620); send(pa[2 + n], '#75aee3', now + 900); setTimeout(() => { o[n].classList.add('done'); hit(o[n], 'pop'); }, 1650); };
  const loop = () => { play(k); k = 1 - k; T = setTimeout(loop, 3000); };
  b.forEach((e, n) => e.addEventListener('click', () => { clearTimeout(T); play(n); k = 1 - n; T = setTimeout(loop, 4200); }));
  if (calm) o.forEach((e) => e.classList.add('done')); else onView(s, () => { clearTimeout(T); T = setTimeout(loop, 400); }, () => clearTimeout(T));
}

/* 10 奖项：拖着看，点开看大图 */
{
  const row = $('.certs'), box = $('.lb0'), bi = $('img', box), bt = $('p', box); let d = null, mv = 0, from = null;
  const [pv, nx] = $$('.cn button'), step = (n) => row.scrollBy({ left: n * row.clientWidth * .7, behavior: calm ? 'auto' : 'smooth' });
  pv.addEventListener('click', () => step(-1)); nx.addEventListener('click', () => step(1));
  const sync = () => { pv.disabled = row.scrollLeft < 4; nx.disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 4; };
  row.addEventListener('scroll', sync, { passive: true }); new ResizeObserver(sync).observe(row); sync();
  row.addEventListener('pointerdown', (e) => { mv = 0; if (e.pointerType === 'mouse' && !e.button) d = { x: e.clientX, l: row.scrollLeft }; });
  addEventListener('pointermove', (e) => { if (!d) return; if (!e.buttons) { d = null; holding = false; return; } const q = e.clientX - d.x; mv = Math.max(mv, Math.abs(q)); if (mv > 5) { holding = true; row.scrollLeft = d.l - q; } });
  const up = () => { if (d) { d = null; holding = false; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const shut = () => { if (!box.classList.contains('on')) return; box.classList.remove('on'); box.inert = true; from?.focus({ preventScroll: true }); };
  box.inert = true;
  $$('button', row).forEach((b) => b.addEventListener('click', (e) => { if (mv > 5 && e.detail) return; const m = $('img', b); bi.src = m.src; bi.alt = m.alt; bt.textContent = m.alt; from = b; box.inert = false; box.classList.add('on'); $('button', box).focus({ preventScroll: true }); }));
  box.addEventListener('click', shut); addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
}


/* 小彗星 */
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !calm) {
  const root = mk('<div class="comet" aria-hidden="true" data-hidden="true" data-mode="dot"></div>'), N = 6, tl = [], tg = { x: -99, y: -99 };
  for (let k = 0; k < N; k++) { const e = mk(`<span class="comet-tail" style="--s:${8 - k}px;--o:${.6 - k * .08}"></span>`); root.append(e); tl.push({ x: -99, y: -99, e }); }
  const head = mk('<div class="comet-head"><span class="comet-dot"><svg viewBox="0 0 34 24"><path d="M10 5l-7 7 7 7M24 5l7 7-7 7"/></svg></span></div>'); root.append(head); document.body.append(root); document.documentElement.classList.add('has-comet');
  let raf = 0;
  const tick = () => { raf = 0; head.style.transform = `translate3d(${tg.x}px,${tg.y}px,0)`; let mv = false; tl.forEach((p, k) => { const l = k ? tl[k - 1] : tg; p.x += (l.x - p.x) * .42; p.y += (l.y - p.y) * .42; if (Math.abs(l.x - p.x) + Math.abs(l.y - p.y) > .4) mv = true; p.e.style.transform = `translate3d(${p.x}px,${p.y}px,0)`; }); if (mv) raf = requestAnimationFrame(tick); };
  const mode = (t) => holding ? 'drag' : !(t instanceof Element) ? 'dot' : t.closest('.ar') ? 'none' : t.closest('a,button,[role=button],.line,.scr') ? 'ring' : 'dot';
  addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; if (tg.x < 0) tl.forEach((p) => { p.x = e.clientX; p.y = e.clientY; }); tg.x = e.clientX; tg.y = e.clientY; root.dataset.hidden = 'false'; root.dataset.mode = mode(e.target); if (!raf) raf = requestAnimationFrame(tick); }, { passive: true });
  addEventListener('pointerdown', () => { root.dataset.down = 'true'; }); addEventListener('pointerup', (e) => { root.dataset.down = 'false'; root.dataset.mode = mode(e.target); });
  document.documentElement.addEventListener('pointerleave', () => { root.dataset.hidden = 'true'; tg.x = -99; });
}
})();
