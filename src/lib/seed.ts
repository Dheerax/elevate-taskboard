import type { Data, Status } from '../types';

// Seeded from Kiran's own "Task Board_KK" sheet (Dec 2026). Nothing invented.
const now = new Date().toISOString();
let n = 0;
const id = (p: string) => `${p}-${++n}`;

const lanes = [
  { id: 'ops', code: 'Ops', name: 'Operations', color: 'blue' as const },
  { id: 'kk', code: 'KK', name: '', color: 'teal' as const },
  { id: 'mg', code: 'MG', name: '', color: 'purple' as const },
  { id: 'ec', code: 'EC', name: 'Elevate Careers', color: 'orange' as const },
  { id: 'be', code: 'BE', name: 'Biz Elevate', color: 'green' as const },
];

const board: Record<string, [string, Status][]> = {
  ops: [
    ['Waqas', 'YTS'],
    ['US State Taxes', 'Completed'],
    ['ITR Filings Sai, Ajit, Suman', 'YTS'],
  ],
  kk: [
    ['ACE Filing', 'Completed'],
    ['Tester', 'Completed'],
  ],
  mg: [
    ['PPT II', 'YTS'],
    ['GST ENSA', 'YTS'],
    ['ANURAG', 'YTS'],
  ],
  ec: [],
  be: [
    ['Visiting Card', 'YTS'],
    ['Digitrix Quote', 'YTS'],
    ['Digitrix Video', 'YTS'],
    ['SKE stands', 'YTS'],
    ['Karan-ITOC', 'YTS'],
    ['KARNATAKA + RAJASTHAN + TAMILNADU', 'YTS'],
    ['Look for MBA students for survey', 'YTS'],
    ['Customer Acq Cost', 'YTS'],
  ],
};

export function seedData(): Data {
  const tasks: Data['tasks'] = [];
  for (const [laneId, rows] of Object.entries(board)) {
    rows.forEach(([title, status], i) =>
      tasks.push({
        id: id('t'),
        laneId,
        title,
        status,
        order: i,
        createdAt: now,
        updatedAt: now,
        doneAt: status === 'Completed' ? now : undefined,
      }),
    );
  }
  tasks.push({
    id: id('t'),
    laneId: 'kk',
    title: 'Vc',
    status: 'Completed',
    order: 99,
    createdAt: now,
    updatedAt: now,
    doneAt: now,
    archivedAt: now,
  });

  return {
    v: 2,
    lanes,
    tasks,
    habits: [{ id: id('h'), title: 'Check & revert on emails', days: [], createdAt: now }],
    notes: [
      { id: id('n'), book: 'Learnings_BE', topic: 'I TO C', title: 'Collaborate', body: '', status: 'YTS', createdAt: now, updatedAt: now },
      { id: id('n'), book: 'Learnings_BE', topic: 'BizElevate', title: 'Free area', body: '', status: 'YTS', createdAt: now, updatedAt: now },
      { id: id('n'), book: 'Learnings_BE', topic: 'BizElevate', title: 'Implementation plan', body: '', status: 'YTS', createdAt: now, updatedAt: now },
    ],
  };
}
