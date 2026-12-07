export type Status = 'YTS' | 'In Progress' | 'On Hold' | 'Blocked' | 'To Delegate' | 'Completed';

/** Same order as the dropdown in Kiran's sheet. */
export const STATUSES: Status[] = ['YTS', 'In Progress', 'On Hold', 'Blocked', 'To Delegate', 'Completed'];

export const STATUS_META: Record<Status, { label: string; key: string; tone: string }> = {
  YTS: { label: 'Yet to start', key: '1', tone: 'neutral' },
  'In Progress': { label: 'In progress', key: '2', tone: 'info' },
  'On Hold': { label: 'On hold', key: '3', tone: 'warn' },
  Blocked: { label: 'Blocked', key: '4', tone: 'danger' },
  'To Delegate': { label: 'To delegate', key: '5', tone: 'violet' },
  Completed: { label: 'Completed', key: '6', tone: 'success' },
};

export type LaneColor = 'blue' | 'teal' | 'purple' | 'orange' | 'green' | 'amber' | 'red' | 'slate';
export const LANE_COLORS: Record<LaneColor, string> = {
  blue: '#3b82f6',
  teal: '#14b8a6',
  purple: '#8b5cf6',
  orange: '#f97316',
  green: '#22c55e',
  amber: '#eab308',
  red: '#ef4444',
  slate: '#94a3b8',
};

export interface Lane {
  id: string;
  code: string; // short label shown on the board, e.g. "Ops"
  name: string; // optional longer name
  color: LaneColor;
}

export interface Task {
  id: string;
  laneId: string;
  title: string;
  status: Status;
  order: number;
  due?: string; // YYYY-MM-DD
  flagged?: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  doneAt?: string;
  archivedAt?: string; // set = lives in "Completed tasks"
}

export interface Habit {
  id: string;
  title: string;
  days: string[]; // YYYY-MM-DD dates it was done
  createdAt: string;
}

export type Book = 'AI_Fin' | 'AI_EC' | 'Learnings_BE';
export const BOOKS: { id: Book; label: string; hint: string }[] = [
  { id: 'AI_Fin', label: 'AI · Finance', hint: 'AI_Fin' },
  { id: 'AI_EC', label: 'AI · Elevate Careers', hint: 'AI_EC' },
  { id: 'Learnings_BE', label: 'Learnings · Biz Elevate', hint: 'Learnings_BE' },
];

export interface Note {
  id: string;
  book: Book;
  topic: string; // the column header it sat under in the sheet, e.g. "Marketing with AI"
  title: string;
  body: string;
  status: Status;
  link?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Data {
  v: 2;
  lanes: Lane[];
  tasks: Task[];
  habits: Habit[];
  notes: Note[];
}
