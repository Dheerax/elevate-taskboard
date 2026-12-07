import { RotateCcw, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { act, useData } from '../lib/store';
import { daysBetween, longDate, shortDate, today } from '../lib/dates';
import { LANE_COLORS } from '../types';
import { cx, IconButton } from './ui';

function bucket(dateIso: string) {
  const diff = daysBetween(dateIso.slice(0, 10), today());
  if (diff <= 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return 'This week';
  if (diff < 30) return 'This month';
  return 'Older';
}

export function CompletedView({ onOpen }: { onOpen: (id: string) => void }) {
  const d = useData();
  const [q, setQ] = useState('');
  const [lane, setLane] = useState<string | null>(null);

  const all = useMemo(
    () =>
      d.tasks
        .filter((t) => t.archivedAt)
        .sort((a, b) => (b.doneAt ?? b.archivedAt!).localeCompare(a.doneAt ?? a.archivedAt!)),
    [d.tasks],
  );
  const list = all.filter((t) => (!lane || t.laneId === lane) && (!q || t.title.toLowerCase().includes(q.toLowerCase())));

  const groups = useMemo(() => {
    const g: [string, typeof list][] = [];
    for (const t of list) {
      const b = bucket(t.doneAt ?? t.archivedAt!);
      const last = g[g.length - 1];
      if (last && last[0] === b) last[1].push(t);
      else g.push([b, [t]]);
    }
    return g;
  }, [list]);

  const perLane = d.lanes.map((l) => ({ l, n: all.filter((t) => t.laneId === l.id).length }));
  const weekCount = all.filter((t) => daysBetween((t.doneAt ?? t.archivedAt!).slice(0, 10), today()) < 7).length;

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[1100px] px-6 py-5 max-md:px-4 max-md:pb-24">
        <div className="text-[12.5px] text-fg-subtle">Archive</div>
        <h1 className="mt-0.5 text-[22px] font-semibold tracking-[-0.025em]">Completed tasks</h1>
        <p className="mt-1 text-[14px] text-fg-muted">
          {all.length} done in total, {weekCount} in the last 7 days. Restore anything that needs to go back on the board.
        </p>

        <div className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-2">
          {perLane.map(({ l, n }) => (
            <button
              key={l.id}
              onClick={() => setLane(lane === l.id ? null : l.id)}
              className={cx(
                'rounded-lg border px-3.5 py-3 text-left transition-colors',
                lane === l.id ? 'border-line-strong bg-surface-2' : 'border-line bg-surface hover:bg-surface-hover',
              )}
            >
              <div className="flex items-center gap-1.5 text-[13px] font-medium">
                <span className="size-2 rounded-[2px]" style={{ background: LANE_COLORS[l.color] }} />
                {l.code}
              </div>
              <div className="tnum mt-1 text-[22px] font-semibold tracking-[-0.02em]">{n}</div>
            </button>
          ))}
        </div>

        <label className="mt-5 flex h-9 items-center gap-2 rounded-md border border-line bg-surface px-3">
          <Search size={14} className="text-fg-subtle" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search completed tasks"
            className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-fg-subtle"
          />
        </label>

        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
          <div className="grid grid-cols-[1fr_90px_150px_72px] gap-3 border-b border-line px-4 py-2 text-[12px] font-medium text-fg-subtle max-sm:grid-cols-[1fr_72px]">
            <span>Task</span>
            <span className="max-sm:hidden">Lane</span>
            <span className="max-sm:hidden">Completed</span>
            <span />
          </div>
          {groups.length === 0 && (
            <div className="px-4 py-12 text-center text-[14px] text-fg-subtle">
              {all.length ? 'Nothing matches.' : 'Nothing here yet. Use “Clear completed” on the board to file finished tasks here.'}
            </div>
          )}
          {groups.map(([label, rows]) => (
            <div key={label}>
              <div className="bg-bg-subtle px-4 py-1.5 text-[12px] font-medium text-fg-muted">
                {label} <span className="tnum text-fg-subtle">· {rows.length}</span>
              </div>
              {rows.map((t) => {
                const l = d.lanes.find((x) => x.id === t.laneId);
                const when = t.doneAt ?? t.archivedAt!;
                return (
                  <div
                    key={t.id}
                    onClick={() => onOpen(t.id)}
                    className="group grid cursor-default grid-cols-[1fr_90px_150px_72px] items-center gap-3 border-t border-line px-4 py-2.5 hover:bg-surface-hover max-sm:grid-cols-[1fr_72px]"
                  >
                    <span className="min-w-0 truncate text-[14px]">{t.title}</span>
                    <span className="flex items-center gap-1.5 text-[13px] text-fg-muted max-sm:hidden">
                      {l && <span className="size-2 rounded-[2px]" style={{ background: LANE_COLORS[l.color] }} />}
                      {l?.code ?? '—'}
                    </span>
                    <span className="tnum text-[13px] text-fg-muted max-sm:hidden" title={longDate(when)}>
                      {shortDate(when)}
                    </span>
                    <span className="flex justify-end gap-0.5 opacity-0 group-hover:opacity-100 max-md:opacity-100">
                      <IconButton title="Restore to board" onClick={(e) => { e.stopPropagation(); act.restoreTask(t.id); }}>
                        <RotateCcw size={14} />
                      </IconButton>
                      <IconButton title="Delete" onClick={(e) => { e.stopPropagation(); act.deleteTask(t.id); }} className="hover:text-danger">
                        <Trash2 size={14} />
                      </IconButton>
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
