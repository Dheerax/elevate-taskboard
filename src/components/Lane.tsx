import { AnimatePresence, motion } from 'framer-motion';
import { Archive, ChevronRight, MoreHorizontal, Plus } from 'lucide-react';
import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { act } from '../lib/store';
import { LANE_COLORS, type Lane as LaneT, type Task } from '../types';
import { TaskRow } from './TaskRow';
import { cx, EASE, IconButton, InlineEdit, Progress } from './ui';

export interface LaneHandle {
  focusAdd: () => void;
}

interface Props {
  lane: LaneT;
  tasks: Task[]; // already filtered + sorted, non-archived
  total: number; // all non-archived tasks in lane, ignoring filters
  doneTotal: number;
  filtered: boolean;
  query: string;
  onOpen: (id: string) => void;
  onStatusMenu: (id: string, r: DOMRect) => void;
  onContext: (id: string, x: number, y: number) => void;
  onLaneMenu: (laneId: string, r: DOMRect) => void;
  drag: { id: string | null; over: { laneId: string; beforeId: string | null } | null };
  setDragOver: (o: { laneId: string; beforeId: string | null } | null) => void;
  onDragStartRow: (id: string) => void;
  onDrop: () => void;
  className?: string;
}

export const Lane = forwardRef<LaneHandle, Props>(function Lane(p, ref) {
  const { lane, tasks } = p;
  const [draft, setDraft] = useState('');
  const [showDone, setShowDone] = useState(false);
  const addRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => ({ focusAdd: () => addRef.current?.focus() }));

  const open = tasks.filter((t) => t.status !== 'Completed');
  const done = tasks.filter((t) => t.status === 'Completed');
  const color = LANE_COLORS[lane.color];
  const pct = p.total ? p.doneTotal / p.total : 0;

  const overHere = p.drag.over?.laneId === lane.id;
  const edgeFor = (list: Task[], t: Task, i: number): 'before' | 'after' | null => {
    if (!overHere || !p.drag.id || p.drag.id === t.id) return null;
    const b = p.drag.over!.beforeId;
    if (b === t.id) return 'before';
    if (b === null && i === list.length - 1) return 'after';
    return null;
  };

  const rowOver = (list: Task[]) => (id: string, edge: 'before' | 'after') => {
    const i = list.findIndex((t) => t.id === id);
    const beforeId = edge === 'before' ? id : (list[i + 1]?.id ?? null);
    p.setDragOver({ laneId: lane.id, beforeId });
  };

  const submit = () => {
    if (!draft.trim()) return;
    act.addTask(lane.id, draft);
    setDraft('');
  };

  return (
    <section
      className={cx(
        'flex min-h-0 min-w-0 flex-col rounded-xl border bg-surface transition-colors',
        overHere && p.drag.id ? 'border-accent/60' : 'border-line',
        p.className,
      )}
      onDragOver={(e) => {
        // rows stop propagation, so reaching here means empty space: drop at the end
        e.preventDefault();
        p.setDragOver({ laneId: lane.id, beforeId: null });
      }}
      onDrop={(e) => {
        e.preventDefault();
        p.onDrop();
      }}
    >
      {/* header */}
      <header className="px-3 pt-3 pb-2.5">
        <div className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: color }} />
          <InlineEdit
            value={lane.code}
            onSave={(v) => act.updateLane(lane.id, { code: v })}
            className="cursor-text text-[14.5px] font-semibold tracking-[-0.01em]"
            inputClassName="text-[14.5px] font-semibold"
          />
          {lane.name && <span className="truncate text-[13px] text-fg-subtle">{lane.name}</span>}
          <span className="tnum ml-auto text-[12.5px] text-fg-subtle">{p.total - p.doneTotal}</span>
          <IconButton aria-label={`${lane.code} lane options`} onClick={(e) => p.onLaneMenu(lane.id, e.currentTarget.getBoundingClientRect())}>
            <MoreHorizontal size={15} />
          </IconButton>
        </div>
        <div className="mt-2.5 flex items-center gap-2.5">
          <Progress value={pct} color={color} className="flex-1" />
          <span className="tnum text-[11.5px] text-fg-subtle whitespace-nowrap">
            {p.doneTotal} of {p.total} completed
          </span>
        </div>
      </header>

      {/* tasks */}
      <div data-lane-body className="min-h-0 flex-1 overflow-y-auto px-1.5 pb-1.5">
        <AnimatePresence initial={false}>
          {open.map((t, i) => (
            <motion.div
              key={t.id}
              layout="position"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: p.drag.id === t.id ? 0.4 : 1, y: 0 }}
              exit={{ opacity: 0, height: 0, transition: { duration: 0.18 } }}
              transition={{ duration: 0.28, ease: EASE }}
            >
              <TaskRow
                task={t}
                onOpen={p.onOpen}
                onStatusMenu={p.onStatusMenu}
                onContext={p.onContext}
                dropEdge={edgeFor(open, t, i)}
                onDragStartRow={p.onDragStartRow}
                onDragOverRow={rowOver(open)}
                highlight={p.query}
              />
            </motion.div>
          ))}
        </AnimatePresence>

        {open.length === 0 && (
          <div data-lane-body className="px-2 py-5 text-center text-[13px] text-fg-subtle">
            {p.filtered ? 'Nothing matches here' : done.length ? 'All done here' : 'No tasks yet'}
          </div>
        )}

        {/* quick add */}
        <div className="mt-0.5 flex items-center gap-2.5 rounded-md px-2 py-[6px] focus-within:bg-surface-2">
          <Plus size={16} className="shrink-0 text-fg-subtle" />
          <input
            ref={addRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
              if (e.key === 'Escape') {
                setDraft('');
                e.currentTarget.blur();
              }
            }}
            placeholder="Add task"
            className="h-5 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-fg-subtle"
          />
          {draft && <span className="text-[11px] text-fg-subtle">Enter ↵</span>}
        </div>

        {/* completed group */}
        {done.length > 0 && (
          <div className="mt-2 border-t border-line pt-1.5">
            <div className="flex items-center">
              <button
                onClick={() => setShowDone((v) => !v)}
                className="flex h-7 flex-1 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium text-fg-muted hover:text-fg"
              >
                <ChevronRight size={14} className={cx('transition-transform', showDone && 'rotate-90')} />
                Completed
                <span className="tnum text-fg-subtle">{done.length}</span>
              </button>
              <button
                onClick={() => act.archiveDone(lane.id)}
                title="Move these to the Completed tasks list"
                className="flex h-7 items-center gap-1 rounded-md px-2 text-[12px] text-fg-subtle hover:bg-surface-hover hover:text-fg"
              >
                <Archive size={13} /> Clear
              </button>
            </div>
            <AnimatePresence initial={false}>
              {showDone && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.3, ease: EASE }}
                  className="overflow-hidden"
                >
                  {done.map((t, i) => (
                    <TaskRow
                      key={t.id}
                      task={t}
                      onOpen={p.onOpen}
                      onStatusMenu={p.onStatusMenu}
                      onContext={p.onContext}
                      dropEdge={edgeFor(done, t, i)}
                      onDragStartRow={p.onDragStartRow}
                      onDragOverRow={rowOver(done)}
                    />
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </div>
    </section>
  );
});
