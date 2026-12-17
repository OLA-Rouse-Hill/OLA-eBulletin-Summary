// The liturgical colour of a day (Roman calendar as kept in Australia), by season and the main feasts.
// Used for the page's colour theme. Colours: gold (= white), green (evergreen), maroon (= red), violet, rose.
'use strict';

function easterSunday(y) { // Gregorian computus ("Anonymous" algorithm)
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}

function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }

function firstSundayOfAdvent(y) {
  const christmas = new Date(y, 11, 25);
  return addDays(christmas, -(christmas.getDay() || 7) - 21);
}

// Australia keeps the Epiphany on the Sunday from 2 to 8 January; the Baptism of the Lord ends Christmas Time.
function baptismOfTheLord(y) {
  const jan2 = new Date(y, 0, 2);
  const epiphany = addDays(jan2, (7 - jan2.getDay()) % 7);
  return epiphany.getDate() >= 7 ? addDays(epiphany, 1) : addDays(epiphany, 7);
}

// Returns { colour, season } for the given date.
function liturgicalColour(date) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const y = d.getFullYear();
  const md = (d.getMonth() + 1) * 100 + d.getDate();
  const is = (x) => sameDay(d, x);
  const easter = easterSunday(y);
  const advent1 = firstSundayOfAdvent(y);
  const pentecost = addDays(easter, 49);
  const ash = addDays(easter, -46);
  const palm = addDays(easter, -7);

  if (d >= new Date(y, 11, 25) || d <= baptismOfTheLord(y)) return { colour: 'gold', season: 'christmas' };

  if (d >= advent1) {
    if (is(addDays(advent1, 14))) return { colour: 'rose', season: 'advent' }; // Gaudete Sunday
    const dec8 = new Date(y, 11, 8); // Immaculate Conception (moved to Monday when it falls on a Sunday)
    if ((md === 1208 && dec8.getDay() !== 0) || (md === 1209 && dec8.getDay() === 0)) return { colour: 'gold', season: 'advent' };
    return { colour: 'violet', season: 'advent' };
  }

  if (d >= ash && d < easter) {
    if (is(palm) || is(addDays(easter, -2))) return { colour: 'maroon', season: 'holyWeek' }; // Palm Sunday, Good Friday
    if (is(addDays(easter, -3))) return { colour: 'gold', season: 'holyWeek' };                  // Holy Thursday
    if (d > palm) return { colour: 'violet', season: 'holyWeek' };
    if (is(addDays(easter, -21))) return { colour: 'rose', season: 'lent' };                     // Laetare Sunday
    // St Patrick, St Joseph, the Annunciation (when not on a Sunday)
    if ([317, 319, 325].includes(md) && d.getDay() !== 0) return { colour: 'gold', season: 'lent' };
    return { colour: 'violet', season: 'lent' };
  }

  if (d >= easter && d < pentecost) return { colour: 'gold', season: 'easter' };
  if (is(pentecost)) return { colour: 'maroon', season: 'easter' };

  // Ordinary Time, with its solemnities and main feasts
  const solemn = [addDays(pentecost, 7), addDays(pentecost, 14), addDays(easter, 68), addDays(advent1, -7)];
  if (solemn.some(is)) return { colour: 'gold', season: 'ordinary' }; // Trinity, Corpus Christi, Sacred Heart, Christ the King
  const fixed = { 624: 'gold', 629: 'maroon', 806: 'gold', 808: 'gold', 815: 'gold', 914: 'maroon', 1101: 'gold', 1102: 'violet' };
  if (fixed[md]) return { colour: fixed[md], season: 'ordinary' };
  return { colour: 'green', season: 'ordinary' };
}
