// The public bulletin page: shows the latest published bulletin, an earlier one (?date=YYYY-MM-DD),
// or the list of all of them (?archive). Bulletins are read from the "published" branch.
'use strict';

const WORDS = {
  en: { parish: 'Our Lady of the Angels', back: '← Back', archive: 'Archive', thisWeek: 'Bulletin of the Week',
        letter: 'From the Parish Priest', items: 'Notices & Activities',
        published: 'Published', archiveTitle: 'Past Bulletins', latest: 'Latest', site: 'Parish website', toc: 'In This Bulletin', tocBtn: 'Contents',
        none: 'No bulletin has been published yet.', error: 'The bulletin could not be loaded. Please try again later.',
        missing: 'This bulletin could not be found.', locale: 'en-AU' },
  zh: { parish: '天使之母堂', back: '← 返回', archive: '往期简讯', thisWeek: '本周简讯',
        letter: '主任司铎的话', items: '通告与活动',
        published: '发布于', archiveTitle: '往期简讯', latest: '最新', site: '堂区网站', toc: '本期内容', tocBtn: '目录',
        none: '暂时未有已发布的简讯。', error: '无法载入简讯，请稍后再试。', missing: '找不到这期简讯。', locale: 'zh-CN' },
  es: { parish: 'Our Lady of the Angels', back: '← Volver', archive: 'Archivo', thisWeek: 'Boletín de la semana',
        letter: 'Palabras del Párroco', items: 'Avisos y actividades',
        published: 'Publicado', archiveTitle: 'Boletines anteriores', latest: 'Último', site: 'Sitio web parroquial', toc: 'En este boletín', tocBtn: 'Índice',
        none: 'Todavía no hay boletines publicados.', error: 'No se pudo cargar el boletín. Inténtelo más tarde.',
        missing: 'No se encontró este boletín.', locale: 'es' },
};
const LANG_LABEL = { en: 'English', zh: '中文', es: 'Español' };
const STORE_CHOICE = 'ola-bulletin-public-lang'; // a language picked during this visit

const params = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
let lang = 'en';
let available = ['en'];
let current = null;      // the bulletin shown
let archive = null;      // the list of bulletins

// ---------- reading the published files ----------

function dataUrl(file) {
  const minute = Math.floor(Date.now() / 60000); // refreshed at most once a minute
  return `https://raw.githubusercontent.com/${CONFIG.codeRepo}/${CONFIG.publishedBranch}/bulletins/${file}?t=${minute}`;
}

async function getJson(file) {
  const r = await fetch(dataUrl(file), { cache: 'no-store' });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

// ---------- language ----------

// The visitor's choice on this visit, else the language of their phone or computer, else English.
function pickLanguage(langs) {
  const wanted = [params.get('lang'), sessionStorage.getItem(STORE_CHOICE),
                  ...(navigator.languages || [navigator.language || 'en']).map(l => String(l).slice(0, 2).toLowerCase())];
  return wanted.find(l => l && langs.includes(l)) || (langs.includes('en') ? 'en' : langs[0]);
}

function renderLangButtons() {
  const box = $('langs');
  box.replaceChildren();
  if (available.length < 2) return;
  available.forEach(l => box.append(el('button', {
    type: 'button', 'aria-pressed': String(l === lang), lang: l === 'zh' ? 'zh-Hans' : l, text: LANG_LABEL[l],
    onclick: () => { lang = l; sessionStorage.setItem(STORE_CHOICE, l); render(); },
  })));
}

// ---------- drawing ----------

function formatDate(iso, withWeekday) {
  const [y, m, d] = iso.split('-').map(Number);
  const opts = { year: 'numeric', month: 'long', day: 'numeric' };
  if (withWeekday) opts.weekday = 'long';
  return new Intl.DateTimeFormat(WORDS[lang].locale, opts).format(new Date(y, m - 1, d));
}

function setSeason(iso) {
  const [y, m, d] = iso ? iso.split('-').map(Number) : [];
  const colour = liturgicalColour(iso ? new Date(y, m - 1, d) : new Date()).colour;
  document.documentElement.dataset.season = colour;
  drawFavicon(FAVICON_COLOUR[colour], $('favicon'), '../assets/logo-white.png');
}

// Cleaned rich text; links to other websites open in a new tab.
function rich(html, cls = 'rich') {
  const div = el('div', { class: cls });
  div.innerHTML = cleanHtml(html);
  div.querySelectorAll('a[href^="http"]').forEach(a => { a.target = '_blank'; a.rel = 'noopener'; });
  return div;
}

function message(text) {
  hideMenu();
  $('content').replaceChildren(el('p', { class: 'message', text }));
}

function renderFrame(heading, sub) {
  const W = WORDS[lang];
  document.documentElement.lang = lang === 'zh' ? 'zh-Hans' : lang;
  $('parish').textContent = W.parish;
  $('heading').textContent = heading;
  $('subheading').textContent = sub || '';
  $('back-btn').textContent = W.back;
  $('archive-link').textContent = W.archive;
  $('parish-link').textContent = W.site;
  $('parish-link').href = CONFIG.parishWebsite;
  document.title = `${heading} – ${W.parish}`;
  renderLangButtons();
}

function renderBulletin() {
  const b = current, W = WORDS[lang];
  const day = (b.dayName && b.dayName[lang]) || '';
  // the latest bulletin is "This Week"; an earlier one is headed by its Sunday's name
  const isLatest = !archive || archive.latest === b.date;
  renderFrame(isLatest ? W.thisWeek : (day || formatDate(b.date)),
              (isLatest ? [day, formatDate(b.date)] : [formatDate(b.date)]).filter(Boolean).join(' · '));
  const parts = [];
  const menu = [];   // what the side menu lists: {id, text, when, sub}
  const L = b.letter && b.letter[lang];
  if (L && (L.body || L.title)) {
    const card = el('article', { class: 'card letter' });
    if (L.title) card.append(el('h3', { text: L.title }));
    card.append(rich(L.body));
    if (L.author) card.append(el('p', { class: 'author', text: L.author }));
    parts.push(el('section', { class: 'section', id: 'letter' }, el('h2', { text: W.letter }), card));
    menu.push({ id: 'letter', text: W.letter });
  }
  const items = (b.items || []).filter(it => it[lang] && (it[lang].title || it[lang].body));
  if (items.length) {
    const sec = el('section', { class: 'section', id: 'notices' }, el('h2', { text: W.items }));
    menu.push({ id: 'notices', text: W.items });
    items.forEach((it, i) => {
      const x = it[lang], id = `notice-${i + 1}`;
      const card = el('article', { class: 'card', id });
      if (x.title) card.append(el('h3', { text: x.title }));
      if (x.when) card.append(el('div', { class: 'when', text: x.when }));
      card.append(rich(x.body));
      sec.append(card);
      menu.push({ id, text: x.title || x.when || `${i + 1}`, when: x.title ? x.when : '', sub: true });
    });
    parts.push(sec);
  }
  $('content').replaceChildren(...parts);
  renderMenu(menu);
  $('published').textContent = b.published_at ? `${W.published} ${formatDate(b.published_at.slice(0, 10))}` : '';
}

// ---------- the side menu ("In This Bulletin") ----------
// Wide screens: a list beside the bulletin that stays in view. Phones and narrow windows: a round
// "Contents" button at the bottom right that opens the same list.

function renderMenu(entries) {
  const W = WORDS[lang], toc = $('toc'), btn = $('toc-btn');
  setMenuOpen(false);
  if (entries.length < 3) { toc.hidden = btn.hidden = true; return; }   // too short to need one
  const list = el('ul');
  entries.forEach(e => list.append(el('li', { class: e.sub ? 'sub' : 'top' },
    el('a', { href: '#' + e.id, onclick: () => { chosen = e.id; setMenuOpen(false); } },
      el('span', { class: 'toc-title', text: e.text }),
      e.when ? el('span', { class: 'toc-when', text: e.when }) : null))));
  toc.replaceChildren(el('div', { class: 'toc-head', text: W.toc }), list);
  toc.setAttribute('aria-label', W.toc);
  $('toc-btn-text').textContent = W.tocBtn;
  toc.hidden = btn.hidden = false;
  markCurrent();
}

function hideMenu() { $('toc').hidden = $('toc-btn').hidden = true; setMenuOpen(false); }

function setMenuOpen(open) {
  $('toc').classList.toggle('open', open);
  $('toc-btn').setAttribute('aria-expanded', String(open));
}

// Highlights the part of the bulletin being read: the one just chosen in the menu (until the reader
// scrolls by hand: near the end the page cannot scroll it to the top), else the last one scrolled past.
let chosen = '';
function markCurrent() {
  const links = [...$('toc').querySelectorAll('a')];
  if (!links.length) return;
  const atBottom = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  let current = links[0];
  for (const a of links) {
    const target = document.getElementById(a.hash.slice(1));
    if (target && target.getBoundingClientRect().top < 150) current = a;
  }
  if (atBottom) current = links[links.length - 1];
  if (chosen) current = links.find(a => a.hash === '#' + chosen) || current;
  links.forEach(a => a.classList.toggle('current', a === current));
}

function setupMenu() {
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; markCurrent(); });
  }, { passive: true });
  ['wheel', 'touchmove', 'keydown', 'pointerdown'].forEach(type =>
    addEventListener(type, () => { if (chosen) { chosen = ''; markCurrent(); } }, { passive: true }));
  $('toc-btn').addEventListener('click', (e) => {
    e.stopPropagation();
    setMenuOpen(!$('toc').classList.contains('open'));
  });
  document.addEventListener('click', (e) => { if (!$('toc').contains(e.target)) setMenuOpen(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenuOpen(false); });
}

function renderArchive() {
  const W = WORDS[lang];
  hideMenu();
  renderFrame(W.archiveTitle, '');
  const list = el('ul', { class: 'archive-list' });
  (archive.bulletins || []).forEach(e => {
    const day = (e.dayName && (e.dayName[lang] || e.dayName.en)) || '';
    list.append(el('li', { class: 'card' }, el('a', { href: `?date=${e.date}` },
      el('span', { class: 'day' }, day || formatDate(e.date),
         e.date === archive.latest ? el('span', { class: 'tag-latest', text: W.latest }) : null),
      el('span', { class: 'date', text: formatDate(e.date, true) }))));
  });
  $('content').replaceChildren(list);
  $('published').textContent = '';
}

function render() {
  if (params.has('archive')) renderArchive();
  else if (current) renderBulletin();
}

// ---------- start ----------

async function start() {
  $('back-btn').addEventListener('click', () => {
    if (document.referrer && history.length > 1) history.back();
    else location.href = CONFIG.parishWebsite;
  });
  setupMenu();
  lang = pickLanguage(['en', 'zh', 'es']);
  try {
    archive = await getJson('index.json');
    if (!archive || !(archive.bulletins || []).length) {
      setSeason('');
      renderFrame(WORDS[lang].thisWeek, '');
      message(WORDS[lang].none);
      return;
    }
    if (params.has('archive')) {
      available = [...new Set(archive.bulletins.flatMap(e => e.langs || []))];
      lang = pickLanguage(available);
      setSeason('');
      render();
      return;
    }
    const wanted = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : archive.latest;
    current = await getJson(`${wanted}.json`);
    if (!current) {
      setSeason('');
      renderFrame(WORDS[lang].thisWeek, '');
      message(WORDS[lang].missing);
      return;
    }
    available = current.langs && current.langs.length ? current.langs : ['en'];
    lang = pickLanguage(available);
    setSeason(current.date);
    render();
  } catch (e) {
    console.error(e);
    setSeason('');
    renderFrame(WORDS[lang].thisWeek, '');
    message(WORDS[lang].error);
  }
}

start();
