import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Board } from './components/Board';
import { BetterMeView } from './components/BetterMeView';
import { CommandPalette } from './components/CommandPalette';
import { CompletedView } from './components/CompletedView';
import { LearningsView } from './components/LearningsView';
import { LanesModal, ShortcutsModal } from './components/Modals';
import { Logo, MobileNav, Sidebar, type View } from './components/Sidebar';
import { TaskDrawer } from './components/TaskDrawer';
import { EASE, Toasts } from './components/ui';
import { exportWorkbook, importWorkbook } from './lib/excel';
import { act, getData, toast } from './lib/store';

const VIEW_KEY = 'elevate-board:view';
const typing = (e: KeyboardEvent) => {
  const el = e.target as HTMLElement;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
};

export default function App() {
  const [view, setViewRaw] = useState<View>(() => (localStorage.getItem(VIEW_KEY) as View) || 'board');
  const [taskId, setTaskId] = useState<string | null>(null);
  const [palette, setPalette] = useState(false);
  const [lanes, setLanes] = useState(false);
  const [help, setHelp] = useState(false);
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  const fileRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const addRef = useRef<(laneId?: string) => void>(() => {});

  const setView = useCallback((v: View) => {
    setViewRaw(v);
    localStorage.setItem(VIEW_KEY, v);
  }, []);
  const registerAdd = useCallback((fn: (laneId?: string) => void) => {
    addRef.current = fn;
  }, []);
  const addIn = useCallback(
    (laneId?: string) => {
      setView('board');
      setTimeout(() => addRef.current(laneId), 30);
    },
    [setView],
  );

  const toggleTheme = useCallback((e?: React.MouseEvent) => {
    const next = !(document.documentElement.dataset.theme === 'dark');
    const apply = () => {
      document.documentElement.dataset.theme = next ? 'dark' : 'light';
      localStorage.setItem('elevate-board:theme', next ? 'dark' : 'light');
      flushSync(() => setDark(next));
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    if (!doc.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return apply();
    const x = e?.clientX ?? innerWidth - 40;
    const y = e?.clientY ?? innerHeight - 40;
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    doc.startViewTransition(apply).ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 520, easing: 'cubic-bezier(0.16, 1, 0.3, 1)', pseudoElement: '::view-transition-new(root)' },
      );
    });
  }, []);

  const doExport = useCallback(() => {
    exportWorkbook(getData()).then(() => toast('Excel downloaded'));
  }, []);
  const doImport = useCallback(() => fileRef.current?.click(), []);

  // global shortcuts
  useEffect(() => {
    let g = false;
    let gTimer: number | undefined;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPalette((v) => !v);
        return;
      }
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (document.querySelector('[role="menu"]')) return;
      if (g) {
        g = false;
        const map: Record<string, View> = { b: 'board', c: 'completed', m: 'better-me', l: 'learnings' };
        if (map[e.key]) setView(map[e.key]);
        return;
      }
      if (e.key === 'g') {
        g = true;
        clearTimeout(gTimer);
        gTimer = window.setTimeout(() => (g = false), 900);
      } else if (e.key === 'n' || e.key === 'c') {
        if (e.key === 'c' && view !== 'board') return;
        e.preventDefault();
        addIn();
      } else if (e.key === '/') {
        e.preventDefault();
        if (view !== 'board') setView('board');
        setTimeout(() => searchRef.current?.focus(), 30);
      } else if (e.key === '?') {
        setHelp(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, setView, addIn]);

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar
        view={view}
        setView={setView}
        onSearch={() => setPalette(true)}
        onLanes={() => setLanes(true)}
        onImport={doImport}
        onExport={doExport}
        onShortcuts={() => setHelp(true)}
        dark={dark}
        toggleTheme={toggleTheme}
      />

      <main className="relative min-w-0 flex-1">
        {/* mobile header */}
        <div className="flex h-12 items-center gap-2.5 border-b border-line px-4 md:hidden">
          <Logo className="size-6" />
          <span className="text-[14px] font-semibold">Elevate</span>
          <span className="text-[12.5px] text-fg-subtle">Task Board · KK</span>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            className="h-full max-md:h-[calc(100%-3rem)]"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            {view === 'board' && <Board onOpen={setTaskId} onLaneSettings={() => setLanes(true)} registerAdd={registerAdd} searchRef={searchRef} />}
            {view === 'completed' && <CompletedView onOpen={setTaskId} />}
            {view === 'better-me' && <BetterMeView />}
            {view === 'learnings' && <LearningsView />}
          </motion.div>
        </AnimatePresence>
      </main>

      <MobileNav view={view} setView={setView} onMore={() => setPalette(true)} />

      <TaskDrawer id={taskId} onClose={() => setTaskId(null)} />
      <CommandPalette
        open={palette}
        onClose={() => setPalette(false)}
        go={setView}
        openTask={setTaskId}
        addIn={addIn}
        toggleTheme={() => toggleTheme()}
        importXlsx={doImport}
        exportXlsx={doExport}
      />
      <LanesModal open={lanes} onClose={() => setLanes(false)} />
      <ShortcutsModal open={help} onClose={() => setHelp(false)} />
      <Toasts />

      <input
        ref={fileRef}
        type="file"
        accept=".xlsx,.xls"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          try {
            const next = await importWorkbook(f);
            const n = next.tasks.length;
            act.replaceAll(next, `Imported ${n} tasks from ${f.name}`);
            setView('board');
          } catch (err) {
            toast(err instanceof Error ? err.message : 'Could not read that file');
          }
        }}
      />
    </div>
  );
}
