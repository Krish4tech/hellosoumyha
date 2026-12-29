/* Hello Soumyha!! — the private world: the entrance, the messenger, shared activity.
   Nothing here decides who someone is. The server does: it checks the access code, signs the session,
   and its database rules decide what each session may read or change. This file only shows the result.
   Messages are always put on the page as plain text (textContent), never as HTML. */
(() => {
  'use strict';
  const CFG = window.PW_CONFIG, root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const wideMQ = matchMedia('(min-width: 920px) and (min-aspect-ratio: 5/4), (min-width: 620px) and (max-height: 520px) and (min-aspect-ratio: 3/2)');
  const SVG = 'http://www.w3.org/2000/svg';
  function h(tag, props, ...kids) {
    const e = document.createElement(tag);
    for (const k in props || {}) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'style') e.style.cssText = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    for (const k of kids.flat()) if (k != null && k !== false) e.append(k);
    return e;
  }
  function icon(d, cls, box) {
    const s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', box || '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); if (cls) s.setAttribute('class', cls);
    for (const x of [].concat(d)) { const p = document.createElementNS(SVG, 'path'); if (typeof x === 'string') p.setAttribute('d', x); else for (const k in x) p.setAttribute(k, x[k]); s.append(p); }
    return s;
  }
  const I = {
    chat: 'M4 5.5h16v10.500h-9l-4.500 4v-4H4z', send: 'M4 11.500L20 4l-5 16-3.500-6.500zM11.500 13.500L20 4', mic: 'M12 3.500a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21',
    smile: 'M12 3.500a8.500 8.500 0 1 0 0 17 8.500 8.500 0 0 0 0-17zM8 14q4 4.500 8 0M9 9.300v.7M15 9.300v.7', x: 'M6 6l12 12M18 6L6 18', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', stop: 'M7 7h10v10H7z',
    map: 'M6 16.500a2.300 2.300 0 1 0 .01 0M8.500 18.800c6.500.5 7-3 4-5.300s-1.500-5.500 4-5M17 9V3.500l4 1.700-4 1.700', dots: 'M6 12h.01M12 12h.01M18 12h.01', search: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500L20 20', door: 'M13 4H5v16h8M10 12h10M16.500 8.500L20 12l-3.500 3.500', trash: 'M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7', pen: 'M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19z', key: 'M8 11a4 4 0 1 0 0 .01zM12 11h8v3.500M16.500 11v2.500',
  };
  const face = who => who === 'soumyha'
    ? icon([{ d: 'M24 1.500a22.500 22.500 0 1 0 0 45 22.500 22.500 0 0 0 0-45z', fill: '#E9A6A0', stroke: '#29283A', 'stroke-width': 2.400 }, { d: 'M31 17c-1.500-4-12.500-4.500-13 1.500-.5 6 13.500 4 13 11-.5 6-12 5.500-14 .5', fill: 'none', stroke: '#29283A', 'stroke-width': 4, 'stroke-linecap': 'round' }, { d: 'M38 8a3.500 3.500 0 0 1 3 5 3.500 3.500 0 0 1-3 5.500 3.500 3.500 0 0 1-5-2.500 3.500 3.500 0 0 1 0-5.500 3.500 3.500 0 0 1 5-2.500z', fill: '#FFF8E9', stroke: '#29283A', 'stroke-width': 1.600 }, { d: 'M37.200 11.700a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400z', fill: '#FFE477' }], 'pw-face', '0 0 48 48')
    : icon([{ d: 'M24 1.500a22.500 22.500 0 1 0 0 45 22.500 22.500 0 0 0 0-45z', fill: '#BFD0F7', stroke: '#29283A', 'stroke-width': 2.400 }, { d: 'M18.500 13v22M31 13L19 25l12.500 10', fill: 'none', stroke: '#29283A', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, { d: 'M38.500 6.500l1.900 4 4.400.5-3.300 3 .9 4.300-3.900-2.200-3.900 2.200.9-4.300-3.300-3 4.400-.5z', fill: '#FFE477', stroke: '#29283A', 'stroke-width': 1.600, 'stroke-linejoin': 'round' }], 'pw-face', '0 0 48 48');

  /* ------------------------------------------------------------ the session */
  // "Remember me": the session is kept in localStorage; otherwise only until the browser is closed
  const mem = new Map(), area = n => { try { return window[n]; } catch (e) { return null; } };
  const keep = { get: () => (area('localStorage') || { getItem: () => null }).getItem('pw-keep') !== 'no', set: v => { try { localStorage.setItem('pw-keep', v ? 'yes' : 'no'); } catch (e) { /* private mode */ } } };
  const storage = {
    getItem: k => { for (const n of ['sessionStorage', 'localStorage']) { try { const v = window[n].getItem(k); if (v) return v; } catch (e) { /* next */ } } return mem.get(k) || null; },
    setItem: (k, v) => { mem.set(k, v); try { const l = keep.get(); window[l ? 'localStorage' : 'sessionStorage'].setItem(k, v); window[l ? 'sessionStorage' : 'localStorage'].removeItem(k); } catch (e) { /* memory only */ } },
    removeItem: k => { mem.delete(k); for (const n of ['sessionStorage', 'localStorage']) try { window[n].removeItem(k); } catch (e) { /* nothing kept */ } },
  };
  const sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { storage, storageKey: 'pw-session', detectSessionInUrl: false } });
  let me = null, other = null, inside = false, leaving = false;
  const NAME = { soumyha: 'Soumyha', krishna: 'Krishna' };

  async function knock(body) {
    const s = body.action !== 'enter' ? (await sb.auth.getSession()).data.session : null;
    try {
      const r = await fetch(CFG.url + '/functions/v1/enter', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: CFG.key, ...(s ? { Authorization: 'Bearer ' + s.access_token } : {}) }, body: JSON.stringify(body) });
      return await r.json();
    } catch (e) { return { error: 'offline' }; }
  }
  const sorry = r => r.error === 'code' ? 'Hmm, that\u2019s not the right code. Try once more?'
    : r.error === 'wait' ? 'Too many tries. Please wait ' + (r.seconds > 90 ? Math.ceil(r.seconds / 60) + ' minutes' : 'a minute') + ', then try again.'
    : r.error === 'short' ? 'The new code needs at least 8 characters.'
    : r.error === 'session' ? 'Please log in again first.'
    : r.error === 'offline' ? 'I can\u2019t reach the other side. Is the internet on?' : 'Something went wrong there. Please try again in a moment.';

  /* ----------------------------------------------------------- the entrance */
  const gate = $('#pw-gate'), form = $('#pw-form'), codeIn = $('#pw-code'), sayEl = $('#pw-say'), goBtn = $('#pw-go');
  let who = null;
  const size = () => { if (!inside) root.classList.toggle('wide', wideMQ.matches); };
  size(); window.addEventListener('resize', size);
  $$('.pw-id', gate).forEach(b => { b.prepend(face(b.dataset.who)); b.addEventListener('click', () => choose(b.dataset.who)); });
  function choose(w) {
    who = w; gate.dataset.who = w; say('');
    $$('.pw-id', gate).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.who === w)));
    form.hidden = false; $('#pw-hi').textContent = 'Hi ' + NAME[w] + '!'; $('#pw-note').hidden = w !== 'soumyha';
    codeIn.value = ''; codeIn.focus({ preventScroll: true });
  }
  function say(t) { sayEl.textContent = t; gate.classList.remove('pw-no'); if (t) { void gate.offsetWidth; gate.classList.add('pw-no'); } }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!who || goBtn.disabled) return;
    if (!codeIn.value) { say('Type your code first.'); return; }
    goBtn.disabled = true; goBtn.textContent = 'Opening\u2026'; say('');
    keep.set($('#pw-keep').checked);
    const r = await knock({ action: 'enter', who, code: codeIn.value });
    codeIn.value = '';
    if (r.access_token) {
      const s = await sb.auth.setSession({ access_token: r.access_token, refresh_token: r.refresh_token });
      if (!s.error && await enter()) return;
      if (!s.error) return;
      r.error = 'server';
    }
    goBtn.disabled = false; goBtn.textContent = 'Come in'; say(sorry(r)); codeIn.focus({ preventScroll: true });
  });

  function shut(msg) {
    root.classList.remove('pw-wait'); gate.hidden = false; goBtn.disabled = false; goBtn.textContent = 'Come in';
    if (msg) { say(msg); }
  }
  async function logout(quiet) {
    leaving = true;
    if (!quiet) await Promise.race([sb.auth.signOut({ scope: 'local' }), new Promise(r => setTimeout(r, 2500))]);
    storage.removeItem('pw-session');
    try { sessionStorage.removeItem('hs-at'); } catch (e) { /* fine */ }
    location.reload();
  }

  /* --------------------------------- the memories, brought from private storage */
  let files = {}, stories = [];
  // One private file, asked for at the function "enter", which checks the session every time. There are no links to files: what
  // the page has got lives only in the open page and is gone with it.
  async function bring(action, path) {
    try {
      const t = (await sb.auth.getSession()).data.session.access_token;
      const r = await fetch(CFG.url + '/functions/v1/enter', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', apikey: CFG.key, Authorization: 'Bearer ' + t }, body: JSON.stringify({ action, path }) });
      if (r.ok) return await r.blob();
      if (r.status === 401 && inside && !leaving) { const u = await sb.auth.getUser(); if (u.error && u.error.status) logout(true); }
    } catch (e) { /* no internet, or logged out meanwhile */ }
    return null;
  }
  const lost = new Set();
  // until a picture is there, an empty one of the same size holds its place
  const blank = (at, e) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${+e.getAttribute('width') || 4}" height="${+e.getAttribute('height') || 3}" id="p${at.slice(0, 24)}"/>`);
  function point(scope) {
    for (const e of $$('[src^="assets/"], [data-look^="assets/"]', scope)) {
      const from = e.getAttribute('src') || e.dataset.look, at = files[decodeURIComponent(from)];
      if (!at) { lost.add(from); continue; }
      e.dataset.pw = at;
      if (e.tagName === 'IMG') e.src = blank(at, e); else e.dataset.look = blank(at, e.querySelector('img') || e);
    }
  }
  const got = new Map(), line_ = []; let running = 0;
  function picture(at) {
    if (!got.has(at)) got.set(at, new Promise(done => { line_.push([at, done]); pull(); }));
    return got.get(at);
  }
  async function pull() {
    if (running >= 5 || !line_.length) return; running++;
    const [at, done] = line_.shift(); let b = null;
    for (let i = 0; i < 4 && !b && !leaving; i++) { b = await bring('picture', at); if (!b) await new Promise(f => setTimeout(f, 800 * (i + 1))); }
    if (b) {
      const u = URL.createObjectURL(b);
      for (const e of $$(`[data-pw="${at}"]`)) if (e.tagName === 'IMG') e.src = u; else e.dataset.look = u;
      for (const e of $$('img[src^="data:image/svg"]')) if (e.src.includes('p' + at.slice(0, 24))) e.src = u;      // opened large before it had come
    } else got.delete(at);                                 // asked for again when it comes into view
    running--; done(!!b); pull();
  }
  // a section's pictures are fetched when it comes near
  let near = null;
  function pictures() {
    const of = c => new Set($$('[data-pw]', c).map(e => e.dataset.pw)), all = $$('.chapter').filter(c => $('[data-pw]', c));
    near = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) for (const at of of(e.target)) picture(at); }, { rootMargin: '100%' });
    all.forEach(c => near.observe(c));
    for (const e of $$('[data-pw]')) if (!e.closest('.chapter')) picture(e.dataset.pw);
    window.addEventListener('online', () => all.forEach(c => { near.unobserve(c); near.observe(c); }));
    window.__pictures = () => Promise.all([...new Set($$('[data-pw]').map(e => e.dataset.pw))].map(picture));      // all of them, for the tests
  }
  async function enter() {
    root.classList.add('pw-wait');
    const u = await sb.auth.getUser();
    if (u.error) { if (u.error.status) { storage.removeItem('pw-session'); shut(); } else shut('I can\u2019t reach the other side. Is the internet on?'); return false; }
    const p = await sb.from('people').select('*');
    me = (p.data || []).find(x => x.id === u.data.user.id);
    if (!me) { shut('Something went wrong there. Please try again in a moment.'); return false; }
    other = p.data.find(x => x.id !== me.id) || null;
    try {
      const d = await knock({ action: 'memories' });
      if (!d.world) throw new Error(d.error || 'world');
      const w = JSON.parse(d.world);
      files = w.files; stories = w.sections;
      const box = document.createElement('template');
      box.innerHTML = w.html;                       // our own page, from our own private storage
      point(box.content);
      window.STAR_NOTES = w.stars;
      document.body.prepend(box.content);
    } catch (e) { console.error('memories:', e && e.message); shut('The memories could not be opened. Please try again in a moment.'); return false; }
    inside = true;
    root.dataset.me = me.who;
    build();
    const s = h('script', { src: 'assets/app.js?v=b51df9f1' }); document.body.append(s);
    await new Promise(r => { s.onload = r; s.onerror = r; });
    gate.classList.add('pw-open');
    root.classList.remove('pw-shut', 'pw-wait');
    setTimeout(() => gate.remove(), reduce.matches ? 0 : 1100);
    pictures();
    start();
    return true;
  }
  /* ------------------------------------------------------------------- time */
  let skew = 0;                                       // the server's clock minus this device's
  const now = () => Date.now() + skew;
  const clock = t => new Date(Date.parse(t)).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const dayOf = ms => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const daysAgo = t => Math.round((dayOf(now()) - dayOf(Date.parse(t))) / 86400000);
  const date = t => { const d = new Date(Date.parse(t)); return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date(now()).getFullYear() ? { year: 'numeric' } : {}) }); };
  const dayName = t => { const n = daysAgo(t); return n <= 0 ? 'Today' : n === 1 ? 'Yesterday' : date(t); };
  function ago(t) {
    const m = Math.floor((now() - Date.parse(t)) / 60000), n = daysAgo(t);
    if (m < 1) return 'just now';
    if (m < 60) return m + (m === 1 ? ' minute ago' : ' minutes ago');
    if (n <= 0 || m < 180) { const x = Math.floor(m / 60); return x + (x === 1 ? ' hour ago' : ' hours ago'); }
    return n === 1 ? 'yesterday' : n < 7 ? n + ' days ago' : 'on ' + date(t);
  }
  const at = t => (daysAgo(t) > 0 ? (daysAgo(t) === 1 ? 'yesterday, ' : date(t) + ', ') : '') + clock(t);
  const long = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

  /* ------------------------------------------- small paper sheets (dialogs) */
  function sheet(cls, label, ...kids) {
    const d = h('dialog', { class: 'pw-sheet ' + cls, 'aria-label': label }, h('div', { class: 'pw-paper' }, ...kids));
    d.addEventListener('keydown', e => e.stopPropagation());
    d.addEventListener('click', e => { e.stopPropagation(); if (e.target === d && !d.dataset.stay) d.close(); });
    d.addEventListener('cancel', e => { if (d.dataset.stay) e.preventDefault(); });
    d.addEventListener('close', () => d.remove());
    document.body.append(d); d.showModal();
    return d;
  }
  const shutBtn = () => h('button', { type: 'button', class: 'pw-x', 'aria-label': 'Close', onclick: e => e.target.closest('dialog').close() }, icon(I.x));
  const btn = (text, cls, f) => h('button', { type: 'button', class: 'pw-btn ' + (cls || ''), onclick: f }, text);
  function ask(title, text, yes, no) {
    return new Promise(res => {
      let v = false;
      const d = sheet('pw-ask', title, h('h2', { text: title }), h('p', { text }), h('div', { class: 'pw-row' }, btn(no, 'plain', () => d.close()), btn(yes, 'rose', () => { v = true; d.close(); })));
      d.addEventListener('close', () => res(v));
    });
  }

  /* --------------------------------------------------- the buttons at the top */
  let chatBtn, badge, actBtn, meBtn;
  function build() {
    badge = h('b', { class: 'pw-badge', hidden: true });
    chatBtn = h('button', { type: 'button', class: 'pw-top pw-chatbtn', 'aria-label': 'Messages', 'aria-expanded': 'false', onclick: () => chat.classList.contains('on') ? closeChat() : openChat() }, icon(I.chat), badge);
    actBtn = me.who === 'krishna' && h('button', { type: 'button', class: 'pw-top', 'aria-label': 'What Soumyha explored', onclick: activity }, icon(I.map));
    meBtn = h('button', { type: 'button', class: 'pw-top pw-me', 'aria-label': 'You are ' + me.name, onclick: menu }, face(me.who));
    const theme = $('#themeBtn');
    theme.parentNode.insertBefore(h('div', { class: 'pw-cluster' }, chatBtn, actBtn, meBtn), theme);
    makeChat();
  }

  function menu() {
    const mine = me.who === 'soumyha';
    const d = sheet('pw-menu', 'You', shutBtn(), h('div', { class: 'pw-who' }, face(me.who), h('div', {}, h('h2', { text: me.name }), h('p', { text: 'You are here as ' + me.name + '.' }))),
      mine ? h('section', { class: 'pw-part' }, h('h3', { text: 'What Krishna can see' }),
        ...seesWhat(), toggle(),
        h('p', { class: 'pw-small', text: 'Switching it off stops the recording at once, and Krishna no longer sees the list or when you were last here. What was recorded before stays in your own list until you clear it. If you switch it on again, he only sees what is new from then on.' }),
        h('div', { class: 'pw-row left' }, btn('See my list', 'plain', () => { d.close(); activity(); }), clearBtn()), whereKept()) : h('section', { class: 'pw-part' }, h('h3', { text: 'Shared activity' }), h('p', { text: 'You can see which sections Soumyha opens and when she was last here, only while she shares it. She knows about it, and can switch it off or clear it for good.' }), h('div', { class: 'pw-row left' }, btn('Open it', 'plain', () => { d.close(); activity(); }))),
      h('section', { class: 'pw-part' }, h('h3', { text: 'Messages' }), h('p', { text: mine ? 'You both see when a message was delivered and seen. You can always see when Krishna was last here.' : 'You both see when a message was delivered and seen. Soumyha always sees when you were last here.' })),
      h('div', { class: 'pw-row left' }, btn('Change my code', 'plain', () => { d.close(); recode(); }), h('button', { type: 'button', class: 'pw-btn', onclick: () => logout() }, icon(I.door), 'Log out')));
  }
  /* what is seen, kept and for how long: one wording, for the first question and for her own page */
  const seesWhat = () => [
    h('p', { class: 'pw-lead2', text: 'Only if you say yes, Krishna sees:' }),
    h('ul', { class: 'pw-list2' }, h('li', { text: 'which sections you open, how many pages in, and when' }), h('li', { text: 'when you were last here, or that you are here now' })),
    h('p', { class: 'pw-lead2', text: 'Always, because it is how a messenger works:' }),
    h('ul', { class: 'pw-list2' }, h('li', { text: 'the messages and voice messages you send him' }), h('li', { text: 'when his messages reached you, and when you saw them' }), h('li', { text: 'as the one who set this up, he can also look into the database itself' })),
    h('p', { class: 'pw-small', text: 'This website does not record what you type without sending it, or anything you do on other websites.' })];
  const whereKept = () => h('details', { class: 'pw-kept' }, h('summary', { text: 'Where it is kept, who can open it, how long' }),
    h('p', { text: 'Where: in a private, locked database and file store at a company called Supabase. Not in the public part of this website.' }),
    h('p', { text: 'Who: only the two of you can open it here. Krishna set up the project, so he is also able to look into the database itself: everything in it, your messages and your list too, even while sharing is off.' }),
    h('p', { text: 'How long: your list stays until you clear it. A message stays until the one who sent it deletes it; then its words or its recording are removed. Wrong codes are counted for two days.' }),
    h('p', { text: 'Technical records: like almost every website, Supabase and GitHub, where this page is hosted, note things such as the internet address and the type of browser for a while. Krishna can look up those at Supabase. This website does not show them.' }),
    h('p', { text: 'On this device: that you are logged in, until you log out, and your recent emojis.' }));
  const clearBtn = () => btn('Clear my activity history', 'plain', async () => {
    if (!await ask('Clear your activity history?', 'Every section and time recorded so far is deleted for good, for both of you. Your messages and the memories stay as they are.', 'Delete it', 'Keep it')) return;
    const r = await sb.rpc('forget_visits'); toast(r.error ? 'That did not work. Please try again.' : 'Your activity history is deleted.'); if (!r.error && actOpen) actOpen();
  });
  function toggle() {
    const b = h('button', { type: 'button', class: 'pw-switch', role: 'switch', 'aria-checked': String(!!me.shares_activity) }, h('i'), h('span', { text: me.shares_activity ? 'Sharing is on' : 'Sharing is off' }));
    b.addEventListener('click', async () => {
      const on = !me.shares_activity; b.disabled = true;
      if (await share(on)) { b.setAttribute('aria-checked', String(on)); b.lastChild.textContent = on ? 'Sharing is on' : 'Sharing is off'; }
      b.disabled = false;
    });
    return b;
  }
  async function share(on) {
    const r = await sb.rpc('set_sharing', { p_on: on });
    if (r.error) { toast('That did not work. Please try again.'); return false; }
    me.shares_activity = on;
    if (on) { visit(true); beat(); }
    return true;
  }
  function recode() {
    const a = h('input', { type: 'password', autocomplete: 'current-password', maxlength: 64, required: true }), b = h('input', { type: 'password', autocomplete: 'new-password', minlength: 8, maxlength: 64, required: true }), c = h('input', { type: 'password', autocomplete: 'new-password', maxlength: 64, required: true });
    const out = h('p', { class: 'pw-out', role: 'status' }), ok = h('button', { type: 'submit', class: 'pw-btn' }, 'Change it');
    const d = sheet('pw-code', 'Change my code', shutBtn(), h('h2', { text: 'Change my code' }), h('form', {
      onsubmit: async e => {
        e.preventDefault();
        if (b.value.length < 8) { out.textContent = sorry({ error: 'short' }); return; }
        if (b.value !== c.value) { out.textContent = 'The two new codes are not the same.'; return; }
        ok.disabled = true; out.textContent = '';
        const r = await knock({ action: 'change', code: a.value, next: b.value });
        if (r.access_token) { await sb.auth.setSession(r); d.close(); toast('Your code is changed. Other devices have to log in again.'); return; }
        ok.disabled = false; out.textContent = r.error === 'code' ? 'The current code is not right.' : sorry(r);
      },
    }, h('label', {}, 'Current code', a), h('label', {}, 'New code (at least 8 characters)', b), h('label', {}, 'New code once more', c), out, h('div', { class: 'pw-row' }, ok)));
  }
  let toastT;
  function toast(t) {
    let e = $('.pw-toast'); if (!e) { e = h('div', { class: 'pw-toast', role: 'status' }); document.body.append(e); }
    // a sheet in front would hide it
    ($$('dialog[open]').pop() || document.body).append(e);
    e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4200);
  }

  /* -------------------------------------------------- shared activity: hers */
  let page = null, visitT = 0, lastVisit = 0;
  document.addEventListener('memory:page', e => { page = e.detail; clearTimeout(visitT); visitT = setTimeout(visit, 1200); });     // passing by is not opening
  async function visit(force) {
    if (!me || me.who !== 'soumyha' || !me.shares_activity || !page || !inside || document.visibilityState !== 'visible') return;
    lastVisit = Date.now();
    await sb.rpc('record_visit', { p_section: page.section, p_page: page.page });
  }
  for (const ev of ['pointerdown', 'keydown']) document.addEventListener(ev, () => { if (Date.now() - lastVisit > 60000) visit(); }, { passive: true, capture: true });
  function consent() {
    const pick = async on => { if (await share(on)) { delete d.dataset.stay; d.close(); } };
    const d = sheet('pw-consent', 'Before you look around', h('h2', { text: 'One thing before you look around' }),
      h('p', { text: 'Krishna would like to see where you are in this little world. It is your choice: every memory and the messenger open either way.' }),
      ...seesWhat(), h('p', { class: 'pw-small', text: 'You can change this, see the list and delete it any time: tap your picture at the top.' }), whereKept(),
      h('div', { class: 'pw-row' }, btn('Don\u2019t share', 'plain', () => pick(false)), btn('Share it', 'plain', () => pick(true))));
    d.dataset.stay = '1'; const t = $('h2', d); t.tabIndex = -1; t.style.outline = 'none'; t.focus({ preventScroll: true });
  }

  /* ----------------------------------------------- shared activity: the page */
  let actOpen = null;
  async function activity() {
    const mine = me.who === 'soumyha', body = h('div', { class: 'pw-trail' }), top = h('div', { class: 'pw-facts' });
    const d = sheet('pw-activity', 'Soumyha\u2019s activity', shutBtn(), h('h2', { text: mine ? 'What Krishna can see' : 'Soumyha\u2019s Activity' }),
      h('p', { class: 'pw-honest', text: mine ? 'This is everything that is recorded.' : 'Soumyha knows about this page. She can switch it off or clear it for good.' }), top, body);
    if (mine) body.before(h('div', { class: 'pw-row left' }, clearBtn()));
    d.dataset.big = '1';
    let once = true;
    const draw = async () => {
      const [v, p] = await Promise.all([sb.from('visits').select('*').order('id', { ascending: false }).limit(400), sb.from('people').select('*')]);
      if (v.error || p.error) { body.replaceChildren(h('p', { class: 'pw-empty', text: 'This could not be loaded. Please try again in a moment.' })); return; }
      const her = p.data.find(x => x.who === 'soumyha'), rows = v.data, name = n => (stories.find(s => s[0] === n) || [0, 'Section ' + n])[1];
      top.replaceChildren(); body.replaceChildren(); body.classList.toggle('first', once); once = false;
      const fact = (a, b, c) => h('div', { class: 'pw-fact' }, h('span', { text: a }), h('b', { text: b }), c && h('i', { text: c }));
      if (her && !mine && her.shares_activity) top.append(fact('Last active', her.last_active_at ? (online(her) ? 'Here now' : cap(ago(her.last_active_at))) : 'Not yet', her.last_active_at ? cap(at(her.last_active_at)) : ''));
      if (!her) { body.append(h('p', { class: 'pw-empty', text: 'Soumyha has not come in yet.' })); return; }
      if (!her.shares_activity && !mine) { body.append(h('p', { class: 'pw-empty', text: her.shares_activity === null ? 'Soumyha has not been asked yet. Nothing is recorded until she says yes.' : 'Soumyha is not sharing this right now.' })); return; }
      if (!rows.length) { body.append(h('p', { class: 'pw-empty', text: 'Nothing here yet. The first section opened will appear here.' })); return; }
      const hidden = mine ? rows.filter(r => !her.shares_activity || r.opened_at < her.shares_changed_at).length : 0;
      if (mine) top.append(h('p', { class: 'pw-small', text: !hidden ? 'Krishna sees this list too.' : hidden === rows.length ? 'Only you see this list now.' : 'Krishna sees only the newest ' + (rows.length - hidden) + '; the older ones are from before you last said yes.' }));
      const first = rows[0]; let start = first;                            // a visit: openings with less than half an hour between them
      for (const r of rows) { if (Date.parse(start.opened_at) - Date.parse(r.last_at) > 1800000) break; start = r; }
      top.append(fact('Latest visit', dayName(start.opened_at), clock(start.opened_at) + (clock(first.last_at) !== clock(start.opened_at) ? ' \u2013 ' + clock(first.last_at) : '')), fact('Most recent section', name(first.section), cap(at(first.last_at))));
      const seen = new Set(rows.map(r => r.section));
      top.append(h('div', { class: 'pw-dots', role: 'img', 'aria-label': seen.size + ' of ' + stories.length + ' sections opened' }, stories.map(s => h('i', { class: seen.has(s[0]) ? 'on' : '', title: s[1] })), h('span', { text: seen.size + ' of ' + stories.length + ' opened' })));
      let day = '', list;
      for (const r of rows) {
        const n = dayName(r.opened_at);
        if (n !== day) { day = n; list = h('ol', {}); body.append(h('h3', { text: n }), list); }
        const more = [r.pages > 1 ? r.pages + ' pages' : '', clock(r.last_at) !== clock(r.opened_at) ? 'last there at ' + clock(r.last_at) : ''].filter(Boolean).join(', ');
        list.append(h('li', {}, h('time', { datetime: r.opened_at, text: clock(r.opened_at) }), h('div', {}, h('button', { type: 'button', onclick: () => { d.close(); const go = $('#toc [data-go="' + r.section + '"]'); if (go) go.click(); } }, 'Opened \u201c' + name(r.section) + '\u201d'), more && h('small', { text: more }))));
      }
      if (rows.length === 400) body.append(h('p', { class: 'pw-empty', text: 'Showing the latest 400.' }));
    };
    actOpen = draw; d.addEventListener('close', () => { actOpen = null; });
    body.append(h('p', { class: 'pw-empty', text: 'Opening\u2026' }));
    await draw();
  }
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ----------------------------------------------------------- the messenger */
  let chat, list, input, sendBtn, micBtn, state, dotEl, moreBtn, recBox, editBar, typing = null;
  const msgs = new Map(), nodes = new Map(), outbox = [];         // by client_id
  let oldest = Infinity, allLoaded = false, ready = false, unread = 0, tapped = null;
  const online = p => p && p.last_active_at && now() - Date.parse(p.last_active_at) < 75000;

  function makeChat() {
    dotEl = h('i', { class: 'pw-dot' }); state = h('span', { class: 'pw-state' });
    const ow = me.who === 'soumyha' ? 'krishna' : 'soumyha';
    list = h('div', { class: 'pw-list', role: 'log', 'aria-label': 'Conversation', tabindex: 0 });
    moreBtn = h('button', { type: 'button', class: 'pw-more', hidden: true, onclick: older }, 'Earlier messages');
    input = h('textarea', { rows: 1, maxlength: 4000, placeholder: 'Write something\u2026', 'aria-label': 'Message' });
    sendBtn = h('button', { type: 'button', class: 'pw-send', 'aria-label': 'Send', hidden: true, onclick: submit }, icon(I.send));
    micBtn = h('button', { type: 'button', class: 'pw-mic', 'aria-label': 'Record a voice message' }, icon(I.mic));
    const smile = h('button', { type: 'button', class: 'pw-smile', 'aria-label': 'Emojis', 'aria-expanded': 'false', onclick: () => emojis() }, icon(I.smile));
    editBar = h('div', { class: 'pw-editing', hidden: true }, icon(I.pen), h('span', { text: 'Editing your message' }), h('button', { type: 'button', 'aria-label': 'Stop editing', onclick: () => stopEdit() }, icon(I.x)));
    recBox = h('div', { class: 'pw-rec', hidden: true });
    chat = h('aside', { class: 'pw-chat', role: 'dialog', 'aria-label': 'Messages with ' + NAME[ow], inert: true },
      h('header', {}, h('span', { class: 'pw-pic' }, face(ow), dotEl), h('div', {}, h('b', { text: NAME[ow] }), state), h('button', { type: 'button', class: 'pw-x', 'aria-label': 'Close messages', onclick: closeChat }, icon(I.x))),
      list, h('div', { class: 'pw-emojis', hidden: true }), editBar, recBox, h('div', { class: 'pw-write' }, smile, input, micBtn, sendBtn));
    list.append(moreBtn);
    document.body.append(chat);
    // keys and gestures in here must not turn the pages of the story
    for (const ev of ['keydown', 'click', 'touchstart']) chat.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    chat.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('.pw-emojis', chat).hidden) emojis(false); else if (typing) stopEdit(); else closeChat(); } });
    input.addEventListener('input', grow);
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && !matchMedia('(pointer: coarse)').matches) { e.preventDefault(); submit(); } });
    list.addEventListener('scroll', () => { look(); if (list.scrollTop < 60 && !moreBtn.hidden) older(); }, { passive: true });
    recorder(micBtn);
    const vv = window.visualViewport; if (vv) { const fit = () => chat.style.setProperty('--vh', vv.height + 'px'); vv.addEventListener('resize', () => { const end = atEnd(); fit(); if (end) toEnd(); }); fit(); }
    for (const ev of ['focus', 'blur']) window.addEventListener(ev, look);
    document.addEventListener('visibilitychange', () => { look(); if (document.visibilityState === 'visible') { beat(); sync(); visit(); } });
  }
  function grow() { input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 150) + 'px'; const t = !!input.value.trim(); sendBtn.hidden = !t && !typing; micBtn.hidden = t || !!typing; }
  function openChat() {
    chat.classList.add('on'); chat.inert = false; chatBtn.setAttribute('aria-expanded', 'true'); root.classList.add('pw-chatting');
    // begin at the first unread message, so that nothing counts as seen before it was on the screen
    const news = order().find(m => m.id && m.sender_id !== me.id && !m.seen_at && !m.deleted_at);
    toEnd(true); if (news) { const n = nodes.get(news.client_id), up = n.getBoundingClientRect().top - list.getBoundingClientRect().top - 60; if (up < 0) list.scrollTop += up; }
    look(); if (!matchMedia('(pointer: coarse)').matches) input.focus({ preventScroll: true });
  }
  function closeChat() { chat.classList.remove('on'); chat.inert = true; chatBtn.setAttribute('aria-expanded', 'false'); root.classList.remove('pw-chatting'); emojis(false); chatBtn.focus({ preventScroll: true }); if (sound) sound.pause(); }
  const atEnd = () => list.scrollHeight - list.scrollTop - list.clientHeight < 90;
  function toEnd(now_) { list.scrollTo({ top: list.scrollHeight, behavior: now_ || reduce.matches ? 'auto' : 'smooth' }); }

  /* one message, drawn or redrawn in place */
  function put(m, fresh) {
    const old = msgs.get(m.client_id);
    if (old && old.id && !m.id) return;
    msgs.set(m.client_id, m);
    if (m.deleted_at && old && old.voice_path && sounds.has(old.voice_path)) { URL.revokeObjectURL(sounds.get(old.voice_path)); sounds.delete(old.voice_path); }      // the copy on this device goes too
    if (m.id && m.id < oldest) oldest = m.id;
    let n = nodes.get(m.client_id);
    const mine = m.sender_id === me.id;
    if (!n) {
      n = h('div', { class: 'pw-msg ' + (mine ? 'mine' : 'theirs') + (fresh && !reduce.matches ? ' fresh' : ''), 'data-cid': m.client_id });
      nodes.set(m.client_id, n);
      // a tap on the bubble or the line under it shows the details and, on one's own, edit and delete; touching the player opens them too
      n.addEventListener('click', e => {
        if (e.target.closest('.pw-acts, .pw-meta button') || !e.target.closest('.pw-bub, .pw-meta') || String(getSelection())) return;
        tapped = tapped === m.client_id && !e.target.closest('.pw-player') ? null : m.client_id; marks();
      });
    }
    const sig = [m.body, m.kind, m.deleted_at, m.edited_at, m.voice_path, m.id, m.wait].join('|');
    if (n.dataset.sig !== sig) {
      n.dataset.sig = sig; n.replaceChildren();
      const b = h('div', { class: 'pw-bub' + (m.deleted_at ? ' gone' : '') + (m.kind === 'voice' && !m.deleted_at ? ' voice' : ''), tabindex: m.deleted_at ? null : 0 });
      if (m.deleted_at) b.append(h('p', { text: mine ? 'You deleted this message.' : 'This message was deleted.' }));
      else if (m.kind === 'voice') b.append(player(m));
      else { const p = h('p', { text: m.body }); if (/^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[\u200d\ufe0f\s]){1,14}$/u.test(m.body) && m.body.trim().length < 15) b.classList.add('big'); b.append(p); }
      b.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target === b) { tapped = tapped === m.client_id ? null : m.client_id; marks(); } });
      n.append(b);
      if (mine && m.id && !m.deleted_at) {
        n.append(h('div', { class: 'pw-acts' },
          m.kind === 'text' && h('button', { type: 'button', 'aria-label': 'Edit this message', onclick: () => edit(m.client_id) }, icon(I.pen)),
          h('button', { type: 'button', 'aria-label': 'Delete this message', onclick: () => remove(m.client_id) }, icon(I.trash))));
      }
      n.append(h('div', { class: 'pw-meta' }));
    }
    return n;
  }
  const order = () => [...msgs.values()].sort((a, b) => (a.id || Infinity) - (b.id || Infinity) || (a.n || 0) - (b.n || 0));
  function layout() {
    const all = order(), kids = [moreBtn]; let day = '', prev = null;
    for (const m of all) {
      const n = nodes.get(m.client_id), d = dayName(m.created_at);
      if (d !== day) { day = d; prev = null; const s = $$('.pw-day', list).find(x => x.textContent === d) || h('div', { class: 'pw-day' }, h('span', { text: d })); kids.push(s); }
      n.classList.toggle('follow', !!prev && prev.sender_id === m.sender_id && Date.parse(m.created_at) - Date.parse(prev.created_at) < 300000);
      kids.push(n); prev = m;
    }
    if (!all.length) kids.push($('.pw-none', list) || h('p', { class: 'pw-none', text: 'No messages yet. Say hi!' }));
    // move only what is out of place, so nothing on screen restarts its animation
    let i = 0; for (const k of kids) { if (list.children[i] !== k) list.insertBefore(k, list.children[i] || null); i++; }
    while (list.children.length > kids.length) list.lastChild.remove();
    moreBtn.hidden = allLoaded || !ready;
    marks();
  }
  // the small line under a message: time, edited, and how far one's own message has come
  function marks() {
    const all = order(), mine = all.filter(m => m.sender_id === me.id && !m.deleted_at), last = mine[mine.length - 1];
    let seenLast = null; for (const m of mine) if (m.seen_at) seenLast = m;
    for (const m of all) {
      const n = nodes.get(m.client_id), e = $('.pw-meta', n), open = tapped === m.client_id;
      let t = [];
      if (m.wait === 'sending') t = [m.kind === 'voice' ? 'Uploading\u2026' : 'Sending\u2026'];
      else if (m.wait === 'failed') t = ['Not sent.'];
      else {
        const own = m.sender_id === me.id && !m.deleted_at;
        if (open) {
          t.push((own ? 'Sent' : 'Received') + ' at ' + at(m.created_at));
          if (m.edited_at) t.push('Edited at ' + at(m.edited_at));
          if (own && m.seen_at) t.push('Seen at ' + at(m.seen_at)); else if (own && m.delivered_at) t.push('Delivered at ' + at(m.delivered_at));
        } else {
          t.push(clock(m.created_at)); if (m.edited_at && !m.deleted_at) t.push('Edited');
          if (own && m === seenLast) t.push('Seen ' + ago(m.seen_at));
          else if (own && m === last) t.push(m.seen_at ? 'Seen ' + ago(m.seen_at) : m.delivered_at ? 'Delivered' : 'Sent');
        }
      }
      const s = t.join(' \u00b7 ');
      if (e.dataset.t !== s + (m.wait || '')) {
        e.dataset.t = s + (m.wait || ''); e.replaceChildren(s);
        if (m.wait === 'failed') e.append(' ', h('button', { type: 'button', onclick: () => { m.wait = 'sending'; put(m); marks(); drain(); } }, 'Try again'), ' ', h('button', { type: 'button', onclick: () => { outbox.splice(outbox.indexOf(m), 1); msgs.delete(m.client_id); nodes.delete(m.client_id); layout(); } }, 'Remove'));
      }
      n.classList.toggle('open', open); n.classList.toggle('waiting', m.wait === 'sending'); n.classList.toggle('failed', m.wait === 'failed');
    }
    status();
  }
  function status() {
    if (!chat) return;
    const on = online(other);
    dotEl.classList.toggle('on', !!on);
    state.textContent = !line ? 'Connecting\u2026' : !other ? 'Not here yet' : on ? 'Here now' : other.last_active_at ? 'Last here ' + ago(other.last_active_at) : '';
  }
  function count(n) {
    unread = n; badge.hidden = !n; badge.textContent = n > 99 ? '99+' : n;
    chatBtn.setAttribute('aria-label', n ? 'Messages, ' + n + ' new' : 'Messages');
    document.title = (n ? '(' + n + ') ' : '') + CFG.title;
  }
  const recount = () => count([...msgs.values()].filter(m => m.sender_id !== me.id && !m.seen_at && !m.deleted_at).length);

  /* loading, and staying in step */
  async function sync() {
    if (!inside) return;
    const q = sb.from('messages').select('*').order('id', { ascending: false });
    const r = await (ready && oldest < Infinity ? q.gte('id', oldest).limit(1000) : q.limit(50));
    if (r.error) return;
    if (!ready) { ready = true; allLoaded = r.data.length < 50; }
    const end = atEnd();
    for (const m of r.data) put(m);
    layout(); recount(); if (end) toEnd(true); look();
    if (r.data.some(m => m.sender_id !== me.id && !m.delivered_at)) sb.rpc('mark_delivered').then(() => {});
    drain();
  }
  let loading = false;
  async function older() {
    if (loading || allLoaded || !ready) return;
    loading = true;
    const r = await sb.from('messages').select('*').lt('id', oldest).order('id', { ascending: false }).limit(50);
    if (!r.error) { const h0 = list.scrollHeight, t0 = list.scrollTop; allLoaded = r.data.length < 50; for (const m of r.data) put(m); layout(); list.scrollTop = t0 + list.scrollHeight - h0; }
    loading = false;
  }
  let line = false;
  function listen() {
    let ch = sb.channel('world')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, e => {
        const m = e.new; if (!m || !m.id) return;
        const known = msgs.has(m.client_id), end = atEnd();
        if (!known && m.id < oldest && ready && oldest < Infinity) return;             // an old one not loaded yet
        put(m, !known); layout(); recount();
        if (!known && end) toEnd();
        if (m.sender_id !== me.id && !m.delivered_at) sb.rpc('mark_delivered').then(() => {});
        if (!known && m.sender_id !== me.id && !chat.classList.contains('on')) { chatBtn.classList.remove('hop'); void chatBtn.offsetWidth; chatBtn.classList.add('hop'); }
        look();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'people' }, e => {
        if (!e.new || !e.new.id) return;
        if (e.new.id === me.id) me = { ...me, ...e.new }; else other = { ...(other || {}), ...e.new };
        status(); if (actOpen && e.new.who === 'soumyha') actOpen();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'visits' }, () => { if (actOpen) actOpen(); });
    ch.subscribe(s => {
      line = s === 'SUBSCRIBED'; status();
      if (line) { sync(); people(); }
      if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') setTimeout(() => { if (!line && !leaving) sync(); }, 3000);
    });
  }
  async function people() { const p = await sb.from('people').select('*'); if (!p.error) { other = p.data.find(x => x.id !== me.id) || null; me = p.data.find(x => x.id === me.id) || me; status(); } }

  /* seen: only when the message itself is on a visible, focused screen for a moment */
  let lookT = 0;
  function look() { clearTimeout(lookT); lookT = setTimeout(really, 900); }
  async function really() {
    if (!chat.classList.contains('on') || document.visibilityState !== 'visible' || !document.hasFocus() || $('dialog[open]')) return;
    const box = list.getBoundingClientRect(); let top = 0;
    for (const m of msgs.values()) {
      if (!m.id || m.seen_at || m.sender_id === me.id) continue;
      const r = nodes.get(m.client_id).getBoundingClientRect();
      if (r.height && r.bottom > box.top + 8 && r.top + Math.min(r.height, 40) < box.bottom) top = Math.max(top, m.id);
    }
    if (!top) return;
    const r = await sb.rpc('mark_seen', { p_upto: top });
    if (!r.error) { const t = new Date(now()).toISOString(); for (const m of msgs.values()) if (m.id && m.id <= top && m.sender_id !== me.id && !m.seen_at) m.seen_at = t; recount(); }
  }

  /* sending: one after another, each with its own number, so a retry never sends twice */
  let seq = 0, busy = false;
  function queue(m) {
    Object.assign(m, { client_id: crypto.randomUUID(), sender_id: me.id, created_at: new Date(now()).toISOString(), wait: 'sending', n: ++seq });
    outbox.push(m); put(m, true); layout(); toEnd(); drain();
  }
  async function drain() {
    if (busy) return; busy = true;
    for (const m of [...outbox]) {
      if (m.wait !== 'sending') continue;
      let r;
      try {
        if (navigator.onLine === false) throw new Error('offline');
        if (m.kind === 'voice' && !m.voice_path) {
          const path = me.id + '/' + m.client_id + '.' + m.ext;
          const u = await sb.storage.from('voice').upload(path, m.blob, { contentType: m.voice_type, cacheControl: '0, no-store' });
          if (u.error && !/exists/i.test(u.error.message)) throw u.error;
          m.voice_path = path;
        }
        r = await sb.rpc('send_message', { p_client: m.client_id, p_kind: m.kind, p_body: m.body || null, p_voice_path: m.voice_path || null, p_voice_seconds: m.voice_seconds || null, p_voice_type: m.voice_type || null });
        if (r.error) throw r.error;
      } catch (e) { m.wait = 'failed'; put(m); marks(); continue; }
      outbox.splice(outbox.indexOf(m), 1);
      if (m.blob) sounds.set(r.data.voice_path, URL.createObjectURL(m.blob));
      const now_ = msgs.get(m.client_id);
      put(now_ && now_.id ? now_ : r.data); layout();
    }
    busy = false;
    if (outbox.some(m => m.wait === 'sending')) drain();
  }
  window.addEventListener('online', () => { for (const m of outbox) m.wait = 'sending'; drain(); });
  window.addEventListener('beforeunload', e => { if (outbox.length && !leaving) e.preventDefault(); });
  async function submit() {
    const t = input.value.trim();
    if (typing) {
      const m = msgs.get(typing);
      if (!t) return;
      if (t === m.body) { stopEdit(); return; }
      sendBtn.disabled = true;
      const r = await sb.rpc('edit_message', { p_id: m.id, p_body: t });
      sendBtn.disabled = false;
      if (r.error) { toast('The change was not saved. Please try again.'); return; }
      put(r.data); layout(); stopEdit(); return;
    }
    if (!t) return;
    input.value = ''; grow(); emojis(false);
    queue({ kind: 'text', body: t });
  }
  let draft = '';
  function edit(cid) { const m = msgs.get(cid); if (!typing) draft = input.value; typing = cid; editBar.hidden = false; input.value = m.body; tapped = null; grow(); marks(); input.focus(); }
  function stopEdit() { typing = null; editBar.hidden = true; input.value = draft; draft = ''; grow(); input.focus(); }
  async function remove(cid) {
    const m = msgs.get(cid);
    if (!await ask('Delete this message?', 'It disappears for both of you and cannot be brought back.', 'Delete', 'Keep it')) return;
    const path = m.voice_path, r = await sb.rpc('delete_message', { p_id: m.id });
    if (r.error) { toast('It was not deleted. Please try again.'); return; }
    if (typing === cid) stopEdit();
    put(r.data); layout();
    if (path) tidy(path);
  }
  // the recording itself: tried again if the internet stumbles. The same request clears one's own older leftovers (deleted, or never sent)
  async function tidy(path) {
    for (let i = 0; i < 4; i++) { const r = await knock({ action: 'tidy', path }); if (r.gone) return; await new Promise(f => setTimeout(f, 1500 * (i + 1))); }
  }
  /* emojis */
  function emojis(on) {
    const box = $('.pw-emojis', chat), b = $('.pw-smile', chat);
    if (on === undefined) on = box.hidden;
    if (on && !box.firstChild) {
      const grid = h('div', { class: 'pw-grid' }), find = h('input', { type: 'search', placeholder: 'Search emojis (in English)', 'aria-label': 'Search emojis' }), tabs = h('div', { class: 'pw-tabs', role: 'tablist' });
      const recent = () => { try { return JSON.parse(localStorage.getItem('pw-emoji') || '[]'); } catch (e) { return []; } };
      const cell = (e, n) => h('button', { type: 'button', title: n || e, 'aria-label': n || e, onclick: () => {
        input.setRangeText(e, input.selectionStart, input.selectionEnd, 'end'); grow();
        try { localStorage.setItem('pw-emoji', JSON.stringify([e, ...recent().filter(x => x !== e)].slice(0, 28))); } catch (x) { /* not remembered */ }
      } }, e);
      const show = i => {
        $$('button', tabs).forEach((t, k) => t.setAttribute('aria-selected', String(k === i))); find.value = ''; grid.scrollTop = 0;
        const r = recent();
        grid.replaceChildren(...(i ? window.PW_EMOJI[i - 1][2].map(x => cell(x[0], x[1])) : r.length ? r.map(x => cell(x)) : [h('p', { text: 'The ones you use will wait here.' })]));
      };
      tabs.append(h('button', { type: 'button', role: 'tab', 'aria-label': 'Recently used', onclick: () => show(0) }, '🕘'), ...window.PW_EMOJI.map((c, k) => h('button', { type: 'button', role: 'tab', 'aria-label': c[0], onclick: () => show(k + 1) }, c[1])));
      find.addEventListener('input', () => {
        const q = find.value.trim().toLowerCase().split(/\s+/); if (!q[0]) { show(1); return; }
        const hit = window.PW_EMOJI.flatMap(c => c[2]).filter(x => q.every(w => x[1].includes(w)));
        grid.replaceChildren(...(hit.length ? hit.map(x => cell(x[0], x[1])) : [h('p', { text: 'None found.' })]));
      });
      box.append(find, tabs, grid); show(recent().length ? 0 : 1);
    }
    const end = atEnd(); box.hidden = !on; b.setAttribute('aria-expanded', String(on)); if (end && on) toEnd(true);
  }

  /* voice: listening */
  const sounds = new Map(); let sound = null;
  function player(m) {
    const bar = h('input', { type: 'range', min: 0, max: 1000, value: 0, 'aria-label': 'Place in the voice message' }), time = h('span', { text: long(m.voice_seconds) }), b = h('button', { type: 'button', class: 'pw-play', 'aria-label': 'Play' }, icon(I.play));
    const box = h('div', { class: 'pw-player' }, b, bar, time); let a = null, t = 0;
    const total = () => a && isFinite(a.duration) && a.duration > 0 ? a.duration : +m.voice_seconds;
    const paint = () => { const c = a ? a.currentTime : 0; bar.value = Math.min(1000, c / total() * 1000); bar.style.setProperty('--f', bar.value / 10 + '%'); time.textContent = long(a && (c > 0 || !a.paused) ? c : m.voice_seconds); };
    const face_ = p => { b.replaceChildren(icon(p ? I.pause : I.play)); b.setAttribute('aria-label', p ? 'Pause' : 'Play'); };
    const step = () => { paint(); if (a && !a.paused) t = requestAnimationFrame(step); };
    async function load() {
      if (a) return true;
      let u = m.blob ? URL.createObjectURL(m.blob) : sounds.get(m.voice_path);
      if (!u) {
        box.classList.add('loading'); const r = await bring('voice', m.voice_path); box.classList.remove('loading');
        if (!r) { time.textContent = 'Not found'; return false; }
        u = URL.createObjectURL(r); sounds.set(m.voice_path, u);
      }
      a = new Audio(u);
      a.addEventListener('play', () => { face_(true); step(); }); a.addEventListener('pause', () => { face_(false); paint(); }); a.addEventListener('ended', () => { a.currentTime = 0; paint(); });
      a.addEventListener('error', () => { time.textContent = 'Cannot play'; });
      return true;
    }
    b.addEventListener('click', async () => {
      if (a && !a.paused) { a.pause(); return; }
      if (!await load()) return;
      if (sound && sound !== a) sound.pause(); sound = a;
      a.play().catch(() => { time.textContent = 'Cannot play'; });
    });
    bar.addEventListener('input', async () => { const v = bar.value / 1000; if (await load()) { a.currentTime = v * total(); paint(); } });
    paint();
    return box;
  }
  /* voice: recording. Click to start and stop, or hold and let go; then listen, and send or throw away */
  function recorder(b) {
    const TYPES = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'];
    let rec = null, stream = null, t0 = 0, tick = 0, chunks = [], ctx = null, held = false, downAt = 0, starting = false, letGo = false;
    const close = () => { cancelAnimationFrame(tick); if (stream) stream.getTracks().forEach(t => t.stop()); if (ctx) ctx.close(); stream = ctx = rec = null; };
    const idle = () => { recBox.hidden = true; recBox.replaceChildren(); chat.classList.remove('recording'); };
    async function begin() {
      if (rec || starting) return;
      if (!navigator.mediaDevices || !window.MediaRecorder) { toast('This browser cannot record sound.'); return; }
      starting = true; letGo = false;
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
      catch (e) { starting = false; toast(e.name === 'NotFoundError' ? 'No microphone was found.' : 'The microphone is not allowed. You can allow it in the browser\u2019s settings for this site.'); return; }
      starting = false;
      const type = TYPES.find(t => MediaRecorder.isTypeSupported(t)) || '';
      rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 }); chunks = [];
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      const time = h('b', { text: '0:00' }), bars = h('span', { class: 'pw-bars' }, Array.from({ length: 24 }, () => h('i')));
      recBox.replaceChildren(h('i', { class: 'pw-red' }), time, bars, h('button', { type: 'button', class: 'pw-btn plain', onclick: () => { const r = rec; if (r) { r.onstop = null; r.stop(); } close(); idle(); } }, 'Cancel'), h('button', { type: 'button', class: 'pw-btn', onclick: end }, icon(I.stop), 'Stop'));
      recBox.hidden = false; chat.classList.add('recording'); if (sound) sound.pause();
      let an = null, buf = null, level = [], lastBar = 0;
      try { ctx = new AudioContext(); ctx.resume(); an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(stream).connect(an); buf = new Uint8Array(an.fftSize); } catch (e) { /* no level shown */ }
      t0 = performance.now(); rec.start(500);
      const step = () => {
        const s = (performance.now() - t0) / 1000; time.textContent = long(s);
        if (an && performance.now() - lastBar > 90) { lastBar = performance.now(); an.getByteTimeDomainData(buf); let p = 0; for (const v of buf) p = Math.max(p, Math.abs(v - 128)); level = [...level, p / 128].slice(-24); $$('i', bars).forEach((e, i) => e.style.setProperty('--v', (level[level.length - 24 + i] || 0).toFixed(2))); }
        if (s >= 300) { end(); return; } tick = requestAnimationFrame(step);
      };
      step();
      if (letGo) end();
    }
    function end() {
      if (!rec) return;
      const r = rec, secs = Math.round((performance.now() - t0) / 100) / 10;
      r.onstop = () => {
        const type = (r.mimeType || 'audio/webm').split(';')[0], blob = new Blob(chunks, { type }); close();
        if (secs < .6 || !blob.size) { idle(); toast('That was too short. Hold the microphone, or tap it once to start and once to stop.'); return; }
        const m = { kind: 'voice', blob, voice_type: type, voice_seconds: secs, ext: type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm' };
        recBox.replaceChildren(player(m), h('button', { type: 'button', class: 'pw-btn plain', onclick: () => { if (sound) sound.pause(); idle(); } }, 'Throw away'), h('button', { type: 'button', class: 'pw-btn', onclick: () => { if (sound) sound.pause(); idle(); queue(m); } }, icon(I.send), 'Send'));
        chat.classList.remove('recording');
      };
      r.stop();
    }
    b.addEventListener('pointerdown', e => { if (e.button) return; downAt = Date.now(); held = !rec; begin(); });
    window.addEventListener('pointerup', () => { if (held && Date.now() - downAt > 600) { letGo = true; end(); } held = false; });
    b.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); if (rec) end(); else begin(); } });
    window.addEventListener('pointercancel', () => { held = false; });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* ----------------------------------------------------------------- running */
  async function beat() {
    if (!inside || document.visibilityState !== 'visible') return;
    const a = Date.now(), r = await sb.rpc('touch_presence'), b = Date.now();
    if (!r.error) skew = Date.parse(r.data) - (a + b) / 2;
    else if (/JWT|session/i.test(r.error.message || '')) { const g = await sb.auth.getUser(); if (g.error && g.error.status) logout(true); }
  }
  function start() {
    beat().then(marks); listen(); sync(); setTimeout(() => knock({ action: 'tidy' }), 4000);
    setInterval(beat, 40000);
    setInterval(() => { if (document.visibilityState !== 'visible') return; if (!line) sync(); if (dayOf(now()) !== today) { today = dayOf(now()); layout(); } marks(); }, 20000);
    if (me.who === 'soumyha' && me.shares_activity === null) setTimeout(consent, reduce.matches ? 0 : 900);
  }
  let today = dayOf(Date.now());
  sb.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && inside && !leaving) logout(true); });
  window.addEventListener('storage', e => { if (e.key === 'pw-session' && !e.newValue && inside && !leaving) logout(true); });       // logged out in another tab

  // already remembered on this device?
  (async () => {
    const s = await sb.auth.getSession();
    if (s.data.session) { root.classList.add('pw-wait'); await enter(); } else shut();
  })();
})();
