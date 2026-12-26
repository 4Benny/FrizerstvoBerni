'use strict';
/**
 * "Open now" line on the public site.
 *
 *   node tests/open-status.js
 */

const path = require('path');
const { openStatus, nowInSlovenia } = require(path.join(__dirname, '..', 'src', 'open-status'));

let fail = 0;
function ok(name, cond, detail) {
  if (cond) console.log(`  ok   ${name}`);
  else {
    fail++;
    console.log(`  FAIL ${name}${detail !== undefined ? ' :: ' + JSON.stringify(detail) : ''}`);
  }
}

const open = (o, c) => ({ mode: 'open', open: o, close: c, text: '' });
const closed = { mode: 'closed', open: '', close: '', text: '' };
// Mon-Fri 08-18, Sat 08-13, Sun closed.
const hours = { 0: closed, 1: open('08:00', '18:00'), 2: open('08:00', '18:00'), 3: open('08:00', '18:00'), 4: open('08:00', '18:00'), 5: open('08:00', '18:00'), 6: open('08:00', '13:00') };

let s = openStatus(hours, { day: 2, minutes: 10 * 60 });
ok('open during hours', s.open && s.text === 'Odprto do 18:00', s);

s = openStatus(hours, { day: 2, minutes: 7 * 60 });
ok('before opening today', !s.open && s.text === 'Zaprto · danes odpremo ob 08:00', s);

s = openStatus(hours, { day: 2, minutes: 18 * 60 });
ok('closing minute counts as closed, opens tomorrow', !s.open && s.text === 'Zaprto · odpremo jutri ob 08:00', s);

s = openStatus(hours, { day: 6, minutes: 14 * 60 });
ok('Saturday afternoon skips closed Sunday', s.text === 'Zaprto · odpremo v ponedeljek ob 08:00', s);

s = openStatus(hours, { day: 0, minutes: 12 * 60 });
ok('Sunday says tomorrow', s.text === 'Zaprto · odpremo jutri ob 08:00', s);

s = openStatus({ ...hours, 3: { mode: 'text', open: '', close: '', text: 'Po dogovoru' } }, { day: 3, minutes: 9 * 60 });
ok('text day shows its wording', !s.open && s.text === 'Po dogovoru', s);

const allClosed = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, closed]));
ok('no fixed hours at all gives null', openStatus(allClosed, { day: 1, minutes: 600 }) === null);

// 2026-12-26 10:30 UTC is Saturday 11:30 in Ljubljana (CET, UTC+1).
const n = nowInSlovenia(new Date('2026-12-26T10:30:00Z'));
ok('Slovenian time zone', n.day === 6 && n.minutes === 11 * 60 + 30, n);
// Summer time: 2026-07-01 22:30 UTC is Thursday 00:30 in Ljubljana (CEST, UTC+2).
const m = nowInSlovenia(new Date('2026-07-01T22:30:00Z'));
ok('summer time rolls the day over', m.day === 4 && m.minutes === 30, m);

if (fail) {
  console.log(`\n${fail} failed`);
  process.exit(1);
}
console.log('\nopen-status: all passed');
