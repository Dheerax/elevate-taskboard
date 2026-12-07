import { Archive, ArrowRight, CalendarDays, Flag, Pencil, Search, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { act, getData, laneTasks, useData } from '../lib/store';
import { addDays, daysBetween, longDate, today } from '../lib/dates';
import { LANE_COLORS, STATUSES, STATUS_META, type Status } from '../types';
import { Lane, type LaneHandle } from './Lane';
import { Button, cx, Kbd, Menu, StatusIcon, type MenuItem } from './ui';

export type Quick = 'all' | 'due' | 'flagged';

interface Props {
  onOpen: (id: string) => void;
  onLaneSettings: () => void;
  registerAdd: (fn: (laneId?: string) => void) => void;
  searchRef: React.RefObject<HTMLInputElement | null>;
}

export function Board({ onOpen, onLaneSettings, registerAdd, searchRef }: Props) {
  const d = useData();
  const [q, setQ] = useState('');
  const [quick, setQuick] = useState<Quick>('all');
  const [statusFilter, setStatusFilter] = useState<Status | null>(null);
  const [mobileLane, setMobileLane] = useState<string>(() => d.lanes[0]?.id ?? '');
  const laneRefs = useRef<Record<string, LaneHandle | null>>({});

  const [menu, setMenu] = useState<{ anchor: DOMRect | { x: number; y: number }; items: (MenuItem | 'sep')[]; title?: string } | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);

  // drag state
  const [dragId, setDragId] = useState<string | null>(null);
  const [over, setOverRaw] = useState<{ laneId: string; beforeId: string | null } | null>(null);
  const setOver = useCallback((o: typeof over) => {
    setOverRaw((prev) => (prev?.laneId === o?.laneId && prev?.beforeId === o?.beforeId ? prev : o));
  }, []);
  useEffect(() => {
    const end = () => {
      setDragId(null);
      setOverRaw(null);
    };
    window.addEventListener('dragend', end);
    return () => window.removeEventListener('dragend', end);
  }, []);
  const drop = useCallback(() => {
    if (dragId && over) act.moveTask(dragId, over.laneId, over.beforeId);
    setDragId(null);
    setOverRaw(null);
  }, [dragId, over]);

  useEffect(() => {
    registerAdd((laneId) => {
      const id = laneId ?? (window.innerWidth < 768 ? mobileLane : d.lanes[0]?.id);
      if (!id) return;
      setMobileLane(id);
      requestAnimationFrame(() => laneRefs.current[id]?.focusAdd());
    });
  }, [registerAdd, d.lanes, mobileLane]);

  useEffect(() => {
    if (!d.lanes.find((l) => l.id === mobileLane) && d.lanes[0]) setMobileLane(d.lanes[0].id);
  }, [d.lanes, mobileLane]);

  const live = useMemo(() => d.tasks.filter((t) => !t.archivedAt), [d.tasks]);
  const t0 = today();
  const counts = useMemo(() => {
    const by = Object.fromEntries(STATUSES.map((s) => [s, 0])) as Record<Status, number>;
    live.forEach((t) => by[t.status]++);
    const overdue = live.filter((t) => t.due && t.status !== 'Completed' && t.due < t0).length;
    const dueSoon = live.filter((t) => t.due && t.status !== 'Completed' && daysBetween(t0, t.due) <= 2).length;
    const flagged = live.filter((t) => t.flagged && t.status !== 'Completed').length;
    return { by, overdue, dueSoon, flagged, done: by.Completed, total: live.length };
  }, [live, t0]);

  const ql = q.trim().toLowerCase();
  const filtered = Boolean(ql) || quick !== 'all' || statusFilter !== null;
  const pass = (t: (typeof live)[number]) =>
    (!ql || t.title.toLowerCase().includes(ql) || (t.notes ?? '').toLowerCase().includes(ql)) &&
    (!statusFilter || t.status === statusFilter) &&
    (quick === 'all' ||
      (quick === 'due' && !!t.due && t.status !== 'Completed' && daysBetween(t0, t.due) <= 2) ||
      (quick === 'flagged' && !!t.flagged));

  /* --------------------------------- menus -------------------------------- */

  const statusItems = (id: string): MenuItem[] => {
    const cur = getData().tasks.find((t) => t.id === id)?.status;
    return STATUSES.map((s) => ({
      label: s,
      icon: <StatusIcon status={s} size={15} />,
      hint: <Kbd>{STATUS_META[s].key}</Kbd>,
      active: s === cur,
      onSelect: () => act.setStatus(id, s),
    }));
  };

  const onStatusMenu = useCallback((id: string, r: DOMRect) => setMenu({ anchor: r, items: statusItems(id), title: 'Status' }), []);

  const onContext = useCallback((id: string, x: number, y: number) => {
    const t = getData().tasks.find((k) => k.id === id);
    if (!t) return;
    const lanes = getData().lanes.filter((l) => l.id !== t.laneId);
    setMenu({
      anchor: { x, y },
      items: [
        { label: 'Open details', icon: <Pencil size={14} />, hint: <Kbd>↵</Kbd>, onSelect: () => onOpen(id) },
        { label: t.flagged ? 'Remove flag' : 'Flag as important', icon: <Flag size={14} />, hint: <Kbd>F</Kbd>, onSelect: () => act.updateTask(id, { flagged: !t.flagged }) },
        'sep',
        { label: 'Due today', icon: <CalendarDays size={14} />, onSelect: () => act.updateTask(id, { due: today() }) },
        { label: 'Due tomorrow', icon: <CalendarDays size={14} />, onSelect: () => act.updateTask(id, { due: addDays(today(), 1) }) },
        { label: 'Due next week', icon: <CalendarDays size={14} />, onSelect: () => act.updateTask(id, { due: addDays(today(), 7) }) },
        ...(t.due ? [{ label: 'Clear due date', icon: <X size={14} />, onSelect: () => act.updateTask(id, { due: undefined }) }] : []),
        'sep',
        ...statusItems(id),
        'sep',
        ...lanes.map((l) => ({
          label: `Move to ${l.code}`,
          icon: <ArrowRight size={14} style={{ color: LANE_COLORS[l.color] }} />,
          onSelect: () => act.moveTask(id, l.id, null),
        })),
        'sep',
        { label: 'Delete', icon: <Trash2 size={14} />, hint: <Kbd>Del</Kbd>, danger: true, onSelect: () => act.deleteTask(id) },
      ],
    });
  }, [onOpen]);

  const onLaneMenu = useCallback(
    (laneId: string, r: DOMRect) => {
      const l = getData().lanes.find((x) => x.id === laneId)!;
      setMenu({
        anchor: r,
        title: l.code,
        items: [
          { label: 'Add task', icon: <span className="text-[15px] leading-none">+</span>, onSelect: () => laneRefs.current[laneId]?.focusAdd() },
          { label: 'Clear completed', icon: <Archive size={14} />, onSelect: () => act.archiveDone(laneId) },
          'sep',
          ...(Object.keys(LANE_COLORS) as (keyof typeof LANE_COLORS)[]).map((c) => ({
            label: c[0].toUpperCase() + c.slice(1),
            icon: <span className="size-2.5 rounded-[3px]" style={{ background: LANE_COLORS[c] }} />,
            active: l.color === c,
            onSelect: () => act.updateLane(laneId, { color: c }),
          })),
          'sep',
          { label: 'Edit lanes…', icon: <Pencil size={14} />, onSelect: onLaneSettings },
        ],
      });
    },
    [onLaneSettings],
  );

  const drag = useMemo(() => ({ id: dragId, over }), [dragId, over]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* title row */}
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3 px-6 pt-5 pb-4 max-md:px-4 max-md:pt-4">
        <div className="min-w-0">
          <div className="text-[12.5px] text-fg-subtle">{longDate(t0)}</div>
          <h1 className="mt-0.5 text-[22px] font-semibold tracking-[-0.025em]">Task Board</h1>
        </div>

        <div className="flex items-center gap-5 pb-0.5 max-lg:hidden">
          <Stat value={counts.total - counts.done} label="open" />
          <Stat value={counts.done} label="completed" tone="success" />
          <Stat value={counts.overdue} label="overdue" tone={counts.overdue ? 'danger' : undefined} />
        </div>

        <div className="ml-auto flex items-center gap-2 max-md:w-full">
          <label className="flex h-8 w-[260px] items-center gap-2 rounded-md border border-line bg-surface px-2.5 focus-within:border-line-strong max-md:flex-1">
            <Search size={14} className="text-fg-subtle" />
            <input
              ref={searchRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setQ('');
                  e.currentTarget.blur();
                }
              }}
              placeholder="Search tasks"
              className="min-w-0 flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-fg-subtle"
            />
            {q ? (
              <button onClick={() => setQ('')} className="text-fg-subtle hover:text-fg" aria-label="Clear search">
                <X size={14} />
              </button>
            ) : (
              <Kbd>/</Kbd>
            )}
          </label>
          {counts.done > 0 && (
            <Button size="md" onClick={() => act.archiveDone()} title="Move every completed task to the Completed list" className="max-sm:hidden">
              <Archive size={14} /> Clear completed
              <span className="tnum text-fg-subtle">{counts.done}</span>
            </Button>
          )}
        </div>
      </div>

      {/* filter bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto px-6 pb-3 max-md:px-4">
        <Chip active={quick === 'all' && !statusFilter} onClick={() => { setQuick('all'); setStatusFilter(null); }}>
          All
        </Chip>
        <Chip active={quick === 'due'} onClick={() => setQuick(quick === 'due' ? 'all' : 'due')}>
          <CalendarDays size={13} /> Due soon
          {counts.dueSoon > 0 && <span className="tnum text-fg-subtle">{counts.dueSoon}</span>}
        </Chip>
        <Chip active={quick === 'flagged'} onClick={() => setQuick(quick === 'flagged' ? 'all' : 'flagged')}>
          <Flag size={13} /> Flagged
          {counts.flagged > 0 && <span className="tnum text-fg-subtle">{counts.flagged}</span>}
        </Chip>
        <span className="mx-1.5 h-4 w-px shrink-0 bg-line" />
        {STATUSES.filter((s) => s !== 'Completed').map((s) => (
          <Chip key={s} active={statusFilter === s} onClick={() => setStatusFilter(statusFilter === s ? null : s)}>
            <StatusIcon status={s} size={13} /> {s}
            <span className="tnum text-fg-subtle">{counts.by[s]}</span>
          </Chip>
        ))}
        {filtered && (
          <button
            onClick={() => {
              setQ('');
              setQuick('all');
              setStatusFilter(null);
            }}
            className="ml-1 h-7 shrink-0 rounded-md px-2 text-[12.5px] text-fg-subtle hover:text-fg"
          >
            Reset
          </button>
        )}
      </div>

      {/* mobile lane switcher */}
      <div className="flex gap-1 overflow-x-auto px-4 pb-3 md:hidden">
        {d.lanes.map((l) => {
          const n = laneTasks(d, l.id).filter((t) => t.status !== 'Completed').length;
          return (
            <button
              key={l.id}
              onClick={() => setMobileLane(l.id)}
              className={cx(
                'flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-3 text-[13px] font-medium',
                mobileLane === l.id ? 'border-line-strong bg-surface text-fg' : 'border-transparent text-fg-muted',
              )}
            >
              <span className="size-2 rounded-[2px]" style={{ background: LANE_COLORS[l.color] }} />
              {l.code}
              <span className="tnum text-fg-subtle">{n}</span>
            </button>
          );
        })}
      </div>

      {/* lanes */}
      <div className="min-h-0 flex-1 overflow-x-auto px-6 pb-6 max-md:px-4 max-md:pb-24">
        <div
          className="grid h-full gap-3 max-md:block"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, d.lanes.length)}, minmax(250px, 1fr))`, gridTemplateRows: 'minmax(0, 1fr)' }}
        >
          {d.lanes.map((l) => {
            const all = laneTasks(d, l.id);
            return (
              <Lane
                key={l.id}
                ref={(h) => {
                  laneRefs.current[l.id] = h;
                }}
                lane={l}
                tasks={all.filter(pass)}
                total={all.length}
                doneTotal={all.filter((t) => t.status === 'Completed').length}
                filtered={filtered}
                query={ql}
                onOpen={onOpen}
                onStatusMenu={onStatusMenu}
                onContext={onContext}
                onLaneMenu={onLaneMenu}
                drag={drag}
                setDragOver={setOver}
                onDragStartRow={setDragId}
                onDrop={drop}
                className={cx('max-md:h-full', mobileLane !== l.id && 'max-md:hidden')}
              />
            );
          })}
          {d.lanes.length === 0 && (
            <div className="grid place-items-center rounded-xl border border-dashed border-line p-10 text-center text-fg-muted">
              <div>
                No lanes yet.
                <Button className="mt-3" variant="primary" onClick={onLaneSettings}>
                  Add a lane
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <Menu anchor={menu?.anchor ?? null} items={menu?.items ?? []} title={menu?.title} onClose={closeMenu} />
    </div>
  );
}

function Stat({ value, label, tone }: { value: number; label: string; tone?: 'success' | 'danger' }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <span className={cx('tnum text-[18px] font-semibold tracking-[-0.02em]', tone === 'success' && 'text-success', tone === 'danger' && 'text-danger')}>
        {value}
      </span>
      <span className="text-[13px] text-fg-subtle">{label}</span>
    </div>
  );
}

function Chip({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={cx(
        'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-[12.5px] font-medium transition-colors',
        active ? 'border-line-strong bg-surface text-fg shadow-sm' : 'border-transparent text-fg-muted hover:bg-surface-hover hover:text-fg',
      )}
    >
      {children}
    </button>
  );
}
