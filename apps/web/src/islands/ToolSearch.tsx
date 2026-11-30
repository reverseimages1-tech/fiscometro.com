import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { createSearchIndex } from '@fiscometro/calc-core';
import { cx } from '../lib/ui';
import { SearchIcon } from '../components/ui/icons';

export interface SearchableTool {
  name: string;
  path: string;
  description: string;
  category: string;
  keywords: string[];
  live: boolean;
}

/**
 * Header tool search: button + modal dialog, also opened with Ctrl+K / ⌘K (spec §4, §6 #10).
 * Runs entirely in the browser; queries are never sent anywhere.
 */
export default function ToolSearch({ tools }: { tools: SearchableTool[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [shortcut, setShortcut] = useState('Ctrl K');

  const index = useMemo(
    () => createSearchIndex(tools, (t) => [t.name, t.description, ...t.keywords]),
    [tools],
  );
  const results = query.trim() ? index.search(query, 8) : tools;
  const activeTool = results[active];

  function open() {
    setQuery('');
    setActive(0);
    dialogRef.current?.showModal();
    inputRef.current?.focus();
  }

  function close() {
    dialogRef.current?.close();
  }

  function go(tool: SearchableTool | undefined) {
    if (tool?.live) window.location.href = tool.path;
  }

  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setShortcut('⌘K');
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialogRef.current?.open) close();
        else open();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (activeTool) {
      document.getElementById(`ts-opt-${active}`)?.scrollIntoView({ block: 'nearest' });
    }
  }, [active]);

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      go(activeTool);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-haspopup="dialog"
        // Icon on phones and at lg (where the nav needs the room); full pill at md and xl+.
        // The label text stays in the DOM (sr-only when hidden) so the name matches what is shown.
        class="inline-flex size-11 shrink-0 items-center justify-center gap-2 rounded-input whitespace-nowrap text-ink hover:bg-primary/10 hover:text-primary md:h-10 md:w-64 md:justify-start md:border md:border-border-strong md:bg-bg md:px-3 md:text-muted lg:size-11 lg:justify-center lg:border-0 lg:bg-transparent lg:px-0 lg:text-ink xl:h-10 xl:w-72 xl:justify-start xl:border xl:bg-bg xl:px-3 xl:text-muted"
      >
        <SearchIcon />
        <span class="sr-only text-sm md:not-sr-only lg:sr-only xl:not-sr-only">
          Cerca uno strumento…
        </span>
        <kbd
          aria-hidden="true"
          class="ml-auto hidden rounded border border-border px-1.5 font-sans text-xs text-muted md:inline lg:hidden xl:inline"
        >
          {shortcut}
        </kbd>
      </button>

      <dialog
        ref={dialogRef}
        aria-label="Cerca uno strumento"
        class="mx-auto mt-[10vh] w-[calc(100%-2rem)] max-w-xl rounded-card border border-border bg-surface p-0 text-ink shadow-card backdrop:bg-black/40"
        onClick={(e) => {
          if (e.target === dialogRef.current) close(); // click on the backdrop
        }}
      >
        <div class="flex items-center gap-2 border-b border-border px-4">
          <SearchIcon class="size-5 text-muted" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-label="Cerca uno strumento"
            aria-expanded="true"
            aria-controls="ts-list"
            aria-autocomplete="list"
            aria-activedescendant={activeTool ? `ts-opt-${active}` : undefined}
            autoComplete="off"
            spellcheck={false}
            placeholder="Es. codice fiscale, IVA, TFR…"
            class="h-14 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-muted"
            value={query}
            onInput={(e) => {
              setQuery(e.currentTarget.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
          <button
            type="button"
            onClick={close}
            class="rounded border border-border px-1.5 text-xs text-muted hover:text-ink"
          >
            Esc
          </button>
        </div>

        <ul
          id="ts-list"
          role="listbox"
          aria-label="Strumenti"
          class="max-h-[60vh] overflow-auto p-2"
        >
          {results.length === 0 ? (
            <li role="presentation" class="px-3 py-6 text-center text-sm text-muted">
              Nessuno strumento trovato.
            </li>
          ) : (
            results.map((tool, i) => (
              <li
                key={tool.path}
                id={`ts-opt-${i}`}
                role="option"
                aria-selected={i === active}
                aria-disabled={!tool.live || undefined}
                class={cx(
                  'flex cursor-pointer items-start justify-between gap-3 rounded-input px-3 py-2.5',
                  i === active && 'bg-primary/10',
                )}
                onClick={() => go(tool)}
                onMouseMove={() => setActive(i)}
              >
                <span>
                  <span class={cx('block font-semibold', tool.live ? 'text-ink' : 'text-muted')}>
                    {tool.name}
                  </span>
                  <span class="block text-sm text-muted">{tool.description}</span>
                </span>
                <span class="shrink-0 pt-0.5 text-xs font-medium text-muted">
                  {tool.live ? tool.category : 'in arrivo'}
                </span>
              </li>
            ))
          )}
        </ul>
      </dialog>
    </>
  );
}
