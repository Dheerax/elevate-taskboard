import { motion } from 'framer-motion';
import { Check, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { act, habitStreak, useData } from '../lib/store';
import { addDays, longDate, today } from '../lib/dates';
import { cx, EASE, IconButton, InlineEdit } from './ui';

const DAYS = 28;
const WD = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export function BetterMeView() {
  const d = useData();
  const [draft, setDraft] = useState('');
  const t0 = today();
  const range = Array.from({ length: DAYS }, (_, i) => addDays(t0, i - DAYS + 1));
  const doneToday = d.habits.filter((h) => h.days.includes(t0)).length;
  const total = d.habits.length;

  // consistency over the window, all habits together
  const possible = total * DAYS;
  const hits = d.habits.reduce((s, h) => s + h.days.filter((x) => x >= range[0]).length, 0);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-[1100px] px-6 py-5 max-md:px-4 max-md:pb-24">
        <div className="text-[12.5px] text-fg-subtle">{longDate(t0)}</div>
        <h1 className="mt-0.5 text-[22px] font-semibold tracking-[-0.025em]">Better Me</h1>
        <p className="mt-1 text-[14px] text-fg-muted">Daily habits. Tick them off each day; the grid shows the last four weeks.</p>

        <div className="mt-5 grid grid-cols-3 gap-2 max-sm:grid-cols-1">
          <Tile label="Done today" value={`${doneToday} / ${total}`} accent={total > 0 && doneToday === total} />
          <Tile label="Last 28 days" value={possible ? `${Math.round((hits / possible) * 100)}%` : '—'} />
          <Tile label="Best current streak" value={`${Math.max(0, ...d.habits.map(habitStreak))} days`} />
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-line bg-surface">
          <div className="min-w-[760px]">
            <div className="grid grid-cols-[minmax(220px,1fr)_auto_84px_36px] items-end gap-4 border-b border-line px-4 py-2">
              <span className="text-[12px] font-medium text-fg-subtle">Habit</span>
              <div className="flex gap-[3px]">
                {range.map((day) => (
                  <span key={day} className={cx('w-[15px] text-center text-[10px] text-fg-subtle', day === t0 && 'font-semibold text-fg')}>
                    {WD[new Date(day + 'T00:00:00').getDay()]}
                  </span>
                ))}
              </div>
              <span className="text-right text-[12px] font-medium text-fg-subtle">Streak</span>
              <span />
            </div>

            {d.habits.map((h) => {
              const on = h.days.includes(t0);
              const streak = habitStreak(h);
              return (
                <div key={h.id} className="group grid grid-cols-[minmax(220px,1fr)_auto_84px_36px] items-center gap-4 border-b border-line px-4 py-3 last:border-b-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <motion.button
                      whileTap={{ scale: 0.85 }}
                      onClick={() => act.toggleHabit(h.id)}
                      aria-label={on ? 'Mark not done today' : 'Mark done today'}
                      className={cx(
                        'grid size-[22px] shrink-0 place-items-center rounded-md border transition-colors',
                        on ? 'border-accent bg-accent text-accent-fg' : 'border-line-strong hover:border-accent',
                      )}
                    >
                      {on && (
                        <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ duration: 0.3, ease: EASE }}>
                          <Check size={14} strokeWidth={3} />
                        </motion.span>
                      )}
                    </motion.button>
                    <InlineEdit
                      value={h.title}
                      onSave={(v) => act.updateHabit(h.id, { title: v })}
                      className={cx('min-w-0 cursor-text truncate text-[14.5px]', on && 'text-fg-muted')}
                      inputClassName="text-[14.5px]"
                    />
                  </div>
                  <div className="flex gap-[3px]">
                    {range.map((day) => {
                      const hit = h.days.includes(day);
                      return (
                        <button
                          key={day}
                          title={`${longDate(day)}${hit ? ' · done' : ''}`}
                          onClick={() => act.toggleHabit(h.id, day)}
                          className={cx(
                            'size-[15px] rounded-[3px] transition-colors',
                            hit ? 'bg-accent' : 'bg-neutral-soft hover:bg-line-strong',
                            day === t0 && 'ring-1 ring-fg-subtle ring-offset-1 ring-offset-surface',
                          )}
                        />
                      );
                    })}
                  </div>
                  <span className={cx('tnum text-right text-[13px]', streak ? 'font-medium text-fg' : 'text-fg-subtle')}>
                    {streak ? `${streak} day${streak > 1 ? 's' : ''}` : '—'}
                  </span>
                  <IconButton onClick={() => act.deleteHabit(h.id)} className="opacity-0 hover:text-danger group-hover:opacity-100" aria-label="Remove habit">
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              );
            })}

            <div className="flex items-center gap-3 px-4 py-3">
              <Plus size={16} className="text-fg-subtle" />
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    act.addHabit(draft);
                    setDraft('');
                  }
                }}
                placeholder="Add a habit, e.g. Review the day's numbers"
                className="flex-1 bg-transparent text-[14px] outline-none placeholder:text-fg-subtle"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Tile({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border border-line bg-surface px-4 py-3">
      <div className="text-[12.5px] text-fg-subtle">{label}</div>
      <div className={cx('tnum mt-1 text-[22px] font-semibold tracking-[-0.02em]', accent && 'text-accent')}>{value}</div>
    </div>
  );
}
