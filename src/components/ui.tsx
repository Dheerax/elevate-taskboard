import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { dismissToast, useToasts } from '../lib/store';
import { STATUS_META, type Status } from '../types';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
export const EASE = [0.16, 1, 0.3, 1] as const;

/* --------------------------------- buttons -------------------------------- */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'outline' | 'danger';
  size?: 'sm' | 'md';
};
export function Button({ variant = 'outline', size = 'md', className, ...p }: BtnProps) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none',
        size === 'sm' ? 'h-7 px-2.5 text-[13px]' : 'h-8 px-3 text-[13.5px]',
        variant === 'primary' && 'bg-accent text-accent-fg hover:bg-accent-hover',
        variant === 'outline' && 'border border-line bg-surface text-fg hover:bg-surface-hover',
        variant === 'ghost' && 'text-fg-muted hover:text-fg hover:bg-surface-hover',
        variant === 'danger' && 'text-danger hover:bg-danger-soft',
        className,
      )}
    />
  );
}

export function IconButton({ className, ...p }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...p}
      className={cx(
        'inline-grid place-items-center size-7 rounded-md text-fg-subtle hover:text-fg hover:bg-surface-hover transition-colors active:scale-95',
        className,
      )}
    />
  );
}

export const Kbd = ({ children }: { children: ReactNode }) => (
  <kbd className="inline-grid place-items-center min-w-[18px] h-[18px] px-1 rounded border border-line bg-surface-2 font-mono text-[10.5px] text-fg-subtle">
    {children}
  </kbd>
);

/* --------------------------------- status --------------------------------- */

const TONE: Record<string, { fg: string; soft: string }> = {
  neutral: { fg: 'var(--neutral)', soft: 'bg-neutral-soft text-fg-muted' },
  info: { fg: 'var(--info)', soft: 'bg-info-soft text-info' },
  warn: { fg: 'var(--warn)', soft: 'bg-warn-soft text-warn' },
  danger: { fg: 'var(--danger)', soft: 'bg-danger-soft text-danger' },
  violet: { fg: 'var(--violet)', soft: 'bg-violet-soft text-violet' },
  success: { fg: 'var(--success)', soft: 'bg-success-soft text-success' },
};
export const statusColor = (s: Status) => TONE[STATUS_META[s].tone].fg;

export function StatusIcon({ status, size = 16 }: { status: Status; size?: number }) {
  const c = statusColor(status);
  const common = { width: size, height: size, viewBox: '0 0 16 16', fill: 'none' as const };
  switch (status) {
    case 'YTS':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" stroke={c} strokeWidth="1.5" strokeDasharray="2.6 2.2" />
        </svg>
      );
    case 'In Progress':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" stroke={c} strokeWidth="1.5" />
          <path d="M8 4.25a3.75 3.75 0 0 1 0 7.5z" fill={c} />
        </svg>
      );
    case 'On Hold':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" stroke={c} strokeWidth="1.5" />
          <path d="M6.4 5.6v4.8M9.6 5.6v4.8" stroke={c} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'Blocked':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="7" fill={c} />
          <path d="M5.2 8h5.6" stroke="var(--surface)" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'To Delegate':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="6.25" stroke={c} strokeWidth="1.5" />
          <path d="M5.5 8h5m-2-2 2 2-2 2" stroke={c} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'Completed':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="7" fill={c} />
          <path d="m5.2 8.2 1.9 1.9 3.8-4" stroke="var(--surface)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}

export function StatusChip({ status, className }: { status: Status; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 h-5 px-1.5 rounded text-[11.5px] font-medium whitespace-nowrap',
        TONE[STATUS_META[status].tone].soft,
        className,
      )}
    >
      {status}
    </span>
  );
}

/* ---------------------------------- menu ---------------------------------- */

export interface MenuItem {
  label: ReactNode;
  icon?: ReactNode;
  hint?: ReactNode;
  onSelect: () => void;
  danger?: boolean;
  active?: boolean;
}

/** Popover menu anchored to an element (or a point, for right-click). */
export function Menu({
  anchor,
  items,
  onClose,
  title,
}: {
  anchor: DOMRect | { x: number; y: number } | null;
  items: (MenuItem | 'sep')[];
  onClose: () => void;
  title?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  const [hi, setHi] = useState(() => {
    const i = items.findIndex((x) => x !== 'sep' && x.active);
    return i < 0 ? items.findIndex((x) => x !== 'sep') : i;
  });

  useLayoutEffect(() => {
    if (!anchor || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const ax = 'left' in anchor ? anchor.left : anchor.x;
    const ay = 'bottom' in anchor ? anchor.bottom + 4 : anchor.y;
    setPos({
      left: Math.max(8, Math.min(ax, window.innerWidth - r.width - 8)),
      top: ay + r.height > window.innerHeight - 8 ? Math.max(8, ay - r.height - ('top' in anchor ? anchor.height + 8 : 0)) : ay,
    });
  }, [anchor]);

  useEffect(() => {
    if (!anchor) return;
    const real = items.map((x, i) => (x === 'sep' ? -1 : i)).filter((i) => i >= 0);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const k = real.indexOf(hi);
        setHi(real[(k + (e.key === 'ArrowDown' ? 1 : -1) + real.length) % real.length]);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const it = items[hi];
        if (it && it !== 'sep') {
          it.onSelect();
          onClose();
        }
      }
    };
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('mousedown', onDown);
    };
  }, [anchor, items, hi, onClose]);

  return createPortal(
    <AnimatePresence>
      {anchor && (
        <motion.div
          ref={ref}
          role="menu"
          initial={{ opacity: 0, scale: 0.97, y: -4 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.1 } }}
          transition={{ duration: 0.18, ease: EASE }}
          style={{ left: pos?.left ?? -9999, top: pos?.top ?? -9999 }}
          className="fixed z-[60] min-w-[200px] rounded-lg border border-line bg-surface p-1 shadow-lg origin-top-left"
        >
          {title && <div className="px-2 pt-1.5 pb-1 text-[11.5px] font-medium text-fg-subtle">{title}</div>}
          {items.map((it, i) =>
            it === 'sep' ? (
              <div key={i} className="my-1 h-px bg-line" />
            ) : (
              <button
                key={i}
                role="menuitem"
                onMouseEnter={() => setHi(i)}
                onClick={() => {
                  it.onSelect();
                  onClose();
                }}
                className={cx(
                  'flex w-full items-center gap-2.5 rounded-md px-2 h-8 text-left text-[13.5px]',
                  hi === i && 'bg-surface-hover',
                  it.danger ? 'text-danger' : 'text-fg',
                )}
              >
                {it.icon && <span className="grid w-4 place-items-center text-fg-muted">{it.icon}</span>}
                <span className="flex-1 truncate">{it.label}</span>
                {it.active && <span className="size-1.5 rounded-full bg-accent" />}
                {it.hint && <span className="text-fg-subtle">{it.hint}</span>}
              </button>
            ),
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* --------------------------------- overlays -------------------------------- */

export function Drawer({ open, onClose, children, width = 460 }: { open: boolean; onClose: () => void; children: ReactNode; width?: number }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-40 bg-black/30"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.aside
            className="fixed right-0 top-0 bottom-0 z-50 flex max-w-full flex-col border-l border-line bg-surface shadow-lg"
            style={{ width }}
            initial={{ x: 40, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 40, opacity: 0, transition: { duration: 0.15 } }}
            transition={{ duration: 0.35, ease: EASE }}
          >
            {children}
          </motion.aside>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Modal({
  open,
  onClose,
  children,
  width = 520,
  top = false,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  width?: number;
  top?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) onClose();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={cx('fixed inset-0 z-50 flex justify-center bg-black/40 p-4', top ? 'items-start pt-[12vh]' : 'items-center')}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            className="w-full overflow-hidden rounded-xl border border-line bg-surface shadow-lg"
            style={{ maxWidth: width }}
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.1 } }}
            transition={{ duration: 0.3, ease: EASE }}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function Toasts() {
  const list = useToasts();
  return createPortal(
    <div className="fixed bottom-4 left-1/2 z-[70] flex -translate-x-1/2 flex-col items-center gap-2 max-md:bottom-20">
      <AnimatePresence>
        {list.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, transition: { duration: 0.15 } }}
            transition={{ duration: 0.3, ease: EASE }}
            className="flex items-center gap-3 rounded-lg border border-line-strong bg-surface-2 py-2 pl-3.5 pr-1.5 text-[13.5px] shadow-lg"
          >
            <span className="max-w-[340px] truncate">{t.text}</span>
            {t.undo && (
              <button
                className="rounded-md px-2 h-7 font-medium text-accent hover:bg-accent-soft"
                onClick={() => {
                  t.undo!();
                  dismissToast(t.id);
                }}
              >
                Undo
              </button>
            )}
            <IconButton onClick={() => dismissToast(t.id)} aria-label="Dismiss">
              <X size={14} />
            </IconButton>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  );
}

export function Progress({ value, color = 'var(--accent)', className }: { value: number; color?: string; className?: string }) {
  return (
    <div className={cx('h-1 overflow-hidden rounded-full bg-neutral-soft', className)}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={false}
        animate={{ width: `${Math.round(value * 100)}%` }}
        transition={{ duration: 0.6, ease: EASE }}
      />
    </div>
  );
}

/** Text that turns into an input on click; commits on Enter/blur. */
export function InlineEdit({
  value,
  onSave,
  className,
  inputClassName,
  placeholder,
  editing: editingProp,
  onEditingChange,
}: {
  value: string;
  onSave: (v: string) => void;
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  editing?: boolean;
  onEditingChange?: (v: boolean) => void;
}) {
  const [own, setOwn] = useState(false);
  const editing = editingProp ?? own;
  const setEditing = (v: boolean) => (onEditingChange ? onEditingChange(v) : setOwn(v));
  const [draft, setDraft] = useState(value);
  const cancelled = useRef(false);
  useEffect(() => {
    cancelled.current = false;
    if (editing) setDraft(value);
  }, [editing, value]);
  if (!editing)
    return (
      <span className={className} onClick={() => setEditing(true)}>
        {value || <span className="text-fg-subtle">{placeholder}</span>}
      </span>
    );
  return (
    <input
      autoFocus
      value={draft}
      placeholder={placeholder}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (!cancelled.current && draft.trim() && draft !== value) onSave(draft.trim());
        setEditing(false);
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') {
          cancelled.current = true;
          setEditing(false);
        }
      }}
      className={cx('w-full bg-transparent outline-none', inputClassName)}
    />
  );
}
