import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  BookOpen,
  Command,
  Download,
  FileSpreadsheet,
  HeartPulse,
  Kanban,
  LayoutDashboard,
  Moon,
  Plus,
  RotateCcw,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import { INITIAL_WORKSPACE } from './data/seed';
import {
  type HabitItem,
  type LearningBucket,
  type LearningItem,
  type NavView,
  type TaskItem,
  type TaskStatus,
  type TeamColorKey,
  type WorkspaceState,
} from './types';
import { exportWorkspaceToExcel, parseTaskBoardExcel } from './utils/excel';
import { OverviewView } from './components/OverviewView';
import { TaskBoardView } from './components/TaskBoardView';
import { CompletedView } from './components/CompletedView';
import { BetterMeView } from './components/BetterMeView';
import { LearningsView } from './components/LearningsView';
import { TaskDrawer } from './components/TaskDrawer';
import { CommandPalette } from './components/CommandPalette';

const STORAGE_KEY = 'elevate_taskboard_workspace_v1';
const THEME_KEY = 'elevate_taskboard_theme_v1';

interface ToastState {
  id: string;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
}

function loadInitialState(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_WORKSPACE;
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (Array.isArray(parsed.teams) && Array.isArray(parsed.tasks)) {
      return parsed;
    }
  } catch {
    // fall back to demo seed
  }
  return INITIAL_WORKSPACE;
}

function loadInitialTheme(): boolean {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'dark') return true;
    if (saved === 'light') return false;
  } catch {
    // ignore
  }
  return false; // Executive daylight default
}

export function App() {
  const [workspace, setWorkspace] = useState<WorkspaceState>(loadInitialState);
  const [isDark, setIsDark] = useState<boolean>(loadInitialTheme);
  const [view, setView] = useState<NavView>('overview');
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [jumpTeamFilter, setJumpTeamFilter] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [fileDragActive, setFileDragActive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persist state
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace));
    } catch {
      // ignore quota errors
    }
  }, [workspace]);

  // Apply theme attribute
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
    }
    try {
      localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showToast = useCallback(
    (message: string, opts?: { undoLabel?: string; onUndo?: () => void }) => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      setToast({
        id: Date.now().toString(36),
        message,
        undoLabel: opts?.undoLabel,
        onUndo: opts?.onUndo,
      });
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 5200);
    },
    []
  );

  // Task operations
  const handleCreateTask = useCallback(
    (title: string, teamId: string, status: TaskStatus = 'YTS', openDrawer = false) => {
      const now = new Date().toISOString();
      const created: TaskItem = {
        id: `t-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        title,
        teamId,
        status,
        priority: 'Medium',
        createdAt: now,
        updatedAt: now,
      };
      setWorkspace((prev) => ({
        ...prev,
        tasks: [created, ...prev.tasks],
        lastSyncedAt: now,
      }));
      if (openDrawer) setSelectedTaskId(created.id);
    },
    []
  );

  const handleUpdateTask = useCallback((taskId: string, patch: Partial<TaskItem>) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, ...patch, updatedAt: now } : t
      ),
      lastSyncedAt: now,
    }));
  }, []);

  const handleStatusChange = useCallback(
    (taskId: string, nextStatus: TaskStatus) => {
      const target = workspace.tasks.find((t) => t.id === taskId);
      if (!target || target.status === nextStatus) return;
      const prevStatus = target.status;
      const now = new Date().toISOString();

      setWorkspace((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: nextStatus,
                updatedAt: now,
                completedAt: nextStatus === 'Completed' ? now : undefined,
              }
            : t
        ),
        lastSyncedAt: now,
      }));

      if (nextStatus === 'Completed') {
        showToast(`Archived "${target.title}" to Completed Tasks`, {
          undoLabel: 'Undo',
          onUndo: () => {
            setWorkspace((prev) => ({
              ...prev,
              tasks: prev.tasks.map((t) =>
                t.id === taskId
                  ? { ...t, status: prevStatus, completedAt: undefined, updatedAt: new Date().toISOString() }
                  : t
              ),
            }));
          },
        });
      }
    },
    [workspace.tasks, showToast]
  );

  const handleMoveTaskTeam = useCallback(
    (taskId: string, nextTeamId: string) => {
      const target = workspace.tasks.find((t) => t.id === taskId);
      if (!target || target.teamId === nextTeamId) return;
      const team = workspace.teams.find((tm) => tm.id === nextTeamId);
      handleUpdateTask(taskId, { teamId: nextTeamId });
      if (team) {
        showToast(`Moved "${target.title}" to ${team.code}`);
      }
    },
    [workspace.tasks, workspace.teams, handleUpdateTask, showToast]
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      const removed = workspace.tasks.find((t) => t.id === taskId);
      if (!removed) return;
      setWorkspace((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
        lastSyncedAt: new Date().toISOString(),
      }));
      showToast(`Deleted "${removed.title}"`, {
        undoLabel: 'Undo',
        onUndo: () => {
          setWorkspace((prev) => ({
            ...prev,
            tasks: [removed, ...prev.tasks],
          }));
        },
      });
    },
    [workspace.tasks, showToast]
  );

  const handleAddTeam = useCallback(
    (code: string, name: string, color: TeamColorKey) => {
      const id = `${code.toLowerCase().replace(/[^a-z0-9]/g, '')}-${Date.now().toString(36).slice(-3)}`;
      setWorkspace((prev) => ({
        ...prev,
        teams: [
          ...prev.teams,
          { id, code, name, description: `${name} lane`, color },
        ],
      }));
      showToast(`Created team lane ${code}`);
    },
    [showToast]
  );

  // Habit operations
  const handleToggleHabit = useCallback((id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== id) return h;
        const nextDone = !h.doneToday;
        return {
          ...h,
          doneToday: nextDone,
          streak: nextDone ? h.streak + 1 : Math.max(0, h.streak - 1),
        };
      }),
    }));
  }, []);

  const handleAddHabit = useCallback(
    (title: string, category: HabitItem['category'], notes?: string) => {
      setWorkspace((prev) => ({
        ...prev,
        habits: [
          ...prev.habits,
          {
            id: `h-${Date.now().toString(36)}`,
            title,
            category,
            doneToday: false,
            streak: 0,
            notes,
          },
        ],
      }));
    },
    []
  );

  const handleDeleteHabit = useCallback((id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
  }, []);

  const handleResetHabitDay = useCallback(() => {
    setWorkspace((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => ({ ...h, doneToday: false })),
    }));
    showToast('Fresh day started — streaks preserved');
  }, [showToast]);

  // Learnings operations
  const handleAddLearning = useCallback(
    (bucket: LearningBucket, title: string, tag: string, notes: string) => {
      const now = new Date().toISOString();
      setWorkspace((prev) => ({
        ...prev,
        learnings: [
          {
            id: `l-${Date.now().toString(36)}`,
            bucket,
            title,
            tag,
            status: 'In Progress',
            notes,
            updatedAt: now,
          },
          ...prev.learnings,
        ],
      }));
    },
    []
  );

  const handleUpdateLearning = useCallback((id: string, patch: Partial<LearningItem>) => {
    const now = new Date().toISOString();
    setWorkspace((prev) => ({
      ...prev,
      learnings: prev.learnings.map((l) =>
        l.id === id ? { ...l, ...patch, updatedAt: now } : l
      ),
    }));
  }, []);

  const handleDeleteLearning = useCallback((id: string) => {
    setWorkspace((prev) => ({
      ...prev,
      learnings: prev.learnings.filter((l) => l.id !== id),
    }));
  }, []);

  // Excel import / export
  const importFile = useCallback(
    async (file: File) => {
      try {
        const buffer = await file.arrayBuffer();
        const { state, summary } = await parseTaskBoardExcel(buffer, file.name);
        setWorkspace(state);
        setSelectedTaskId(null);
        showToast(summary);
      } catch (err) {
        console.error(err);
        showToast('Could not parse that Excel file — please check it is a valid .xlsx sheet.');
      }
    },
    [showToast]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) importFile(file);
    e.target.value = '';
  };

  const handleExport = async () => {
    await exportWorkspaceToExcel(workspace);
    showToast('Exported Elevate_TaskBoard.xlsx with all 6 sheets');
  };

  const handleResetDemo = () => {
    setWorkspace(INITIAL_WORKSPACE);
    setSelectedTaskId(null);
    showToast('Reset to clean demo workspace');
  };

  // Drag & Drop .xlsx anywhere on window
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      if (e.dataTransfer?.types?.includes('Files')) {
        e.preventDefault();
        setFileDragActive(true);
      }
    };
    const onDragLeave = (e: DragEvent) => {
      if (e.relatedTarget === null) setFileDragActive(false);
    };
    const onDrop = (e: DragEvent) => {
      if (e.dataTransfer?.files?.length) {
        e.preventDefault();
        setFileDragActive(false);
        const f = e.dataTransfer.files[0];
        if (f && /\.(xlsx|xls|csv)$/i.test(f.name)) {
          importFile(f);
        }
      }
    };
    window.addEventListener('dragover', onDragOver);
    window.addEventListener('dragleave', onDragLeave);
    window.addEventListener('drop', onDrop);
    return () => {
      window.removeEventListener('dragover', onDragOver);
      window.removeEventListener('dragleave', onDragLeave);
      window.removeEventListener('drop', onDrop);
    };
  }, [importFile]);

  const selectedTask = useMemo(
    () => workspace.tasks.find((t) => t.id === selectedTaskId) ?? null,
    [workspace.tasks, selectedTaskId]
  );

  const activeCount = workspace.tasks.filter((t) => t.status !== 'Completed').length;
  const completedCount = workspace.tasks.filter((t) => t.status === 'Completed').length;
  const attentionCount = workspace.tasks.filter(
    (t) => t.status === 'Blocked' || t.status === 'To Delegate'
  ).length;

  const navItems: {
    id: NavView;
    label: string;
    short: string;
    icon: React.FC<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'overview', label: 'Overview', short: 'Overview', icon: LayoutDashboard, badge: attentionCount || undefined },
    { id: 'board', label: 'Task Board', short: 'Board', icon: Kanban, badge: activeCount },
    { id: 'completed', label: 'Completed', short: 'Done', icon: Archive, badge: completedCount },
    { id: 'better-me', label: 'Better Me', short: 'Habits', icon: HeartPulse },
    { id: 'learnings', label: 'Learnings & AI', short: 'AI Hub', icon: BookOpen, badge: workspace.learnings.length },
  ];

  const pageTitle: Record<NavView, { title: string; subtitle: string }> = {
    overview: {
      title: 'Executive Overview',
      subtitle: 'Live team progress, blockers & delegation queue across Elevate & Biz Elevate',
    },
    board: {
      title: 'Task Board',
      subtitle: 'Click any status pill to update, check to auto-archive, or drag cards across lanes',
    },
    completed: {
      title: 'Completed Tasks',
      subtitle: 'Auto-archived wins across every team — reopen any item with one click',
    },
    'better-me': {
      title: 'Better Me',
      subtitle: 'Daily personal focus habits & executive rhythm',
    },
    learnings: {
      title: 'Learnings & AI Hub',
      subtitle: 'AI_Fin, AI_EC & Learnings_BE playbooks in one structured workspace',
    },
  };

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Hidden Excel File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls,.csv"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Full-window Excel drop overlay */}
      <AnimatePresence>
        {fileDragActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-sm p-6"
          >
            <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-[var(--brand-emerald)] bg-[var(--bg-surface)] px-10 py-12 text-center shadow-[var(--shadow-lg)]">
              <FileSpreadsheet className="h-11 w-11 text-[var(--brand-emerald)]" />
              <p className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                Drop your Task Board Excel file (.xlsx)
              </p>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Parsed 100% locally in your browser — nothing is uploaded anywhere.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] px-3.5 py-5 sticky top-0 h-screen">
        <div className="space-y-6">
          {/* Brand Lockup */}
          <div className="flex items-center justify-between px-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#083B26] shadow-sm">
                <svg
                  viewBox="0 0 32 32"
                  className="h-5 w-5"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6.5 22.5L13 15.5L17.5 19.2L25.5 9.5M25.5 9.5H19.5M25.5 9.5V15.5"
                    stroke="#E3B341"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <div>
                <p className="text-sm font-extrabold tracking-tight text-[var(--text-primary)] leading-none">
                  Elevate Board
                </p>
                <p className="mt-1 text-[11px] font-medium text-[var(--text-muted)] leading-none">
                  EC · Biz Elevate Ops
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              title={isDark ? 'Switch to Daylight mode' : 'Switch to Dark mode'}
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          {/* Quick Command Search trigger */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Command className="h-3.5 w-3.5" />
              Quick jump...
            </span>
            <kbd className="font-mono-data rounded bg-[var(--bg-surface-muted)] px-1.5 py-0.5 text-[10px]">
              ⌘K
            </kbd>
          </button>

          {/* Navigation */}
          <nav aria-label="Primary" className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/60 hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 ${
                        active ? 'text-[var(--brand-emerald)]' : 'text-[var(--text-muted)]'
                      }`}
                    />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`font-mono-data rounded-md px-1.5 py-0.5 text-[11px] ${
                        active
                          ? 'bg-[var(--brand-emerald-soft)] text-[var(--brand-emerald)]'
                          : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom: Excel Sync & Workspace info */}
        <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
          <div className="px-2">
            <p className="text-[11px] font-medium text-[var(--text-muted)] truncate" title={workspace.sourceLabel}>
              {workspace.sourceLabel}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[var(--brand-emerald)]" />
              Import
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-[var(--brand-gold)]" />
              Export
            </button>
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset to Demo Data
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/90 backdrop-blur-md px-4 sm:px-7 py-4">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile emblem */}
            <div className="flex lg:hidden h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#083B26]">
              <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
                <path
                  d="M6.5 22.5L13 15.5L17.5 19.2L25.5 9.5M25.5 9.5H19.5M25.5 9.5V15.5"
                  stroke="#E3B341"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[var(--text-primary)] truncate">
                {pageTitle[view].title}
              </h1>
              <p className="hidden sm:block text-xs text-[var(--text-muted)] truncate">
                {pageTitle[view].subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex lg:hidden items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-2 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
              title="Import .xlsx"
            >
              <Upload className="h-3.5 w-3.5 text-[var(--brand-emerald)]" />
              <span className="hidden sm:inline">Import</span>
            </button>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="lg:hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-[var(--text-secondary)] cursor-pointer"
              aria-label="Toggle theme"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                handleCreateTask('New Task', workspace.teams[0]?.id ?? 'ops', 'YTS', true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-forest)] px-3.5 py-2 text-xs font-semibold text-white shadow-[var(--shadow-sm)] transition-all hover:opacity-92 active:scale-[0.98] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>New Task</span>
            </button>
          </div>
        </header>

        {/* Active View Surface */}
        <main className="flex-1 px-4 sm:px-7 pt-5 pb-20 lg:pb-8 max-w-[1680px] w-full mx-auto">
          {view === 'overview' && (
            <OverviewView
              teams={workspace.teams}
              tasks={workspace.tasks}
              habits={workspace.habits}
              isDark={isDark}
              sourceLabel={workspace.sourceLabel}
              onStatusChange={handleStatusChange}
              onOpenTask={(t) => setSelectedTaskId(t.id)}
              onJumpToTeam={(teamId) => {
                setJumpTeamFilter(teamId);
                setView('board');
              }}
              onNavigate={setView}
              onToggleHabit={handleToggleHabit}
              onTriggerImport={() => fileInputRef.current?.click()}
            />
          )}

          {view === 'board' && (
            <TaskBoardView
              teams={workspace.teams}
              tasks={workspace.tasks}
              isDark={isDark}
              initialTeamFilter={jumpTeamFilter}
              onClearInitialTeamFilter={() => setJumpTeamFilter(null)}
              onCreateTask={(title, teamId, status) =>
                handleCreateTask(title, teamId, status, false)
              }
              onStatusChange={handleStatusChange}
              onMoveTaskTeam={handleMoveTaskTeam}
              onOpenTask={(t) => setSelectedTaskId(t.id)}
              onAddTeam={handleAddTeam}
            />
          )}

          {view === 'completed' && (
            <CompletedView
              teams={workspace.teams}
              tasks={workspace.tasks}
              isDark={isDark}
              onReopen={(id) => handleStatusChange(id, 'In Progress')}
              onDelete={handleDeleteTask}
              onOpenTask={(t) => setSelectedTaskId(t.id)}
            />
          )}

          {view === 'better-me' && (
            <BetterMeView
              habits={workspace.habits}
              onToggle={handleToggleHabit}
              onAdd={handleAddHabit}
              onDelete={handleDeleteHabit}
              onResetDay={handleResetHabitDay}
            />
          )}

          {view === 'learnings' && (
            <LearningsView
              learnings={workspace.learnings}
              isDark={isDark}
              onAdd={handleAddLearning}
              onUpdate={handleUpdateLearning}
              onDelete={handleDeleteLearning}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-30 flex lg:hidden items-center justify-around border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md px-1 py-2"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[10.5px] font-semibold cursor-pointer ${
                active ? 'text-[var(--brand-emerald)]' : 'text-[var(--text-muted)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>

      {/* Slide-over Task Detail Drawer */}
      <TaskDrawer
        task={selectedTask}
        teams={workspace.teams}
        isDark={isDark}
        onClose={() => setSelectedTaskId(null)}
        onUpdate={handleUpdateTask}
        onStatusChange={handleStatusChange}
        onDelete={handleDeleteTask}
      />

      {/* Command Palette */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        tasks={workspace.tasks}
        teams={workspace.teams}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
        onNavigate={setView}
        onOpenTask={(t) => setSelectedTaskId(t.id)}
        onQuickCreateTask={(title, teamId) =>
          handleCreateTask(title, teamId, 'YTS', false)
        }
        onImportExcel={() => fileInputRef.current?.click()}
        onExportExcel={handleExport}
      />

      {/* Undo / Status Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.18 }}
            className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 flex items-center gap-3 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-4 py-3 text-xs font-medium text-[var(--text-primary)] shadow-[var(--shadow-lg)] max-w-md"
          >
            <span className="truncate">{toast.message}</span>
            {toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo?.();
                  setToast(null);
                }}
                className="shrink-0 rounded-lg bg-[var(--brand-emerald-soft)] px-2.5 py-1 font-semibold text-[var(--brand-emerald)] hover:brightness-95 cursor-pointer"
              >
                {toast.undoLabel ?? 'Undo'}
              </button>
            )}
            <button
              type="button"
              onClick={() => setToast(null)}
              className="shrink-0 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;
