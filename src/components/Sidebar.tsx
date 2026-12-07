import { motion } from 'framer-motion';
import { CheckCircle2, Download, Keyboard, LayoutGrid, Moon, NotebookPen, Search, Settings2, Sparkles, Sun, Upload } from 'lucide-react';
import { useData } from '../lib/store';
import { today } from '../lib/dates';
import { cx, EASE, Kbd } from './ui';

export type View = 'board' | 'completed' | 'better-me' | 'learnings';

export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <rect width="32" height="32" rx="8" fill="#0b7a4b" />
      <path d="M7 22.5 13 16l4 3.5 7.5-8.5" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d="M19.5 10.5h5.5V16" stroke="#e0aa3e" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export function useNavItems() {
  const d = useData();
  const t0 = today();
  return [
    { id: 'board' as View, label: 'Task Board', icon: LayoutGrid, count: d.tasks.filter((t) => !t.archivedAt && t.status !== 'Completed').length },
    { id: 'completed' as View, label: 'Completed', icon: CheckCircle2, count: d.tasks.filter((t) => t.archivedAt).length },
    {
      id: 'better-me' as View,
      label: 'Better Me',
      icon: Sparkles,
      count: d.habits.length ? `${d.habits.filter((h) => h.days.includes(t0)).length}/${d.habits.length}` : 0,
    },
    { id: 'learnings' as View, label: 'Learnings', icon: NotebookPen, count: d.notes.length },
  ];
}

export function Sidebar({
  view,
  setView,
  onSearch,
  onLanes,
  onImport,
  onExport,
  onShortcuts,
  dark,
  toggleTheme,
}: {
  view: View;
  setView: (v: View) => void;
  onSearch: () => void;
  onLanes: () => void;
  onImport: () => void;
  onExport: () => void;
  onShortcuts: () => void;
  dark: boolean;
  toggleTheme: (e: React.MouseEvent) => void;
}) {
  const items = useNavItems();
  return (
    <aside className="flex w-[232px] shrink-0 flex-col border-r border-line bg-bg-subtle max-md:hidden">
      <div className="flex h-14 items-center gap-2.5 px-4">
        <Logo className="size-7" />
        <div className="leading-tight">
          <div className="text-[14px] font-semibold tracking-[-0.01em]">Elevate</div>
          <div className="text-[11.5px] text-fg-subtle">Task Board · KK</div>
        </div>
      </div>

      <button
        onClick={onSearch}
        className="mx-3 mt-1 flex h-8 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-[13px] text-fg-subtle hover:border-line-strong"
      >
        <Search size={14} />
        <span className="flex-1 text-left">Search…</span>
        <Kbd>Ctrl K</Kbd>
      </button>

      <nav className="mt-4 space-y-0.5 px-2">
        {items.map((it) => {
          const active = view === it.id;
          return (
            <button
              key={it.id}
              onClick={() => setView(it.id)}
              className={cx(
                'relative flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13.5px] font-medium transition-colors',
                active ? 'text-fg' : 'text-fg-muted hover:bg-surface-hover hover:text-fg',
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute inset-0 rounded-md border border-line bg-surface shadow-sm"
                  transition={{ duration: 0.35, ease: EASE }}
                />
              )}
              <it.icon size={15} className={cx('relative', active && 'text-accent')} />
              <span className="relative flex-1 text-left">{it.label}</span>
              {it.count !== 0 && <span className="tnum relative text-[12px] text-fg-subtle">{it.count}</span>}
            </button>
          );
        })}
      </nav>

      <div className="mt-6 px-4 text-[11.5px] font-medium text-fg-subtle">Sheet</div>
      <div className="mt-1.5 space-y-0.5 px-2">
        <SideBtn icon={<Download size={15} />} onClick={onExport}>
          Download Excel
        </SideBtn>
        <SideBtn icon={<Upload size={15} />} onClick={onImport}>
          Import Excel
        </SideBtn>
        <SideBtn icon={<Settings2 size={15} />} onClick={onLanes}>
          Edit lanes
        </SideBtn>
      </div>

      <div className="mt-auto space-y-0.5 px-2 pb-2">
        <SideBtn icon={<Keyboard size={15} />} onClick={onShortcuts}>
          Shortcuts <span className="ml-auto"><Kbd>?</Kbd></span>
        </SideBtn>
        <SideBtn icon={dark ? <Sun size={15} /> : <Moon size={15} />} onClick={toggleTheme}>
          {dark ? 'Light mode' : 'Dark mode'}
        </SideBtn>
      </div>
      <div className="flex items-center gap-2 border-t border-line px-4 py-3 text-[11.5px] text-fg-subtle">
        <span className="size-1.5 rounded-full bg-accent" />
        Saved on this device
      </div>
    </aside>
  );
}

function SideBtn({ icon, children, onClick }: { icon: React.ReactNode; children: React.ReactNode; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      onClick={onClick}
      className="flex h-8 w-full items-center gap-2.5 rounded-md px-2.5 text-[13.5px] text-fg-muted transition-colors hover:bg-surface-hover hover:text-fg"
    >
      <span className="text-fg-subtle">{icon}</span>
      {children}
    </button>
  );
}

export function MobileNav({ view, setView, onMore }: { view: View; setView: (v: View) => void; onMore: () => void }) {
  const items = useNavItems();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {items.map((it) => (
        <button
          key={it.id}
          onClick={() => setView(it.id)}
          className={cx('flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium', view === it.id ? 'text-accent' : 'text-fg-subtle')}
        >
          <it.icon size={19} />
          {it.label.replace('Task ', '')}
        </button>
      ))}
      <button onClick={onMore} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-fg-subtle">
        <Search size={19} />
        More
      </button>
    </nav>
  );
}
