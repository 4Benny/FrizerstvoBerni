'use strict';

/**
 * "Open now" line for the public site, e.g. "Odprto do 18:00" or
 * "Zaprto · odpremo v ponedeljek ob 08:00". Pure, so it is easy to test.
 */

// Accusative day names for "odpremo v …" (0 = Sunday, like Date#getDay).
const DAY_ACC = ['nedeljo', 'ponedeljek', 'torek', 'sredo', 'četrtek', 'petek', 'soboto'];

function toMinutes(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

/** Day of week and minutes since midnight in Slovenia, whatever the server's time zone. */
function nowInSlovenia(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Ljubljana',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value])
  );
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  return { day, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

/**
 * @param hours  settings.openingHours(): { '0'..'6': { mode, open, close, text } }
 * @param now    { day, minutes } (see nowInSlovenia)
 * @returns { open: boolean, text: string } or null when no day has fixed hours
 */
function openStatus(hours, now) {
  const today = hours[String(now.day)] || {};
  if (today.mode === 'open') {
    const open = toMinutes(today.open);
    const close = toMinutes(today.close);
    if (now.minutes < open) return { open: false, text: `Zaprto · danes odpremo ob ${today.open}` };
    if (now.minutes < close) return { open: true, text: `Odprto do ${today.close}` };
  }
  if (today.mode === 'text') return { open: false, text: today.text };

  for (let i = 1; i <= 7; i++) {
    const d = (now.day + i) % 7;
    const h = hours[String(d)] || {};
    if (h.mode !== 'open') continue;
    const when = i === 1 ? 'jutri' : `v ${DAY_ACC[d]}`;
    return { open: false, text: `Zaprto · odpremo ${when} ob ${h.open}` };
  }
  return null;
}

module.exports = { openStatus, nowInSlovenia };
