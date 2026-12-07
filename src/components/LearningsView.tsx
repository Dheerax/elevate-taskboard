import { ExternalLink, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { act, getData, useData } from '../lib/store';
import { relTime } from '../lib/dates';
import { BOOKS, STATUSES, type Book, type Note } from '../types';
import { Button, cx, IconButton, StatusIcon } from './ui';

export function LearningsView() {
  const d = useData();
  const [book, setBook] = useState<Book>(() => BOOKS.find((b) => getData().notes.some((n) => n.book === b.id))?.id ?? 'AI_Fin');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<string | null>(null);

  const notes = useMemo(
    () =>
      d.notes
        .filter((n) => n.book === book)
        .filter((n) => !q || (n.title + ' ' + n.topic + ' ' + n.body).toLowerCase().includes(q.toLowerCase())),
    [d.notes, book, q],
  );
  const current = d.notes.find((n) => n.id === sel && n.book === book) ?? null;

  useEffect(() => {
    if (!current && notes[0] && window.innerWidth >= 900) setSel(notes[0].id);
  }, [book, current, notes]);

  const add = () => {
    const id = act.addNote(book, '');
    setSel(id);
    requestAnimationFrame(() => document.getElementById('note-title')?.focus());
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="px-6 pt-5 pb-4 max-md:px-4">
        <div className="text-[12.5px] text-fg-subtle">Notebook</div>
        <div className="mt-0.5 flex flex-wrap items-center gap-3">
          <h1 className="text-[22px] font-semibold tracking-[-0.025em]">Learnings</h1>
          <Button variant="primary" className="ml-auto" onClick={add}>
            <Plus size={15} /> New note
          </Button>
        </div>
        <div className="mt-4 flex gap-1 overflow-x-auto">
          {BOOKS.map((b) => {
            const n = d.notes.filter((x) => x.book === b.id).length;
            return (
              <button
                key={b.id}
                onClick={() => {
                  setBook(b.id);
                  setSel(null);
                }}
                className={cx(
                  'flex h-8 shrink-0 items-center gap-2 rounded-md border px-3 text-[13px] font-medium',
                  book === b.id ? 'border-line-strong bg-surface text-fg shadow-sm' : 'border-transparent text-fg-muted hover:bg-surface-hover',
                )}
              >
                {b.label}
                <span className="tnum text-fg-subtle">{n}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-[340px_1fr] gap-3 px-6 pb-6 max-[900px]:grid-cols-1 max-md:px-4 max-md:pb-24">
        {/* list */}
        <div className={cx('flex min-h-0 flex-col rounded-xl border border-line bg-surface', current && 'max-[900px]:hidden')}>
          <label className="flex h-11 shrink-0 items-center gap-2 border-b border-line px-3">
            <Search size={14} className="text-fg-subtle" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search notes"
              className="flex-1 bg-transparent text-[13.5px] outline-none placeholder:text-fg-subtle"
            />
          </label>
          <div className="min-h-0 flex-1 overflow-y-auto p-1.5">
            {notes.map((n) => (
              <button
                key={n.id}
                onClick={() => setSel(n.id)}
                className={cx('flex w-full gap-2.5 rounded-md px-2.5 py-2 text-left', sel === n.id ? 'bg-surface-2' : 'hover:bg-surface-hover')}
              >
                <span className="mt-0.5">
                  <StatusIcon status={n.status} size={15} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-medium">{n.title || 'Untitled'}</span>
                  <span className="mt-0.5 block truncate text-[12.5px] text-fg-subtle">
                    {n.topic && <span className="text-fg-muted">{n.topic} · </span>}
                    {n.body ? n.body.split('\n')[0] : relTime(n.updatedAt)}
                  </span>
                </span>
              </button>
            ))}
            {notes.length === 0 && (
              <div className="px-3 py-10 text-center text-[13.5px] text-fg-subtle">
                {q ? 'No notes match.' : 'No notes in this book yet.'}
                {!q && (
                  <div className="mt-3">
                    <Button onClick={add}>
                      <Plus size={14} /> Write the first one
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* editor */}
        <div className={cx('min-h-0 rounded-xl border border-line bg-surface', !current && 'max-[900px]:hidden')}>
          {current ? (
            <Editor key={current.id} note={current} onBack={() => setSel(null)} onDeleted={() => setSel(null)} />
          ) : (
            <div className="grid h-full place-items-center p-10 text-center text-[14px] text-fg-subtle">
              Pick a note on the left, or start a new one.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Editor({ note, onBack, onDeleted }: { note: Note; onBack: () => void; onDeleted: () => void }) {
  const [title, setTitle] = useState(note.title);
  const [topic, setTopic] = useState(note.topic);
  const [body, setBody] = useState(note.body);
  const [link, setLink] = useState(note.link ?? '');

  // autosave shortly after typing stops, and flush when switching notes
  const latest = useRef({ title, topic, body, link, note });
  latest.current = { title, topic, body, link, note };
  const flush = () => {
    const v = latest.current;
    const fresh = getData().notes.find((n) => n.id === v.note.id);
    if (fresh && (v.title !== fresh.title || v.topic !== fresh.topic || v.body !== fresh.body || v.link !== (fresh.link ?? '')))
      act.updateNote(fresh.id, { title: v.title, topic: v.topic, body: v.body, link: v.link || undefined });
  };
  useEffect(() => {
    const id = setTimeout(flush, 400);
    return () => clearTimeout(id);
  }, [title, topic, body, link]);
  useEffect(() => flush, []);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-11 shrink-0 items-center gap-1 border-b border-line px-3">
        <button onClick={onBack} className="mr-1 text-[13px] text-fg-muted hover:text-fg min-[900px]:hidden">
          ← Notes
        </button>
        {STATUSES.filter((s) => s !== 'Blocked' && s !== 'To Delegate').map((s) => (
          <button
            key={s}
            onClick={() => act.updateNote(note.id, { status: s })}
            className={cx(
              'inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[12.5px] font-medium',
              note.status === s ? 'bg-surface-2 text-fg' : 'text-fg-muted hover:bg-surface-hover',
            )}
          >
            <StatusIcon status={s} size={13} />
            <span className="max-sm:hidden">{s}</span>
          </button>
        ))}
        <span className="ml-auto text-[12px] text-fg-subtle max-sm:hidden">Saved {relTime(note.updatedAt)}</span>
        <IconButton
          aria-label="Delete note"
          className="hover:text-danger"
          onClick={() => {
            act.deleteNote(note.id);
            onDeleted();
          }}
        >
          <Trash2 size={14} />
        </IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
        <input
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Topic, e.g. Marketing with AI"
          className="w-full bg-transparent text-[13px] font-medium text-accent outline-none placeholder:text-fg-subtle"
        />
        <input
          id="note-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          className="mt-1 w-full bg-transparent text-[22px] font-semibold tracking-[-0.02em] outline-none placeholder:text-fg-subtle"
        />
        <div className="mt-3 flex items-center gap-2">
          <input
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="Link (course, video, article)"
            className="h-8 flex-1 rounded-md border border-line bg-surface-2 px-2.5 text-[13px] outline-none placeholder:text-fg-subtle focus:border-line-strong"
          />
          {/^https?:\/\//.test(link) && (
            <a href={link} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[13px] text-accent hover:bg-accent-soft">
              Open <ExternalLink size={13} />
            </a>
          )}
        </div>
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What did you learn? Key points, prompts that worked, next steps…"
          className="mt-4 min-h-[50vh] w-full resize-none bg-transparent text-[15px] leading-[25px] outline-none placeholder:text-fg-subtle"
        />
      </div>
    </div>
  );
}
