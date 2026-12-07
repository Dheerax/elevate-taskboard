import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Clock,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  STATUS_META,
  TEAM_COLOR_PALETTE,
  type HabitItem,
  type NavView,
  type TaskItem,
  type TaskStatus,
  type TeamLane,
} from '../types';
import { StatusPill } from './StatusPill';

interface OverviewViewProps {
  teams: TeamLane[];
  tasks: TaskItem[];
  habits: HabitItem[];
  isDark: boolean;
  sourceLabel: string;
  onStatusChange: (taskId: string, next: TaskStatus) => void;
  onOpenTask: (task: TaskItem) => void;
  onJumpToTeam: (teamId: string) => void;
  onNavigate: (view: NavView) => void;
  onToggleHabit: (habitId: string) => void;
  onTriggerImport: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  teams,
  tasks,
  habits,
  isDark,
  sourceLabel,
  onStatusChange,
  onOpenTask,
  onJumpToTeam,
  onNavigate,
  onToggleHabit,
  onTriggerImport,
}) => {
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'Completed');
  const activeTasks = tasks.filter((t) => t.status !== 'Completed');
  const inProgressTasks = tasks.filter((t) => t.status === 'In Progress');
  const blockedTasks = tasks.filter((t) => t.status === 'Blocked');
  const delegateTasks = tasks.filter((t) => t.status === 'To Delegate');
  const onHoldTasks = tasks.filter((t) => t.status === 'On Hold');
  const completionPct =
    totalTasks > 0 ? Math.round((completedTasks.length / totalTasks) * 100) : 0;

  const attentionQueue = [...blockedTasks, ...delegateTasks, ...onHoldTasks];
  const recentCompleted = [...completedTasks]
    .sort((a, b) => (b.completedAt ?? b.updatedAt).localeCompare(a.completedAt ?? a.updatedAt))
    .slice(0, 5);

  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const isDemo = sourceLabel.toLowerCase().includes('demo');

  return (
    <div className="space-y-6 pb-8">
      {/* Subtle Excel import prompt when still on Demo data */}
      {isDemo && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 shadow-[var(--shadow-sm)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]">
              <Sparkles className="h-4 w-4" />
            </div>
            <p className="text-sm text-[var(--text-secondary)] truncate">
              Viewing clean sample data. Drop Kiran&apos;s{' '}
              <span className="font-semibold text-[var(--text-primary)]">
                Task Board_KK.xlsx
              </span>{' '}
              to load your live sheet privately in this browser.
            </p>
          </div>
          <button
            type="button"
            onClick={onTriggerImport}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-3.5 py-2 text-xs font-semibold text-white transition-all hover:opacity-92 active:scale-[0.98] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            Import .xlsx
          </button>
        </div>
      )}

      {/* Executive Hairline Metrics Strip */}
      <section
        aria-label="Workspace metrics"
        className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)] rounded-2xl surface-card overflow-hidden"
      >
        <div className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Active Tasks</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
              {activeTasks.length}
            </span>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              of {totalTasks} total
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            Across {teams.length} team lanes
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">In Progress</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight tabular-nums text-blue-600 dark:text-blue-400">
              {inProgressTasks.length}
            </span>
            <span className="text-xs text-[var(--text-muted)]">moving now</span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            {tasks.filter((t) => t.status === 'YTS').length} queued (YTS)
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Needs Attention</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight tabular-nums text-amber-600 dark:text-amber-400">
              {blockedTasks.length + delegateTasks.length}
            </span>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {blockedTasks.length} blocked · {delegateTasks.length} delegate
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            {onHoldTasks.length} on hold
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-[var(--text-muted)]">Completion Rate</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight tabular-nums text-[var(--brand-emerald)]">
              {completionPct}%
            </span>
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {completedTasks.length} done
            </span>
          </div>
          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
            <div
              className="h-full rounded-full bg-[var(--brand-emerald)] transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Team Progress Matrix */}
      <section className="rounded-2xl surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
              Team Velocity &amp; Distribution
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Live progress across every lane — click any team to open its board
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('board')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-emerald)] hover:underline cursor-pointer"
          >
            Open Task Board
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {teams.map((team) => {
            const teamTasks = tasks.filter((t) => t.teamId === team.id);
            const total = teamTasks.length;
            const done = teamTasks.filter((t) => t.status === 'Completed').length;
            const inProg = teamTasks.filter((t) => t.status === 'In Progress').length;
            const del = teamTasks.filter((t) => t.status === 'To Delegate').length;
            const blk = teamTasks.filter((t) => t.status === 'Blocked').length;
            const hold = teamTasks.filter((t) => t.status === 'On Hold').length;
            const yts = teamTasks.filter((t) => t.status === 'YTS').length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            const palette = TEAM_COLOR_PALETTE[team.color];

            const segments: { count: number; color: string; label: string }[] = [
              { count: done, color: STATUS_META.Completed.barColor, label: 'Completed' },
              { count: inProg, color: STATUS_META['In Progress'].barColor, label: 'In Progress' },
              { count: del, color: STATUS_META['To Delegate'].barColor, label: 'To Delegate' },
              { count: hold, color: STATUS_META['On Hold'].barColor, label: 'On Hold' },
              { count: blk, color: STATUS_META.Blocked.barColor, label: 'Blocked' },
              { count: yts, color: STATUS_META.YTS.barColor, label: 'YTS' },
            ];

            return (
              <button
                key={team.id}
                type="button"
                onClick={() => onJumpToTeam(team.id)}
                className="group flex w-full flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 px-5 py-3.5 text-left transition-colors hover:bg-[var(--bg-surface-hover)] cursor-pointer"
              >
                <div className="flex items-center gap-3 sm:w-64 shrink-0">
                  <span
                    className={`inline-flex h-7 min-w-[2.75rem] items-center justify-center rounded-lg px-2 text-xs font-bold tracking-tight ${
                      isDark ? palette.badgeDark : palette.badgeLight
                    }`}
                  >
                    {team.code}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--brand-emerald)] transition-colors">
                      {team.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {total - done} open · {done} completed
                    </p>
                  </div>
                </div>

                {/* Segmented distribution bar */}
                <div className="flex-1">
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
                    {total === 0 ? (
                      <div className="h-full w-full bg-transparent" />
                    ) : (
                      segments.map((seg) =>
                        seg.count > 0 ? (
                          <div
                            key={seg.label}
                            title={`${seg.label}: ${seg.count}`}
                            style={{
                              width: `${(seg.count / total) * 100}%`,
                              backgroundColor: seg.color,
                            }}
                            className="h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full"
                          />
                        ) : null
                      )
                    )}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                    {inProg > 0 && <span>{inProg} active</span>}
                    {del > 0 && <span className="text-violet-600 dark:text-violet-400">{del} to delegate</span>}
                    {blk > 0 && <span className="text-red-600 dark:text-red-400 font-medium">{blk} blocked</span>}
                    {yts > 0 && <span>{yts} YTS</span>}
                    {total === 0 && <span>No tasks yet</span>}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 sm:w-28 shrink-0">
                  <span className="font-mono-data text-sm font-semibold text-[var(--text-primary)]">
                    {pct}%
                  </span>
                  <ArrowRight className="h-4 w-4 text-[var(--text-muted)] opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom 2-column operational split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Action & Delegation Queue */}
        <section className="lg:col-span-7 rounded-2xl surface-card overflow-hidden flex flex-col">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <h2 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                Action &amp; Delegation Queue
              </h2>
            </div>
            <span className="font-mono-data text-xs text-[var(--text-muted)]">
              {attentionQueue.length} items
            </span>
          </div>

          {attentionQueue.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
              <CheckCircle2 className="h-8 w-8 text-[var(--brand-emerald)] opacity-80" />
              <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                All clear — no blockers or pending delegations
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Tasks marked Blocked, To Delegate, or On Hold appear here automatically.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-subtle)]">
              {attentionQueue.map((task) => {
                const team = teamMap.get(task.teamId);
                return (
                  <div
                    key={task.id}
                    onClick={() => onOpenTask(task)}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {team && (
                          <span
                            className="inline-block h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: TEAM_COLOR_PALETTE[team.color].accent }}
                          />
                        )}
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {task.title}
                        </p>
                      </div>
                      <div className="mt-1 flex items-center gap-2.5 text-xs text-[var(--text-muted)]">
                        <span>{team?.code ?? 'General'}</span>
                        {task.owner && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Send className="h-3 w-3" />
                              {task.owner}
                            </span>
                          </>
                        )}
                        {task.dueDate && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="h-3 w-3" />
                              {task.dueDate}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      <StatusPill
                        status={task.status}
                        onChange={(next) => onStatusChange(task.id, next)}
                        isDark={isDark}
                        compact
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Stack: Better Me Today + Recent Wins */}
        <div className="lg:col-span-5 space-y-6">
          {/* Better Me quick check */}
          <section className="rounded-2xl surface-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <h2 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                Better Me — Today
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('better-me')}
                className="text-xs font-semibold text-[var(--brand-emerald)] hover:underline cursor-pointer"
              >
                Manage
              </button>
            </div>
            <div className="divide-y divide-[var(--border-subtle)]">
              {habits.slice(0, 4).map((habit) => (
                <button
                  key={habit.id}
                  type="button"
                  onClick={() => onToggleHabit(habit.id)}
                  className="flex w-full items-center justify-between gap-3 px-5 py-3 text-left transition-colors hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {habit.doneToday ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-emerald)]" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    )}
                    <span
                      className={`text-sm truncate ${
                        habit.doneToday
                          ? 'line-through text-[var(--text-muted)]'
                          : 'text-[var(--text-primary)] font-medium'
                      }`}
                    >
                      {habit.title}
                    </span>
                  </div>
                  <span className="font-mono-data text-[11px] text-[var(--text-muted)] shrink-0">
                    {habit.streak}d
                  </span>
                </button>
              ))}
            </div>
          </section>

          {/* Recent Completions */}
          <section className="rounded-2xl surface-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <h2 className="text-base font-semibold tracking-tight text-[var(--text-primary)]">
                Recently Completed
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('completed')}
                className="text-xs font-semibold text-[var(--brand-emerald)] hover:underline cursor-pointer"
              >
                View all ({completedTasks.length})
              </button>
            </div>
            {recentCompleted.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-[var(--text-muted)]">
                Completed tasks auto-archive here as you finish them.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {recentCompleted.map((task) => {
                  const team = teamMap.get(task.teamId);
                  return (
                    <div
                      key={task.id}
                      onClick={() => onOpenTask(task)}
                      className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-emerald)]" />
                        <span className="text-sm text-[var(--text-secondary)] truncate">
                          {task.title}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[var(--text-muted)] shrink-0">
                        {team?.code}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
