import { useSyncExternalStore } from 'react';
import type { Book, Data, Habit, Lane, Note, Status, Task } from '../types';
import { seedData } from './seed';
import { today } from './dates';

const KEY = 'elevate-board:v2';

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d && d.v === 2) return d;
    }
  } catch {
    /* fall through to seed */
  }
  return seedData();
}

let data: Data = load();
const subs = new Set<() => void>();
let saveTimer: number | undefined;

function emit() {
  subs.forEach((f) => f());
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => localStorage.setItem(KEY, JSON.stringify(data)), 120);
}

function set(fn: (d: Data) => Data) {
  data = fn(data);
  emit();
}

export const useData = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => data,
  );

export const getData = () => data;

/* ------------------------------ toasts + undo ----------------------------- */

export interface Toast {
  id: number;
  text: string;
  undo?: () => void;
}
let toasts: Toast[] = [];
const toastSubs = new Set<() => void>();
let tid = 0;
export function toast(text: string, undo?: () => void) {
  const t = { id: ++tid, text, undo };
  toasts = [...toasts.slice(-2), t];
  toastSubs.forEach((f) => f());
  window.setTimeout(() => dismissToast(t.id), undo ? 6000 : 2800);
}
export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  toastSubs.forEach((f) => f());
}
export const useToasts = () =>
  useSyncExternalStore(
    (f) => {
      toastSubs.add(f);
      return () => toastSubs.delete(f);
    },
    () => toasts,
  );

/** Run a change and offer an Undo that restores the full previous state. */
function undoable(text: string, fn: (d: Data) => Data) {
  const before = data;
  set(fn);
  toast(text, () => {
    data = before;
    emit();
  });
}

/* --------------------------------- helpers -------------------------------- */

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const stamp = () => new Date().toISOString();

export const laneTasks = (d: Data, laneId: string) =>
  d.tasks.filter((t) => t.laneId === laneId && !t.archivedAt).sort((a, b) => a.order - b.order);

/* --------------------------------- actions -------------------------------- */

export const act = {
  addTask(laneId: string, title: string, extra: Partial<Task> = {}) {
    const t = title.trim();
    if (!t) return;
    set((d) => {
      const max = Math.max(-1, ...d.tasks.filter((x) => x.laneId === laneId).map((x) => x.order));
      const task: Task = {
        id: uid('t'),
        laneId,
        title: t,
        status: 'YTS',
        order: max + 1,
        createdAt: stamp(),
        updatedAt: stamp(),
        ...extra,
      };
      return { ...d, tasks: [...d.tasks, task] };
    });
  },

  updateTask(id: string, patch: Partial<Task>) {
    set((d) => ({
      ...d,
      tasks: d.tasks.map((t) => {
        if (t.id !== id) return t;
        const next = { ...t, ...patch, updatedAt: stamp() };
        if (patch.status) next.doneAt = patch.status === 'Completed' ? t.doneAt ?? stamp() : undefined;
        return next;
      }),
    }));
  },

  setStatus(id: string, status: Status) {
    act.updateTask(id, { status });
  },

  toggleDone(id: string) {
    const t = data.tasks.find((x) => x.id === id);
    if (!t) return;
    act.updateTask(id, { status: t.status === 'Completed' ? 'YTS' : 'Completed' });
  },

  /** Move a task into a lane, placed before `beforeId` (or at the end). */
  moveTask(id: string, laneId: string, beforeId: string | null) {
    if (id === beforeId) return;
    set((d) => {
      const moving = d.tasks.find((t) => t.id === id);
      if (!moving) return d;
      const list = laneTasks(d, laneId).filter((t) => t.id !== id);
      const idx = beforeId ? list.findIndex((t) => t.id === beforeId) : -1;
      list.splice(idx < 0 ? list.length : idx, 0, { ...moving, laneId });
      const order = new Map(list.map((t, i) => [t.id, i]));
      return {
        ...d,
        tasks: d.tasks.map((t) =>
          order.has(t.id)
            ? { ...t, laneId, order: order.get(t.id)!, updatedAt: t.id === id ? stamp() : t.updatedAt }
            : t,
        ),
      };
    });
  },

  deleteTask(id: string) {
    const t = data.tasks.find((x) => x.id === id);
    undoable(`Deleted “${t?.title ?? 'task'}”`, (d) => ({ ...d, tasks: d.tasks.filter((x) => x.id !== id) }));
  },

  archiveDone(laneId?: string) {
    const n = data.tasks.filter((t) => !t.archivedAt && t.status === 'Completed' && (!laneId || t.laneId === laneId)).length;
    if (!n) return;
    undoable(`Moved ${n} completed ${n === 1 ? 'task' : 'tasks'} to Completed`, (d) => ({
      ...d,
      tasks: d.tasks.map((t) =>
        !t.archivedAt && t.status === 'Completed' && (!laneId || t.laneId === laneId) ? { ...t, archivedAt: stamp() } : t,
      ),
    }));
  },

  restoreTask(id: string) {
    set((d) => {
      const t = d.tasks.find((x) => x.id === id);
      if (!t) return d;
      const max = Math.max(-1, ...laneTasks(d, t.laneId).map((x) => x.order));
      return {
        ...d,
        tasks: d.tasks.map((x) =>
          x.id === id ? { ...x, archivedAt: undefined, status: 'YTS', doneAt: undefined, order: max + 1, updatedAt: stamp() } : x,
        ),
      };
    });
    toast('Back on the board');
  },

  /* lanes */
  addLane(code: string) {
    const c = code.trim();
    if (!c) return;
    const colors: Lane['color'][] = ['blue', 'teal', 'purple', 'orange', 'green', 'amber', 'red', 'slate'];
    set((d) => ({
      ...d,
      lanes: [...d.lanes, { id: uid('l'), code: c, name: '', color: colors[d.lanes.length % colors.length] }],
    }));
  },
  updateLane(id: string, patch: Partial<Lane>) {
    set((d) => ({ ...d, lanes: d.lanes.map((l) => (l.id === id ? { ...l, ...patch } : l)) }));
  },
  moveLane(id: string, dir: -1 | 1) {
    set((d) => {
      const i = d.lanes.findIndex((l) => l.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= d.lanes.length) return d;
      const lanes = [...d.lanes];
      [lanes[i], lanes[j]] = [lanes[j], lanes[i]];
      return { ...d, lanes };
    });
  },
  deleteLane(id: string) {
    const l = data.lanes.find((x) => x.id === id);
    undoable(`Removed lane ${l?.code ?? ''}`, (d) => ({
      ...d,
      lanes: d.lanes.filter((x) => x.id !== id),
      tasks: d.tasks.filter((t) => t.laneId !== id),
    }));
  },

  /* better me */
  addHabit(title: string) {
    const t = title.trim();
    if (!t) return;
    set((d) => ({ ...d, habits: [...d.habits, { id: uid('h'), title: t, days: [], createdAt: stamp() }] }));
  },
  toggleHabit(id: string, day = today()) {
    set((d) => ({
      ...d,
      habits: d.habits.map((h) =>
        h.id === id ? { ...h, days: h.days.includes(day) ? h.days.filter((x) => x !== day) : [...h.days, day] } : h,
      ),
    }));
  },
  updateHabit(id: string, patch: Partial<Habit>) {
    set((d) => ({ ...d, habits: d.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)) }));
  },
  deleteHabit(id: string) {
    undoable('Removed habit', (d) => ({ ...d, habits: d.habits.filter((h) => h.id !== id) }));
  },

  /* learnings */
  addNote(book: Book, title = 'Untitled'): string {
    const n: Note = {
      id: uid('n'),
      book,
      topic: '',
      title,
      body: '',
      status: 'YTS',
      createdAt: stamp(),
      updatedAt: stamp(),
    };
    set((d) => ({ ...d, notes: [n, ...d.notes] }));
    return n.id;
  },
  updateNote(id: string, patch: Partial<Note>) {
    set((d) => ({ ...d, notes: d.notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: stamp() } : n)) }));
  },
  deleteNote(id: string) {
    undoable('Deleted note', (d) => ({ ...d, notes: d.notes.filter((n) => n.id !== id) }));
  },

  /* whole workspace */
  replaceAll(next: Data, label: string) {
    undoable(label, () => next);
  },
  reset() {
    undoable('Reset to Kiran’s original sheet', () => seedData());
  },
};

export function habitStreak(h: Habit): number {
  const set = new Set(h.days);
  let s = 0;
  const d = new Date();
  if (!set.has(today())) d.setDate(d.getDate() - 1); // today not ticked yet keeps yesterday's streak alive
  for (;;) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (!set.has(k)) return s;
    s++;
    d.setDate(d.getDate() - 1);
  }
}
