export type TaskStatus =
  | 'YTS'
  | 'In Progress'
  | 'To Delegate'
  | 'On Hold'
  | 'Blocked'
  | 'Completed';

export type Priority = 'High' | 'Medium' | 'Low';

export type NavView =
  | 'overview'
  | 'board'
  | 'completed'
  | 'better-me'
  | 'learnings';

export type BoardMode = 'lanes' | 'kanban' | 'table';

export type LearningBucket = 'AI_Fin' | 'AI_EC' | 'Learnings_BE';

export type TeamColorKey = 'blue' | 'teal' | 'purple' | 'orange' | 'green' | 'rose' | 'amber' | 'slate';

export interface TeamLane {
  id: string;
  code: string;
  name: string;
  description: string;
  color: TeamColorKey;
}

export interface SubtaskItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  teamId: string;
  status: TaskStatus;
  priority: Priority;
  owner?: string;
  dueDate?: string; // YYYY-MM-DD
  notes?: string;
  subtasks?: SubtaskItem[];
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

export interface HabitItem {
  id: string;
  title: string;
  category: 'Focus' | 'Communication' | 'Leadership' | 'Health';
  doneToday: boolean;
  streak: number;
  notes?: string;
}

export interface LearningItem {
  id: string;
  bucket: LearningBucket;
  title: string;
  tag: string;
  status: TaskStatus;
  notes: string;
  updatedAt: string;
}

export interface WorkspaceState {
  teams: TeamLane[];
  tasks: TaskItem[];
  habits: HabitItem[];
  learnings: LearningItem[];
  sourceLabel: string;
  lastSyncedAt: string;
}

export const ALL_STATUSES: TaskStatus[] = [
  'YTS',
  'In Progress',
  'To Delegate',
  'On Hold',
  'Blocked',
  'Completed',
];

export const ACTIVE_STATUSES: TaskStatus[] = [
  'YTS',
  'In Progress',
  'To Delegate',
  'On Hold',
  'Blocked',
];

export const STATUS_META: Record<
  TaskStatus,
  {
    label: string;
    short: string;
    dot: string;
    pillLight: string;
    pillDark: string;
    barColor: string;
  }
> = {
  YTS: {
    label: 'Yet to Start',
    short: 'YTS',
    dot: '#64748b',
    pillLight: 'bg-slate-100 text-slate-700 border-slate-200/80',
    pillDark: 'bg-slate-800/80 text-slate-200 border-slate-700/80',
    barColor: '#94a3b8',
  },
  'In Progress': {
    label: 'In Progress',
    short: 'In Progress',
    dot: '#2563eb',
    pillLight: 'bg-blue-50 text-blue-700 border-blue-200/80',
    pillDark: 'bg-blue-950/70 text-blue-300 border-blue-800/70',
    barColor: '#3b82f6',
  },
  'To Delegate': {
    label: 'To Delegate',
    short: 'To Delegate',
    dot: '#7c3aed',
    pillLight: 'bg-violet-50 text-violet-700 border-violet-200/80',
    pillDark: 'bg-violet-950/70 text-violet-300 border-violet-800/70',
    barColor: '#8b5cf6',
  },
  'On Hold': {
    label: 'On Hold',
    short: 'On Hold',
    dot: '#d97706',
    pillLight: 'bg-amber-50 text-amber-800 border-amber-200/80',
    pillDark: 'bg-amber-950/70 text-amber-300 border-amber-800/70',
    barColor: '#f59e0b',
  },
  Blocked: {
    label: 'Blocked',
    short: 'Blocked',
    dot: '#dc2626',
    pillLight: 'bg-red-50 text-red-700 border-red-200/80',
    pillDark: 'bg-red-950/70 text-red-300 border-red-800/70',
    barColor: '#ef4444',
  },
  Completed: {
    label: 'Completed',
    short: 'Completed',
    dot: '#059669',
    pillLight: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
    pillDark: 'bg-emerald-950/70 text-emerald-300 border-emerald-800/70',
    barColor: '#10b981',
  },
};

export const TEAM_COLOR_PALETTE: Record<
  TeamColorKey,
  {
    accent: string;
    softLight: string;
    softDark: string;
    badgeLight: string;
    badgeDark: string;
  }
> = {
  blue: {
    accent: '#1D4ED8',
    softLight: 'bg-blue-50/70',
    softDark: 'bg-blue-950/25',
    badgeLight: 'bg-blue-600 text-white',
    badgeDark: 'bg-blue-500/20 text-blue-300 border border-blue-500/30',
  },
  teal: {
    accent: '#0F766E',
    softLight: 'bg-teal-50/70',
    softDark: 'bg-teal-950/25',
    badgeLight: 'bg-teal-700 text-white',
    badgeDark: 'bg-teal-500/20 text-teal-300 border border-teal-500/30',
  },
  purple: {
    accent: '#7C3AED',
    softLight: 'bg-violet-50/70',
    softDark: 'bg-violet-950/25',
    badgeLight: 'bg-violet-600 text-white',
    badgeDark: 'bg-violet-500/20 text-violet-300 border border-violet-500/30',
  },
  orange: {
    accent: '#EA580C',
    softLight: 'bg-orange-50/70',
    softDark: 'bg-orange-950/25',
    badgeLight: 'bg-orange-600 text-white',
    badgeDark: 'bg-orange-500/20 text-orange-300 border border-orange-500/30',
  },
  green: {
    accent: '#15803D',
    softLight: 'bg-emerald-50/70',
    softDark: 'bg-emerald-950/25',
    badgeLight: 'bg-emerald-700 text-white',
    badgeDark: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30',
  },
  rose: {
    accent: '#BE123C',
    softLight: 'bg-rose-50/70',
    softDark: 'bg-rose-950/25',
    badgeLight: 'bg-rose-600 text-white',
    badgeDark: 'bg-rose-500/20 text-rose-300 border border-rose-500/30',
  },
  amber: {
    accent: '#B45309',
    softLight: 'bg-amber-50/70',
    softDark: 'bg-amber-950/25',
    badgeLight: 'bg-amber-600 text-white',
    badgeDark: 'bg-amber-500/20 text-amber-300 border border-amber-500/30',
  },
  slate: {
    accent: '#334155',
    softLight: 'bg-slate-100/70',
    softDark: 'bg-slate-900/40',
    badgeLight: 'bg-slate-700 text-white',
    badgeDark: 'bg-slate-500/20 text-slate-300 border border-slate-500/30',
  },
};
