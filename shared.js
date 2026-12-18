// Shared by the tool (index.html) and the public bulletin page (bulletin/index.html).
'use strict';

const FAVICON_COLOUR = { gold: '#6b5224', green: '#22473a', maroon: '#57212b', violet: '#38294c', rose: '#6f3d48' };

// The white logo on a rounded square in the season's colour.
function drawFavicon(colour, link, logoUrl) {
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = colour;
      g.beginPath();
      g.roundRect(0, 0, 64, 64, 14);
      g.fill();
      g.drawImage(img, 5, 5, 54, 54);
      link.href = c.toDataURL('image/png');
    } catch (e) { /* page opened as a file on this computer: keep the plain logo */ }
  };
  img.src = logoUrl;
}

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) node.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children) if (c != null) node.append(c);
  return node;
}

// Accept only safe links: web pages, e-mail and phone numbers.
function safeUrl(raw) {
  const u = (raw || '').trim();
  if (!u) return null;
  if (/^(https?:|mailto:|tel:)/i.test(u)) return u;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(u)) return 'mailto:' + u;
  if (/^www\.|^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(u)) return 'https://' + u;
  return null;
}

// Colours used by "No Colour" to mark text whose colour is to be removed.
const SENTINEL = { fore: '#010203', back: '#010204' };
const SENTINEL_RGB = ['rgb(1, 2, 3)', 'rgb(1, 2, 4)'];

// A colour worth keeping (a real colour; not plain black text, white, or see-through).
function okColour(value, isText) {
  const v = (value || '').trim().toLowerCase();
  if (!v || SENTINEL_RGB.includes(v) || v === SENTINEL.fore || v === SENTINEL.back) return '';
  if (!/^(#[0-9a-f]{3,8}|rgba?\([0-9.,\s%]+\))$/.test(v)) return '';
  if (/^rgba\(.*,\s*0(\.0+)?\)$/.test(v)) return '';
  if (isText && /^(#000|#000000|rgb\(0, 0, 0\))$/.test(v)) return '';
  if (!isText && /^(#fff|#ffffff|rgb\(255, 255, 255\))$/.test(v)) return '';
  return v;
}

// Keep only simple formatting: paragraphs, bold, italic, underline, colours, lists, links.
const KEEP = { P: 'P', DIV: 'P', BR: 'BR', STRONG: 'STRONG', B: 'STRONG', EM: 'EM', I: 'EM', U: 'U',
               UL: 'UL', OL: 'OL', LI: 'LI', A: 'A', BLOCKQUOTE: 'BLOCKQUOTE' };
const ALIGNS = ['left', 'center', 'right', 'justify'];
function cleanHtml(html) {
  const doc = new DOMParser().parseFromString('<body>' + (html || '') + '</body>', 'text/html');
  const out = document.createElement('div');
  const walk = (src, dst) => {
    for (const n of src.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) { dst.append(n.nodeValue); continue; }
      if (n.nodeType !== Node.ELEMENT_NODE) continue;
      if (['SCRIPT', 'STYLE', 'TEMPLATE', 'HEAD', 'TITLE', 'META'].includes(n.tagName)) continue;
      if (n.tagName === 'SPAN' || n.tagName === 'FONT') {
        // styled text (from the colour buttons, or pasted from Word or a web page)
        const st = n.style;
        const colour = okColour(n.tagName === 'FONT' ? n.getAttribute('color') : st.color, true);
        const back = okColour(st.backgroundColor, false);
        let target = dst;
        const wrap = (tagName) => { const e = document.createElement(tagName); target.append(e); target = e; };
        if (n.classList.contains('pill')) {
          const pill = document.createElement('span');
          pill.className = 'pill';
          if (colour) pill.style.color = colour;
          if (back) pill.style.backgroundColor = back;
          dst.append(pill);
          walk(n, pill);
          continue;
        }
        if (/bold|[6-9]00/.test(st.fontWeight)) wrap('STRONG');
        if (st.fontStyle === 'italic') wrap('EM');
        if (/underline/.test(st.textDecoration || st.textDecorationLine || '')) wrap('U');
        if (colour || back) {
          const span = document.createElement('span');
          if (colour) span.style.color = colour;
          if (back) span.style.backgroundColor = back;
          target.append(span);
          target = span;
        }
        walk(n, target);
        continue;
      }
      const tag = KEEP[n.tagName];
      if (!tag) { walk(n, dst); continue; }
      if (tag === 'A') {
        const href = safeUrl(n.getAttribute('href'));
        if (!href) { walk(n, dst); continue; }
        const a = document.createElement('a');
        a.setAttribute('href', href);
        dst.append(a);
        walk(n, a);
        continue;
      }
      const e = document.createElement(tag);
      const align = (n.style && n.style.textAlign) || n.getAttribute('align') || '';
      if (['P', 'LI', 'UL', 'OL'].includes(tag) && ALIGNS.includes(align) && align !== 'left') e.style.textAlign = align;
      dst.append(e);
      if (tag !== 'BR') walk(n, e);
    }
  };
  walk(doc.body, out);
  out.querySelectorAll('p').forEach(p => { if (!p.textContent.trim() && !p.querySelector('br,a')) p.remove(); });
  return out.innerHTML.trim();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}
