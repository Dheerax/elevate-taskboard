import { Check, Flag, StickyNote } from 'lucide-react';
import { memo, useState } from 'react';
import { act } from '../lib/store';
import { dueLabel } from '../lib/dates';
import { STATUSES, STATUS_META, type Status, type Task } from '../types';
import { cx, InlineEdit, StatusIcon } from './ui';

export function DueChip({ due, done }: { due: string; done?: boolean }) {
  const d = dueLabel(due);
  return (
    <span
      className={cx(
        'tnum inline-flex h-5 items-center rounded px-1.5 text-[11.5px] font-medium whitespace-nowrap',
        done ? 'text-fg-subtle' : d.tone === 'over' ? 'bg-danger-soft text-danger' : d.tone === 'soon' ? 'bg-warn-soft text-warn' : 'text-fg-muted',
      )}
    >
      {d.text}
    </span>
  );
}

interface Props {
  task: Task;
  onOpen: (id: string) => void;
  onStatusMenu: (id: string, rect: DOMRect) => void;
  onContext: (id: string, x: number, y: number) => void;
  dropEdge: 'before' | 'after' | null;
  onDragStartRow: (id: string) => void;
  onDragOverRow: (id: string, edge: 'before' | 'after') => void;
  highlight?: string;
}

function Highlight({ text, q }: { text: string; q?: string }) {
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-accent-soft text-accent-soft-fg">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export const TaskRow = memo(function TaskRow({
  task,
  onOpen,
  onStatusMenu,
  onContext,
  dropEdge,
  onDragStartRow,
  onDragOverRow,
  highlight,
}: Props) {
  const [renaming, setRenaming] = useState(false);
  const done = task.status === 'Completed';

  const onKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (renaming || e.target !== e.currentTarget) return;
    const k = e.key;
    const st = STATUSES.find((s) => STATUS_META[s].key === k);
    if (st) act.setStatus(task.id, st as Status);
    else if (k === 'Enter') onOpen(task.id);
    else if (k === ' ') act.toggleDone(task.id);
    else if (k === 'e' || k === 'F2') setRenaming(true);
    else if (k === 'f') act.updateTask(task.id, { flagged: !task.flagged });
    else if (k === 'Delete' || k === 'Backspace') act.deleteTask(task.id);
    else if (k === 'ArrowDown' || k === 'ArrowUp' || k === 'j' || k === 'k') {
      const rows = [...document.querySelectorAll<HTMLElement>('[data-row]')];
      const i = rows.indexOf(e.currentTarget);
      rows[i + (k === 'ArrowDown' || k === 'j' ? 1 : -1)]?.focus();
    } else return;
    e.preventDefault();
  };

  return (
    <div
      data-row={task.id}
      tabIndex={0}
      draggable={!renaming}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', task.id);
        onDragStartRow(task.id);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const r = e.currentTarget.getBoundingClientRect();
        onDragOverRow(task.id, e.clientY < r.top + r.height / 2 ? 'before' : 'after');
      }}
      onClick={() => !renaming && onOpen(task.id)}
      onContextMenu={(e) => {
        e.preventDefault();
        onContext(task.id, e.clientX, e.clientY);
      }}
      onKeyDown={onKey}
      className={cx(
        'group relative flex items-start gap-2.5 rounded-md px-2 py-[7px] outline-none transition-colors',
        'hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:ring-1 focus-visible:ring-line-strong',
        'cursor-default select-none',
      )}
    >
      {dropEdge && (
        <div className={cx('pointer-events-none absolute left-1 right-1 h-0.5 rounded-full bg-accent', dropEdge === 'before' ? '-top-px' : '-bottom-px')} />
      )}
      <button
        title={`${task.status} · click to change`}
        onClick={(e) => {
          e.stopPropagation();
          onStatusMenu(task.id, e.currentTarget.getBoundingClientRect());
        }}
        className="mt-[1px] grid size-[18px] shrink-0 place-items-center rounded-full transition-transform hover:scale-110 active:scale-90"
      >
        <StatusIcon status={task.status} />
      </button>

      <div className="min-w-0 flex-1">
        <InlineEdit
          value={task.title}
          editing={renaming}
          onEditingChange={setRenaming}
          onSave={(v) => act.updateTask(task.id, { title: v })}
          className={cx('block text-[14px] leading-[20px] break-words', done ? 'text-fg-subtle line-through decoration-fg-subtle/50' : 'text-fg')}
          inputClassName="text-[14px] leading-[20px]"
        />
        {(task.due || task.notes || (task.status !== 'YTS' && !done)) && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {task.status !== 'YTS' && !done && (
              <span className="text-[11.5px] font-medium" style={{ color: `var(--${STATUS_META[task.status].tone === 'neutral' ? 'neutral' : STATUS_META[task.status].tone})` }}>
                {task.status}
              </span>
            )}
            {task.due && <DueChip due={task.due} done={done} />}
            {task.notes && (
              <span className="inline-flex items-center gap-1 text-[11.5px] text-fg-subtle" title={task.notes}>
                <StickyNote size={12} />
                <span className="max-w-[140px] truncate">
                  <Highlight text={task.notes.split('\n')[0]} q={highlight} />
                </span>
              </span>
            )}
          </div>
        )}
      </div>

      {task.flagged && <Flag size={13} className="mt-[4px] shrink-0 fill-gold text-gold" />}

      {!done && (
        <button
          title="Mark completed (Space)"
          onClick={(e) => {
            e.stopPropagation();
            act.setStatus(task.id, 'Completed');
          }}
          className="-mr-0.5 grid size-6 shrink-0 place-items-center rounded text-fg-subtle opacity-0 transition-opacity hover:bg-success-soft hover:text-success group-hover:opacity-100 max-md:opacity-60"
        >
          <Check size={14} />
        </button>
      )}
    </div>
  );
});
