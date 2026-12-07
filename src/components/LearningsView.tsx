import React, { useState } from 'react';
import { BookOpen, Plus, Trash2 } from 'lucide-react';
import type { LearningBucket, LearningItem, TaskStatus } from '../types';
import { StatusPill } from './StatusPill';

interface LearningsViewProps {
  learnings: LearningItem[];
  isDark: boolean;
  onAdd: (bucket: LearningBucket, title: string, tag: string, notes: string) => void;
  onUpdate: (id: string, patch: Partial<LearningItem>) => void;
  onDelete: (id: string) => void;
}

const BUCKET_META: Record<
  LearningBucket,
  { label: string; subtitle: string; badgeClass: string }
> = {
  AI_Fin: {
    label: 'AI · Finance',
    subtitle: 'Spreadsheet automation, reconciliation & financial AI workflows',
    badgeClass: 'bg-blue-500/12 text-blue-700 dark:text-blue-300',
  },
  AI_EC: {
    label: 'AI · Elevate Careers',
    subtitle: 'Candidate job alerts, LinkedIn carousels & recruitment agents',
    badgeClass: 'bg-orange-500/12 text-orange-700 dark:text-orange-300',
  },
  Learnings_BE: {
    label: 'Learnings · Biz Elevate',
    subtitle: 'I to C strategy, Free Area playbooks & implementation plans',
    badgeClass: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
};

export const LearningsView: React.FC<LearningsViewProps> = ({
  learnings,
  isDark,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  const [activeBucket, setActiveBucket] = useState<LearningBucket | 'ALL'>('ALL');
  const [showAdd, setShowAdd] = useState(false);
  const [bucket, setBucket] = useState<LearningBucket>('AI_EC');
  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [notes, setNotes] = useState('');

  const filtered =
    activeBucket === 'ALL'
      ? learnings
      : learnings.filter((l) => l.bucket === activeBucket);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd(bucket, title.trim(), tag.trim() || 'Implementation Plan', notes.trim());
    setTitle('');
    setTag('');
    setNotes('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Segmented Tabs + New Note */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl surface-card p-3.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => setActiveBucket('ALL')}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeBucket === 'ALL'
                ? 'bg-[var(--brand-forest)] text-white'
                : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            All ({learnings.length})
          </button>
          {(['AI_Fin', 'AI_EC', 'Learnings_BE'] as LearningBucket[]).map((b) => {
            const count = learnings.filter((l) => l.bucket === b).length;
            const active = activeBucket === b;
            return (
              <button
                key={b}
                type="button"
                onClick={() => {
                  setActiveBucket(b);
                  setBucket(b);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                  active
                    ? 'bg-[var(--brand-forest)] text-white'
                    : 'bg-[var(--bg-surface-muted)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {BUCKET_META[b].label} ({count})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-3.5 py-2 text-xs font-semibold text-white hover:opacity-92 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          New Note
        </button>
      </div>

      {/* Inline Add Panel */}
      {showAdd && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl surface-card p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              autoFocus
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Topic or initiative title"
              className="sm:col-span-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            <select
              value={bucket}
              onChange={(e) => setBucket(e.target.value as LearningBucket)}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
            >
              <option value="AI_Fin">AI · Finance (AI_Fin)</option>
              <option value="AI_EC">AI · Elevate Careers (AI_EC)</option>
              <option value="Learnings_BE">Learnings · Biz Elevate (Learnings_BE)</option>
            </select>
            <input
              type="text"
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              placeholder="Tag (e.g. Marketing with AI, Free Area)"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>
          <textarea
            rows={3}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Key learnings, implementation steps, or experiment notes..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="rounded-xl px-3 py-1.5 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[var(--brand-forest)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-92 cursor-pointer"
            >
              Save Learning
            </button>
          </div>
        </form>
      )}

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl surface-card px-6 py-14 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-[var(--text-muted)] opacity-60" />
          <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
            No notes in this bucket yet
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Capture AI ideas, reconciliation playbooks, and Biz Elevate implementation notes here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => {
            const meta = BUCKET_META[item.bucket];
            return (
              <article
                key={item.id}
                className="group flex flex-col justify-between rounded-2xl surface-card p-5 transition-all hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-md)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="rounded-lg bg-[var(--bg-surface-muted)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        {item.tag}
                      </span>
                    </div>
                    <StatusPill
                      status={item.status}
                      onChange={(next: TaskStatus) =>
                        onUpdate(item.id, { status: next })
                      }
                      isDark={isDark}
                      compact
                    />
                  </div>

                  <h3 className="mt-3 text-base font-bold tracking-tight text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <textarea
                    rows={3}
                    value={item.notes}
                    onChange={(e) => onUpdate(item.id, { notes: e.target.value })}
                    className="mt-2 w-full bg-transparent text-sm leading-relaxed text-[var(--text-secondary)] focus:outline-none resize-none"
                    placeholder="Add implementation takeaways..."
                  />
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                  <span className="font-mono-data text-[11px] text-[var(--text-muted)]">
                    Updated {item.updatedAt.slice(0, 10)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-500 transition-all cursor-pointer"
                    aria-label="Delete learning note"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
