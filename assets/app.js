/* Hello Soumyha!! — behaviour
   1. Fits the story to the screen. One paragraph of the story is one section; a long
      paragraph simply continues onto the next page of the same paper, so nothing is
      ever clipped and no paragraph is ever cut into separate sections.
   2. One gesture = one page (wheel, trackpad, touch, keys).
   3. The box of memories: the opening screen, the envelope, the photograph,
      the doodles on the desk, the stars at the end, and the small keepsakes.
   The story text itself is never changed here; words are only moved between pages. */
(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = n => String(n).padStart(2, '0');
  const el = (tag, cls) => { const e = document.createElement(tag); if (cls) e.className = cls; return e; };
  const SVG = 'http://www.w3.org/2000/svg';
  const doodle = (name, cls) => {
    const s = document.createElementNS(SVG, 'svg');
    s.setAttribute('class', 'dd ' + (cls || ''));
    s.setAttribute('aria-hidden', 'true');
    const u = document.createElementNS(SVG, 'use');
    u.setAttribute('href', '#d-' + name);
    s.append(u);
    return s;
  };
  // the same "random" every time, so a chapter always looks the same
  const seeded = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  const deck = $('#deck');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const wideMQ = matchMedia('(min-width: 920px) and (min-aspect-ratio: 5/4), (min-width: 620px) and (max-height: 520px) and (min-aspect-ratio: 3/2)');
  const store = {
    get(area, k) { try { return window[area].getItem(k); } catch (e) { return null; } },
    set(area, k, v) { try { window[area].setItem(k, v); } catch (e) { /* private mode */ } },
  };

  /* ------------------------------------------------- day and evening */
  const themeBtn = $('#themeBtn');
  const themeMeta = $('meta[name="theme-color"]');
  const paintBar = () => { if (themeMeta) themeMeta.content = getComputedStyle(root).getPropertyValue('--desk').trim() || '#4969C9'; };
  function setTheme(t, save) {
    root.dataset.theme = t;
    themeBtn.setAttribute('aria-pressed', String(t === 'dark'));
    if (save) store.set('localStorage', 'hs-theme', t);
    paintBar();
  }
  themeBtn.addEventListener('click', () => setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark', true));

  /* --------------------------------------------- read the story blocks */
  let tokenCount = 0;
  function tokenise(p) {
    const toks = [];
    for (const node of Array.from(p.childNodes)) {
      if (node.nodeType === 3) {
        const parts = node.nodeValue.match(/\s*\S+\s*/g) || (node.nodeValue ? [node.nodeValue] : []);
        for (const part of parts) { const s = el('span', 'w'); s.textContent = part; toks.push(s); }
      } else if (node.nodeType === 1) {
        node.classList.add('w');
        toks.push(node);
      }
    }
    for (const t of toks) t.dataset.i = tokenCount++;
    return toks;
  }

  const chapters = $$('.chapter', deck).map((sec, idx) => {
    const src = $('.ch-source', sec);
    const blocks = [], more = [];                       // more: finished pages that follow the title page of a section of pictures
    for (const node of Array.from(src.children)) {
      if ('page' in node.dataset) more.push(node);
      else if (node.classList.contains('marker')) blocks.push({ marker: node });
      else blocks.push({ tokens: tokenise(node), data: Object.assign({}, node.dataset) });
    }
    src.remove();
    if (!sec.classList.contains('cover')) {
      const first = blocks.find(b => b.tokens);
      if (first) first.tokens.slice(0, 3).forEach(t => { if (t.className === 'w') t.classList.add('lead'); });
    }
    const panel = $('.ch-panel', sec);
    return {
      sec, idx, blocks, panel, more,
      n: +sec.dataset.ch,
      title: sec.dataset.title,
      t: sec.dataset.t ? +sec.dataset.t : null,
      when: sec.dataset.when || '',
      p: sec.dataset.p || 'none',
      layout: sec.dataset.layout || 'split-l',
      paper: sec.dataset.paper || 'plain',
      fix: sec.dataset.fix || 'none',
      env: sec.dataset.env || '',
      soloMode: sec.dataset.solo || '', solo: false,
      under: 'under' in sec.dataset,
      cover: sec.classList.contains('cover'),
      envelope: !!$('.envelope', panel),
      slidesEl: $('.ch-slides', sec),
      slides: [], cueAt: {},
    };
  });
  const lastChapter = chapters[chapters.length - 1].n;
  // what the page held before any pagination (used by the self-check)
  const sourceText = chapters.map(ch => ch.blocks.filter(b => b.tokens).map(b => b.tokens.map(t => t.textContent).join('')).join('\u00b6')).join('\u00b6');

  /* ------------------------------------------------------- pagination */
  const beginTpl = $('.begin');
  const MIN = 9;            // fewer words than this never start alone under other content
  let wide = false, lineH = 28, lead = 5, capMax = 9999;
  let slides = [], tops = [], cur = -1, target = 0, frozen = null;
  let lastArranged = null;

  function makeSlide(ch, withPanel, solo, tab) {
    const node = el('article', 'slide measuring' + (withPanel ? ' has-panel' : '') + (solo ? ' solo' : ''));
    const inner = el('div', 'slide-inner');
    const body = el('div', 'body');
    const sheet = el('div', 'sheet');
    sheet.dataset.paper = ch.paper;
    sheet.dataset.fix = ch.fix;
    const pp = el('i', 'pp'); pp.append(el('i'));
    const flow = el('div', 'flow');
    const pager = el('div', 'pager');
    pager.setAttribute('aria-hidden', 'true');
    sheet.append(pp, el('i', 'fix'));
    if (ch.fix === 'tape2') sheet.append(el('i', 'fix'));
    if (tab && !withPanel && !ch.cover) {
      // a small tab, so a page that has left its title behind still says where it belongs
      const r = el('div', 'runner'); r.setAttribute('aria-hidden', 'true');
      const b = el('b'); b.textContent = pad(ch.n);
      const t = el('span'); t.textContent = ch.title;
      r.append(b, t); sheet.append(r); sheet.classList.add('has-runner');
    }
    sheet.append(flow, pager);
    body.append(sheet);
    let begin = null;
    if (ch.cover && !solo) { begin = beginTpl.cloneNode(true); begin.hidden = false; body.append(begin); }
    if (withPanel) inner.append(ch.panel);
    inner.append(body);
    node.append(inner);
    ch.slidesEl.append(node);
    return { node, inner, body, sheet, flow, pager, begin, ch, hasPanel: withPanel, solo: !!solo, texts: 0, i0: null, state: null, cues: [] };
  }

  const STRONG = /[.!?\u2026][\u201d"')\]]*\s*$/;
  const WEAK = /[,;:)]\s*$/;
  function tidy(toks, k) {
    const far = Math.min(16, Math.floor(k * 0.3));
    for (let j = k; j > k - far; j--) {
      const t = toks[j - 1];
      if (t.classList.contains('emo') || STRONG.test(t.textContent)) return j;
    }
    const near = Math.min(12, Math.floor(k * 0.22));
    for (let j = k; j > k - near; j--) if (WEAK.test(toks[j - 1].textContent)) return j;
    return k;
  }

  // Pours one run of blocks onto pages no taller than `cap`.
  function fill(ch, seg, stacked, cap, state) {
    const made = [];
    let s = null, limit = 0;
    const open = () => {
      const first = ch.slides.length === 0 && made.length === 0;
      if (first && ch.solo) { const title = makeSlide(ch, true, true, false); title.state = Object.assign({}, state); made.push(title); }
      s = makeSlide(ch, first && stacked && !ch.solo, false, stacked);
      s.state = Object.assign({}, state);
      made.push(s);
      const cs = getComputedStyle(s.sheet);
      let around = s.sheet.offsetHeight - s.flow.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
      if (s.begin) around += s.begin.offsetHeight + parseFloat(getComputedStyle(s.begin).marginTop);
      limit = Math.min(s.body.clientHeight - around, cap);
    };
    open();
    seg.forEach((b, bi) => {
      if (b.marker) { s.flow.append(b.marker); return; }
      if (b.data.t) state.t = +b.data.t;
      if ('when' in b.data) state.when = b.data.when;
      if (b.data.p) state.p = b.data.p;
      let toks = b.tokens, cont = false;
      while (toks.length) {
        const p = el('p', cont ? 'blk cont' : 'blk');
        p.append(...toks);
        s.flow.append(p);
        const stamp = list => {
          if (s.i0 == null) s.i0 = +list[0].dataset.i;
          s.texts++; s.state = Object.assign({}, state);
        };
        if (s.flow.offsetHeight <= limit) { stamp(toks); break; }

        const edge = s.flow.getBoundingClientRect().top + limit + 0.5 - lead;
        let lo = 0, hi = toks.length;
        while (lo < hi) {
          const m = (lo + hi + 1) >> 1;
          if (toks[m - 1].getBoundingClientRect().bottom <= edge) lo = m; else hi = m - 1;
        }
        if (lo >= toks.length) { stamp(toks); break; }

        let k = tidy(toks, lo);
        const fresh = s.texts === 0 && !s.hasPanel;
        if (k < MIN && !fresh) {
          // too little room here: start this block on a new page (a date stamp goes with it)
          p.remove();
          const tail = s.flow.lastElementChild;
          const mark = tail && tail.classList.contains('marker') ? tail : null;
          open();
          if (mark) s.flow.append(mark);
          continue;
        }
        if (k < 1) k = 1;
        if (bi === seg.length - 1 && toks.length - k < 6 && k > 14) k = toks.length - 6;
        const rest = toks.slice(k);
        for (const t of rest) t.remove();
        stamp(toks.slice(0, k));
        toks = rest; cont = true;
        open();
      }
    });
    return made;
  }

  function layoutChapter(ch) {
    ch.slidesEl.textContent = '';
    ch.slides = [];
    const art = $('.ch-art', ch.panel);
    if (art) art.style.zoom = '';                        // a size left over from another screen shape would spoil the measuring
    ch.solo = ch.soloMode === 'all' || (ch.soloMode === 'narrow' && !wide) || (ch.under && window.innerHeight < 640);
    const stacked = ch.cover || ch.solo || !wide || ch.layout === 'stack';
    if (!stacked) ch.sec.prepend(ch.panel);

    if (!ch.blocks.length) {
      // a section of pictures only: one page, no paper
      ch.solo = true;
      const only = makeSlide(ch, true, true, false);
      only.state = { t: ch.t, when: ch.when, p: ch.p };
      ch.slides.push(only);
      const pages = [];
      for (const page of ch.more) {
        if (!('spread' in page.dataset)) { pages.push(page); continue; }
        // the board of notes: all together where there is room, one note to a page on small screens
        const notes = page.notes || (page.notes = Array.from(page.children));
        if (wide && window.innerHeight >= 560) { page.className = 'wall spread'; page.append(...notes); pages.push(page); }
        else for (const n of notes) { const one = el('div', 'wall one'); one.append(n); pages.push(one); }
      }
      for (const page of pages) {
        const s = makeSlide(ch, false, true, false);
        s.page = page; s.node.classList.add('mem-slide'); s.inner.append(page);
        s.state = Object.assign({}, only.state);
        ch.slides.push(s);
      }
      return;
    }

    // measure this chapter's own reading line (papers differ: some are handwritten)
    const probe = makeSlide(ch, false, false, stacked);
    const pp = el('p', 'blk'), pw = el('span', 'w'); pw.textContent = 'Soumyha';
    pp.append(pw); probe.flow.append(pp);
    lineH = parseFloat(getComputedStyle(probe.flow).lineHeight) || 28;
    lead = Math.max(0, (lineH - pw.getBoundingClientRect().height) / 2);
    probe.node.remove();
    if (ch.under && !ch.solo) {
      // the whole paragraph goes beneath the pictures on one page: measure it, and give the pictures the rest
      const all = makeSlide(ch, false, false, false), ap = el('p', 'blk');
      all.node.classList.add('has-panel');
      for (const b of ch.blocks) if (b.tokens) ap.append(...b.tokens);
      all.flow.append(ap);
      const cs = getComputedStyle(all.sheet);
      const need = all.sheet.offsetHeight + parseFloat(cs.marginTop) + parseFloat(cs.marginBottom);
      ch.panel.style.setProperty('--ph', Math.max(window.innerHeight * .4, all.body.clientHeight - need - 8).toFixed(0) + 'px');
      all.node.remove();
    }
    capMax = lineH * (wide ? 16 : Math.max(15, Math.floor(window.innerHeight / 54)));

    if (ch.under) capMax = 1e6;                          // this one stays whole on its page wherever the screen allows
    const segs = [[]];
    for (const b of ch.blocks) {
      if (b.marker && segs[segs.length - 1].length) segs.push([]);
      segs[segs.length - 1].push(b);
    }
    const state = { t: ch.t, when: ch.when, p: ch.p };
    for (const seg of segs) {
      const snap = Object.assign({}, state);
      const run = cap => { Object.assign(state, snap); return fill(ch, seg, stacked, cap, state); };
      const drop = list => list.forEach(s => s.node.remove());
      const pages = list => list.filter(s => !s.solo);
      let made = run(capMax);
      if (pages(made).length > 1) {
        // even the pages out, so a memory never ends on two stray lines
        const hs = pages(made).map(s => s.flow.offsetHeight);
        const lastH = hs[hs.length - 1], most = Math.max.apply(null, hs);
        if (lastH < most * 0.6) {
          const n = hs.length, total = hs.reduce((a, b) => a + b, 0);
          let ok = false;
          for (const extra of [1.3, 2.8]) {
            const cap = total / n + lineH * extra;
            if (cap >= capMax) break;
            drop(made); made = run(cap);
            if (pages(made).length === n) { ok = true; break; }
          }
          if (!ok) { drop(made); made = run(capMax); }
        }
      }
      ch.slides.push(...made);
    }
  }

  // Beside the paper, the keepsakes are made as large as the screen allows: the biggest size at
  // which the title and everything under it still fit the height of the window.
  function fitPanel(ch) {
    const art = $('.ch-art', ch.panel);
    if (!art) return;
    art.style.zoom = '';
    ch.panel.classList.remove('snug');
    if (ch.panel.parentNode !== ch.sec) return;          // inside a page (phones, title pages): sized by the stylesheet
    const cs = getComputedStyle(ch.panel);
    const room = ch.panel.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const wide0 = ch.panel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const kids = Array.from(ch.panel.children);
    const fitsAt = z => {
      art.style.zoom = String(z);
      let top = Infinity, bottom = -Infinity;
      for (const k of kids) { const r = k.getBoundingClientRect(); if (r.height) { top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom); } }
      const box = art.getBoundingClientRect(), slack = box.width * .05;
      return bottom - top <= room && box.width <= wide0 + 2 && Array.from(art.children).every(k => k.getBoundingClientRect().right <= box.right + slack);
    };
    const own = parseFloat(getComputedStyle(art).getPropertyValue('--zmax'));
    const most = own || (ch.sec.dataset.cols === 'art' ? 2 : ch.sec.dataset.cols === 'text' ? 1.45 : 1.7);
    let lo = .55, hi = most;
    if (!fitsAt(lo)) { ch.panel.classList.add('snug'); }
    if (fitsAt(hi)) { lo = hi; } else {
      for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; if (fitsAt(m)) lo = m; else hi = m; }
    }
    art.style.zoom = lo.toFixed(3);
  }

  // The words on the notes are made as large as the board (or the page) allows.
  function fitNotes(wall) {
    const H = wall.clientHeight, notes = $$('.note', wall), all = wall.classList.contains('spread');
    const h = i => notes[i].offsetHeight, whole = $$('p', wall);
    const fitsAt = f => {
      wall.style.setProperty('--nf', f.toFixed(2) + 'px');
      if (whole.some(p => p.scrollWidth > p.clientWidth + 1)) return false;      // no long word is ever broken
      return all ? h(0) + h(3) <= H * .905 && h(1) <= H * .91 && h(2) + h(4) <= H * .905 : h(0) <= H * .9;
    };
    let lo = 10, hi = all ? H * .05 : Math.min(H * .075, wall.clientWidth * .086, 44);
    if (!fitsAt(hi)) { for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (fitsAt(m)) lo = m; else hi = m; } fitsAt(lo); }
  }

  function anchorNow() {
    const s = slides[cur];
    return s ? s.i0 : parseFloat(store.get('sessionStorage', 'hs-at') || '-1');
  }

  function paginate(keepAt) {
    const keep = keepAt != null ? keepAt : anchorNow();
    wide = wideMQ.matches;
    root.classList.toggle('wide', wide);

    for (const ch of chapters) layoutChapter(ch);

    slides = [];
    for (const ch of chapters) {
      ch.cueAt = {};
      const pages = ch.slides.filter(s => !s.solo);
      ch.slides.forEach((s, k) => {
        s.k = k; s.index = slides.length; slides.push(s);
        s.node.dataset.ch = ch.n;
        s.node.classList.remove('measuring');
        Array.from(s.flow.children).forEach((c, j) => c.style.setProperty('--k', j));
        s.cues = $$('[data-cue]', s.flow).map(c => c.dataset.cue);
        for (const c of s.cues) ch.cueAt[c] = k;
        $$('.w', s.flow).forEach((w, j) => w.style.setProperty('--wj', j));
        if (ch.cover) {
          if (k < ch.slides.length - 1 && s.begin) { s.begin.remove(); s.begin = null; }
        } else if (!s.solo && pages.length > 1) {
          for (const pg of pages) s.pager.append(el('i', pg === s ? 'on' : ''));
        }
      });
    }
    // the 2019-2026 line follows the words: a date in the text moves the marker when its page is reached
    for (const ch of chapters) {
      const st = { t: ch.t, when: ch.when, p: ch.p };
      for (const s of ch.slides) {
        for (const m of $$('[data-t]', s.flow)) { st.t = +m.dataset.t; if (m.dataset.when != null) st.when = m.dataset.when; }
        s.state = Object.assign({}, st);
      }
    }
    // a page that holds no words yet (a title page) is anchored just before the next words
    let pics = 0, last = null;
    for (let i = slides.length - 1; i >= 0; i--) {
      const s = slides[i];
      if (s.i0 != null) { pics = 0; continue; }
      const after = slides[i + 1] ? slides[i + 1].i0 : tokenCount;
      if (s.ch.blocks.length) { s.i0 = after - 0.5; continue; }
      // a section of pictures keeps anchors of its own, the same on every screen shape
      if (s.ch !== last) { last = s.ch; pics++; }
      s.i0 = Math.ceil(after) - 0.5 - 0.1 * pics + 0.01 * s.k;
    }
    placeStars();
    for (const ch of chapters) fitPanel(ch);
    for (const wall of $$('.wall', deck)) fitNotes(wall);

    const dTop = deck.getBoundingClientRect().top - deck.scrollTop;
    tops = slides.map(s => Math.round(s.node.getBoundingClientRect().top - dTop));

    let at = 0;
    if (keep != null && keep >= 0) for (let i = 0; i < slides.length; i++) if (slides[i].i0 <= keep) at = i;
    cur = -1; lastArranged = null;
    deck.scrollTop = tops[at];
    target = at;
    activate(at);
    setProgress();
    tie(deck.scrollTop);
  }

  /* --------------------------------------------- the desk around the pages */
  const desk = $('.desk'), sky = $('.sky'), snow = $('.snow');
  // the worlds: one behind each section; at most two are ever shown (one leaving, one arriving)
  const world = $('.world'), sceneEls = {};
  $$('.scene', world).forEach(e => { sceneEls[e.dataset.s] = e; });
  const sceneOf = ch => sceneEls[ch.n] || sceneEls[0];
  function stage(a, b, f) {
    for (const k in sceneEls) { const e = sceneEls[k], on = e === a || e === b; if (e.classList.contains('on') !== on) e.classList.toggle('on', on); }
    a.style.setProperty('--p', b ? f.toFixed(3) : '0');
    a.style.setProperty('--o', '1');
    if (b) { b.style.setProperty('--p', (f - 1).toFixed(3)); b.style.setProperty('--o', f.toFixed(3)); b.classList.add('seen'); }
  }
  const DOODLES = [];
  const doodles = DOODLES.map(([name, cls, size], j) => {
    const d = doodle(name, cls);
    d.style.setProperty('--sz', size + 'rem');
    d.style.setProperty('--d', (3.4 + (j % 5) * .7) + 's');
    d.style.setProperty('--dl', (-j * .37) + 's');
    desk.append(d);
    return d;
  });
  // every chapter rearranges the same doodles, so the desk changes without ever being a different desk
  function arrange(ch) {
    const rnd = seeded(ch.n * 7919 + 96);
    const split = wide && !ch.solo && ch.layout !== 'stack' && !ch.cover;
    const x0 = !wide ? 9 : !split ? 20 : ch.layout === 'split-l' ? 4 : 52, x1 = !wide ? 91 : !split ? 80 : ch.layout === 'split-l' ? 48 : 96;
    const y0 = wide ? 17 : 9, y1 = wide ? 84 : 89;
    doodles.forEach(d => {
      let x, y, tries = 0;
      do { x = 3 + rnd() * 94; y = 11 + rnd() * 74; tries++; } while (tries < 16 && x > x0 && x < x1 && y > y0 && y < y1);
      const r = (rnd() * 80 - 40).toFixed(1), s = (.8 + rnd() * .5).toFixed(2);
      d.style.transform = 'translate(calc(' + x.toFixed(2) + 'vw - 50%), calc(' + y.toFixed(2) + 'vh - 50%)) rotate(' + r + 'deg) scale(' + s + ')';
    });
  }
  (() => {
    const rnd = seeded(2026);
    for (let j = 0; j < 54; j++) {
      const i = el('i');
      i.style.cssText = 'left:' + (rnd() * 100).toFixed(2) + '%;top:' + (rnd() * 100).toFixed(2) + '%;--s:' + (1.5 + rnd() * 2.5).toFixed(1) + 'px;--d:' + (2.6 + rnd() * 4).toFixed(1) + 's;--dl:-' + (rnd() * 5).toFixed(1) + 's';
      sky.append(i);
    }
    for (let j = 0; j < 26; j++) {
      const i = el('i');
      i.style.cssText = '--x:' + (rnd() * 100).toFixed(1) + '%;--s:' + (4 + rnd() * 6).toFixed(1) + 'px;--d:' + (7 + rnd() * 8).toFixed(1) + 's;--dl:-' + (rnd() * 14).toFixed(1) + 's;--dx:' + (rnd() * 90 - 45).toFixed(0) + 'px';
      snow.append(i);
    }
  })();

  /* ------------------------------------------------ what is on screen */
  const whereNo = $('.where-no'), whereTitle = $('.where-title');
  const tlTrack = $('.tl-track'), tlNow = $('.tl-now'), tlWhen = $('.tl-when');
  const progress = $('.progress');
  const rail = $('.rail');
  const toc = $('#toc'), look = $('#look'), read = $('#read');

  chapters.forEach(ch => {
    const b = el('button');
    b.type = 'button';
    const label = ch.n ? pad(ch.n) + '  ' + ch.title : ch.title;
    b.dataset.label = label;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', () => jump(ch.slides[0].index));
    rail.append(b);
    ch.railBtn = b;
    ch.tocBtn = $('[data-go="' + ch.n + '"]', toc);
  });

  function activate(i) {
    const prev = slides[cur], s = slides[i], ch = s.ch;
    cur = i;
    if (prev) prev.node.classList.remove('is-active');
    s.node.classList.add('is-active', 'seen');
    ch.sec.classList.add('entered');

    if (!prev || prev.ch !== ch) {
      whereNo.textContent = ch.n ? pad(ch.n) + ' / ' + pad(lastChapter) : '';
      whereTitle.textContent = ch.n ? ch.title : 'Chapters';
      for (const c of chapters) {
        const on = c === ch;
        c.railBtn.setAttribute('aria-current', String(on));
        if (c.tocBtn) c.tocBtn.setAttribute('aria-current', String(on));
      }
      if ((root.dataset.env || '') !== ch.env) { root.dataset.env = ch.env; paintBar(); }
    }
    if (lastArranged !== ch) { lastArranged = ch; arrange(ch); }
    root.classList.toggle('on-cover', i === 0);
    root.classList.toggle('finale', i === slides.length - 1);
    root.classList.toggle('snowing', s.state.p === 'snow');

    const sc = sceneOf(ch);
    sc.classList.add('seen');
    if (ch.more.length) sc.dataset.page = s.k;            // its world changes a little with every memory
    for (const name in ch.cueAt) { const on = s.k >= ch.cueAt[name]; ch.sec.classList.toggle('cue-' + name, on); sc.classList.toggle('cue-' + name, on); }
    if (reduce.matches) stage(sc, null, 0);
    // a letter that was scrolled past instead of clicked is opened all the same
    if (ch.envelope && s.k > 0) ch.sec.classList.add('opened');

    const st = s.state;
    if (st.t != null) {
      const x = clamp((st.t - 2019) / 8 * 100, 0, 100);
      tlTrack.style.setProperty('--now', x.toFixed(2) + '%');
      tlWhen.textContent = st.when || '';
      tlNow.dataset.align = x < 14 ? 'l' : x > 86 ? 'r' : 'c';
    } else {
      tlTrack.style.setProperty('--now', '0%');
      tlWhen.textContent = '';
    }
    store.set('sessionStorage', 'hs-at', String(s.i0));
    // tells the private world (messenger, shared activity) which page is open; opened as a plain file, nobody listens
    document.dispatchEvent(new CustomEvent('memory:page', { detail: { section: ch.n, page: s.k + 1 } }));
  }

  function setProgress() {
    const max = deck.scrollHeight - deck.clientHeight;
    progress.style.setProperty('--p', max > 0 ? (deck.scrollTop / max).toFixed(4) : '0');
  }

  let ticking = false, settle = 0, moving = false, touchFrom = null;
  // a swipe, however fast, turns one page: the scroll is held within the neighbours of the page it began on
  deck.addEventListener('touchstart', () => { touchFrom = cur; moving = false; }, { passive: true });
  deck.addEventListener('scroll', () => {
    if (frozen != null) return;
    if (touchFrom != null) {
      const y = deck.scrollTop;
      const lo = tops[Math.max(0, touchFrom - 1)], hi = tops[Math.min(tops.length - 1, touchFrom + 1)];
      if (y > hi + 1) deck.scrollTop = hi; else if (y < lo - 1) deck.scrollTop = lo;
    }
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    clearTimeout(settle);
    settle = setTimeout(() => { moving = false; target = cur; }, 140);
  }, { passive: true });

  function onScroll() {
    ticking = false;
    if (frozen != null) return;
    const y = deck.scrollTop;
    let best = 0, gap = Infinity;
    for (let i = 0; i < tops.length; i++) {
      const d = Math.abs(tops[i] - y);
      if (d < gap) { gap = d; best = i; }
    }
    setProgress();
    if (best !== cur) activate(best);
    tie(y);
  }

  // Movement that belongs to the scroll itself: a page tilts into place as it arrives, the
  // paper under it settles, and the doodles and keepsakes shift a little while a page turns.
  let tied = null;
  function tie(y) {
    if (reduce.matches || !slides.length) return;
    const H = deck.clientHeight || 1;
    for (let i = Math.max(0, cur - 1); i <= Math.min(slides.length - 1, cur + 1); i++) {
      const d = clamp((tops[i] - y) / H, -1, 1), st = slides[i].node.style;
      st.setProperty('--d', d.toFixed(3));
      st.setProperty('--a', Math.abs(d).toFixed(3));
    }
    const sc = Math.sin(Math.PI * (((y % H) + H) % H) / H).toFixed(3);
    world.style.setProperty('--sc', sc);
    // between two sections the world behind changes: the old one rises away, the new one comes up
    let below = 0;
    for (let i = 0; i < tops.length; i++) if (tops[i] <= y + .5) below = i;
    const next = Math.min(tops.length - 1, below + 1), span = tops[next] - tops[below];
    const f = span > 0 ? clamp((y - tops[below]) / span, 0, 1) : 0;
    const A = sceneOf(slides[below].ch), B = sceneOf(slides[next].ch);
    if (A !== B && f > .002) stage(A, B, f); else stage(A, null, 0);
    const panel = slides[cur].ch.panel;
    if (tied && tied !== panel) tied.style.removeProperty('--sc');
    panel.style.setProperty('--sc', sc);
    tied = panel;
  }

  /* --------------------------------------------------------- moving */
  function jump(i, instant) {
    i = clamp(i, 0, slides.length - 1);
    touchFrom = null;
    const far = Math.abs(i - cur) > 2;
    target = i;
    if (instant || reduce.matches) { deck.scrollTo({ top: tops[i], behavior: 'auto' }); return; }
    if (far) {
      // long jumps: the page is swapped while it is out of sight, instead of racing past every page
      deck.classList.add('hop');
      setTimeout(() => {
        deck.scrollTo({ top: tops[i], behavior: 'auto' });
        requestAnimationFrame(() => deck.classList.remove('hop'));
      }, 240);
      return;
    }
    moving = true;
    deck.scrollTo({ top: tops[i], behavior: 'smooth' });
  }
  const go = dir => jump((moving ? target : cur) + dir);

  // wheel and trackpad: one gesture turns one page
  let acc = 0, lastWheel = 0, lastAbs = 0, locked = false, lockAt = 0;
  deck.addEventListener('wheel', e => {
    if (e.ctrlKey) return;
    e.preventDefault();
    const now = e.timeStamp || performance.now();
    const d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
    const abs = Math.abs(d), gap = now - lastWheel;
    lastWheel = now;
    if (locked) {
      const since = now - lockAt;
      const fresh = (gap > 140 && since > 420) || (since > 700 && abs > lastAbs * 1.7 + 14);
      lastAbs = abs;
      if (!fresh) return;
      locked = false; acc = 0;
    }
    lastAbs = abs;
    if (gap > 220) acc = 0;
    acc += d;
    if (Math.abs(acc) >= 24) {
      go(acc > 0 ? 1 : -1);
      acc = 0; locked = true; lockAt = now;
    }
  }, { passive: false });

  window.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || toc.open || look.open || read.open) return;
    const onControl = e.target instanceof Element && e.target.closest('button, a, input, textarea, select');
    let dir = 0;
    switch (e.key) {
      case 'ArrowDown': case 'PageDown': case 'j': dir = 1; break;
      case 'ArrowUp': case 'PageUp': case 'k': dir = -1; break;
      case ' ': case 'Spacebar': if (onControl) return; dir = e.shiftKey ? -1 : 1; break;
      case 'Home': e.preventDefault(); jump(0); return;
      case 'End': e.preventDefault(); jump(slides.length - 1); return;
      default: return;
    }
    e.preventDefault();
    go(dir);
  });

  /* ------------------------------- photographs and screenshots, up close */
  const frame = $('.look-frame', look), lookImg = $('img', look), lookCap = $('.look-cap', look), lookCount = $('.look-count', look);
  const EASE = 'cubic-bezier(.22,1,.36,1)';
  let set = [], at = 0, closing = false;
  function fillLook() {
    const btn = set[at], img = $('img', btn), cap = $('.pol-cap, .po-cap', btn);
    look.dataset.kind = btn.dataset.kind || 'photo';
    look.classList.toggle('many', set.length > 1);
    if (img) {
      lookImg.width = +img.getAttribute('width') || img.naturalWidth; lookImg.height = +img.getAttribute('height') || img.naturalHeight; lookImg.alt = img.alt;
      look.style.setProperty('--ar', (lookImg.width / lookImg.height).toFixed(4)); look.style.setProperty('--nw', String(lookImg.width));
    }
    lookImg.src = btn.dataset.look;
    lookCap.textContent = cap ? cap.textContent : '';
    lookCount.textContent = set.length > 1 ? pad(at + 1) + ' / ' + pad(set.length) : '';
  }
  // the picture grows out of the place it was clicked, and goes back there
  function fromThumb(btn) {
    const img = $('img', btn);
    if (!img) return null;
    const a = img.getBoundingClientRect(), b = lookImg.getBoundingClientRect();
    if (!a.width || !b.width) return null;
    const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top + a.height / 2 - (b.top + b.height / 2);
    return 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) scale(' + (a.width / b.width).toFixed(4) + ')';
  }
  function lookAt(btn) {
    const group = btn.closest('[data-gallery]');
    set = group ? $$('[data-look]', group) : [btn];
    at = Math.max(0, set.indexOf(btn));
    closing = false;
    fillLook();
    if (typeof look.showModal !== 'function') return;
    look.showModal();
    frame.style.removeProperty('--tx'); frame.style.removeProperty('--ty');
    if (reduce.matches || !frame.animate) return;
    const from = fromThumb(btn);
    if (from) frame.animate([{ transform: from, opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: EASE });
  }
  function unlook() {
    if (!look.open || closing) return;
    const from = !reduce.matches && frame.animate ? fromThumb(set[at]) : null;
    if (!from) { look.close(); return; }
    closing = true;
    look.classList.add('leaving');
    frame.animate([{ transform: getComputedStyle(frame).transform, opacity: 1 }, { transform: from, opacity: .2 }], { duration: 300, easing: 'cubic-bezier(.4,0,.6,1)' })
      .onfinish = () => { look.classList.remove('leaving'); closing = false; look.close(); };
  }
  function turnLook(dir) {
    if (set.length < 2 || closing) return;
    at = (at + dir + set.length) % set.length;
    fillLook();
    if (!reduce.matches && frame.animate) frame.animate([{ transform: 'translateX(' + dir * 46 + 'px) rotate(' + dir * 1.5 + 'deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: EASE });
  }
  look.addEventListener('click', e => {
    e.stopPropagation();
    const t = e.target instanceof Element ? e.target : null;
    if (t && t.closest('.look-prev')) turnLook(-1);
    else if (t && t.closest('.look-next')) turnLook(1);
    else unlook();
  });
  look.addEventListener('cancel', e => { e.preventDefault(); unlook(); });
  look.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); turnLook(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); turnLook(-1); }
  });
  look.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || reduce.matches || closing) return;
    frame.style.setProperty('--tx', ((e.clientX / window.innerWidth) * 2 - 1).toFixed(3));
    frame.style.setProperty('--ty', ((e.clientY / window.innerHeight) * 2 - 1).toFixed(3));
  }, { passive: true });
  let sx = null;
  look.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  look.addEventListener('touchend', e => {
    if (sx == null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 48) { turnLook(dx < 0 ? 1 : -1); e.preventDefault(); }
  });

  /* ------------------------------------------- a sticky note, up close */
  const hold = $('.note-hold', read), readCount = $('.look-count', read);
  let notesAt = 0;
  const allNotes = () => $$('.wall .note', deck);
  function showNote(dir) {
    const notes = allNotes();
    notesAt = (notesAt + notes.length) % notes.length;
    const copy = notes[notesAt].cloneNode(true);
    hold.replaceChildren(copy); hold.scrollTop = 0;
    readCount.textContent = pad(notesAt + 1) + ' / ' + pad(notes.length);
    if (!reduce.matches && copy.animate) copy.animate(dir
      ? [{ transform: 'translateX(' + dir * 60 + 'px) rotate(' + dir * 3 + 'deg)', opacity: 0 }, { transform: 'rotate(-.6deg)', opacity: 1 }]
      : [{ transform: 'rotate(-5deg) scale(.72)', opacity: 0 }, { transform: 'rotate(-.6deg)', opacity: 1 }], { duration: 420, easing: EASE });
  }
  function readNote(note) {
    if (typeof read.showModal !== 'function') return;
    notesAt = Math.max(0, allNotes().indexOf(note));
    read.showModal(); showNote(0);
  }
  read.addEventListener('click', e => {
    e.stopPropagation();
    const t = e.target instanceof Element ? e.target : null;
    const pic = t && t.closest('[data-look]');
    if (pic) lookAt(pic);
    else if (t && t.closest('.look-prev')) { notesAt--; showNote(-1); }
    else if (t && t.closest('.look-next')) { notesAt++; showNote(1); }
    else if (!t || !t.closest('.note')) read.close();
  });
  read.addEventListener('keydown', e => {
    if (look.open) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); notesAt++; showNote(1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); notesAt--; showNote(-1); }
  });
  read.addEventListener('cancel', e => { if (look.open) e.preventDefault(); });      // Escape closes the picture first, then the note
  let rx = null;
  read.addEventListener('touchstart', e => { rx = [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  read.addEventListener('touchend', e => {
    if (!rx) return;
    const dx = e.changedTouches[0].clientX - rx[0], dy = e.changedTouches[0].clientY - rx[1]; rx = null;
    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) { notesAt += dx < 0 ? 1 : -1; showNote(dx < 0 ? 1 : -1); }
  }, { passive: true });

  // things lean a little towards the pointer
  let px = 0, py = 0, pending = false;
  window.addEventListener('pointermove', e => {
    if (e.pointerType === 'touch' || reduce.matches) return;
    px = e.clientX; py = e.clientY;
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      const mx = ((px / window.innerWidth) * 2 - 1).toFixed(3), my = ((py / window.innerHeight) * 2 - 1).toFixed(3);
      world.style.setProperty('--mx', mx); world.style.setProperty('--my', my);
      const s = slides[cur];
      if (s) { s.ch.panel.style.setProperty('--mx', mx); s.ch.panel.style.setProperty('--my', my); }
    });
  }, { passive: true });

  /* ------------------------------------------------- small interactions */
  // a few sparks fly off the button when the surprise is opened
  function burst(btn) {
    const r = btn.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < 9; i++) {
      const d = doodle(i % 3 ? 'spark' : 'star', 'burst');
      const ang = (i / 9) * Math.PI * 2 + .4, far = 70 + (i % 3) * 34;
      d.style.left = cx + 'px'; d.style.top = cy + 'px';
      d.style.setProperty('--bx', (Math.cos(ang) * far * 1.5).toFixed(0) + 'px');
      d.style.setProperty('--by', (Math.sin(ang) * far).toFixed(0) + 'px');
      d.style.setProperty('--bd', (i * 18) + 'ms');
      document.body.append(d);
      setTimeout(() => d.remove(), 1100);
    }
  }
  let stars = 0;
  document.addEventListener('click', e => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const star = t.closest('.starnote');
    for (const open of $$('.starnote[aria-expanded="true"]')) if (open !== star) open.setAttribute('aria-expanded', 'false');
    if (star) { star.setAttribute('aria-expanded', String(star.getAttribute('aria-expanded') !== 'true')); return; }

    if (t.closest('.open-btn')) {
      // the surprise: the photograph lifts, the small things scatter, the first note comes up
      if (reduce.matches) { go(1); return; }
      burst(t.closest('.open-btn'));
      root.classList.add('opening');
      setTimeout(() => { go(1); setTimeout(() => root.classList.remove('opening'), 1000); }, 430);
      return;
    }
    const env = t.closest('.envelope');
    if (env) {
      const ch = chapters.find(c => c.panel.contains(env));
      const was = ch.sec.classList.contains('opened');
      ch.sec.classList.add('opened');
      setTimeout(() => { const s = slides[cur]; if (s && s.ch === ch && s.k === 0) go(1); }, was || reduce.matches ? 0 : 1350);
      return;
    }
    const stick = t.closest('.stick');
    if (stick) {
      // a sticker, pressed: it jumps, and a few sparks fly
      stick.classList.remove('boing'); void stick.offsetWidth; stick.classList.add('boing');
      if (!reduce.matches) burst(stick);
      return;
    }
    const sticky = t.closest('.note-open');
    if (sticky) { readNote(sticky.closest('.note')); return; }
    const photo = t.closest('[data-look]');
    if (photo) { lookAt(photo); return; }
    if (t.closest('.begin')) { go(1); return; }
    // a keepsake that is touched gives a little under the finger
    const thing = t.closest('.ch-art > *');
    if (thing && !reduce.matches && thing.animate && !t.closest('button')) thing.animate([{ scale: 1 }, { scale: .95 }, { scale: 1 }], { duration: 280, easing: 'ease-out' });
    const chance = t.closest('.chance-btn');
    if (chance) {
      const on = chance.getAttribute('aria-pressed') !== 'true';
      chance.setAttribute('aria-pressed', String(on));
      chance.closest('.chance').classList.toggle('on', on);
      return;
    }
    const coin = t.closest('.coin');
    if (coin) { coin.classList.toggle('flip'); return; }

    // the last chapter: a touch on the empty sky leaves a star there
    if (root.dataset.env === 'night' && t.closest('#deck') && !t.closest('.sheet, button, a')) {
      const s = doodle('spark', 'tap');
      s.style.left = (e.clientX / window.innerWidth * 100).toFixed(2) + '%';
      s.style.top = (e.clientY / window.innerHeight * 100).toFixed(2) + '%';
      s.style.rotate = ((stars * 37) % 50 - 25) + 'deg';
      s.style.scale = String(.7 + ((stars * 53) % 60) / 100);
      sky.append(s);
      if (++stars > 90) { const old = $('.dd.tap', sky); if (old) old.remove(); }
    }
  });

  $('#where').addEventListener('click', () => { if (typeof toc.showModal === 'function') toc.showModal(); });
  toc.addEventListener('click', e => {
    e.stopPropagation();
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    const item = t.closest('[data-go]');
    if (item) {
      const ch = chapters.find(c => c.n === +item.dataset.go);
      toc.close();
      if (ch) jump(ch.slides[0].index);
    } else if (t.closest('.toc-close') || t === toc) {
      toc.close();
    }
  });

  /* ---------------------------------------------------------- star notes
     Optional. Notes come from stars.js; with none listed, nothing is added. */
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.500l2.300 7.700 7.700 2.800-7.700 2.800L12 22.500l-2.300-7.700L2 12l7.700-2.800z"/></svg>';
  function placeStars() {
    const notes = Array.isArray(window.STAR_NOTES) ? window.STAR_NOTES : [];
    const used = new Map();
    for (const note of notes) {
      if (!note || typeof note.text !== 'string' || !note.text.trim()) continue;
      const ch = chapters.find(c => c.n === +note.chapter);
      if (!ch) continue;
      let s = ch.slides.find(x => x.texts > 0) || ch.slides[0];
      if (note.near) { const hit = ch.slides.find(x => x.flow.textContent.includes(note.near)); if (hit) s = hit; }
      const slot = used.get(s) || 0; used.set(s, slot + 1);
      const btn = el('button', 'starnote');
      btn.type = 'button';
      btn.innerHTML = STAR;
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-label', 'A note kept in a star');
      const card = el('div', 'starcard');
      card.textContent = note.text;
      const y = (wide ? 15 : 9) + slot * 9 + '%';
      btn.style.setProperty('--sy', y); card.style.setProperty('--sy', y);
      s.node.append(btn, card);
    }
  }

  /* -------------------------------------------------------------- start */
  let rt = 0;
  window.addEventListener('resize', () => {
    // remember the words on screen before the browser shuffles anything
    if (frozen == null && slides.length) frozen = anchorNow();
    clearTimeout(rt);
    rt = setTimeout(() => {
      const keep = frozen;
      frozen = null;
      paginate(keep);
    }, 180);
  });

  function start() {
    setTheme(root.dataset.theme === 'dark' ? 'dark' : 'light', false);
    paginate();
    requestAnimationFrame(() => root.classList.add('ready'));
  }
  const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  // the pages are measured with these fonts, so make sure they are in before the first layout
  const wanted = document.fonts && document.fonts.load ? Promise.all(['700 40px Caveat', '400 16px Figtree', '600 24px Caveat', '600 12px "JetBrains Mono"'].map(f => document.fonts.load(f).catch(() => null))) : Promise.resolve();
  Promise.race([Promise.all([fonts, wanted]), new Promise(r => setTimeout(r, 2500))]).then(start, start);

  // used for checking: the words on the pages against the words that were in the file
  // (layout boxes only, so the check never disturbs an animation or a tilted page)
  const fits = s => {
    if (s.solo) {
      // a title page: its heading and keepsakes must sit inside the page, one under the other
      const p = s.page ? $('.mem-in', s.page) || s.page : s.ch.panel, box = (s.page || p).getBoundingClientRect();
      const kids = [];
      for (const c of Array.from(p.children)) {
        if (c.classList.contains('gift-bits') || c.classList.contains('bit')) continue;
        if (getComputedStyle(c).display === 'contents') kids.push(...Array.from(c.children)); else kids.push(c);
      }
      const rects = kids.map(c => c.getBoundingClientRect()).filter(r => r.height > 0);
      if (rects.some(r => r.top < box.top - 12 || r.bottom > box.bottom + 12 || r.left < -2 || r.right > window.innerWidth + 2)) return false;
      if (!(wide && s.ch.cover) && s.ch.blocks.length) {
        const rows = kids.filter(c => c.offsetHeight > 0).sort((a, b) => a.offsetTop - b.offsetTop);
        for (let i = 1; i < rows.length; i++) if (rows[i].offsetTop < rows[i - 1].offsetTop + rows[i - 1].offsetHeight - 3) return false;
      }
      return true;
    }
    const b = s.body, sh = s.sheet, f = s.flow, n = s.node;
    const bTop = b.offsetTop, bBot = bTop + b.offsetHeight;
    return !(sh.offsetTop < bTop - 1 || sh.offsetTop + sh.offsetHeight > bBot + 1 || f.offsetTop + f.offsetHeight > sh.offsetHeight + 1
      || sh.offsetLeft < 0 || sh.offsetLeft + sh.offsetWidth > n.clientWidth + 1 || bBot > n.clientHeight + 1 || b.offsetHeight < 60
      || (s.hasPanel && s.ch.panel.offsetTop + s.ch.panel.offsetHeight > bTop + 1));
  };
  window.__story = {
    source: () => sourceText,
    onPages: () => chapters.map(ch => {
      const out = []; let buf = null;
      for (const s of ch.slides) for (const p of $$('.blk', s.flow)) {
        if (p.classList.contains('cont') && buf != null) buf += p.textContent;
        else { if (buf != null) out.push(buf); buf = p.textContent; }
      }
      if (buf != null) out.push(buf);
      return out.join('\u00b6');
    }).join('\u00b6'),
    pages: () => slides.length,
    // how many separate blocks of text each section holds (must be 1: the whole paragraph)
    blocks: () => chapters.map(ch => ch.slides.reduce((n, s) => n + $$('.blk:not(.cont)', s.flow).length, 0)),
    perSection: () => chapters.map(ch => ch.slides.length),
    clipped: () => slides.filter(s => !fits(s)).map(s => s.index),
    // on wide screens: chapters whose keepsakes do not fit beside the paper
    tight: () => chapters.filter(ch => ch.panel.parentNode === ch.sec).filter(ch => {
      const r = ch.panel.getBoundingClientRect();
      return Array.from(ch.panel.children).some(c => { const q = c.getBoundingClientRect(); return q.bottom > r.bottom - 40 || q.top < r.top + 40 || q.right > r.right + 4 || q.left < r.left - 4; });
    }).map(ch => ch.n),
    first: n => { const ch = chapters.find(c => c.n === n); return ch ? ch.slides[0].index : -1; },
    goTo: i => jump(i, true),
    current: () => cur,
    wide: () => wide,
  };
})();
