/** Opening hours in the truck's own time zone, including closing after midnight. */
const mins = (s) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
export const pretty = (s) => { const [h, m] = s.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`; };
export function status(hours, now = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: hours.timezone, hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(now).map((x) => [x.type, x.value]));
  const t = +p.hour * 60 + +p.minute, o = mins(hours.open), c = mins(hours.close), open = o < c ? t >= o && t < c : t >= o || t < c;
  return { open, label: open ? `Open now, until ${pretty(hours.close)}` : `Closed now, opens at ${pretty(hours.open)}` };
}
