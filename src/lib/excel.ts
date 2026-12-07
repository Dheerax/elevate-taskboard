import type { Book, Data, Lane, Note, Status, Task } from '../types';
import { STATUSES } from '../types';
import { getData } from './store';
import { iso } from './dates';

/*
 * Reads and writes the exact layout of Kiran's "Task Board_KK" workbook:
 * a title row, then a header row of [Lane, "Status", Lane, "Status", ...],
 * tasks underneath, and an "x of y completed" summary row.
 */

const COLORS: Lane['color'][] = ['blue', 'teal', 'purple', 'orange', 'green', 'amber', 'red', 'slate'];
const uid = (p: string, i: number) => `${p}-${Date.now().toString(36)}-${i}`;

const normStatus = (v: unknown): Status => {
  const s = String(v ?? '').trim().toLowerCase();
  return STATUSES.find((x) => x.toLowerCase() === s) ?? 'YTS';
};

type Grid = string[][];

function headerRow(g: Grid): number {
  return g.findIndex((r) => r.some((c) => String(c).trim().toLowerCase() === 'status'));
}

/** Returns [{ header, items: [title, status][] }] for each Lane/Status column pair. */
function readPairs(g: Grid) {
  const h = headerRow(g);
  if (h < 0) return [];
  const head = g[h];
  const out: { header: string; items: [string, Status][] }[] = [];
  for (let c = 0; c < head.length; c++) {
    const name = String(head[c] ?? '').trim();
    const next = String(head[c + 1] ?? '').trim().toLowerCase();
    if (!name || name.toLowerCase() === 'status' || next !== 'status') continue;
    const items: [string, Status][] = [];
    for (let r = h + 1; r < g.length; r++) {
      const title = String(g[r]?.[c] ?? '').trim();
      if (/\bof \d+ completed$/i.test(title)) break;
      if (title) items.push([title, normStatus(g[r]?.[c + 1])]);
    }
    out.push({ header: name, items });
  }
  return out;
}

export async function importWorkbook(file: File): Promise<Data> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(await file.arrayBuffer());
  const grid = (name: string): Grid | null => {
    const key = wb.SheetNames.find((s) => s.trim().toLowerCase() === name.toLowerCase());
    return key ? (XLSX.utils.sheet_to_json(wb.Sheets[key], { header: 1, defval: '', raw: false }) as Grid) : null;
  };

  const now = new Date().toISOString();
  const lanes: Lane[] = [];
  const tasks: Task[] = [];
  const laneFor = (code: string) => {
    let l = lanes.find((x) => x.code.toLowerCase() === code.toLowerCase());
    if (!l) {
      l = { id: uid('l', lanes.length), code, name: '', color: COLORS[lanes.length % COLORS.length] };
      lanes.push(l);
    }
    return l;
  };

  const board = grid('Task Board');
  if (!board) throw new Error('No “Task Board” sheet found in this file.');
  for (const p of readPairs(board)) {
    const lane = laneFor(p.header);
    p.items.forEach(([title, status], i) =>
      tasks.push({
        id: uid('t', tasks.length),
        laneId: lane.id,
        title,
        status,
        order: i,
        createdAt: now,
        updatedAt: now,
        doneAt: status === 'Completed' ? now : undefined,
      }),
    );
  }

  const done = grid('Completed Tasks');
  if (done)
    for (const p of readPairs(done)) {
      const lane = laneFor(p.header);
      p.items.forEach(([title]) =>
        tasks.push({
          id: uid('t', tasks.length),
          laneId: lane.id,
          title,
          status: 'Completed',
          order: 999,
          createdAt: now,
          updatedAt: now,
          doneAt: now,
          archivedAt: now,
        }),
      );
    }

  // Keep the lane names/colours the user already set, matched by code.
  const prev = getData().lanes;
  for (const l of lanes) {
    const m = prev.find((p) => p.code.toLowerCase() === l.code.toLowerCase());
    if (m) Object.assign(l, { name: m.name, color: m.color });
  }

  const habits: Data['habits'] = [];
  const bm = grid('Better Me');
  if (bm) {
    const h = Math.max(0, headerRow(bm));
    for (let r = h + 1; r < bm.length; r++) {
      const t = String(bm[r]?.[0] ?? '').trim();
      if (t && t.toLowerCase() !== 'habit') {
        const old = getData().habits.find((x) => x.title.toLowerCase() === t.toLowerCase());
        habits.push(old ?? { id: uid('h', r), title: t, days: [], createdAt: now });
      }
    }
  }

  const notes: Note[] = [];
  for (const book of ['AI_Fin', 'AI_EC', 'Learnings_BE'] as Book[]) {
    const g = grid(book);
    if (!g) continue;
    // Our own export format: Topic | Title | Status | Notes | Link
    const h = headerRow(g);
    const head = (g[h] ?? []).map((c) => String(c).trim().toLowerCase());
    if (head[0] === 'topic' && head[1] === 'title') {
      for (let r = h + 1; r < g.length; r++) {
        const row = g[r];
        if (!String(row?.[1] ?? '').trim()) continue;
        notes.push({
          id: uid('n', notes.length),
          book,
          topic: String(row[0] ?? '').trim(),
          title: String(row[1]).trim(),
          status: normStatus(row[2]),
          body: String(row[3] ?? ''),
          link: String(row[4] ?? '') || undefined,
          createdAt: now,
          updatedAt: now,
        });
      }
    } else {
      for (const p of readPairs(g))
        for (const [title, status] of p.items)
          notes.push({ id: uid('n', notes.length), book, topic: p.header, title, status, body: '', createdAt: now, updatedAt: now });
    }
  }

  return {
    v: 2,
    lanes,
    tasks,
    habits: habits.length ? habits : getData().habits,
    notes: notes.length ? notes : getData().notes,
  };
}

export async function exportWorkbook(d: Data) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  const pairSheet = (title: string, list: (laneId: string) => Task[]) => {
    const cols = d.lanes.map((l) => ({ lane: l, items: list(l.id) }));
    const height = Math.max(1, ...cols.map((c) => c.items.length));
    const rows: (string | number)[][] = [[title], [], cols.flatMap((c) => [c.lane.code, 'Status'])];
    for (let r = 0; r < height; r++) rows.push(cols.flatMap((c) => (c.items[r] ? [c.items[r].title, c.items[r].status] : ['', ''])));
    rows.push([]);
    rows.push(
      cols.flatMap((c) => {
        const done = c.items.filter((t) => t.status === 'Completed').length;
        return [`${done} of ${c.items.length} completed`, c.items.length ? done / c.items.length : 0];
      }),
    );
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = cols.flatMap(() => [{ wch: 34 }, { wch: 13 }]);
    return ws;
  };

  const live = (laneId: string) =>
    d.tasks.filter((t) => t.laneId === laneId && !t.archivedAt).sort((a, b) => a.order - b.order);
  const archived = (laneId: string) => d.tasks.filter((t) => t.laneId === laneId && t.archivedAt);

  XLSX.utils.book_append_sheet(wb, pairSheet('TASK BOARD', live), 'Task Board');
  XLSX.utils.book_append_sheet(wb, pairSheet('COMPLETED TASKS', archived), 'Completed Tasks');

  const bm = XLSX.utils.aoa_to_sheet([
    ['BETTER ME'],
    [],
    ['Habit', 'Status', 'Days done'],
    ...d.habits.map((h) => [h.title, h.days.includes(iso(new Date())) ? 'Done today' : '', h.days.length]),
  ]);
  bm['!cols'] = [{ wch: 40 }, { wch: 14 }, { wch: 10 }];
  XLSX.utils.book_append_sheet(wb, bm, 'Better Me');

  for (const book of ['AI_Fin', 'AI_EC', 'Learnings_BE'] as Book[]) {
    const ws = XLSX.utils.aoa_to_sheet([
      ['Learnings'],
      [],
      ['Topic', 'Title', 'Status', 'Notes', 'Link'],
      ...d.notes.filter((n) => n.book === book).map((n) => [n.topic, n.title, n.status, n.body, n.link ?? '']),
    ]);
    ws['!cols'] = [{ wch: 20 }, { wch: 36 }, { wch: 12 }, { wch: 60 }, { wch: 30 }];
    XLSX.utils.book_append_sheet(wb, ws, book);
  }

  XLSX.writeFile(wb, `Task Board_KK ${iso(new Date())}.xlsx`);
}
