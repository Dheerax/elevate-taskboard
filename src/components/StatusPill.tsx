import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { ALL_STATUSES, STATUS_META, type TaskStatus } from '../types';

interface StatusPillProps {
  status: TaskStatus;
  onChange: (next: TaskStatus) => void;
  isDark: boolean;
  compact?: boolean;
}

export const StatusPill: React.FC<StatusPillProps> = ({
  status,
  onChange,
  isDark,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const meta = STATUS_META[status];

  const updatePosition = () => {
    const el = btnRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const menuHeight = 232;
    const menuWidth = 176;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < menuHeight && rect.top > menuHeight;
    const left = Math.min(
      Math.max(12, rect.left),
      window.innerWidth - menuWidth - 12
    );
    setCoords({
      top: openUp ? rect.top - 6 : rect.bottom + 6,
      left,
      openUp,
    });
  };

  useEffect(() => {
    if (!open) return;
    updatePosition();
    const handleOutside = (e: MouseEvent) => {
      if (
        menuRef.current?.contains(e.target as Node) ||
        btnRef.current?.contains(e.target as Node)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleScroll = () => setOpen(false);

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className={`inline-flex items-center gap-1.5 rounded-full border font-medium transition-all duration-150 cursor-pointer select-none ${
          compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
        } ${isDark ? meta.pillDark : meta.pillLight} hover:brightness-95 active:scale-[0.98]`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span
          className="h-1.5 w-1.5 rounded-full shrink-0"
          style={{ backgroundColor: meta.dot }}
        />
        <span className="truncate">{meta.short}</span>
        <ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              transform: coords.openUp ? 'translateY(-100%)' : undefined,
              zIndex: 9999,
            }}
            className="w-44 rounded-xl p-1.5 surface-elevated animate-[fadeIn_120ms_ease-out]"
          >
            {ALL_STATUSES.map((opt) => {
              const optMeta = STATUS_META[opt];
              const active = opt === status;
              return (
                <button
                  key={opt}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--brand-emerald-soft)] text-[var(--text-primary)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: optMeta.dot }}
                    />
                    {optMeta.label}
                  </span>
                  {active && <Check className="h-3.5 w-3.5 text-[var(--brand-emerald)]" />}
                </button>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
};
