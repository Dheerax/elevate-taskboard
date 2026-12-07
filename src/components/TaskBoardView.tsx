import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  CheckCircle2,
  Columns3,
  Kanban,
  List,
  ListChecks,
  Plus,
  Search,
  User,
  X,
} from 'lucide-react';
import {
  ACTIVE_STATUSES,
  STATUS_META,
  TEAM_COLOR_PALETTE,
  type BoardMode,
  type TaskItem,
  type TaskStatus,
  type TeamColorKey,
  type TeamLane,
} from '../types';
import { StatusPill } from './StatusPill';

interface TaskBoardViewProps {
  teams: TeamLane[];
  tasks: TaskItem[];
  isDark: boolean;
  initialTeamFilter: string | null;
  onClearInitialTeamFilter: () => void;
  onCreateTask: (title: string, teamId: string, status?: TaskStatus) => void;
  onStatusChange: (taskId: string, next: TaskStatus) => void;
  onMoveTaskTeam: (taskId: string, nextTeamId: string) => void;
  onOpenTask: (task: TaskItem) => void;
  onAddTeam: (code: string, name: string, color: TeamColorKey) => void;
}

const COLOR_OPTIONS: TeamColorKey[] = [
  'blue',
  'teal',
  'purple',
  'orange',
  'green',
  'rose',
  'amber',
  'slate',
];

export const TaskBoardView: React.FC<TaskBoardViewProps> = ({
  teams,
  tasks,
  isDark,
  initialTeamFilter,
  onClearInitialTeamFilter,
  onCreateTask,
  onStatusChange,
  onMoveTaskTeam,
  onOpenTask,
  onAddTeam,
}) => {
  const [mode, setMode] = useState<BoardMode>('lanes');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');
  const [teamFilter, setTeamFilter] = useState<string>(initialTeamFilter ?? 'ALL');

  // Inline quick-add per lane or kanban column
  const [inlineDrafts, setInlineDrafts] = useState<Record<string, string>>({});
  const [activeDraftKey, setActiveDraftKey] = useState<string | null>(null);

  // Drag & Drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  // Add new team lane state
  const [addingTeam, setAddingTeam] = useState(false);
  const [newTeamCode, setNewTeamCode] = useState('');
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamColor, setNewTeamColor] = useState<TeamColorKey>('rose');

  // Sync external jump-to-team filter
  React.useEffect(() => {
    if (initialTeamFilter) {
      setTeamFilter(initialTeamFilter);
      onClearInitialTeamFilter();
    }
  }, [initialTeamFilter, onClearInitialTeamFilter]);

  const activeTasks = useMemo(
    () => tasks.filter((t) => t.status !== 'Completed'),
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeTasks.filter((t) => {
      if (teamFilter !== 'ALL' && t.teamId !== teamFilter) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (
        q &&
        !t.title.toLowerCase().includes(q) &&
        !(t.owner ?? '').toLowerCase().includes(q) &&
        !(t.notes ?? '').toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [activeTasks, search, statusFilter, teamFilter]);

  const visibleTeams = useMemo(
    () => (teamFilter === 'ALL' ? teams : teams.filter((t) => t.id === teamFilter)),
    [teams, teamFilter]
  );

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const submitInline = (key: string, teamId: string, status: TaskStatus = 'YTS') => {
    const text = (inlineDrafts[key] ?? '').trim();
    if (!text) return;
    onCreateTask(text, teamId, status);
    setInlineDrafts((prev) => ({ ...prev, [key]: '' }));
  };

  const handleAddTeamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamCode.trim()) return;
    onAddTeam(
      newTeamCode.trim().toUpperCase().slice(0, 6),
      newTeamName.trim() || newTeamCode.trim(),
      newTeamColor
    );
    setNewTeamCode('');
    setNewTeamName('');
    setAddingTeam(false);
  };

  const renderTaskCard = (task: TaskItem, showTeamBadge = false) => {
    const team = teamMap.get(task.teamId);
    const subCount = task.subtasks?.length ?? 0;
    const subDone = task.subtasks?.filter((s) => s.done).length ?? 0;
    const isDragging = draggingId === task.id;

    return (
      <motion.div
        layout
        layoutId={`task-${task.id}`}
        key={task.id}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: isDragging ? 0.45 : 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96 }}
        transition={{ duration: 0.16 }}
        draggable
        onDragStart={() => setDraggingId(task.id)}
        onDragEnd={() => {
          setDraggingId(null);
          setDragOverKey(null);
        }}
        onClick={() => onOpenTask(task)}
        className="group relative rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-sm)] transition-all duration-150 hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)] cursor-pointer select-none"
      >
        <div className="flex items-start gap-2.5">
          {/* 1-click Complete & Auto-Archive button */}
          <button
            type="button"
            title="Mark completed & auto-archive"
            onClick={(e) => {
              e.stopPropagation();
              onStatusChange(task.id, 'Completed');
            }}
            className="mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[var(--border-strong)] text-transparent transition-all hover:border-[var(--brand-emerald)] hover:bg-[var(--brand-emerald-soft)] hover:text-[var(--brand-emerald)] cursor-pointer"
            aria-label={`Complete ${task.title}`}
          >
            <Check className="h-3 w-3 stroke-[2.5]" />
          </button>

          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold leading-snug text-[var(--text-primary)] break-words">
              {task.title}
            </p>
            {task.notes && (
              <p className="mt-1 line-clamp-1 text-xs text-[var(--text-muted)]">
                {task.notes}
              </p>
            )}
          </div>
        </div>

        {/* Footer metadata row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {showTeamBadge && team && (
              <span
                className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                  isDark
                    ? TEAM_COLOR_PALETTE[team.color].badgeDark
                    : TEAM_COLOR_PALETTE[team.color].badgeLight
                }`}
              >
                {team.code}
              </span>
            )}
            <StatusPill
              status={task.status}
              onChange={(next) => onStatusChange(task.id, next)}
              isDark={isDark}
              compact
            />
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] tabular-nums">
            {task.priority === 'High' && (
              <span
                className="h-1.5 w-1.5 rounded-full bg-red-500"
                title="High priority"
              />
            )}
            {subCount > 0 && (
              <span className="inline-flex items-center gap-0.5">
                <ListChecks className="h-3 w-3" />
                {subDone}/{subCount}
              </span>
            )}
            {task.owner && (
              <span className="inline-flex items-center gap-1 max-w-[84px] truncate">
                <User className="h-3 w-3 shrink-0" />
                {task.owner}
              </span>
            )}
            {task.dueDate && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3 w-3 shrink-0" />
                {task.dueDate.slice(5)}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="flex flex-col h-full space-y-4 pb-6">
      {/* Unified Board Controls Bar */}
      <div className="flex flex-col gap-3 rounded-2xl surface-card p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter tasks, owners, or notes..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pl-9 pr-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--brand-emerald)] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* View Mode Switcher */}
          <div className="inline-flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
            {(
              [
                { id: 'lanes', label: 'Team Lanes', icon: Columns3 },
                { id: 'kanban', label: 'Status Kanban', icon: Kanban },
                { id: 'table', label: 'Table', icon: List },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMode(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Filter Chips Row */}
        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setTeamFilter('ALL')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                teamFilter === 'ALL'
                  ? 'bg-[var(--brand-forest)] text-white'
                  : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              All Teams
            </button>
            {teams.map((tm) => {
              const active = teamFilter === tm.id;
              return (
                <button
                  key={tm.id}
                  type="button"
                  onClick={() => setTeamFilter(active ? 'ALL' : tm.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--brand-forest)] text-white'
                      : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: active
                        ? '#ffffff'
                        : TEAM_COLOR_PALETTE[tm.color].accent,
                    }}
                  />
                  {tm.code}
                </button>
              );
            })}
          </div>

          <span className="hidden sm:inline text-[var(--border-strong)]">|</span>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                statusFilter === 'ALL'
                  ? 'bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] font-semibold'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Any Status
            </button>
            {ACTIVE_STATUSES.map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(active ? 'ALL' : st)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)] font-semibold'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: STATUS_META[st].dot }}
                  />
                  {st}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* MODE 1: TEAM LANES (Kiran's exact Excel mental model, elevated) */}
      {mode === 'lanes' && (
        <div className="flex gap-4 overflow-x-auto pb-4 items-start snap-x snap-proximity">
          {visibleTeams.map((team) => {
            const laneTasks = filteredTasks.filter((t) => t.teamId === team.id);
            const allTeamTasks = tasks.filter((t) => t.teamId === team.id);
            const doneCount = allTeamTasks.filter((t) => t.status === 'Completed').length;
            const totalCount = allTeamTasks.length;
            const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
            const palette = TEAM_COLOR_PALETTE[team.color];
            const isDropTarget = dragOverKey === `team-${team.id}`;

            return (
              <div
                key={team.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverKey(`team-${team.id}`);
                }}
                onDragLeave={() => setDragOverKey(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggingId) onMoveTaskTeam(draggingId, team.id);
                  setDraggingId(null);
                  setDragOverKey(null);
                }}
                className={`flex w-[296px] sm:w-[320px] shrink-0 snap-start flex-col rounded-2xl border transition-all duration-150 ${
                  isDropTarget
                    ? 'border-[var(--brand-emerald)] ring-2 ring-[var(--brand-emerald)]/20 bg-[var(--brand-emerald-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/70'
                }`}
              >
                {/* Lane Header */}
                <div className="p-3.5 pb-3 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex h-6 items-center justify-center rounded-lg px-2 text-xs font-bold tracking-tight ${
                          isDark ? palette.badgeDark : palette.badgeLight
                        }`}
                      >
                        {team.code}
                      </span>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {team.name}
                      </h3>
                    </div>
                    <span className="font-mono-data text-xs font-semibold text-[var(--text-muted)]">
                      {laneTasks.length}
                    </span>
                  </div>

                  {/* Accurate completion progress bar (fixes Row 20 bug!) */}
                  <div className="mt-2.5 flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--border-subtle)]">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: palette.accent,
                        }}
                      />
                    </div>
                    <span className="font-mono-data text-[10.5px] text-[var(--text-muted)]">
                      {doneCount}/{totalCount} · {pct}%
                    </span>
                  </div>
                </div>

                {/* Cards Stack */}
                <div className="flex flex-col gap-2.5 p-2.5 min-h-[110px]">
                  <AnimatePresence initial={false}>
                    {laneTasks.map((t) => renderTaskCard(t, false))}
                  </AnimatePresence>

                  {laneTasks.length === 0 && (
                    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--border-strong)] px-3 py-6 text-center">
                      <p className="text-xs font-medium text-[var(--text-muted)]">
                        {doneCount > 0 ? 'All tasks completed!' : 'No open tasks in this lane'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--text-muted)] opacity-75">
                        Drop a task here or add one below
                      </p>
                    </div>
                  )}
                </div>

                {/* Inline Quick Add */}
                <div className="p-2.5 pt-1">
                  {activeDraftKey === team.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        submitInline(team.id, team.id);
                      }}
                      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-2 shadow-[var(--shadow-sm)]"
                    >
                      <input
                        autoFocus
                        type="text"
                        value={inlineDrafts[team.id] ?? ''}
                        onChange={(e) =>
                          setInlineDrafts((prev) => ({
                            ...prev,
                            [team.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') setActiveDraftKey(null);
                        }}
                        placeholder={`New task for ${team.code}...`}
                        className="w-full bg-transparent px-1 py-1 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                      />
                      <div className="mt-2 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveDraftKey(null)}
                          className="rounded-lg px-2 py-1 text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="rounded-lg bg-[var(--brand-forest)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-92 cursor-pointer"
                        >
                          Add
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveDraftKey(team.id)}
                      className="flex w-full items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add task
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {/* Add New Team Lane */}
          {teamFilter === 'ALL' && (
            <div className="w-[260px] shrink-0">
              {addingTeam ? (
                <form
                  onSubmit={handleAddTeamSubmit}
                  className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-md)] space-y-3"
                >
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Add Team / Person Lane
                  </p>
                  <input
                    autoFocus
                    type="text"
                    value={newTeamCode}
                    onChange={(e) => setNewTeamCode(e.target.value)}
                    placeholder="Short code (e.g. HR, DM)"
                    maxLength={6}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  <input
                    type="text"
                    value={newTeamName}
                    onChange={(e) => setNewTeamName(e.target.value)}
                    placeholder="Full lane name"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  <div className="flex items-center gap-1.5">
                    {COLOR_OPTIONS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewTeamColor(c)}
                        style={{ backgroundColor: TEAM_COLOR_PALETTE[c].accent }}
                        className={`h-5 w-5 rounded-full transition-transform cursor-pointer ${
                          newTeamColor === c ? 'scale-115 ring-2 ring-offset-2 ring-[var(--text-primary)]' : 'opacity-70 hover:opacity-100'
                        }`}
                        aria-label={`Select color ${c}`}
                      />
                    ))}
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setAddingTeam(false)}
                      className="rounded-lg px-2.5 py-1.5 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[var(--brand-forest)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-92 cursor-pointer"
                    >
                      Create Lane
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setAddingTeam(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-[var(--border-strong)] px-4 py-8 text-xs font-semibold text-[var(--text-muted)] transition-colors hover:border-[var(--brand-emerald)] hover:text-[var(--brand-emerald)] hover:bg-[var(--bg-surface)] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Add Team Lane
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: STATUS KANBAN */}
      {mode === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-4 items-start">
          {ACTIVE_STATUSES.map((st) => {
            const colTasks = filteredTasks.filter((t) => t.status === st);
            const meta = STATUS_META[st];
            const isDrop = dragOverKey === `status-${st}`;

            return (
              <div
                key={st}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverKey(`status-${st}`);
                }}
                onDragLeave={() => setDragOverKey(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggingId) onStatusChange(draggingId, st);
                  setDraggingId(null);
                  setDragOverKey(null);
                }}
                className={`flex w-[290px] shrink-0 flex-col rounded-2xl border transition-all duration-150 ${
                  isDrop
                    ? 'border-[var(--brand-emerald)] ring-2 ring-[var(--brand-emerald)]/20 bg-[var(--brand-emerald-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/70'
                }`}
              >
                <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-3.5 py-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: meta.dot }}
                    />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                      {meta.label}
                    </h3>
                  </div>
                  <span className="font-mono-data text-xs font-semibold text-[var(--text-muted)]">
                    {colTasks.length}
                  </span>
                </div>

                <div className="flex flex-col gap-2.5 p-2.5 min-h-[120px]">
                  <AnimatePresence initial={false}>
                    {colTasks.map((t) => renderTaskCard(t, true))}
                  </AnimatePresence>
                  {colTasks.length === 0 && (
                    <div className="rounded-xl border border-dashed border-[var(--border-strong)] px-3 py-6 text-center text-[11px] text-[var(--text-muted)]">
                      Drop tasks here to mark {st}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Drop-to-Complete Archive Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverKey('status-Completed');
            }}
            onDragLeave={() => setDragOverKey(null)}
            onDrop={(e) => {
              e.preventDefault();
              if (draggingId) onStatusChange(draggingId, 'Completed');
              setDraggingId(null);
              setDragOverKey(null);
            }}
            className={`flex w-[240px] shrink-0 flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-all min-h-[210px] ${
              dragOverKey === 'status-Completed'
                ? 'border-[var(--brand-emerald)] bg-[var(--brand-emerald-soft)] scale-[1.01]'
                : 'border-[var(--border-strong)] bg-[var(--bg-surface)]/50'
            }`}
          >
            <CheckCircle2 className="h-7 w-7 text-[var(--brand-emerald)]" />
            <p className="mt-2.5 text-sm font-semibold text-[var(--text-primary)]">
              Drop to Complete
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Auto-archives to Completed Tasks and updates live team progress
            </p>
          </div>
        </div>
      )}

      {/* MODE 3: COMPACT TABLE (Spreadsheet-familiar dense view) */}
      {mode === 'table' && (
        <div className="rounded-2xl surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3 pl-4 pr-2 w-10">Done</th>
                  <th className="py-3 px-3">Task</th>
                  <th className="py-3 px-3">Team</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Owner</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 pl-3 pr-4">Due</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-xs text-[var(--text-muted)]"
                    >
                      No open tasks match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((task) => {
                    const team = teamMap.get(task.teamId);
                    return (
                      <tr
                        key={task.id}
                        onClick={() => onOpenTask(task)}
                        className="transition-colors hover:bg-[var(--bg-surface-hover)] cursor-pointer"
                      >
                        <td className="py-3 pl-4 pr-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onStatusChange(task.id, 'Completed');
                            }}
                            className="flex h-4 w-4 items-center justify-center rounded-full border border-[var(--border-strong)] text-transparent hover:border-[var(--brand-emerald)] hover:text-[var(--brand-emerald)] cursor-pointer"
                            aria-label={`Complete ${task.title}`}
                          >
                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                          </button>
                        </td>
                        <td className="py-3 px-3 font-medium text-[var(--text-primary)] max-w-md">
                          <p className="truncate">{task.title}</p>
                        </td>
                        <td className="py-3 px-3">
                          {team && (
                            <span
                              className={`inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold ${
                                isDark
                                  ? TEAM_COLOR_PALETTE[team.color].badgeDark
                                  : TEAM_COLOR_PALETTE[team.color].badgeLight
                              }`}
                            >
                              {team.code}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <StatusPill
                            status={task.status}
                            onChange={(next) => onStatusChange(task.id, next)}
                            isDark={isDark}
                            compact
                          />
                        </td>
                        <td className="py-3 px-3 text-xs text-[var(--text-secondary)]">
                          {task.owner || '—'}
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <span
                            className={`font-semibold ${
                              task.priority === 'High'
                                ? 'text-red-600 dark:text-red-400'
                                : task.priority === 'Medium'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-[var(--text-muted)]'
                            }`}
                          >
                            {task.priority}
                          </span>
                        </td>
                        <td className="py-3 pl-3 pr-4 font-mono-data text-xs text-[var(--text-muted)]">
                          {task.dueDate || '—'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
