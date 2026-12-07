import { ArrowRight, CheckCircle2, Download, Hash, LayoutGrid, Moon, NotebookPen, Plus, Sparkles, Upload } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useData } from '../lib/store';
import { LANE_COLORS } from '../types';
import { cx, Kbd, Modal, StatusIcon } from './ui';
import type { View } from './Sidebar';

interface Cmd {
  id: string;
  label: string;
  sub?: string;
  icon: ReactNode;
  run: () => void;
  group: string;
}

export function CommandPalette({
  open,
  onClose,
  go,
  openTask,
  addIn,
  toggleTheme,
  importXlsx,
  exportXlsx,
}: {
  open: boolean;
  onClose: () => void;
  go: (v: View) => void;
  openTask: (id: string) => void;
  addIn: (laneId: string) => void;
  toggleTheme: () => void;
  importXlsx: () => void;
  exportXlsx: () => void;
}) {
  const d = useData();
  const [q, setQ] = useState('');
  const [hi, setHi] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQ('');
      setHi(0);
    }
  }, [open]);

  const cmds = useMemo<Cmd[]>(() => {
    const base: Cmd[] = [
      ...d.lanes.map((l) => ({
        id: 'add-' + l.id,
        group: 'Add',
        label: `New task in ${l.code}`,
        icon: <Plus size={15} style={{ color: LANE_COLORS[l.color] }} />,
        run: () => addIn(l.id),
      })),
      { id: 'go-board', group: 'Go to', label: 'Task Board', icon: <LayoutGrid size={15} />, run: () => go('board') },
      { id: 'go-done', group: 'Go to', label: 'Completed tasks', icon: <CheckCircle2 size={15} />, run: () => go('completed') },
      { id: 'go-me', group: 'Go to', label: 'Better Me', icon: <Sparkles size={15} />, run: () => go('better-me') },
      { id: 'go-learn', group: 'Go to', label: 'Learnings', icon: <NotebookPen size={15} />, run: () => go('learnings') },
      { id: 'export', group: 'Sheet', label: 'Download as Excel', sub: 'Same layout as Task Board_KK', icon: <Download size={15} />, run: exportXlsx },
      { id: 'import', group: 'Sheet', label: 'Import from Excel…', icon: <Upload size={15} />, run: importXlsx },
      { id: 'theme', group: 'Settings', label: 'Switch light / dark', icon: <Moon size={15} />, run: toggleTheme },
    ];
    const ql = q.trim().toLowerCase();
    if (!ql) return base;
    const tasks: Cmd[] = d.tasks
      .filter((t) => t.title.toLowerCase().includes(ql) || (t.notes ?? '').toLowerCase().includes(ql))
      .slice(0, 12)
      .map((t) => {
        const l = d.lanes.find((x) => x.id === t.laneId);
        return {
          id: t.id,
          group: 'Tasks',
          label: t.title,
          sub: `${l?.code ?? ''}${t.archivedAt ? ' · Completed list' : ''}`,
          icon: <StatusIcon status={t.status} size={15} />,
          run: () => openTask(t.id),
        };
      });
    const notes: Cmd[] = d.notes
      .filter((n) => (n.title + ' ' + n.topic).toLowerCase().includes(ql))
      .slice(0, 5)
      .map((n) => ({ id: n.id, group: 'Notes', label: n.title || 'Untitled', sub: n.book, icon: <Hash size={15} />, run: () => go('learnings') }));
    return [...tasks, ...base.filter((c) => c.label.toLowerCase().includes(ql)), ...notes];
  }, [d, q, go, openTask, addIn, toggleTheme, importXlsx, exportXlsx]);

  useEffect(() => setHi(0), [q]);
  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${hi}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [hi]);

  const runAt = (i: number) => {
    const c = cmds[i];
    if (!c) return;
    onClose();
    c.run();
  };

  let lastGroup = '';
  return (
    <Modal open={open} onClose={onClose} width={580} top>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <ArrowRight size={16} className="text-fg-subtle" />
        <input
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setHi((h) => Math.min(cmds.length - 1, h + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setHi((h) => Math.max(0, h - 1));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              runAt(hi);
            }
          }}
          placeholder="Search tasks or type a command"
          className="h-13 flex-1 bg-transparent text-[15px] outline-none placeholder:text-fg-subtle"
        />
        <Kbd>Esc</Kbd>
      </div>
      <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-1.5">
        {cmds.length === 0 && <div className="px-3 py-8 text-center text-[13.5px] text-fg-subtle">No results</div>}
        {cmds.map((c, i) => {
          const head = c.group !== lastGroup ? c.group : null;
          lastGroup = c.group;
          return (
            <div key={c.id}>
              {head && <div className="px-2.5 pt-2.5 pb-1 text-[11.5px] font-medium text-fg-subtle">{head}</div>}
              <button
                data-i={i}
                onMouseMove={() => setHi(i)}
                onClick={() => runAt(i)}
                className={cx('flex h-9 w-full items-center gap-3 rounded-md px-2.5 text-left text-[14px]', hi === i && 'bg-surface-hover')}
              >
                <span className="grid w-4 place-items-center text-fg-muted">{c.icon}</span>
                <span className="min-w-0 flex-1 truncate">{c.label}</span>
                {c.sub && <span className="shrink-0 text-[12.5px] text-fg-subtle">{c.sub}</span>}
              </button>
            </div>
          );
        })}
      </div>
      <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-[12px] text-fg-subtle">
        <span className="flex items-center gap-1">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> move
        </span>
        <span className="flex items-center gap-1">
          <Kbd>↵</Kbd> open
        </span>
      </div>
    </Modal>
  );
}
