// OLA online bulletin maker: read the printed bulletins with AI (run on GitHub), then check and edit.
'use strict';

const PDFLIB_URL = 'https://esm.sh/pdf-lib@1.17.1';
const PDFJS_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.min.mjs';
const PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs';
const STORE_COVERS = 'ola-bulletin-covers-v1';
const STORE_DRAFT = 'ola-bulletin-draft-v1';
const STORE_REGULAR = 'ola-bulletin-regular-v2';
const STORE_GLOSSARY = 'ola-bulletin-glossary-v1';
const STORE_KEY = 'ola-bulletin-toolkey-v1';
const STORE_PROVIDER = 'ola-bulletin-provider-v1';
const GITHUB_API = 'https://api.github.com';
const POLL_SECONDS = 8;
const GIVE_UP_MINUTES = 20;
const STORE_PAGES = 'ola-bulletin-pages-v1';
const STORE_UI = 'ola-bulletin-ui-lang';
const ALL_LANGS = ['en', 'zh', 'es'];
const DEFAULT_PAGES = { en: '', zh: '2', es: '' };

// ---------- words on the screen (the tool itself, not the bulletin) ----------

const LANG_NAME = { en: 'English', zh: '中文', es: 'Español' };
const UI = {
  en: {
    appTitle: 'OLA Online Bulletin', nav1: '1 Read', nav2: '2 Check', nav3: '3 Publish',
    settingsBtn: '⚙ Settings', step1Title: "1. Upload This Week's Bulletins",
    fileEn: 'English Bulletin (PDF)', fileZh: 'Chinese Bulletin (PDF)', fileEs: 'Spanish Bulletin (PDF), Optional',
    readBtn: 'Read and Generate', openDraft: 'Open a Saved Draft',
    step2Title: '2. Check and Edit', saveFile: 'Save Draft to File',
    hint2: 'Saved automatically on this computer. Drag ⠿ to change the order: it changes every language.',
    bulletinLang: 'Bulletin Language:',
    bold: 'Bold', italic: 'Italic', underline: 'Underline', bullets: 'Bullet List', numbers: 'Numbered List',
    link: 'Add Link', unlink: 'Remove Link', clearFormat: 'Clear Formatting',
    pill: 'Pill Label (Short Fact)', align: 'Alignment', alignLeft: 'Align Left', alignCenter: 'Centre',
    alignRight: 'Align Right', alignJustify: 'Justify', list: 'Lists', outdent: 'Decrease Indent', indent: 'Increase Indent',
    apply: 'Apply', customColour: 'Custom Colour (HEX)', hexInvalid: 'Please type a colour like #7A2E3A.',
    pillTooLong: 'Select a few words within one line to make a pill.',
    textColour: 'Text Colour', highlight: 'Highlight Colour', noColour: 'No Colour',
    themeDark: '☾ Dark', themeLight: '☀ Light', themeTitle: 'Switch between light and dark',
    seasonTitle: (c, s) => `Liturgical colour today: ${c} (${s})`,
    colourNames: { gold: 'White (gold)', green: 'Green', maroon: 'Red (maroon)', violet: 'Violet', rose: 'Rose' },
    seasonNames: { advent: 'Advent', christmas: 'Christmas Time', lent: 'Lent', holyWeek: 'Holy Week', easter: 'Easter Time', ordinary: 'Ordinary Time' },
    leftOut: 'Left Out of the Online Bulletin',
    step3Title: '3. Publish',
    step3Hint: 'Publishing shows this bulletin on the public page and adds it to the archive. Publishing the same Sunday again updates it.',
    publishBtn: 'Publish', openPublic: 'Open the Public Page',
    publishWorking: (s, w) => `Publishing… ${s} s · usually under a minute` + (w ? ` · ${w}` : ''),
    publishDone: (d) => `Published the bulletin of ${d}. The public page shows it within a few minutes.`,
    publishConfirm: (n) => `${n} point(s) above still need attention. Publish anyway?`,
    checkOk: 'Ready to publish.', checkDate: 'The bulletin date is missing (at the top of step 2).',
    checkNotes: (n) => `${n} "Please check" note(s) not yet marked as checked.`,
    checkQr: (n) => `${n} QR code(s) without a web link.`,
    checkEmpty: (l, n) => `${n} box(es) without a title in ${l}.`,
    errPublish: 'The bulletin could not be saved on GitHub. Please try again.',
    errNoDate: 'Please set the bulletin date at the top of step 2.',
    errBadBulletin: 'The bulletin could not be published: something in it is too long or damaged.',
    settingsTitle: 'Settings', close: 'Close', aiTitle: 'AI Service',
    providerGemini: 'Google Gemini (Free)', providerClaude: 'Claude (Needs a Paid Key on GitHub)',
    toolKeyTitle: 'Tool Key', toolKeyHint: 'Given to you once by the administrator. Paste all of it.',
    signOut: 'Sign Out', signInNotSetUp: 'Google sign-in is not set up yet (SETUP.md, step 4)',
    rememberKey: 'Remember on This Computer', pagesTitle: 'Pages to Read',
    pagesHint: 'Only the first pages of each bulletin are read. Empty = all pages.',
    pagesEn: 'English', pagesZh: 'Chinese', pagesEs: 'Spanish',
    glossaryTitle: 'Glossary', glossaryHint: 'English = Chinese, one per line. The AI follows it.',
    glossaryReset: 'Reset Glossary', glossaryResetConfirm: 'Reset the glossary to the original list?',
    noFile: 'Please choose at least one bulletin PDF first.',
    noKey: 'Please paste the tool key under ⚙ Settings.',
    notSignedIn: 'Please sign in with Google first (top right).',
    replaceConfirm: 'This replaces the draft you are editing. Continue?',
    preparing: 'Preparing the bulletins…',
    uploading: 'Sending to GitHub…',
    working: (s, w) => `Waiting for the AI on GitHub… ${s} s · usually 2–5 minutes` + (w ? ` · ${w}` : ''),
    queued: 'GitHub is starting', running: 'the AI is reading',
    done: (s, m) => `Done in ${s} s (${m}). Please check below.`,
    errPrefix: 'Error: ', seeRun: ' Details on GitHub',
    errToolKey: 'The tool key was not accepted. Please check it under ⚙ Settings.',
    errNotFound: 'GitHub could not find the projects, or the tool key may not open them. Please ask the administrator.',
    errNotAllowed: 'This Google account is not on the list of allowed people.',
    errSignInExpired: 'Your sign-in has expired. Please sign in with Google again and retry.',
    errSignInInvalid: 'The Google sign-in could not be checked. Please sign in again.',
    errNotSetUp: 'The tool is not fully set up on GitHub yet (see SETUP.md).',
    errNoAiKey: 'There is no key on GitHub for this AI service. Choose another one under ⚙ Settings.',
    errQuota: "The AI's free daily limit is used up. Please try again tomorrow, or choose another AI under ⚙ Settings.",
    errAi: 'The AI service had a problem. Please try again in a few minutes.',
    errBadAnswer: 'The answer could not be read. Please try again.',
    errUpload: 'The upload could not be found on GitHub. Please try again.',
    errRunFailed: 'The run on GitHub stopped with an error.',
    errTimeout: 'No answer after 20 minutes. Please try again later.',
    errNet: 'Could not connect. Please check the internet connection.',
    errRefusal: 'The AI declined this request. Please try again.',
    errTooLong: 'The answer was too long and was cut off. Please try again.',
    errPdf: 'This PDF could not be opened.',
    draftOpened: 'Draft opened.', notDraft: 'This file is not a bulletin draft.',
    restored: 'Your last draft is shown below.',
    dayNamePh: 'e.g. Third Sunday of Advent', bulletinDate: 'Bulletin Date',
    includeLetter: "Include the Parish Priest's Letter This Week",
    titlePh: 'Title', whenPh: 'Date and Time', authorPh: 'Author',
    sortByDate: 'Sort by Date', addBox: '＋ Add a Box',
    regularHint: 'This part stays the same each week: changes are kept for next week too.',
    dragTitle: 'Drag to Move', sortDateTitle: 'Date Used for Sorting',
    translatedFrom: (src) => `Translated from ${({ en: 'English', zh: 'Chinese', es: 'Spanish' })[src] || src}`,
    moveUp: 'Move Up', moveDown: 'Move Down', del: 'Delete',
    deleteConfirm: 'Delete this box in every language?',
    pleaseCheck: 'Please check: ', checked: '✓ Checked',
    qrPrint: 'In print this was a QR code: ', addQrLink: '🔗 Add Its Link',
    linkAdded: (qr) => `✓ Link added (printed QR code: ${qr})`,
    pasteUrl: 'Paste the web address (https://…)', urlOrEmail: 'Web address or e-mail',
    clickTextFirst: 'First click in the text you want to format.',
    coverTitle: 'Cover Private Parts Before Sending (Optional)',
    coverHint: 'Drag across a page to cover a part, for example the prayer list with names. ' +
      'Covered parts never leave this computer. The covers are kept for next week: check they are still in the right place.',
    clearCovers: 'Remove All Covers', clearCoversConfirm: 'Remove all covers from every bulletin?',
    bulletinOf: (l) => ({ en: 'English Bulletin', zh: 'Chinese Bulletin', es: 'Spanish Bulletin' })[l],
    pageN: (n) => `Page ${n}`, covered: 'Covered', removeCover: 'Remove This Cover', loadingPages: 'Loading pages…',
  },
  zh: {
    appTitle: '天使之母堂 网上简讯', nav1: '1 读取', nav2: '2 检查', nav3: '3 发布',
    settingsBtn: '⚙ 设置', step1Title: '1. 上传本周简讯',
    fileEn: '英文简讯 (PDF)', fileZh: '中文简讯 (PDF)', fileEs: '西班牙文简讯 (PDF)，可选',
    readBtn: '读取并生成', openDraft: '打开已保存的草稿',
    step2Title: '2. 检查与修改', saveFile: '下载草稿',
    hint2: '自动保存在这台电脑上。拖动 ⠿ 可改次序：所有语言一起改。',
    bulletinLang: '简讯语言：',
    bold: '粗体', italic: '斜体', underline: '底线', bullets: '项目符号', numbers: '编号列表',
    link: '加入链接', unlink: '取消链接', clearFormat: '清除格式',
    pill: '重点标签（简短资讯）', align: '对齐', alignLeft: '靠左', alignCenter: '置中',
    alignRight: '靠右', alignJustify: '左右对齐', list: '列表', outdent: '减少缩排', indent: '增加缩排',
    apply: '套用', customColour: '自订颜色（HEX）', hexInvalid: '请输入像 #7A2E3A 这样的颜色。',
    pillTooLong: '请在同一行内选取几个字，才可变成重点标签。',
    textColour: '文字颜色', highlight: '底色', noColour: '无颜色',
    themeDark: '☾ 深色', themeLight: '☀ 浅色', themeTitle: '切换浅色或深色',
    seasonTitle: (c, s) => `今天的礼仪颜色：${c}（${s}）`,
    colourNames: { gold: '白色（金色）', green: '绿色', maroon: '红色（酒红）', violet: '紫色', rose: '玫瑰色' },
    seasonNames: { advent: '将临期', christmas: '圣诞期', lent: '四旬期', holyWeek: '圣周', easter: '复活期', ordinary: '常年期' },
    leftOut: '没有放入网上简讯的内容',
    step3Title: '3. 发布',
    step3Hint: '发布后，这期简讯会显示在公开网页上，并加入往期简讯。同一主日再次发布会更新内容。',
    publishBtn: '发布', openPublic: '打开公开网页',
    publishWorking: (s, w) => `正在发布… ${s} 秒 · 通常不到一分钟` + (w ? ` · ${w}` : ''),
    publishDone: (d) => `已发布 ${d} 的简讯。公开网页会在几分钟内显示。`,
    publishConfirm: (n) => `上面还有 ${n} 项需要注意。仍然发布吗？`,
    checkOk: '可以发布。', checkDate: '未有简讯日期（在第 2 步顶部）。',
    checkNotes: (n) => `有 ${n} 个“请核对”尚未标示为已核对。`,
    checkQr: (n) => `有 ${n} 个二维码未加入网址链接。`,
    checkEmpty: (l, n) => `${l}有 ${n} 个方框没有标题。`,
    errPublish: '无法在 GitHub 保存简讯，请再试一次。',
    errNoDate: '请在第 2 步顶部设定简讯日期。',
    errBadBulletin: '无法发布：简讯中有些内容太长或已损坏。',
    settingsTitle: '设置', close: '关闭', aiTitle: 'AI 服务',
    providerGemini: 'Google Gemini（免费）', providerClaude: 'Claude（需要在 GitHub 放入付费 key）',
    toolKeyTitle: '工具钥匙', toolKeyHint: '由管理员给你一次。请完整贴上。',
    signOut: '登出', signInNotSetUp: '尚未设置 Google 登入（SETUP.md 第 4 步）',
    rememberKey: '在这台电脑上记住', pagesTitle: '读取的页数',
    pagesHint: '每份简讯只读取前面几页。空白 = 全部页数。',
    pagesEn: '英文', pagesZh: '中文', pagesEs: '西班牙文',
    glossaryTitle: '译名表', glossaryHint: '英文 = 中文，每行一个，AI 会依照使用。',
    glossaryReset: '恢复默认译名表', glossaryResetConfirm: '恢复原来的译名表？',
    noFile: '请先选择最少一份简讯 PDF。',
    noKey: '请在 ⚙ 设置 中贴上工具钥匙。',
    notSignedIn: '请先用 Google 登入（右上角）。',
    replaceConfirm: '这会取代目前的草稿，继续吗？',
    preparing: '正在准备简讯…',
    uploading: '正在传送到 GitHub…',
    working: (s, w) => `正在等待 GitHub 上的 AI… ${s} 秒 · 通常需要 2 至 5 分钟` + (w ? ` · ${w}` : ''),
    queued: 'GitHub 正在启动', running: 'AI 正在阅读',
    done: (s, m) => `完成，用了 ${s} 秒（${m}）。请在下面检查。`,
    errPrefix: '出错：', seeRun: ' 在 GitHub 查看详情',
    errToolKey: '工具钥匙无效，请在 ⚙ 设置 中检查。',
    errNotFound: 'GitHub 找不到相关项目，或工具钥匙没有权限。请联络管理员。',
    errNotAllowed: '这个 Google 账户不在允许名单上。',
    errSignInExpired: '登入已过期，请再用 Google 登入，然后重试。',
    errSignInInvalid: '无法核实 Google 登入，请再登入一次。',
    errNotSetUp: 'GitHub 上的设置尚未完成（见 SETUP.md）。',
    errNoAiKey: 'GitHub 上没有这个 AI 服务的 key，请在 ⚙ 设置 中选择另一个。',
    errQuota: 'AI 今天的免费额度已用完。请明天再试，或在 ⚙ 设置 中选择另一个 AI。',
    errAi: 'AI 服务出了问题，请过几分钟再试。',
    errBadAnswer: '无法读取回答，请再试一次。',
    errUpload: 'GitHub 上找不到上传的资料，请再试一次。',
    errRunFailed: 'GitHub 上的运行出错停止了。',
    errTimeout: '20 分钟后仍未有回答，请稍后再试。',
    errNet: '无法连线，请检查网络。',
    errRefusal: 'AI 拒绝了这个请求，请再试一次。',
    errTooLong: '回答太长被截断，请再试一次。',
    errPdf: '无法打开这个 PDF。',
    draftOpened: '已打开草稿。', notDraft: '这个文件不是简讯草稿。',
    restored: '下面是你上次的草稿。',
    dayNamePh: '例如：将临期第三主日', bulletinDate: '简讯日期',
    includeLetter: '本周有主任司铎的话',
    titlePh: '标题', whenPh: '日期时间', authorPh: '作者',
    sortByDate: '按日期排序', addBox: '＋ 新增方框',
    regularHint: '这部分每周沿用，修改会保留到下周。',
    dragTitle: '拖动改次序', sortDateTitle: '排序用的日期',
    translatedFrom: (src) => `由${({ en: '英文', zh: '中文', es: '西班牙文' })[src] || src}翻译`,
    moveUp: '上移', moveDown: '下移', del: '删除',
    deleteConfirm: '删除这个方框（所有语言）？',
    pleaseCheck: '请核对：', checked: '✓ 已核对',
    qrPrint: '印刷版用了二维码：', addQrLink: '🔗 加入链接',
    linkAdded: (qr) => `✓ 已加入链接（印刷版二维码：${qr}）`,
    pasteUrl: '请贴上网址（https://…）', urlOrEmail: '网址或电邮',
    clickTextFirst: '请先点击要修改的文字。',
    coverTitle: '发送前遮盖私人资料（可选）',
    coverHint: '在页面上拖动，即可遮盖一部分，例如有名字的祈祷名单。被遮盖的部分不会离开这台电脑。' +
      '遮盖会保留到下周，请检查位置是否仍然正确。',
    clearCovers: '清除所有遮盖', clearCoversConfirm: '清除所有简讯上的遮盖？',
    bulletinOf: (l) => ({ en: '英文简讯', zh: '中文简讯', es: '西班牙文简讯' })[l],
    pageN: (n) => `第 ${n} 页`, covered: '已遮盖', removeCover: '删除这个遮盖', loadingPages: '正在载入页面…',
  },
};

// words that appear in the bulletin itself, per bulletin language
const TEXT = {
  en: { title: 'This Week at Our Lady of the Angels', letter: 'From the Parish Priest', items: 'Notices & Activities',
        regular: 'Regular Information', more: 'More information', newBox: 'New notice' },
  zh: { title: '天使之母堂 本周简讯', letter: '主任司铎的话', items: '通告与活动',
        regular: '常规资讯', more: '了解更多', newBox: '新通告' },
  es: { title: 'Esta semana en Our Lady of the Angels', letter: 'Palabras del Párroco', items: 'Avisos y actividades',
        regular: 'Información general', more: 'Más información', newBox: 'Nuevo aviso' },
};

let uiLang = 'en';
let state = null;    // the draft being edited
let view = 'en';     // bulletin language shown in the editor
let lastRich = null; // last rich-text box that had the cursor
let lastStatus = null;

const $ = (id) => document.getElementById(id);

function t(key, ...args) {
  const v = UI[uiLang][key] ?? UI.en[key] ?? key;
  return typeof v === 'function' ? v(...args) : v;
}

// ---------- colours: liturgical season and light/dark ----------
// (index.html already set data-theme and data-season before the page was drawn)

const STORE_THEME = 'ola-bulletin-theme';

function applyTheme() {
  const root = document.documentElement;
  const dark = root.dataset.theme === 'dark';
  $('logo').src = dark ? 'assets/logo-white.png' : 'assets/logo-black.png';
  const btn = $('theme-btn');
  btn.textContent = dark ? t('themeLight') : t('themeDark');
  btn.title = t('themeTitle');
  const today = liturgicalColour(new Date());
  $('logo').title = t('seasonTitle', t('colourNames')[today.colour], t('seasonNames')[today.season]);
  drawFavicon(FAVICON_COLOUR[root.dataset.season] || FAVICON_COLOUR.green, $('favicon'), 'assets/logo-white.png');
}

function setupTheme() {
  $('theme-btn').addEventListener('click', () => {
    const root = document.documentElement;
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem(STORE_THEME, root.dataset.theme);
    applyTheme();
  });
}

function applyUiLang() {
  document.documentElement.lang = uiLang === 'zh' ? 'zh-Hans' : 'en';
  document.title = t('appTitle');
  document.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  document.querySelectorAll('[data-i18n-title]').forEach(n => { n.title = t(n.dataset.i18nTitle); });
  const b = $('ui-lang-btn');
  b.textContent = uiLang === 'en' ? '中文' : 'English';
  b.lang = uiLang === 'en' ? 'zh-Hans' : 'en';
  Object.entries(lastStatusIn).forEach(([id, x]) => setStatusIn(id, x.key, x.args, x.kind, x.extra, x.link));
  if (state) renderChecks();
  renderSignIn();
  applyTheme();
  if (state) { renderTabs(); renderEditor(); }
  document.querySelectorAll('.cover-stage').forEach(showCoverRects);
  document.querySelectorAll('.cover-stage').forEach(s => {
    s.previousElementSibling.textContent = t('pageN', Number(s.dataset.page));
  });
  document.querySelectorAll('#cover-pages h3').forEach((h, i) => {
    const langs = [...new Set([...document.querySelectorAll('.cover-stage')].map(s => s.dataset.lang))];
    if (langs[i]) h.textContent = t('bulletinOf', langs[i]);
  });
}

// ---------- small helpers ----------

function uid() { return Math.random().toString(36).slice(2, 10); }

// key: a word list entry; args: its values; extra: added after it (a word list entry, or plain text)
// link: a web address shown as "Details on GitHub"
function setStatus(key, args = [], kind = '', extra = '', link = null) {
  setStatusIn('status', key, args, kind, extra, link);
}

const lastStatusIn = {};
function setStatusIn(id, key, args = [], kind = '', extra = '', link = null) {
  lastStatusIn[id] = { key, args, kind, extra, link };
  if (id === 'status') lastStatus = lastStatusIn[id];
  const s = $(id);
  const more = extra && UI.en[extra] !== undefined ? t(extra) : extra;
  s.textContent = key ? t(key, ...args) + more : '';
  if (link && /^https:\/\/github\.com\//.test(link)) {
    s.append(el('a', { href: link, target: '_blank', rel: 'noopener', text: t('seeRun') }));
  }
  s.className = 'status ' + kind;
}

// English titles in title case: "Decree Establishing the Parochial District of Box Hill and Gables".
// Only words written all in small letters are changed, so names like OLA, Y-Factor or iPad stay as they are.
const SMALL_WORDS = new Set('a an and as at but by for from in into nor of on or per the to via vs with'.split(' '));
function titleCase(text) {
  const parts = String(text || '').split(/(\s+)/);
  const total = parts.filter(w => w.trim()).length;
  let n = 0;
  let prev = '';
  return parts.map(w => {
    if (!w.trim()) return w;
    n++;
    const startsPhrase = n === 1 || n === total || /[:—–-]$/.test(prev); // first, last, or after a colon or dash
    prev = w;
    if (/^(am|pm|a\.m\.|p\.m\.)[,.;:)]*$/.test(w)) return w; // times: 7 am
    // each part of a joined word ("gables–box", "e-mail") is treated on its own
    return w.split(/([–—\/-])/).map((seg, i) => {
      const m = seg.match(/^([^\p{L}]*)(\p{Ll}[\p{Ll}'’.]*)([^\p{L}]*)$/u);
      if (!m) return seg;
      if (i === 0 && !startsPhrase && SMALL_WORDS.has(m[2])) return seg;
      return m[1] + m[2].charAt(0).toUpperCase() + m[2].slice(1) + m[3];
    }).join('');
  }).join('');
}

function bytesToBase64(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

// Read a PDF, keeping only its first `limit` pages (all pages if no limit).
async function pdfForAI(file, limit) {
  let bytes = new Uint8Array(await file.arrayBuffer());
  const n = parseInt(limit, 10);
  if (n > 0) {
    const { PDFDocument } = await import(PDFLIB_URL);
    let src;
    try { src = await PDFDocument.load(bytes, { ignoreEncryption: true }); } catch (e) { throw new Error('PDF'); }
    if (n < src.getPageCount()) {
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, Array.from({ length: n }, (_, i) => i));
      pages.forEach(p => out.addPage(p));
      bytes = await out.save();
    }
  }
  return bytesToBase64(bytes);
}

// ---------- covering private parts of the pages ----------
// Covers are kept per bulletin language and page, as fractions of the page: {en: {"2": [{x, y, w, h}]}}

let pdfjsLib = null;
async function openPdf(file) {
  if (!pdfjsLib) {
    pdfjsLib = await import(PDFJS_URL);
    pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  }
  return pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
}

function loadCovers() {
  try { return JSON.parse(localStorage.getItem(STORE_COVERS) || '{}'); } catch (e) { return {}; }
}
function saveCovers(c) { localStorage.setItem(STORE_COVERS, JSON.stringify(c)); }

function pagesToRead(doc, l) {
  const n = parseInt(loadPages()[l], 10);
  return n > 0 ? Math.min(n, doc.numPages) : doc.numPages;
}

// Draw page p of a PDF on a new canvas `width` pixels wide, with its covers painted grey if wanted.
async function drawPage(doc, p, width, coverRects) {
  const page = await doc.getPage(p);
  const vp = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width });
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(vp.width);
  canvas.height = Math.round(vp.height);
  await page.render({ canvas, viewport: vp }).promise;
  if (coverRects) {
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#9a9a9a';
    coverRects.forEach(r => ctx.fillRect(r.x * canvas.width, r.y * canvas.height, r.w * canvas.width, r.h * canvas.height));
  }
  return canvas;
}

let coverRun = 0;
async function renderCoverPages() {
  const run = ++coverRun;
  const holder = $('cover-pages');
  const langs = ALL_LANGS.filter(l => $('file-' + l).files[0]);
  $('cover-panel').hidden = !langs.length;
  holder.replaceChildren(el('p', { class: 'hint', text: t('loadingPages') }));
  const parts = [];
  for (const l of langs) {
    let doc;
    try { doc = await openPdf($('file-' + l).files[0]); } catch (e) { continue; }
    const grid = el('div', { class: 'cover-grid' });
    parts.push(el('h3', { text: t('bulletinOf', l) }), grid);
    for (let p = 1; p <= pagesToRead(doc, l); p++) {
      const canvas = await drawPage(doc, p, 800);
      if (run !== coverRun) return; // a newer refresh has started
      const stage = el('div', { class: 'cover-stage', 'data-lang': l, 'data-page': String(p) }, canvas);
      grid.append(el('div', { class: 'cover-page' }, el('div', { class: 'cover-label', text: t('pageN', p) }), stage));
      showCoverRects(stage);
      enableCoverDrawing(stage);
    }
  }
  if (run === coverRun) holder.replaceChildren(...parts);
}

function showCoverRects(stage) {
  const { lang, page } = stage.dataset;
  stage.querySelectorAll('.cover-rect').forEach(r => r.remove());
  const rects = ((loadCovers()[lang] || {})[page]) || [];
  rects.forEach((r, i) => {
    const div = el('div', { class: 'cover-rect', text: t('covered') });
    Object.assign(div.style, { left: r.x * 100 + '%', top: r.y * 100 + '%', width: r.w * 100 + '%', height: r.h * 100 + '%' });
    div.append(el('button', { type: 'button', title: t('removeCover'), text: '×',
      onpointerdown: (e) => e.stopPropagation(),
      onclick: () => {
        const c = loadCovers();
        c[lang][page].splice(i, 1);
        saveCovers(c);
        showCoverRects(stage);
      } }));
    stage.append(div);
  });
}

function enableCoverDrawing(stage) {
  let start = null, box = null;
  const at = (e) => {
    const r = stage.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
             y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };
  const rectOf = (a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) });
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    start = at(e);
    box = el('div', { class: 'cover-rect drawing' });
    stage.append(box);
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!start) return;
    const r = rectOf(start, at(e));
    Object.assign(box.style, { left: r.x * 100 + '%', top: r.y * 100 + '%', width: r.w * 100 + '%', height: r.h * 100 + '%' });
  });
  stage.addEventListener('pointerup', (e) => {
    if (!start) return;
    const r = rectOf(start, at(e));
    start = null;
    box.remove();
    if (r.w < 0.02 || r.h < 0.02) return; // too small: probably a click
    const c = loadCovers();
    const { lang, page } = stage.dataset;
    c[lang] = c[lang] || {};
    c[lang][page] = c[lang][page] || [];
    c[lang][page].push(r);
    saveCovers(c);
    showCoverRects(stage);
  });
}

// What is sent to the AI for one bulletin: the PDF itself, or, if parts are covered, pictures of its pages.
async function bulletinBlocks(l, file) {
  const covers = loadCovers()[l] || {};
  const doc = await openPdf(file);
  const n = pagesToRead(doc, l);
  const covered = Object.entries(covers).some(([p, rects]) => Number(p) <= n && rects.length);
  if (!covered) {
    return [{ type: 'text', text: DOC_NAMES[l] + ':' }, { type: 'pdf', data: await pdfForAI(file, n) }];
  }
  const blocks = [{ type: 'text', text: `${DOC_NAMES[l]}, as page images (each page in two halves):` }];
  for (let p = 1; p <= n; p++) {
    const page = await drawPage(doc, p, 1600, covers[String(p)] || []);
    // two overlapping halves keep small print readable
    const half = Math.round(page.height * 0.53);
    for (const [label, top] of [['top', 0], ['bottom', page.height - half]]) {
      const c = document.createElement('canvas');
      c.width = page.width;
      c.height = half;
      c.getContext('2d').drawImage(page, 0, top, page.width, half, 0, 0, page.width, half);
      blocks.push({ type: 'text', text: `Page ${p}, ${label} half:` },
                  { type: 'image', mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.85).split(',')[1] });
    }
  }
  return blocks;
}

// ---------- saving on this computer ----------

let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(STORE_DRAFT, JSON.stringify(state)); } catch (e) { /* storage full or blocked */ }
    if (state) renderChecks();
  }, 400);
}

function loadRegular() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(STORE_REGULAR) || '{}'); } catch (e) { saved = {}; }
  const reg = {};
  ALL_LANGS.forEach(l => { reg[l] = cleanHtml(saved[l] || DEFAULT_REGULAR[l]); });
  return reg;
}

function saveRegular() {
  try { localStorage.setItem(STORE_REGULAR, JSON.stringify(state.regular)); } catch (e) { /* ignore */ }
}

function loadPages() {
  try { return Object.assign({}, DEFAULT_PAGES, JSON.parse(localStorage.getItem(STORE_PAGES) || '{}')); }
  catch (e) { return Object.assign({}, DEFAULT_PAGES); }
}

// ---------- the draft ----------

function sortByDate(items) {
  const withIndex = items.map((it, i) => ({ it, i }));
  withIndex.sort((a, b) => {
    const da = a.it.date || '9999-99-99', db = b.it.date || '9999-99-99';
    return da < db ? -1 : da > db ? 1 : a.i - b.i;
  });
  return withIndex.map(x => x.it);
}

// Turn the AI's answer into a draft.
function draftFromAI(data, langs) {
  const d = {
    v: 1, langs, date: data.bulletin_date || '', dayName: {},
    letter: { show: !!data.letter_present }, items: [],
    leftOut: Array.isArray(data.left_out) ? data.left_out : [],
    regular: loadRegular(),
  };
  langs.forEach(l => {
    const tc = l === 'en' ? titleCase : (x) => x; // English titles in title case
    d.dayName[l] = tc((data.day_name && data.day_name[l] && data.day_name[l].text) || '');
    const L = (data.letter && data.letter[l]) || {};
    d.letter[l] = { title: tc(L.title || ''), author: L.author || '', body: cleanHtml(L.body) };
  });
  for (const it of data.items || []) {
    const item = { id: uid(), date: it.date || '', source: it.source || '', qr: it.qr || '', qrDone: false,
                   check: it.check || '' };
    langs.forEach(l => {
      const x = (it.text && it.text[l]) || {};
      item[l] = { title: l === 'en' ? titleCase(x.title || '') : (x.title || ''), when: x.when || '', body: cleanHtml(x.body) };
    });
    d.items.push(item);
  }
  d.items = sortByDate(d.items);
  return d;
}

// Check a draft read from a file or from this computer, and clean its texts.
function checkDraft(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.langs) || !Array.isArray(d.items)) throw new Error('not a draft');
  d.langs = d.langs.filter(l => ALL_LANGS.includes(l));
  if (!d.langs.length) throw new Error('no languages');
  d.dayName = d.dayName || {};
  d.letter = d.letter || { show: false };
  d.regular = d.regular || loadRegular();
  d.leftOut = Array.isArray(d.leftOut) ? d.leftOut : [];
  d.langs.forEach(l => {
    d.dayName[l] = String(d.dayName[l] || '');
    const L = d.letter[l] || {};
    d.letter[l] = { title: String(L.title || ''), author: String(L.author || ''), body: cleanHtml(L.body) };
    d.regular[l] = cleanHtml(d.regular[l] || DEFAULT_REGULAR[l]);
  });
  d.items = d.items.map(it => {
    const item = { id: it.id || uid(), date: String(it.date || ''), source: String(it.source || ''),
                   qr: String(it.qr || ''), qrDone: !!it.qrDone, check: String(it.check || '') };
    d.langs.forEach(l => {
      const x = it[l] || {};
      item[l] = { title: String(x.title || ''), when: String(x.when || ''), body: cleanHtml(x.body) };
    });
    return item;
  });
  return d;
}

// ---------- signing in with Google ----------

let googleToken = null; // the signed-in person's Google sign-in (valid about 1 hour); checked again on GitHub

function decodeJwt(token) {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b64), c => c.charCodeAt(0))));
  } catch (e) { return {}; }
}

function googleReady() { return !!(CONFIG.googleClientId && window.google && google.accounts && google.accounts.id); }

// Signed in, with at least 5 minutes left (GitHub checks the sign-in a little later).
function signedIn() {
  return !!googleToken && (decodeJwt(googleToken).exp || 0) * 1000 > Date.now() + 5 * 60 * 1000;
}

function renderSignIn() {
  const user = $('signin-user'), out = $('signout-btn'), box = $('signin-button');
  if (!CONFIG.googleClientId) {
    box.replaceChildren(el('span', { class: 'signin-note', text: t('signInNotSetUp') }));
    return;
  }
  if (googleToken) {
    box.hidden = true;
    user.hidden = false;
    out.hidden = false;
    user.textContent = decodeJwt(googleToken).email || '';
  } else {
    user.hidden = true;
    out.hidden = true;
    box.hidden = false;
    if (googleReady()) {
      box.replaceChildren();
      google.accounts.id.renderButton(box, { theme: 'filled_blue', size: 'medium', text: 'signin_with',
                                             locale: uiLang === 'zh' ? 'zh_CN' : 'en' });
    }
  }
}

function setupSignIn() {
  $('signout-btn').addEventListener('click', () => {
    googleToken = null;
    if (googleReady()) google.accounts.id.disableAutoSelect();
    renderSignIn();
  });
  const start = () => {
    if (!googleReady()) { renderSignIn(); return; }
    google.accounts.id.initialize({
      client_id: CONFIG.googleClientId,
      auto_select: true,
      callback: (resp) => { googleToken = resp.credential; renderSignIn(); },
    });
    renderSignIn();
    google.accounts.id.prompt();
  };
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
}

// ---------- step 1: read the bulletins (the AI runs on GitHub) ----------

// What the GitHub program reported, and the message for it.
const RESULT_ERRORS = {
  not_allowed: 'errNotAllowed', sign_in_expired: 'errSignInExpired', sign_in_invalid: 'errSignInInvalid',
  not_set_up: 'errNotSetUp', no_key: 'errNoAiKey', quota: 'errQuota', ai_error: 'errAi',
  bad_answer: 'errBadAnswer', bad_request: 'errBadAnswer', upload_missing: 'errUpload',
  too_long: 'errTooLong', refused: 'errRefusal',
  publish_failed: 'errPublish', no_date: 'errNoDate', bad_bulletin: 'errBadBulletin',
};

const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// The tool key is two GitHub keys pasted together: one to start the AI, one for uploads and results.
function toolKeys() {
  const parts = $('tool-key').value.trim().split(/\s+/).filter(Boolean);
  return { actions: parts[0] || '', data: parts[1] || parts[0] || '' };
}

function gh(token, method, path, body, accept) {
  const headers = { Authorization: 'Bearer ' + token, Accept: accept || 'application/vnd.github+json',
                    'X-GitHub-Api-Version': '2022-11-28' };
  if (body) headers['Content-Type'] = 'application/json';
  return fetch(GITHUB_API + path, { method, headers, cache: 'no-store', body: body ? JSON.stringify(body) : undefined });
}

function ghError(r) {
  const key = r.status === 401 ? 'errToolKey' : (r.status === 403 || r.status === 404) ? 'errNotFound'
    : r.status === 422 ? 'errNotSetUp' : 'errAi';
  return Object.assign(new Error('GitHub ' + r.status), { uiKey: key });
}

function newRequestId() {
  const d = new Date().toISOString(); // e.g. 2026-12-17T09:30:05.123Z (UTC)
  return d.slice(0, 10).replace(/-/g, '') + '-' + d.slice(11, 19).replace(/:/g, '') + '-' +
         Math.random().toString(36).slice(2, 8).padEnd(6, '0');
}

async function fetchResult(id, keys) {
  const r = await gh(keys.data, 'GET', `/repos/${CONFIG.dataRepo}/contents/results/${id}.json?ref=${CONFIG.branch}`,
                     null, 'application/vnd.github.raw+json');
  if (r.status === 200) return JSON.parse(await r.text());
  if (r.status === 401) throw ghError(r);
  return null;
}

// Wait for results/<id>.json; meanwhile watch the run on GitHub to show progress and notice failures.
async function waitForResult(id, keys, onPhase, workflow = CONFIG.workflow) {
  const deadline = Date.now() + GIVE_UP_MINUTES * 60 * 1000;
  let runUrl = null, lastRunCheck = 0;
  while (Date.now() < deadline) {
    await sleep(POLL_SECONDS * 1000);
    const result = await fetchResult(id, keys);
    if (result) return result;
    if (Date.now() - lastRunCheck < 20000) continue;
    lastRunCheck = Date.now();
    const r = await gh(keys.actions, 'GET',
      `/repos/${CONFIG.codeRepo}/actions/workflows/${workflow}/runs?event=workflow_dispatch&per_page=20`);
    if (r.status !== 200) continue;
    const run = ((await r.json()).workflow_runs || []).find(x => (x.display_title || '').includes(id));
    if (!run) continue;
    runUrl = run.html_url;
    onPhase(run.status === 'queued' || run.status === 'waiting' || run.status === 'pending' ? 'queued' : 'running');
    if (run.status === 'completed') {
      const last = await fetchResult(id, keys); // it may have written its answer just before stopping
      if (last) return last;
      if (run.conclusion !== 'success') throw Object.assign(new Error('run failed'), { uiKey: 'errRunFailed', runUrl });
    }
  }
  throw Object.assign(new Error('timeout'), { uiKey: 'errTimeout', runUrl });
}

async function readBulletins() {
  const files = {};
  ALL_LANGS.forEach(l => { const f = $('file-' + l).files[0]; if (f) files[l] = f; });
  const langs = ALL_LANGS.filter(l => files[l]);
  if (!langs.length) { setStatus('noFile', [], 'error'); return; }
  if (!signedIn()) {
    googleToken = null;
    renderSignIn();
    setStatus('notSignedIn', [], 'error');
    if (googleReady()) google.accounts.id.prompt();
    return;
  }
  const keys = toolKeys();
  if (!keys.actions) { setStatus('noKey', [], 'error'); openSettings(); $('tool-key').focus(); return; }
  if (state && !confirm(t('replaceConfirm'))) return;

  const btn = $('read-btn');
  btn.disabled = true;
  const started = Date.now();
  const secs = () => Math.round((Date.now() - started) / 1000);
  let phase = 'queued';
  let tick = null;
  try {
    setStatus('preparing');
    const parts = [];
    for (const l of langs) {
      try { parts.push(...await bulletinBlocks(l, files[l])); } catch (e) { throw Object.assign(e, { uiKey: 'errPdf' }); }
    }
    parts.push({ type: 'text', text: buildUserText(langs, $('glossary').value.trim() || DEFAULT_GLOSSARY) });
    const id = newRequestId();
    const request = { v: 1, id, provider: $('provider').value, google_token: googleToken,
                      system: SYSTEM_PROMPT, schema: buildSchema(langs), parts };

    setStatus('uploading');
    const up = await gh(keys.data, 'POST', `/repos/${CONFIG.dataRepo}/git/blobs`,
      { content: bytesToBase64(new TextEncoder().encode(JSON.stringify(request))), encoding: 'base64' });
    if (up.status !== 201) throw ghError(up);
    const { sha } = await up.json();
    const go = await gh(keys.actions, 'POST', `/repos/${CONFIG.codeRepo}/actions/workflows/${CONFIG.workflow}/dispatches`,
      { ref: CONFIG.branch, inputs: { request: id, blob: sha } });
    if (go.status !== 204 && go.status !== 200) throw ghError(go);

    setStatus('working', [secs(), t(phase)]);
    tick = setInterval(() => setStatus('working', [secs(), t(phase)]), 1000);
    const result = await waitForResult(id, keys, (p) => { phase = p; });
    if (!result.ok) throw Object.assign(new Error(result.error || 'failed'), { uiKey: RESULT_ERRORS[result.error] || 'errAi' });

    state = draftFromAI(result.data, langs);
    view = langs[0];
    save();
    showEditor();
    clearInterval(tick);
    setStatus('done', [secs(), result.model || result.provider || ''], 'ok');
    $('step2').scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    console.error(err);
    clearInterval(tick);
    setStatus('errPrefix', [], 'error', errorKey(err) || (err && err.message) || String(err), err && err.runUrl);
  } finally {
    clearInterval(tick);
    btn.disabled = false;
  }
}

// Which message explains this error (null: show the raw message).
function errorKey(err) {
  if (err && err.uiKey) return err.uiKey;
  if (err instanceof TypeError) return 'errNet'; // fetch() could not connect
  return null;
}

// ---------- step 3: publish to the public page ----------

// What still needs attention before publishing.
function publishProblems() {
  const out = [];
  if (!/^\d{4}-\d{2}-\d{2}$/.test(state.date || '')) out.push(['checkDate']);
  const notes = state.items.filter(it => it.check).length;
  if (notes) out.push(['checkNotes', notes]);
  const qr = state.items.filter(it => it.qr && !it.qrDone).length;
  if (qr) out.push(['checkQr', qr]);
  state.langs.forEach(l => {
    const empty = state.items.filter(it => !(it[l] && it[l].title.trim())).length;
    if (empty) out.push(['checkEmpty', LANG_NAME[l], empty]);
  });
  return out;
}

function renderChecks() {
  const ul = $('publish-checks');
  const problems = publishProblems();
  ul.replaceChildren(...(problems.length
    ? problems.map(([key, ...args]) => el('li', { class: 'warn', text: t(key, ...args) }))
    : [el('li', { text: t('checkOk') })]));
}

// Only what the public page shows, cleaned once more.
function publicCopy() {
  const b = { v: 1, date: state.date, langs: state.langs.slice(), dayName: {}, letter: null, items: [], regular: {} };
  state.langs.forEach(l => {
    b.dayName[l] = state.dayName[l] || '';
    b.regular[l] = cleanHtml(state.regular[l]);
  });
  if (state.letter.show) {
    b.letter = {};
    state.langs.forEach(l => {
      const L = state.letter[l];
      b.letter[l] = { title: L.title, author: L.author, body: cleanHtml(L.body) };
    });
  }
  b.items = state.items.map(it => {
    const x = { date: it.date || '' };
    state.langs.forEach(l => { x[l] = { title: it[l].title, when: it[l].when, body: cleanHtml(it[l].body) }; });
    return x;
  });
  return b;
}

async function publishBulletin() {
  const out = 'publish-status';
  if (!state) return;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(state.date || '')) { setStatusIn(out, 'errNoDate', [], 'error'); return; }
  if (!signedIn()) {
    googleToken = null;
    renderSignIn();
    setStatusIn(out, 'notSignedIn', [], 'error');
    if (googleReady()) google.accounts.id.prompt();
    return;
  }
  const keys = toolKeys();
  if (!keys.actions) { setStatusIn(out, 'noKey', [], 'error'); openSettings(); $('tool-key').focus(); return; }
  const problems = publishProblems();
  if (problems.length && !confirm(t('publishConfirm', problems.length))) return;

  const btn = $('publish-btn');
  btn.disabled = true;
  const started = Date.now();
  const secs = () => Math.round((Date.now() - started) / 1000);
  let phase = 'queued';
  let tick = null;
  try {
    const id = newRequestId();
    const request = { v: 1, id, kind: 'publish', google_token: googleToken, bulletin: publicCopy() };
    setStatusIn(out, 'uploading');
    const up = await gh(keys.data, 'POST', `/repos/${CONFIG.dataRepo}/git/blobs`,
      { content: bytesToBase64(new TextEncoder().encode(JSON.stringify(request))), encoding: 'base64' });
    if (up.status !== 201) throw ghError(up);
    const { sha } = await up.json();
    const go = await gh(keys.actions, 'POST', `/repos/${CONFIG.codeRepo}/actions/workflows/${CONFIG.publishWorkflow}/dispatches`,
      { ref: CONFIG.branch, inputs: { request: id, blob: sha } });
    if (go.status !== 204 && go.status !== 200) throw ghError(go);
    tick = setInterval(() => setStatusIn(out, 'publishWorking', [secs(), t(phase)]), 1000);
    const result = await waitForResult(id, keys, (p) => { phase = p; }, CONFIG.publishWorkflow);
    if (!result.ok) throw Object.assign(new Error(result.error || 'failed'), { uiKey: RESULT_ERRORS[result.error] || 'errPublish' });
    clearInterval(tick);
    setStatusIn(out, 'publishDone', [result.date || state.date], 'ok');
    $('public-link').href = CONFIG.bulletinPage;
  } catch (err) {
    console.error(err);
    clearInterval(tick);
    setStatusIn(out, 'errPrefix', [], 'error', errorKey(err) || (err && err.message) || String(err), err && err.runUrl);
  } finally {
    clearInterval(tick);
    btn.disabled = false;
  }
}

// ---------- step 2: the editor ----------

function showEditor() {
  $('step2').hidden = false;
  $('step3').hidden = false;
  $('nav2').classList.add('on');
  if (!state.langs.includes(view)) view = state.langs[0];
  renderTabs();
  renderEditor();
  renderChecks();
}

function renderTabs() {
  const tabs = $('lang-tabs');
  tabs.replaceChildren();
  state.langs.forEach(l => {
    tabs.append(el('button', {
      type: 'button', role: 'tab', 'aria-selected': String(l === view), text: LANG_NAME[l],
      onclick: () => { view = l; renderTabs(); renderEditor(); },
    }));
  });
}

// A one-line text field bound to obj[key].
function plainField(obj, key, cls, placeholder) {
  return el('input', {
    type: 'text', class: cls, value: obj[key] || '', placeholder: placeholder || '',
    lang: view === 'zh' ? 'zh-Hans' : view,
    oninput: (e) => { obj[key] = e.target.value; save(); },
  });
}

// A rich-text box bound to obj[key].
function richField(obj, key, onChange) {
  const div = el('div', { class: 'rich', contenteditable: 'true', lang: view === 'zh' ? 'zh-Hans' : view });
  div.innerHTML = cleanHtml(obj[key]);
  div.addEventListener('focus', () => { lastRich = div; showToolbarAt(div); });
  div.addEventListener('input', () => { obj[key] = div.innerHTML; save(); if (onChange) onChange(); });
  div.addEventListener('blur', () => { obj[key] = cleanHtml(div.innerHTML); save(); if (onChange) onChange(); });
  div.addEventListener('paste', (e) => {
    e.preventDefault();
    const html = e.clipboardData.getData('text/html');
    const plain = e.clipboardData.getData('text/plain');
    const safe = html ? cleanHtml(html) : escapeHtml(plain).replace(/\r?\n/g, '<br>');
    document.execCommand('insertHTML', false, safe);
  });
  div._bind = { obj, key, onChange };
  return div;
}

function renderEditor() {
  const ed = $('editor');
  parkToolbar();
  lastRich = null;
  ed.replaceChildren();
  const T = TEXT[view];

  ed.append(el('div', { class: 'page-head' },
    el('div', { class: 'fixed', text: T.title }),
    plainField(state.dayName, view, 'plain', t('dayNamePh')),
    el('input', { type: 'date', value: state.date || '', title: t('bulletinDate'),
                  onchange: (e) => { state.date = e.target.value; save(); } })));

  // the parish priest's letter
  const letter = state.letter[view];
  const letterBox = el('div', { class: 'box', hidden: !state.letter.show },
    plainField(letter, 'title', 'title', t('titlePh')),
    richField(letter, 'body'),
    plainField(letter, 'author', 'plain', t('authorPh')));
  ed.append(el('div', { class: 'part' },
    el('h3', { text: T.letter }),
    el('label', { class: 'inline' },
      el('input', { type: 'checkbox', checked: state.letter.show,
        onchange: (e) => { state.letter.show = e.target.checked; letterBox.hidden = !e.target.checked; save(); } }),
      ' ' + t('includeLetter')),
    letterBox));

  // notices and activities
  const list = el('div', { id: 'item-list' });
  state.items.forEach(item => list.append(itemBox(item)));
  enableDrag(list);
  ed.append(el('div', { class: 'part' },
    el('h3', { text: T.items }),
    el('div', { class: 'part-tools' },
      el('button', { type: 'button', text: t('sortByDate'),
        onclick: () => { state.items = sortByDate(state.items); save(); renderEditor(); } }),
      el('button', { type: 'button', text: t('addBox'), onclick: addItem })),
    list));

  // regular information
  ed.append(el('div', { class: 'part' },
    el('h3', { text: T.regular }),
    el('p', { class: 'hint', text: t('regularHint') }),
    el('div', { class: 'box' }, richField(state.regular, view, saveRegular))));

  renderLeftOut();
}

function itemBox(item) {
  const x = item[view];
  const box = el('div', { class: 'box', 'data-id': item.id });
  const handle = el('span', { class: 'handle', title: t('dragTitle'), text: '⠿' });
  handle.addEventListener('mousedown', () => { box.draggable = true; });
  handle.addEventListener('mouseup', () => { box.draggable = false; });

  box.append(el('div', { class: 'box-bar' },
    handle,
    el('input', { type: 'date', value: item.date, title: t('sortDateTitle'),
                  onchange: (e) => { item.date = e.target.value; save(); } }),
    item.source && item.source !== 'several' && item.source !== view
      ? el('span', { class: 'tag translated', text: t('translatedFrom', item.source) }) : null,
    el('span', { class: 'grow' }),
    el('button', { type: 'button', title: t('moveUp'), text: '↑', onclick: () => moveItem(item.id, -1) }),
    el('button', { type: 'button', title: t('moveDown'), text: '↓', onclick: () => moveItem(item.id, 1) }),
    el('button', { type: 'button', text: t('del'), onclick: () => deleteItem(item.id) })));

  if (item.check) {
    const n = el('div', { class: 'notice' },
      el('span', { text: t('pleaseCheck') + item.check }),
      el('button', { type: 'button', text: t('checked'), onclick: () => { item.check = ''; n.remove(); save(); } }));
    box.append(n);
  }
  if (item.qr) {
    box.append(item.qrDone
      ? el('div', { class: 'notice done', text: t('linkAdded', item.qr) })
      : el('div', { class: 'notice' },
          el('span', { text: t('qrPrint') + item.qr }),
          el('button', { type: 'button', text: t('addQrLink'), onclick: () => addQrLink(item) })));
  }
  box.append(plainField(x, 'title', 'title', t('titlePh')),
             plainField(x, 'when', 'when', t('whenPh')),
             richField(x, 'body'));
  return box;
}

// Add one web link to the item in every language at once.
function addQrLink(item) {
  const url = safeUrl(prompt(t('pasteUrl'), 'https://'));
  if (!url) return;
  state.langs.forEach(l => {
    item[l].body = cleanHtml(item[l].body + `<p><a href="${escapeHtml(url)}">${escapeHtml(TEXT[l].more)}</a></p>`);
  });
  item.qrDone = true;
  save();
  renderEditor();
}

function moveItem(id, step) {
  const i = state.items.findIndex(x => x.id === id);
  const j = i + step;
  if (i < 0 || j < 0 || j >= state.items.length) return;
  const [it] = state.items.splice(i, 1);
  state.items.splice(j, 0, it);
  save();
  renderEditor();
}

function deleteItem(id) {
  const it = state.items.find(x => x.id === id);
  const name = it ? (it[view].title || '') : '';
  if (!confirm(`${t('deleteConfirm')}\n\n${name}`)) return;
  state.items = state.items.filter(x => x.id !== id);
  save();
  renderEditor();
}

function addItem() {
  const item = { id: uid(), date: '', source: '', qr: '', qrDone: false, check: '' };
  state.langs.forEach(l => { item[l] = { title: l === view ? TEXT[l].newBox : '', when: '', body: '' }; });
  state.items.push(item);
  save();
  renderEditor();
  const box = document.querySelector(`.box[data-id="${item.id}"]`);
  if (box) { box.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.querySelector('input.title').select(); }
}

// Drag a box by its ⠿ handle to change the order.
function enableDrag(list) {
  list.addEventListener('dragstart', (e) => {
    const box = e.target.closest('.box');
    if (!box) return;
    box.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', box.dataset.id);
  });
  list.addEventListener('dragover', (e) => {
    const dragging = list.querySelector('.dragging');
    if (!dragging) return;
    e.preventDefault();
    const after = [...list.querySelectorAll('.box:not(.dragging)')].find(b => {
      const r = b.getBoundingClientRect();
      return e.clientY < r.top + r.height / 2;
    });
    if (after) list.insertBefore(dragging, after); else list.append(dragging);
  });
  list.addEventListener('drop', (e) => e.preventDefault());
  list.addEventListener('dragend', (e) => {
    const box = e.target.closest('.box');
    if (box) { box.classList.remove('dragging'); box.draggable = false; }
    const byId = new Map(state.items.map(it => [it.id, it]));
    state.items = [...list.querySelectorAll('.box')].map(b => byId.get(b.dataset.id)).filter(Boolean);
    save();
  });
}

function renderLeftOut() {
  const ul = $('left-out-list');
  ul.replaceChildren();
  (state.leftOut || []).forEach(x => ul.append(el('li', {}, el('strong', { text: x.what }), ' — ' + x.why)));
  $('left-out').hidden = !(state.leftOut || []).length;
}

// ---------- formatting toolbar ----------
// The bar is moved to sit just above the text box being edited.

const TEXT_COLOURS = ['#1f1f1f', '#7a2e3a', '#c0392b', '#d35400', '#b7950b', '#2f5d4c',
                      '#2e7d32', '#1f3a68', '#2c6fb7', '#5b3f8c', '#6b6b6b', '#ffffff'];
const BACK_COLOURS = ['#ffd54f', '#e5c07b', '#ffab66', '#f4a7b9', '#e57373', '#a5d6a7',
                      '#80cbc4', '#90caf9', '#b39ddb', '#d6d6d6', '#7a2e3a', '#2f5d4c'];
let toolbar = null;
let savedRange = null; // the selected text, kept while a menu or the HEX box has the cursor

function parkToolbar() {
  closeMenus();
  $('editor').before(toolbar);
  toolbar.hidden = true;
}

function showToolbarAt(field) {
  if (toolbar.nextElementSibling !== field) { closeMenus(); field.before(toolbar); }
  toolbar.hidden = false;
}

function closeMenus() {
  document.querySelectorAll('.menu').forEach(m => { m.hidden = true; });
}

function rememberSelection() {
  const sel = window.getSelection();
  if (sel.rangeCount && lastRich && lastRich.contains(sel.getRangeAt(0).commonAncestorContainer)) {
    savedRange = sel.getRangeAt(0).cloneRange();
  }
}

function restoreSelection() {
  lastRich.focus();
  if (savedRange && lastRich.contains(savedRange.commonAncestorContainer)) {
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(savedRange);
  }
}

function buildColourMenus() {
  for (const [kind, colours] of [['fore', TEXT_COLOURS], ['back', BACK_COLOURS]]) {
    const menu = $('menu-' + kind);
    const grid = el('div', { class: 'swatches' });
    colours.forEach(c => grid.append(el('button', { type: 'button', class: 'swatch', 'data-colour': c, title: c.toUpperCase(),
                                                    style: `background:${c}` })));
    const picker = el('input', { type: 'color', class: 'picker', value: kind === 'fore' ? '#7a2e3a' : '#ffd54f' });
    const hex = el('input', { type: 'text', class: 'hex', maxlength: '7', spellcheck: 'false', placeholder: '#7A2E3A',
                              'data-i18n-title': 'customColour' });
    const apply = el('button', { type: 'button', class: 'text-btn', 'data-hex-apply': kind, 'data-i18n': 'apply', text: t('apply') });
    picker.addEventListener('input', () => { hex.value = picker.value.toUpperCase(); hex.classList.remove('bad'); });
    hex.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); apply.click(); } });
    menu.append(grid, el('div', { class: 'menu-row' }, picker, hex, apply),
                el('button', { type: 'button', class: 'none', 'data-colour': '', 'data-i18n': 'noColour', text: t('noColour') }));
  }
}

function pillAround(node) {
  const elx = node && (node.nodeType === 1 ? node : node.parentElement);
  const pill = elx && elx.closest('.pill');
  return pill && lastRich.contains(pill) ? pill : null;
}

// Text colour ('fore') or background colour ('back'); no colour = remove it.
// Inside a pill label with nothing selected, the colour goes to the whole label.
function applyColour(kind, colour) {
  restoreSelection();
  const sel = window.getSelection();
  const range = sel.rangeCount ? sel.getRangeAt(0) : null;
  const pill = range ? pillAround(range.commonAncestorContainer) : null;
  if (pill && (range.collapsed || kind === 'back')) {
    if (kind === 'fore') pill.style.color = colour || '';
    else pill.style.backgroundColor = colour || '';
    if (!pill.getAttribute('style').trim()) pill.removeAttribute('style');
  } else {
    document.execCommand('styleWithCSS', false, true);
    document.execCommand(kind === 'fore' ? 'foreColor' : 'hiliteColor', false, colour || SENTINEL[kind]);
    document.execCommand('styleWithCSS', false, false);
    if (!colour) {
      const mark = kind === 'fore' ? SENTINEL_RGB[0] : SENTINEL_RGB[1];
      lastRich.querySelectorAll('[style], font[color]').forEach(n => {
        if (kind === 'fore' && (n.style.color === mark || n.getAttribute('color') === SENTINEL.fore)) {
          n.style.color = '';
          n.removeAttribute('color');
        }
        if (kind === 'back' && n.style.backgroundColor === mark) n.style.backgroundColor = '';
        if (n.getAttribute('style') !== null && !n.getAttribute('style').trim()) n.removeAttribute('style');
      });
    }
  }
  if (colour) toolbar.style.setProperty(kind === 'fore' ? '--fore-colour' : '--back-colour', colour); // the icon shows the last colour
}

// Turn the selected words into a pill label, or a pill label back into plain text.
function togglePill() {
  restoreSelection();
  const sel = window.getSelection();
  if (!sel.rangeCount) return;
  const range = sel.getRangeAt(0);
  const pill = pillAround(range.commonAncestorContainer);
  if (pill) { pill.replaceWith(...pill.childNodes); return; }
  if (range.collapsed) { alert(t('pillTooLong')); return; }
  const piece = range.cloneContents();
  if (piece.querySelector('p, div, li, ul, ol, br, blockquote') || piece.textContent.length > 60) { alert(t('pillTooLong')); return; }
  const span = document.createElement('span');
  span.className = 'pill';
  span.append(range.extractContents());
  range.insertNode(span);
  sel.removeAllRanges();
  const after = document.createRange();
  after.setStartAfter(span);
  sel.addRange(after);
}

function setupToolbar() {
  toolbar = $('toolbar');
  buildColourMenus();
  // keep the cursor and the selected text in the box while clicking the buttons
  toolbar.addEventListener('mousedown', (e) => {
    if (e.target.closest('button')) { e.preventDefault(); rememberSelection(); }
  });
  toolbar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.menu) {
      const menu = $('menu-' + b.dataset.menu);
      const wasOpen = !menu.hidden;
      closeMenus();
      menu.hidden = wasOpen;
      return;
    }
    if (!lastRich || !document.body.contains(lastRich)) { alert(t('clickTextFirst')); return; }
    if (b.dataset.colour !== undefined) {
      applyColour(b.closest('.menu').id === 'menu-fore' ? 'fore' : 'back', b.dataset.colour);
      closeMenus();
    } else if (b.dataset.hexApply) {
      const hex = b.parentElement.querySelector('.hex');
      const v = hex.value.trim().replace(/^#?/, '#');
      if (!/^#[0-9a-f]{6}$/i.test(v)) { hex.classList.add('bad'); hex.title = t('hexInvalid'); hex.focus(); return; }
      applyColour(b.dataset.hexApply, v.toLowerCase());
      closeMenus();
    } else if (b.dataset.cmd === 'pill') {
      togglePill();
    } else if (b.dataset.cmd === 'link') {
      const url = safeUrl(prompt(t('urlOrEmail'), 'https://'));
      if (!url) return;
      restoreSelection();
      const sel = window.getSelection();
      if (sel.rangeCount && !sel.getRangeAt(0).collapsed) document.execCommand('createLink', false, url);
      else document.execCommand('insertHTML', false, `<a href="${escapeHtml(url)}">${escapeHtml(url.replace(/^mailto:/, ''))}</a>`);
    } else {
      restoreSelection();
      document.execCommand(b.dataset.cmd, false, null);
      if (b.closest('.menu')) closeMenus();
    }
    const { obj, key, onChange } = lastRich._bind;
    obj[key] = lastRich.innerHTML;
    save();
    if (onChange) onChange();
  });
  // a click anywhere else closes an open menu
  document.addEventListener('mousedown', (e) => { if (!e.target.closest('.menu-wrap')) closeMenus(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.querySelector('.menu:not([hidden])')) { closeMenus(); restoreSelection(); }
  });
}

// ---------- draft files ----------

function saveDraftFile() {
  const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `bulletin-${state.date || 'draft'}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

function openDraftFile(file) {
  const r = new FileReader();
  r.onload = () => {
    let d;
    try { d = checkDraft(JSON.parse(String(r.result))); } catch (e) { setStatus('notDraft', [], 'error'); return; }
    if (state && !confirm(t('replaceConfirm'))) return;
    state = d;
    save();
    showEditor();
    setStatus('draftOpened', [], 'ok');
  };
  r.readAsText(file);
}

// ---------- settings ----------

function openSettings() {
  const dlg = $('settings');
  if (!dlg.open) dlg.showModal();
}

function setupSettings() {
  $('settings-btn').addEventListener('click', openSettings);
  $('settings-close').addEventListener('click', () => $('settings').close());

  // tool key: kept only in this browser, and only if "remember" is ticked
  const savedKey = localStorage.getItem(STORE_KEY);
  if (savedKey) { $('tool-key').value = savedKey; $('remember-key').checked = true; }
  const keepKey = () => {
    if ($('remember-key').checked && $('tool-key').value.trim()) localStorage.setItem(STORE_KEY, $('tool-key').value.trim());
    else localStorage.removeItem(STORE_KEY);
  };
  $('remember-key').addEventListener('change', keepKey);
  $('tool-key').addEventListener('change', keepKey);

  $('provider').value = localStorage.getItem(STORE_PROVIDER) === 'claude' ? 'claude' : 'gemini';
  $('provider').addEventListener('change', () => localStorage.setItem(STORE_PROVIDER, $('provider').value));

  const pages = loadPages();
  ALL_LANGS.forEach(l => {
    const inp = $('pages-' + l);
    inp.value = pages[l] || '';
    inp.addEventListener('change', () => {
      const p = loadPages();
      const n = parseInt(inp.value, 10);
      p[l] = n > 0 ? String(n) : '';
      inp.value = p[l];
      localStorage.setItem(STORE_PAGES, JSON.stringify(p));
      renderCoverPages();
    });
  });

  $('glossary').value = localStorage.getItem(STORE_GLOSSARY) || DEFAULT_GLOSSARY;
  $('glossary').addEventListener('input', () => localStorage.setItem(STORE_GLOSSARY, $('glossary').value));
  $('glossary-reset').addEventListener('click', () => {
    if (!confirm(t('glossaryResetConfirm'))) return;
    $('glossary').value = DEFAULT_GLOSSARY;
    localStorage.removeItem(STORE_GLOSSARY);
  });
}

// ---------- start ----------

function init() {
  document.execCommand('defaultParagraphSeparator', false, 'p');
  uiLang = localStorage.getItem(STORE_UI) === 'zh' ? 'zh' : 'en';
  $('ui-lang-btn').addEventListener('click', () => {
    uiLang = uiLang === 'en' ? 'zh' : 'en';
    localStorage.setItem(STORE_UI, uiLang);
    applyUiLang();
  });
  setupTheme();
  setupSettings();
  setupSignIn();
  ALL_LANGS.forEach(l => $('file-' + l).addEventListener('change', renderCoverPages));
  $('clear-covers').addEventListener('click', () => {
    if (!confirm(t('clearCoversConfirm'))) return;
    saveCovers({});
    document.querySelectorAll('.cover-stage').forEach(showCoverRects);
  });
  $('read-btn').addEventListener('click', readBulletins);
  $('save-file').addEventListener('click', saveDraftFile);
  $('publish-btn').addEventListener('click', publishBulletin);
  $('public-link').href = CONFIG.bulletinPage;
  $('open-file').addEventListener('change', (e) => { if (e.target.files[0]) openDraftFile(e.target.files[0]); e.target.value = ''; });
  setupToolbar();

  try {
    const saved = localStorage.getItem(STORE_DRAFT);
    if (saved) { state = checkDraft(JSON.parse(saved)); showEditor(); setStatus('restored', [], 'ok'); }
  } catch (e) {
    localStorage.removeItem(STORE_DRAFT);
  }
  applyUiLang();
}

init();
