import type {
  HabitItem,
  LearningBucket,
  LearningItem,
  TaskItem,
  TaskStatus,
  TeamColorKey,
  TeamLane,
  WorkspaceState,
} from '../types';
import { ALL_STATUSES } from '../types';

const DEFAULT_COLORS: TeamColorKey[] = [
  'blue',
  'teal',
  'purple',
  'orange',
  'green',
  'rose',
  'amber',
  'slate',
];

const TEAM_DESC_MAP: Record<string, { name: string; description: string }> = {
  ops: {
    name: 'Operations & Compliance',
    description: 'Filings, taxes & day-to-day operations',
  },
  kk: {
    name: 'Kiran (KK)',
    description: 'Executive decisions & founder action items',
  },
  mg: {
    name: 'Management (MG)',
    description: 'Presentations, coordination & compliance',
  },
  ec: {
    name: 'Elevate Careers',
    description: 'Hiring ops, candidate alerts & content',
  },
  be: {
    name: 'Biz Elevate',
    description: 'Growth, marketing, regional outreach & CAC',
  },
};

function normalizeStatus(raw: unknown): TaskStatus {
  const s = String(raw ?? '').trim().toLowerCase();
  if (!s) return 'YTS';
  if (s === 'completed' || s === 'done' || s === 'closed') return 'Completed';
  if (s === 'in progress' || s === 'wip' || s === 'active') return 'In Progress';
  if (s === 'on hold' || s === 'hold' || s === 'paused') return 'On Hold';
  if (s === 'blocked' || s === 'stuck') return 'Blocked';
  if (s === 'to delegate' || s === 'delegate') return 'To Delegate';
  return 'YTS';
}

function slugId(code: string, fallbackIndex: number): string {
  const clean = code
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  return clean || `team-${fallbackIndex + 1}`;
}

function makeUid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Parses Kiran's Task Board_KK.xlsx (or any exported workbook from Elevate Board).
 * Handles paired (Task, Status) columns on "Task Board" & "Completed Tasks",
 * plus "Better Me", "AI_Fin", "AI_EC", and "Learnings_BE".
 */
export async function parseTaskBoardExcel(
  buffer: ArrayBuffer,
  fileName: string
): Promise<{ state: WorkspaceState; summary: string }> {
  const XLSX = await import('xlsx');
  const wb = XLSX.read(buffer, { type: 'array' });
  const now = new Date().toISOString();

  const teams: TeamLane[] = [];
  const teamByCol = new Map<number, TeamLane>();
  const tasks: TaskItem[] = [];
  const habits: HabitItem[] = [];
  const learnings: LearningItem[] = [];

  const getRows = (sheetName: string): string[][] => {
    const exact = wb.SheetNames.find(
      (n) => n.trim().toLowerCase() === sheetName.trim().toLowerCase()
    );
    if (!exact) return [];
    const ws = wb.Sheets[exact];
    return XLSX.utils.sheet_to_json<string[]>(ws, {
      header: 1,
      defval: '',
      blankrows: true,
    });
  };

  // 1. Parse "Task Board"
  const tbRows = getRows('Task Board');
  if (tbRows.length >= 3) {
    // Find header row (usually row index 2 -> Excel Row 3, where every odd col is "Status")
    let headerIdx = 2;
    for (let i = 0; i < Math.min(tbRows.length, 6); i++) {
      const row = tbRows[i] || [];
      const hasStatus = row.some((c) => String(c).trim().toLowerCase() === 'status');
      if (hasStatus) {
        headerIdx = i;
        break;
      }
    }

    const headerRow = tbRows[headerIdx] || [];
    for (let col = 0; col < headerRow.length; col += 2) {
      const rawTeam = String(headerRow[col] ?? '').trim();
      const nextHeader = String(headerRow[col + 1] ?? '').trim().toLowerCase();
      if (!rawTeam) continue;
      if (nextHeader && nextHeader !== 'status') continue;

      const id = slugId(rawTeam, teams.length);
      const known = TEAM_DESC_MAP[id];
      const lane: TeamLane = {
        id,
        code: rawTeam,
        name: known ? known.name : rawTeam,
        description: known ? known.description : `${rawTeam} workstream`,
        color: DEFAULT_COLORS[teams.length % DEFAULT_COLORS.length],
      };
      teams.push(lane);
      teamByCol.set(col, lane);
    }

    // Parse task rows after header until summary row ("X of Y completed")
    for (let r = headerIdx + 1; r < tbRows.length; r++) {
      const row = tbRows[r] || [];
      const rowText = row.map((v) => String(v ?? '')).join(' ');
      if (/\d+\s+of\s+\d+\s+completed/i.test(rowText)) break;

      for (const [col, lane] of teamByCol.entries()) {
        const title = String(row[col] ?? '').trim();
        if (!title) continue;
        const status = normalizeStatus(row[col + 1]);
        tasks.push({
          id: makeUid('t'),
          title,
          teamId: lane.id,
          status,
          priority: status === 'Blocked' ? 'High' : 'Medium',
          createdAt: now,
          updatedAt: now,
          ...(status === 'Completed' ? { completedAt: now } : {}),
        });
      }
    }
  }

  // Fallback teams if sheet was empty or differently structured
  if (teams.length === 0) {
    (['Ops', 'KK', 'MG', 'EC', 'BE'] as const).forEach((code, idx) => {
      const id = code.toLowerCase();
      teams.push({
        id,
        code,
        name: TEAM_DESC_MAP[id]?.name ?? code,
        description: TEAM_DESC_MAP[id]?.description ?? '',
        color: DEFAULT_COLORS[idx],
      });
    });
  }

  // 2. Parse "Completed Tasks"
  const compRows = getRows('Completed Tasks');
  if (compRows.length >= 4) {
    let headerIdx = 2;
    for (let i = 0; i < Math.min(compRows.length, 6); i++) {
      if ((compRows[i] || []).some((c) => String(c).trim().toLowerCase() === 'status')) {
        headerIdx = i;
        break;
      }
    }
    const headerRow = compRows[headerIdx] || [];
    for (let r = headerIdx + 1; r < compRows.length; r++) {
      const row = compRows[r] || [];
      for (let col = 0; col < headerRow.length; col += 2) {
        const title = String(row[col] ?? '').trim();
        if (!title) continue;
        const code = String(headerRow[col] ?? '').trim();
        const team =
          teams.find((t) => t.code.toLowerCase() === code.toLowerCase()) ||
          teams[Math.floor(col / 2)] ||
          teams[0];
        // Avoid duplicates
        const exists = tasks.some(
          (t) =>
            t.teamId === team.id &&
            t.title.toLowerCase() === title.toLowerCase() &&
            t.status === 'Completed'
        );
        if (!exists) {
          tasks.push({
            id: makeUid('tc'),
            title,
            teamId: team.id,
            status: 'Completed',
            priority: 'Medium',
            createdAt: now,
            updatedAt: now,
            completedAt: now,
          });
        }
      }
    }
  }

  // 3. Parse "Better Me"
  const bmRows = getRows('Better Me');
  const seenHabits = new Set<string>();
  for (let r = 3; r < bmRows.length; r++) {
    const row = bmRows[r] || [];
    for (let col = 0; col < row.length; col++) {
      const cell = String(row[col] ?? '').trim();
      if (!cell) continue;
      if (ALL_STATUSES.map((s) => s.toLowerCase()).includes(cell.toLowerCase())) continue;
      if (cell.toLowerCase() === 'vc') continue; // placeholder row from template clone
      if (seenHabits.has(cell.toLowerCase())) continue;
      seenHabits.add(cell.toLowerCase());
      habits.push({
        id: makeUid('h'),
        title: cell,
        category: /email|call|revert|follow/i.test(cell) ? 'Communication' : 'Focus',
        doneToday: false,
        streak: 1,
      });
    }
  }
  if (habits.length === 0) {
    habits.push({
      id: makeUid('h'),
      title: 'Check & Revert on Emails',
      category: 'Communication',
      doneToday: false,
      streak: 1,
    });
  }

  // 4. Parse Learning tabs: AI_Fin, AI_EC, Learnings_BE
  const learningTabs: LearningBucket[] = ['AI_Fin', 'AI_EC', 'Learnings_BE'];
  for (const bucket of learningTabs) {
    const rows = getRows(bucket);
    if (rows.length === 0) continue;
    const topicHeader = String(rows[2]?.[0] ?? '').trim() || bucket;
    const seen = new Set<string>();

    // Collect meaningful items in columns A & B (skipping template clones like "Vc")
    for (let r = 3; r < rows.length; r++) {
      const row = rows[r] || [];
      const colA = String(row[0] ?? '').trim();
      const colB = String(row[1] ?? '').trim();
      const title = colA || colB;
      if (!title || title.toLowerCase() === 'vc') continue;
      if (seen.has(title.toLowerCase())) continue;
      seen.add(title.toLowerCase());
      learnings.push({
        id: makeUid('l'),
        bucket,
        title,
        tag: colA && colB ? colB : topicHeader,
        status: 'YTS',
        notes: `Imported from ${bucket} (${topicHeader}).`,
        updatedAt: now,
      });
    }

    // If the tab only had a header topic like "Marketing with AI", capture it as a starter card
    if (seen.size === 0 && topicHeader && topicHeader !== 'Ops') {
      learnings.push({
        id: makeUid('l'),
        bucket,
        title: topicHeader,
        tag: bucket.replace('_', ' · '),
        status: 'In Progress',
        notes: `Starter topic imported from ${bucket} sheet.`,
        updatedAt: now,
      });
    }
  }

  const activeCount = tasks.filter((t) => t.status !== 'Completed').length;
  const completedCount = tasks.filter((t) => t.status === 'Completed').length;

  return {
    state: {
      teams,
      tasks,
      habits,
      learnings,
      sourceLabel: `Imported: ${fileName}`,
      lastSyncedAt: now,
    },
    summary: `Imported ${activeCount} active tasks, ${completedCount} completed, ${habits.length} habits & ${learnings.length} learnings across ${teams.length} teams.`,
  };
}

/**
 * Exports the entire workspace back to a clean multi-sheet Excel (.xlsx)
 * matching Kiran's exact tab layout ("Task Board", "Completed Tasks",
 * "Better Me", "AI_Fin", "AI_EC", "Learnings_BE").
 */
export async function exportWorkspaceToExcel(state: WorkspaceState): Promise<void> {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();

  // Helper to build paired (Team, Status) sheet
  const buildPairedSheet = (banner: string, includeCompletedOnly: boolean) => {
    const headerRow: string[] = [];
    state.teams.forEach((team) => {
      headerRow.push(team.code, 'Status');
    });

    const columns = state.teams.map((team) =>
      state.tasks.filter((t) =>
        includeCompletedOnly
          ? t.teamId === team.id && t.status === 'Completed'
          : t.teamId === team.id && t.status !== 'Completed'
      )
    );

    const maxRows = Math.max(15, ...columns.map((c) => c.length));
    const aoa: (string | number)[][] = [[banner], [], headerRow];

    for (let r = 0; r < maxRows; r++) {
      const row: string[] = [];
      columns.forEach((colTasks) => {
        const item = colTasks[r];
        row.push(item ? item.title : '', item ? item.status : '');
      });
      aoa.push(row);
    }

    if (!includeCompletedOnly) {
      aoa.push([]);
      const summaryRow: string[] = [];
      state.teams.forEach((team) => {
        const total = state.tasks.filter((t) => t.teamId === team.id).length;
        const done = state.tasks.filter(
          (t) => t.teamId === team.id && t.status === 'Completed'
        ).length;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        summaryRow.push(`${done} of ${total} completed`, `${pct}%`);
      });
      aoa.push(summaryRow);
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = state.teams.flatMap(() => [{ wch: 30 }, { wch: 15 }]);
    return ws;
  };

  XLSX.utils.book_append_sheet(wb, buildPairedSheet('TASK BOARD', false), 'Task Board');
  XLSX.utils.book_append_sheet(
    wb,
    buildPairedSheet('COMPLETED TASKS', true),
    'Completed Tasks'
  );

  // Better Me
  const bmAoa: (string | number)[][] = [
    ['BETTER ME — DAILY HABITS'],
    [],
    ['Habit / Focus Item', 'Category', 'Done Today', 'Streak (Days)', 'Notes'],
    ...state.habits.map((h) => [
      h.title,
      h.category,
      h.doneToday ? 'Yes' : 'No',
      h.streak,
      h.notes ?? '',
    ]),
  ];
  const bmWs = XLSX.utils.aoa_to_sheet(bmAoa);
  bmWs['!cols'] = [{ wch: 34 }, { wch: 16 }, { wch: 12 }, { wch: 14 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, bmWs, 'Better Me');

  // Learning sheets
  const buckets: LearningBucket[] = ['AI_Fin', 'AI_EC', 'Learnings_BE'];
  buckets.forEach((bucket) => {
    const items = state.learnings.filter((l) => l.bucket === bucket);
    const aoa: string[][] = [
      [`LEARNINGS — ${bucket}`],
      [],
      ['Topic', 'Category / Area', 'Status', 'Notes'],
      ...items.map((l) => [l.title, l.tag, l.status, l.notes]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [{ wch: 34 }, { wch: 22 }, { wch: 15 }, { wch: 52 }];
    XLSX.utils.book_append_sheet(wb, ws, bucket);
  });

  const dateStamp = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Elevate_TaskBoard_${dateStamp}.xlsx`);
}
