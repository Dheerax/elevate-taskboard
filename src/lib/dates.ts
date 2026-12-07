export const iso = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const today = () => iso(new Date());

export const addDays = (base: string, n: number) => {
  const d = new Date(base + 'T00:00:00');
  d.setDate(d.getDate() + n);
  return iso(d);
};

export const daysBetween = (a: string, b: string) =>
  Math.round((new Date(b + 'T00:00:00').getTime() - new Date(a + 'T00:00:00').getTime()) / 86400000);

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const shortDate = (s: string) => {
  const d = new Date(s.length === 10 ? s + 'T00:00:00' : s);
  return `${d.getDate()} ${MO[d.getMonth()]}`;
};

export const longDate = (s: string) => {
  const d = new Date(s.length === 10 ? s + 'T00:00:00' : s);
  return `${WD[d.getDay()]}, ${d.getDate()} ${MO[d.getMonth()]} ${d.getFullYear()}`;
};

/** "Today", "Tomorrow", "Fri", "12 Dec", "2d overdue" */
export function dueLabel(due: string): { text: string; tone: 'over' | 'soon' | 'later' } {
  const diff = daysBetween(today(), due);
  if (diff < 0) return { text: diff === -1 ? 'Yesterday' : `${-diff}d overdue`, tone: 'over' };
  if (diff === 0) return { text: 'Today', tone: 'soon' };
  if (diff === 1) return { text: 'Tomorrow', tone: 'soon' };
  if (diff < 7) return { text: WD[new Date(due + 'T00:00:00').getDay()], tone: 'later' };
  return { text: shortDate(due), tone: 'later' };
}

export const relTime = (s: string) => {
  const mins = Math.round((Date.now() - new Date(s).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return shortDate(s);
};
