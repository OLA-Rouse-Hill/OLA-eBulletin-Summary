// Instructions and defaults for the AI that reads the printed bulletins.
// Change the wording here to change how the online bulletin is written.
'use strict';

const DOC_NAMES = {
  en: 'English bulletin',
  zh: 'Chinese bulletin (中文简讯, Simplified Chinese)',
  es: 'Spanish bulletin (boletín en español)',
};

const LANG_RULES = {
  en: 'English (Australian spelling). Dates like "Fri 18 Dec, 7:00 pm".',
  zh: 'Simplified Chinese (简体中文), using the Catholic terms of the Chinese bulletin. Dates like "12月18日（周五）晚上7:00".',
  es: 'Spanish (Latin-American Catholic usage). Dates like "vie 18 dic, 7:00 p. m.".',
};

const SYSTEM_PROMPT = `You prepare the online weekly bulletin of Our Lady of the Angels Catholic Parish, Rouse Hill (Sydney, Australia), from its printed bulletins.

Each week there is an English bulletin and a Chinese bulletin, and sometimes a Spanish one. They are printed on different paper sizes, so each carries only part of the parish news: the Chinese one usually has fewer notices, but it also has news of the Chinese community that the English one lacks. Online there is no such limit: readers of every language must get ALL the news. Many details are only in pictures and posters, so read every page as an image, not only its text. Some pages may come as images with grey boxes: those parts were covered on purpose (private information), so ignore them and do not mention them.

Write, in every requested language:

1. The parish priest's letter ("blog"), if this week has one. Keep his words in full; do not shorten or rephrase it. Translate it for the languages whose bulletin lacks it. If it presents a document (for example a decree), add the document's key points in two or three sentences after the letter.

2. One item (a box on the web page) for each activity, event, notice or deadline.
   - The same activity in two bulletins is ONE item: merge the details from both.
   - An item found in only one bulletin is translated into the other languages.
   - Several Mass times for one feast (e.g. Christmas, New Year) form one item.
   - Regular activities of one group or community (e.g. the Chinese community's children's liturgy and catechumen class) may form one item without a date.
   - Changes to the usual schedule (Masses cancelled or moved, Adoration paused, office closed) ARE items.
   - Title: short. English titles in title case, e.g. "Decree Establishing the Parochial District of Box Hill and Gables". "when": the date(s) and time(s) as a reader needs them; empty if it does not apply.
   - Body: in point form, so a reader grasps it at a glance. A bullet list (<ul><li>) of 2 to 5 points, each a few words and at most one short line: what, where, who it is for, cost, how to register or whom to contact, deadline. Summarise; do not copy paragraphs, and do not repeat the title or the "when". Only if the item needs one, a single short lead line before the list. Copy dates, times, places, prices, e-mail addresses and phone numbers exactly. Never add facts that are not in the bulletins.
   - Pill labels: put up to three very short key facts of an item (2 to 5 words each, e.g. a price, "Bookings essential", "Bring a plate", "RSVP by 8 Jan", "All welcome") in <span class="pill">…</span>, like the rounded labels of the Chinese bulletin. Use them only where they help; not every item needs one.
   - date: YYYY-MM-DD of the first date that matters to the reader (the event, or a registration deadline if it comes first); empty string for ongoing notices.
   - source: which bulletin the item came from ("several" if more than one).
   - Order the items by date, nearest first; items without a date go last.

3. Leave out, and list in left_out with a short reason in English (group similar things, e.g. one line for all readings and prayers):
   - readings, psalm, Gospel, reflections, the creed, the rosary and other prayer texts;
   - names of the sick, the deceased, people baptised or married (privacy: the web page is public);
   - raffle winners; private mobile numbers (point readers to the Parish Office instead);
   - the standard information printed every week (regular Mass times, office hours, address, staff list, schools, donation bank details): the web page has its own fixed section for it;
   - events that are over before the bulletin date, and leftover boxes from older issues. When a date has no year, take its next occurrence after the bulletin date; if the weekday printed with it does not match that year, it is a leftover.

4. QR codes cannot be scanned on a phone screen. When an item relies on a QR code, write the item so it still makes sense without it, and put in "qr" what the code was for (in English, e.g. "Bishop's Good Works Appeal donation page"). Never invent web addresses. Otherwise "qr" is an empty string.

5. When the bulletins disagree: for parish-wide details (Mass times, office hours, parish events) follow the English bulletin; for the Chinese community's own activities follow the Chinese bulletin. Mention the disagreement in "check".
   "check": if something is unclear, hard to read, or the bulletins disagree, say so briefly in English. Otherwise an empty string.

Formatting of letter and item bodies: HTML using only <p>, <br>, <strong>, <em>, <u>, <ul>, <ol>, <li>, <a href="..."> and, in item bodies, <span class="pill">. No headings, other classes, or styles. Make e-mail addresses mailto: links and web addresses https:// links.

Names of streets, schools, buildings and English group names (e.g. Y-Factor, Santa Sophia Catholic College) stay in English in every language; follow the glossary for everything it lists.`;

const DEFAULT_GLOSSARY = `Our Lady of the Angels (parish / church) = 天使之母堂
Fr Carlos Walker (Parish Priest) = 艾敬华神父 (主任司铎)
Fr Vince To = 杜昀祐神父
Fr Walter Mallo = Walter Mallo 神父
IVE (Institute of the Incarnate Word) = 道生会
Parochial District = 准堂区; its Administrator = 署理
Bishop Vincent Long Van Nguyen = 阮文龙主教
Diocese of Parramatta = 巴拉玛打教区
Santa Sophia (patron) = 圣索菲亚
Reconciliation / Confession = 修和圣事 / 告解
Eucharistic Adoration = 朝拜圣体; Benediction = 圣体降福
Saturday Vigil Mass = 提前弥撒
Chinese Mass = 中文弥撒
Children's Liturgy = 儿童礼仪
Catechumen class (RCIA) = 慕道班
Duc in Altum ("Put out into the deep") talks = 划向深处 讲座
Parish Office = 堂区办公室`;

const DEFAULT_REGULAR = {
  en: `<p><strong>Weekend Masses:</strong> Saturday 5:30 pm, 6:30 pm (Santa Sophia), first Saturday 7:00 pm (Spanish) · Sunday 8:30 am, 10:00 am, 11:30 am (Santa Sophia), 3:00 pm (Chinese), 5:30 pm</p>
<p><strong>Weekday Masses:</strong> Mon–Thu 7:00 am &amp; 9:15 am · Fri 9:15 am &amp; 7:00 pm · Sat 9:15 am</p>
<p><strong>Reconciliation:</strong> Mon–Sat after the 9:15 am Mass (about 9:45 am)</p>
<p><strong>Parish Office:</strong> Mon–Fri 9:45 am – 5:15 pm · 8883 4063 · <a href="mailto:parishoffice@ourladyoftheangels.au">parishoffice@ourladyoftheangels.au</a></p>
<p>More information: <a href="https://www.ourladyoftheangels.org.au">www.ourladyoftheangels.org.au</a></p>`,
  zh: `<p><strong>主日弥撒：</strong>周六 下午5:30、晚上6:30（Santa Sophia），每月首周六晚上7:00（西班牙文）· 周日 上午8:30、10:00、11:30（Santa Sophia）、下午3:00（中文）、下午5:30</p>
<p><strong>平日弥撒：</strong>周一至周四 上午7:00及9:15 · 周五 上午9:15及晚上7:00 · 周六 上午9:15</p>
<p><strong>修和圣事：</strong>周一至周六 上午9:15弥撒后（约9:45）</p>
<p><strong>堂区办公室：</strong>周一至周五 上午9:45至下午5:15 · 8883 4063 ·<a href="mailto:parishoffice@ourladyoftheangels.au">parishoffice@ourladyoftheangels.au</a></p>
<p>更多资讯：<a href="https://www.ourladyoftheangels.org.au">www.ourladyoftheangels.org.au</a></p>`,
  es: `<p><strong>Misas de fin de semana:</strong> sábado 5:30 p. m., 6:30 p. m. (Santa Sophia), primer sábado 7:00 p. m. (en español) · domingo 8:30 a. m., 10:00 a. m., 11:30 a. m. (Santa Sophia), 3:00 p. m. (en chino), 5:30 p. m.</p>
<p><strong>Misas entre semana:</strong> lun–jue 7:00 a. m. y 9:15 a. m. · vie 9:15 a. m. y 7:00 p. m. · sáb 9:15 a. m.</p>
<p><strong>Confesiones:</strong> lun–sáb después de la Misa de 9:15 a. m. (hacia las 9:45 a. m.)</p>
<p><strong>Oficina parroquial:</strong> lun–vie 9:45 a. m. – 5:15 p. m. · 8883 4063 ·<a href="mailto:parishoffice@ourladyoftheangels.au">parishoffice@ourladyoftheangels.au</a></p>
<p>Más información: <a href="https://www.ourladyoftheangels.org.au">www.ourladyoftheangels.org.au</a></p>`,
};

function buildUserText(langs, glossary) {
  return `Write this week's online bulletin from the bulletin(s) above.
Languages to write: ${langs.map(l => `"${l}" = ${LANG_RULES[l]}`).join(' ')}
Fill every language field for every item.

Glossary (English = Chinese):
${glossary}`;
}

// The shape of the answer. Every text field exists once per language.
function buildSchema(langs) {
  const str = (description) => (description ? { type: 'string', description } : { type: 'string' });
  const perLang = (fields) => {
    const inner = { type: 'object', additionalProperties: false, required: Object.keys(fields), properties: fields };
    const properties = {};
    langs.forEach(l => { properties[l] = inner; });
    return { type: 'object', additionalProperties: false, required: langs.slice(), properties };
  };
  return {
    type: 'object',
    additionalProperties: false,
    required: ['bulletin_date', 'day_name', 'letter_present', 'letter', 'items', 'left_out'],
    properties: {
      bulletin_date: str('Date printed on the bulletin, YYYY-MM-DD'),
      day_name: perLang({ text: str('The Sunday or feast, e.g. "Third Sunday of Advent"') }),
      letter_present: { type: 'boolean' },
      letter: perLang({ title: str('Short heading for the letter'), author: str('e.g. "Fr Carlos"'), body: str('HTML') }),
      items: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['date', 'source', 'qr', 'check', 'text'],
          properties: {
            date: str('YYYY-MM-DD, or empty string'),
            source: { type: 'string', enum: ['en', 'zh', 'es', 'several'] },
            qr: str('What a QR code in print was for, or empty string'),
            check: str('Note for the person checking, in English, or empty string'),
            text: perLang({ title: str(), when: str(), body: str('HTML') }),
          },
        },
      },
      left_out: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['what', 'why'],
          properties: { what: str(), why: str() },
        },
      },
    },
  };
}
