import { Archive, Flag, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { act, useData } from '../lib/store';
import { addDays, longDate, relTime, today } from '../lib/dates';
import { LANE_COLORS, STATUSES, STATUS_META } from '../types';
import { DueChip } from './TaskRow';
import { Button, cx, Drawer, IconButton, StatusIcon } from './ui';
import type { Data, Task } from '../types';

export function TaskDrawer({ id, onClose }: { id: string | null; onClose: () => void }) {
  const d = useData();
  const t = d.tasks.find((x) => x.id === id);
  return (
    <Drawer open={!!t} onClose={onClose}>
      {t && <Body key={t.id} id={t.id} onClose={onClose} />}
    </Drawer>
  );
}

function Body({ id, onClose }: { id: string; onClose: () => void }) {
    const d = useData();
    const t = d.tasks.find((x) => x.id === id);
    if (!t) return null;
    return <BodyInner key={id} t={t} d={d} onClose={onClose} />;
}

function BodyInner({ t, d, onClose }: { t: Task; d: Data; onClose: () => void }) {
    const lane = d.lanes.find((l) => l.id === t.laneId);
    const [title, setTitle] = useState(t.title);
    const [notes, setNotes] = useState(t.notes ?? '');
    const notesRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
      const el = notesRef.current;
      if (el) {
        el.style.height = 'auto';
        el.style.height = Math.max(140, el.scrollHeight) + 'px';
      }
    }, [notes]);

    const saveTitle = () => title.trim() && title !== t.title && act.updateTask(t.id, { title: title.trim() });
    const saveNotes = () => notes !== (t.notes ?? '') && act.updateTask(t.id, { notes: notes || undefined });

    return (
      <>
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-4">
          {lane && (
            <span className="flex items-center gap-1.5 text-[13px] font-medium">
              <span className="size-2.5 rounded-[3px]" style={{ background: LANE_COLORS[lane.color] }} />
              {lane.code}
            </span>
          )}
          {t.archivedAt && <span className="text-[12.5px] text-fg-subtle">· in Completed tasks</span>}
          <span className="ml-auto text-[12px] text-fg-subtle">Esc to close</span>
          <IconButton onClick={onClose} aria-label="Close">
            <X size={16} />
          </IconButton>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
          <textarea
            value={title}
            rows={1}
            onChange={(e) => setTitle(e.target.value.replace(/\n/g, ''))}
            onBlur={saveTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.currentTarget.blur();
              }
            }}
            className="field-sizing-content w-full resize-none bg-transparent text-[20px] leading-[28px] font-semibold tracking-[-0.02em] outline-none"
          />

          {/* properties */}
          <dl className="mt-4 grid grid-cols-[96px_1fr] items-start gap-y-3 text-[13.5px]">
            <dt className="pt-1.5 text-fg-subtle">Status</dt>
            <dd className="flex flex-wrap gap-1">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => act.setStatus(t.id, s)}
                  className={cx(
                    'inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[12.5px] font-medium transition-colors',
                    t.status === s ? 'border-line-strong bg-surface-2 text-fg' : 'border-transparent text-fg-muted hover:bg-surface-hover',
                  )}
                  title={`${STATUS_META[s].label} (${STATUS_META[s].key})`}
                >
                  <StatusIcon status={s} size={14} />
                  {s}
                </button>
              ))}
            </dd>

            <dt className="pt-1.5 text-fg-subtle">Lane</dt>
            <dd className="flex flex-wrap gap-1">
              {d.lanes.map((l) => (
                <button
                  key={l.id}
                  onClick={() => act.moveTask(t.id, l.id, null)}
                  className={cx(
                    'inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-[12.5px] font-medium',
                    t.laneId === l.id ? 'border-line-strong bg-surface-2 text-fg' : 'border-transparent text-fg-muted hover:bg-surface-hover',
                  )}
                >
                  <span className="size-2 rounded-[2px]" style={{ background: LANE_COLORS[l.color] }} />
                  {l.code}
                </button>
              ))}
            </dd>

            <dt className="pt-1.5 text-fg-subtle">Due</dt>
            <dd className="flex flex-wrap items-center gap-1">
              <input
                type="date"
                value={t.due ?? ''}
                onChange={(e) => act.updateTask(t.id, { due: e.target.value || undefined })}
                className="h-7 rounded-md border border-line bg-surface px-2 text-[12.5px] text-fg outline-none focus:border-line-strong"
              />
              {[
                ['Today', today()],
                ['Tomorrow', addDays(today(), 1)],
                ['Next week', addDays(today(), 7)],
              ].map(([label, v]) => (
                <button
                  key={label}
                  onClick={() => act.updateTask(t.id, { due: v })}
                  className={cx(
                    'h-7 rounded-md px-2 text-[12.5px] font-medium',
                    t.due === v ? 'bg-surface-2 text-fg' : 'text-fg-muted hover:bg-surface-hover',
                  )}
                >
                  {label}
                </button>
              ))}
              {t.due && (
                <>
                  <DueChip due={t.due} done={t.status === 'Completed'} />
                  <button onClick={() => act.updateTask(t.id, { due: undefined })} className="h-7 px-1.5 text-[12.5px] text-fg-subtle hover:text-fg">
                    Clear
                  </button>
                </>
              )}
            </dd>

            <dt className="pt-1.5 text-fg-subtle">Flag</dt>
            <dd>
              <button
                onClick={() => act.updateTask(t.id, { flagged: !t.flagged })}
                className={cx(
                  'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium',
                  t.flagged ? 'bg-warn-soft text-gold' : 'text-fg-muted hover:bg-surface-hover',
                )}
              >
                <Flag size={13} className={cx(t.flagged && 'fill-gold')} />
                {t.flagged ? 'Important' : 'Mark important'}
              </button>
            </dd>
          </dl>

          <div className="mt-6">
            <div className="mb-1.5 text-[12.5px] font-medium text-fg-subtle">Notes</div>
            <textarea
              ref={notesRef}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={saveNotes}
              placeholder="Who is on it, links, what is pending…"
              className="w-full resize-none rounded-lg border border-line bg-surface-2 px-3 py-2.5 text-[14px] leading-[22px] outline-none placeholder:text-fg-subtle focus:border-line-strong"
            />
          </div>

          <div className="mt-5 space-y-1 text-[12.5px] text-fg-subtle">
            <div>Added {longDate(t.createdAt)}</div>
            <div>Last changed {relTime(t.updatedAt)}</div>
            {t.doneAt && <div>Completed {longDate(t.doneAt)}</div>}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 border-t border-line px-4 py-3">
          <Button variant="danger" onClick={() => { act.deleteTask(t.id); onClose(); }}>
            <Trash2 size={14} /> Delete
          </Button>
          <div className="ml-auto flex items-center gap-2">
            {t.archivedAt ? (
              <Button onClick={() => { act.restoreTask(t.id); onClose(); }}>Restore to board</Button>
            ) : t.status === 'Completed' ? (
              <Button onClick={() => { act.updateTask(t.id, { archivedAt: new Date().toISOString() }); onClose(); }}>
                <Archive size={14} /> Move to Completed
              </Button>
            ) : (
              <Button variant="primary" onClick={() => { act.setStatus(t.id, 'Completed'); onClose(); }}>
                Mark completed
              </Button>
            )}
          </div>
        </div>
      </>
    );
}
