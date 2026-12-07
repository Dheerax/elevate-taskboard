import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, Search, Trash2 } from 'lucide-react';
import { TEAM_COLOR_PALETTE, type TaskItem, type TeamLane } from '../types';

interface CompletedViewProps {
  teams: TeamLane[];
  tasks: TaskItem[];
  isDark: boolean;
  onReopen: (taskId: string) => void;
  onDelete: (taskId: string) => void;
  onOpenTask: (task: TaskItem) => void;
}

export const CompletedView: React.FC<CompletedViewProps> = ({
  teams,
  tasks,
  isDark,
  onReopen,
  onDelete,
  onOpenTask,
}) => {
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState('ALL');

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const completed = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => t.status === 'Completed')
      .filter((t) => (teamFilter === 'ALL' ? true : t.teamId === teamFilter))
      .filter(
        (t) =>
          !q ||
          t.title.toLowerCase().includes(q) ||
          (t.owner ?? '').toLowerCase().includes(q)
      )
      .sort((a, b) =>
        (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt)
      );
  }, [tasks, search, teamFilter]);

  return (
    <div className="space-y-5 pb-8">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl surface-card p-3.5">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search completed tasks..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-emerald)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setTeamFilter('ALL')}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              teamFilter === 'ALL'
                ? 'bg-[var(--brand-forest)] text-white'
                : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]'
            }`}
          >
            All ({tasks.filter((t) => t.status === 'Completed').length})
          </button>
          {teams.map((tm) => {
            const count = tasks.filter(
              (t) => t.status === 'Completed' && t.teamId === tm.id
            ).length;
            const active = teamFilter === tm.id;
            return (
              <button
                key={tm.id}
                type="button"
                onClick={() => setTeamFilter(active ? 'ALL' : tm.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold tabular-nums cursor-pointer ${
                  active
                    ? 'bg-[var(--brand-forest)] text-white'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)]'
                }`}
              >
                {tm.code} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Archive List */}
      <div className="rounded-2xl surface-card overflow-hidden">
        {completed.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-[var(--brand-emerald)] opacity-60" />
            <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
              No completed tasks here yet
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Mark any task Completed on the Task Board and it automatically moves here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]">
            {completed.map((task) => {
              const team = teamMap.get(task.teamId);
              const doneDate = (task.completedAt ?? task.updatedAt).slice(0, 10);
              return (
                <div
                  key={task.id}
                  onClick={() => onOpenTask(task)}
                  className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-emerald)]" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {task.title}
                      </p>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-[var(--text-muted)]">
                        {team && (
                          <span
                            className={`inline-flex rounded px-1.5 py-0.2 text-[10px] font-bold ${
                              isDark
                                ? TEAM_COLOR_PALETTE[team.color].badgeDark
                                : TEAM_COLOR_PALETTE[team.color].badgeLight
                            }`}
                          >
                            {team.code}
                          </span>
                        )}
                        {task.owner && <span>{task.owner}</span>}
                        <span>·</span>
                        <span className="font-mono-data text-[11px]">
                          Archived {doneDate}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReopen(task.id);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reopen
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(task.id);
                      }}
                      className="rounded-lg p-1.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-500 transition-all cursor-pointer"
                      aria-label="Delete archived task"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
