import { ChevronDown, ChevronUp, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { act, laneTasks, useData } from '../lib/store';
import { LANE_COLORS, STATUSES, STATUS_META, type LaneColor } from '../types';
import { Button, cx, IconButton, Kbd, Modal } from './ui';

export function LanesModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const d = useData();
  const [draft, setDraft] = useState('');
  return (
    <Modal open={open} onClose={onClose} width={560}>
      <div className="flex items-center border-b border-line px-5 py-3.5">
        <div>
          <div className="text-[15px] font-semibold">Lanes</div>
          <div className="text-[12.5px] text-fg-subtle">The columns of the board. Same as the column headers in the sheet.</div>
        </div>
        <IconButton className="ml-auto" onClick={onClose} aria-label="Close">
          <X size={16} />
        </IconButton>
      </div>
      <div className="max-h-[60vh] overflow-y-auto p-2">
        {d.lanes.map((l, i) => (
          <div key={l.id} className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-surface-hover">
            <div className="flex flex-col">
              <button disabled={i === 0} onClick={() => act.moveLane(l.id, -1)} className="text-fg-subtle hover:text-fg disabled:opacity-25" aria-label="Move up">
                <ChevronUp size={14} />
              </button>
              <button disabled={i === d.lanes.length - 1} onClick={() => act.moveLane(l.id, 1)} className="text-fg-subtle hover:text-fg disabled:opacity-25" aria-label="Move down">
                <ChevronDown size={14} />
              </button>
            </div>
            <input
              value={l.code}
              onChange={(e) => act.updateLane(l.id, { code: e.target.value })}
              className="h-8 w-20 rounded-md border border-line bg-surface px-2 text-[13.5px] font-semibold outline-none focus:border-line-strong"
              aria-label="Short name"
            />
            <input
              value={l.name}
              placeholder="Full name (optional)"
              onChange={(e) => act.updateLane(l.id, { name: e.target.value })}
              className="h-8 min-w-0 flex-1 rounded-md border border-line bg-surface px-2 text-[13.5px] outline-none placeholder:text-fg-subtle focus:border-line-strong"
              aria-label="Full name"
            />
            <div className="flex gap-1 max-sm:hidden">
              {(Object.keys(LANE_COLORS) as LaneColor[]).map((c) => (
                <button
                  key={c}
                  onClick={() => act.updateLane(l.id, { color: c })}
                  aria-label={c}
                  className={cx('size-4 rounded-[4px] transition-transform hover:scale-110', l.color === c && 'ring-2 ring-fg ring-offset-2 ring-offset-surface')}
                  style={{ background: LANE_COLORS[c] }}
                />
              ))}
            </div>
            <IconButton
              aria-label="Remove lane"
              className="hover:text-danger"
              title={`Remove lane (${laneTasks(d, l.id).length} tasks go with it, you can undo)`}
              onClick={() => act.deleteLane(l.id)}
            >
              <Trash2 size={14} />
            </IconButton>
          </div>
        ))}
        <div className="mt-1 flex items-center gap-2 px-2 py-2">
          <Plus size={16} className="ml-1 text-fg-subtle" />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                act.addLane(draft);
                setDraft('');
              }
            }}
            placeholder="New lane, e.g. HR"
            className="h-8 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-fg-subtle"
          />
          <Button size="sm" disabled={!draft.trim()} onClick={() => { act.addLane(draft); setDraft(''); }}>
            Add
          </Button>
        </div>
      </div>
      <div className="flex items-center border-t border-line px-5 py-3">
        <Button variant="ghost" size="sm" onClick={() => act.reset()}>
          <RotateCcw size={13} /> Reset to original sheet
        </Button>
        <Button variant="primary" className="ml-auto" onClick={onClose}>
          Done
        </Button>
      </div>
    </Modal>
  );
}

const SHORTCUTS: [string[], string][] = [
  [['Ctrl', 'K'], 'Search tasks, jump anywhere'],
  [['N'], 'New task (first lane)'],
  [['/'], 'Search the board'],
  [['G', 'B'], 'Go to board  ·  G C completed  ·  G M Better Me  ·  G L learnings'],
  [['↑', '↓'], 'Move between tasks'],
  [['Space'], 'Mark task completed / undo'],
  [['↵'], 'Open task details'],
  [['E'], 'Rename task'],
  [['F'], 'Flag as important'],
  [['Del'], 'Delete task (with undo)'],
];

export function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} width={500}>
      <div className="flex items-center border-b border-line px-5 py-3.5">
        <div className="text-[15px] font-semibold">Keyboard shortcuts</div>
        <IconButton className="ml-auto" onClick={onClose} aria-label="Close">
          <X size={16} />
        </IconButton>
      </div>
      <div className="p-2">
        {SHORTCUTS.map(([keys, label]) => (
          <div key={label} className="flex items-center gap-4 rounded-md px-3 py-2 text-[13.5px]">
            <span className="flex w-[88px] shrink-0 gap-1">
              {keys.map((k) => (
                <Kbd key={k}>{k}</Kbd>
              ))}
            </span>
            <span className="text-fg-muted">{label}</span>
          </div>
        ))}
        <div className="mx-3 mt-1 border-t border-line pt-3 pb-1.5 text-[12.5px] text-fg-subtle">On a selected task, number keys set the status:</div>
        <div className="grid grid-cols-2 gap-x-4 px-3 pb-2">
          {STATUSES.map((s) => (
            <div key={s} className="flex items-center gap-2 py-1 text-[13px] text-fg-muted">
              <Kbd>{STATUS_META[s].key}</Kbd> {s}
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
