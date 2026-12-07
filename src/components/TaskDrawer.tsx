import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Flag,
  Plus,
  RotateCcw,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  TEAM_COLOR_PALETTE,
  type Priority,
  type TaskItem,
  type TaskStatus,
  type TeamLane,
} from '../types';
import { StatusPill } from './StatusPill';

interface TaskDrawerProps {
  task: TaskItem | null;
  teams: TeamLane[];
  isDark: boolean;
  onClose: () => void;
  onUpdate: (taskId: string, patch: Partial<TaskItem>) => void;
  onStatusChange: (taskId: string, next: TaskStatus) => void;
  onDelete: (taskId: string) => void;
}

const PRIORITIES: Priority[] = ['High', 'Medium', 'Low'];

export const TaskDrawer: React.FC<TaskDrawerProps> = ({
  task,
  teams,
  isDark,
  onClose,
  onUpdate,
  onStatusChange,
  onDelete,
}) => {
  const [newSubtask, setNewSubtask] = useState('');

  useEffect(() => {
    if (!task) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [task, onClose]);

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!task || !newSubtask.trim()) return;
    const existing = task.subtasks ?? [];
    onUpdate(task.id, {
      subtasks: [
        ...existing,
        { id: `st-${Date.now().toString(36)}`, text: newSubtask.trim(), done: false },
      ],
    });
    setNewSubtask('');
  };

  const toggleSubtask = (stId: string) => {
    if (!task) return;
    const next = (task.subtasks ?? []).map((s) =>
      s.id === stId ? { ...s, done: !s.done } : s
    );
    onUpdate(task.id, { subtasks: next });
  };

  const removeSubtask = (stId: string) => {
    if (!task) return;
    onUpdate(task.id, {
      subtasks: (task.subtasks ?? []).filter((s) => s.id !== stId),
    });
  };

  return (
    <AnimatePresence>
      {task && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[2px]"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 38 }}
            className="fixed right-0 top-0 bottom-0 z-50 flex w-full max-w-md flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)] shadow-[var(--shadow-lg)]"
            aria-label="Task details"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-4">
              <div className="flex items-center gap-2">
                <StatusPill
                  status={task.status}
                  onChange={(next) => onStatusChange(task.id, next)}
                  isDark={isDark}
                />
                {task.status === 'Completed' ? (
                  <button
                    type="button"
                    onClick={() => onStatusChange(task.id, 'In Progress')}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reopen
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStatusChange(task.id, 'Completed')}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-emerald-soft)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-emerald)] hover:brightness-95 cursor-pointer"
                  >
                    <Check className="h-3 w-3" />
                    Mark Done
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                aria-label="Close drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">
              {/* Editable Title */}
              <div>
                <input
                  type="text"
                  value={task.title}
                  onChange={(e) => onUpdate(task.id, { title: e.target.value })}
                  className="w-full bg-transparent text-lg font-bold tracking-tight text-[var(--text-primary)] focus:outline-none"
                  placeholder="Task title"
                />
              </div>

              {/* Metadata grid */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                    Team Lane
                  </label>
                  <select
                    value={task.teamId}
                    onChange={(e) => onUpdate(task.id, { teamId: e.target.value })}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.code} — {t.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] mb-1">
                    <Flag className="h-3 w-3" /> Priority
                  </label>
                  <div className="flex gap-1">
                    {PRIORITIES.map((p) => {
                      const active = task.priority === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => onUpdate(task.id, { priority: p })}
                          className={`flex-1 rounded-lg py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--brand-forest)] text-white'
                              : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
                          }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] mb-1">
                    <User className="h-3 w-3" /> Owner / Assignee
                  </label>
                  <input
                    type="text"
                    value={task.owner ?? ''}
                    onChange={(e) => onUpdate(task.id, { owner: e.target.value })}
                    placeholder="e.g. Kiran, Lalitha, Dheeraj"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] mb-1">
                    <Calendar className="h-3 w-3" /> Due Date
                  </label>
                  <input
                    type="date"
                    value={task.dueDate ?? ''}
                    onChange={(e) => onUpdate(task.id, { dueDate: e.target.value })}
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] tabular-nums"
                  />
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Notes &amp; Context
                </label>
                <textarea
                  rows={4}
                  value={task.notes ?? ''}
                  onChange={(e) => onUpdate(task.id, { notes: e.target.value })}
                  placeholder="Add handoff details, links, blockers, or next steps..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] resize-y"
                />
              </div>

              {/* Subtasks */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    Subtasks
                  </span>
                  {(task.subtasks?.length ?? 0) > 0 && (
                    <span className="font-mono-data text-[11px] text-[var(--text-muted)]">
                      {task.subtasks?.filter((s) => s.done).length}/{task.subtasks?.length}
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  {(task.subtasks ?? []).map((st) => (
                    <div
                      key={st.id}
                      className="group flex items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSubtask(st.id)}
                        className="flex flex-1 items-center gap-2.5 text-left cursor-pointer min-w-0"
                      >
                        {st.done ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--brand-emerald)]" />
                        ) : (
                          <Circle className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                        )}
                        <span
                          className={`text-sm truncate ${
                            st.done
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {st.text}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSubtask(st.id)}
                        className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-red-500 transition-opacity cursor-pointer"
                        aria-label="Remove subtask"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleAddSubtask} className="mt-2 flex gap-2">
                  <input
                    type="text"
                    value={newSubtask}
                    onChange={(e) => setNewSubtask(e.target.value)}
                    placeholder="Add a step..."
                    className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </form>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-3.5 bg-[var(--bg-canvas)]">
              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                {(() => {
                  const tm = teams.find((t) => t.id === task.teamId);
                  return tm ? (
                    <>
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: TEAM_COLOR_PALETTE[tm.color].accent }}
                      />
                      <span>{tm.name}</span>
                    </>
                  ) : null;
                })()}
              </div>
              <button
                type="button"
                onClick={() => {
                  onDelete(task.id);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Task
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
};
