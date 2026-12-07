import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Flame,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { HabitItem } from '../types';

interface BetterMeViewProps {
  habits: HabitItem[];
  onToggle: (id: string) => void;
  onAdd: (title: string, category: HabitItem['category'], notes?: string) => void;
  onDelete: (id: string) => void;
  onResetDay: () => void;
}

const CATEGORIES: HabitItem['category'][] = [
  'Focus',
  'Communication',
  'Leadership',
  'Health',
];

export const BetterMeView: React.FC<BetterMeViewProps> = ({
  habits,
  onToggle,
  onAdd,
  onDelete,
  onResetDay,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HabitItem['category']>('Focus');
  const [notes, setNotes] = useState('');

  const doneCount = habits.filter((h) => h.doneToday).length;
  const pct = habits.length > 0 ? Math.round((doneCount / habits.length) * 100) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd(title.trim(), category, notes.trim() || undefined);
    setTitle('');
    setNotes('');
  };

  return (
    <div className="max-w-3xl space-y-6 pb-8">
      {/* Daily Progress Header */}
      <div className="rounded-2xl surface-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-[var(--text-primary)]">
              Daily Executive Rhythm
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Your personal &ldquo;Better Me&rdquo; sheet — daily rituals that keep teams moving smoothly.
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDay}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Start New Day
          </button>
        </div>

        <div className="mt-4 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--bg-surface-muted)]">
            <div
              className="h-full rounded-full bg-[var(--brand-emerald)] transition-all duration-300"
              style={{ width: `${pct}%` }}
            />
          </div>
          <span className="font-mono-data text-xs font-semibold text-[var(--text-primary)]">
            {doneCount}/{habits.length} · {pct}%
          </span>
        </div>
      </div>

      {/* Habit List */}
      <div className="rounded-2xl surface-card overflow-hidden divide-y divide-[var(--border-subtle)]">
        {habits.map((habit) => (
          <div
            key={habit.id}
            className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[var(--bg-surface-hover)]"
          >
            <button
              type="button"
              onClick={() => onToggle(habit.id)}
              className="flex flex-1 items-start gap-3.5 text-left cursor-pointer min-w-0"
            >
              {habit.doneToday ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand-emerald)]" />
              ) : (
                <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--text-muted)]" />
              )}
              <div className="min-w-0">
                <p
                  className={`text-sm font-semibold ${
                    habit.doneToday
                      ? 'line-through text-[var(--text-muted)]'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {habit.title}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span className="rounded-md bg-[var(--bg-surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                    {habit.category}
                  </span>
                  {habit.notes && <span className="truncate">{habit.notes}</span>}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-3 shrink-0">
              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-gold-soft)] px-2.5 py-1 font-mono-data text-xs font-semibold text-[var(--brand-gold)]">
                <Flame className="h-3.5 w-3.5" />
                {habit.streak}d
              </span>
              <button
                type="button"
                onClick={() => onDelete(habit.id)}
                className="rounded-lg p-1.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-500 transition-all cursor-pointer"
                aria-label="Remove habit"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Habit Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl surface-card p-4 space-y-3"
      >
        <p className="text-xs font-semibold text-[var(--text-secondary)]">
          Add Daily Ritual
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Check & Revert on Emails, Review Ops Queue..."
            className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as HabitItem['category'])}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-4 py-2 text-xs font-semibold text-white hover:opacity-92 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add
          </button>
        </div>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional cue or timing note..."
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)]"
        />
      </form>
    </div>
  );
};
