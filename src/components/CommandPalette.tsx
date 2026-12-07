import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  BookOpen,
  Download,
  HeartPulse,
  Kanban,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Sun,
  Upload,
} from 'lucide-react';
import type { NavView, TaskItem, TeamLane } from '../types';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  tasks: TaskItem[];
  teams: TeamLane[];
  isDark: boolean;
  onToggleTheme: () => void;
  onNavigate: (view: NavView) => void;
  onOpenTask: (task: TaskItem) => void;
  onQuickCreateTask: (title: string, teamId: string) => void;
  onImportExcel: () => void;
  onExportExcel: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  tasks,
  teams,
  isDark,
  onToggleTheme,
  onNavigate,
  onOpenTask,
  onQuickCreateTask,
  onImportExcel,
  onExportExcel,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (open && e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const matchedTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tasks.filter((t) => t.status !== 'Completed').slice(0, 5);
    return tasks
      .filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          (t.owner ?? '').toLowerCase().includes(q) ||
          t.status.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query, tasks]);

  const actions = [
    {
      id: 'nav-overview',
      label: 'Go to Overview Dashboard',
      icon: LayoutDashboard,
      run: () => onNavigate('overview'),
    },
    {
      id: 'nav-board',
      label: 'Go to Task Board',
      icon: Kanban,
      run: () => onNavigate('board'),
    },
    {
      id: 'nav-completed',
      label: 'Go to Completed Tasks Archive',
      icon: Archive,
      run: () => onNavigate('completed'),
    },
    {
      id: 'nav-better',
      label: 'Go to Better Me Habits',
      icon: HeartPulse,
      run: () => onNavigate('better-me'),
    },
    {
      id: 'nav-learnings',
      label: 'Go to Learnings & AI Hub',
      icon: BookOpen,
      run: () => onNavigate('learnings'),
    },
    {
      id: 'import-xlsx',
      label: 'Import Excel (.xlsx) — Task Board_KK',
      icon: Upload,
      run: onImportExcel,
    },
    {
      id: 'export-xlsx',
      label: 'Export Workspace to Excel (.xlsx)',
      icon: Download,
      run: onExportExcel,
    },
    {
      id: 'toggle-theme',
      label: isDark ? 'Switch to Daylight Mode' : 'Switch to Dark Mode',
      icon: isDark ? Sun : Moon,
      run: onToggleTheme,
    },
  ].filter(
    (a) => !query.trim() || a.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/35 backdrop-blur-[3px]"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.15 }}
            className="fixed left-1/2 top-[14%] z-50 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 overflow-hidden rounded-2xl surface-elevated"
          >
            <div className="flex items-center gap-3 border-b border-[var(--border-subtle)] px-4 py-3.5">
              <Search className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search tasks, jump to a view, or type to quick-add..."
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <kbd className="font-mono-data rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-2">
              {query.trim().length > 1 && (
                <div>
                  <button
                    type="button"
                    onClick={() => {
                      onQuickCreateTask(query.trim(), teams[0]?.id ?? 'ops');
                      onClose();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[var(--brand-emerald)] hover:bg-[var(--brand-emerald-soft)] transition-colors cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>
                      Create task &ldquo;<strong>{query.trim()}</strong>&rdquo; in{' '}
                      {teams[0]?.code ?? 'Ops'}
                    </span>
                  </button>
                </div>
              )}

              {matchedTasks.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
                    Tasks
                  </p>
                  {matchedTasks.map((t) => {
                    const team = teams.find((tm) => tm.id === t.teamId);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          onOpenTask(t);
                          onClose();
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)] transition-colors cursor-pointer"
                      >
                        <span className="truncate">{t.title}</span>
                        <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                          {team?.code} · {t.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {actions.length > 0 && (
                <div>
                  <p className="px-3 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
                    Commands
                  </p>
                  {actions.map((act) => {
                    const Icon = act.icon;
                    return (
                      <button
                        key={act.id}
                        type="button"
                        onClick={() => {
                          act.run();
                          onClose();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        <Icon className="h-4 w-4 text-[var(--text-muted)]" />
                        <span>{act.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
