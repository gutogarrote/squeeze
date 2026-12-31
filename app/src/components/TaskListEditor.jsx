import React, { useEffect, useRef } from 'react';
import { makeId } from '../lib/storage';
import { LIMITS } from '../lib/routineLink';
import { normalizeTaskTypes, taskType } from '../lib/taskTypes';

const clampMinutes = (m) => Math.min(LIMITS.taskMinutes, Math.max(1, Math.round(m) || 1));

// The − and + buttons move 1 minute at a time up to 10 minutes and 5 at a time from there,
// landing on multiples of 5 (12 → 15 with +, 12 → 10 with −).
const STEP_LIMIT = 10;
export function stepMinutes(minutes, direction) {
  const m = clampMinutes(Number(minutes) || 0);
  if (direction > 0) return clampMinutes(m < STEP_LIMIT ? m + 1 : (Math.floor(m / 5) + 1) * 5);
  if (m <= STEP_LIMIT) return clampMinutes(m - 1);
  return clampMinutes(Math.max(STEP_LIMIT, (Math.ceil(m / 5) - 1) * 5));
}

function IconButton({ label, onClick, disabled, children, className = '' }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-lg text-zinc-300 hover:bg-white/10 disabled:opacity-25 ${className}`}>
      {children}
    </button>
  );
}

// Editable list of tasks: [{ key, id?, name, minutes }]. Used by the planner and by the
// edit mode during a run.
export default function TaskListEditor({ items, onChange, newMinutes = 15, bufferReserved = false }) {
  const focusKey = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!focusKey.current) return;
    const input = listRef.current?.querySelector(`[data-key="${focusKey.current}"]`);
    focusKey.current = null;
    input?.focus();
  });

  // The keyboard's arrow (Enter) walks name → minutes → next name, and past the last task it
  // creates another, so a whole list can be typed without leaving the keyboard.
  const onEnter = (action) => (e) => {
    // keyCode 229 is an Enter that only confirms text being composed (e.g. Japanese). On
    // Android isComposing stays true while typing any word, so it cannot be used here.
    if (e.key !== 'Enter' || e.keyCode === 229) return;
    e.preventDefault();
    action(e.currentTarget);
  };
  const focusMinutes = (key) => listRef.current?.querySelector(`[data-minutes-key="${key}"]`)?.focus();
  const afterMinutes = (index) => (input) => {
    if (index < items.length - 1) listRef.current?.querySelector(`[data-key="${items[index + 1].key}"]`)?.focus();
    else if (items.length < LIMITS.tasks) add();
    else input.blur();
  };

  const update = (key, patch) => onChange(items.map((t) => (t.key === key ? { ...t, ...patch } : t)));
  const move = (index, by) => {
    const next = items.slice();
    const [t] = next.splice(index, 1);
    next.splice(index + by, 0, t);
    onChange(next);
  };
  const remove = (key) => onChange(items.filter((t) => t.key !== key));
  const add = () => {
    const key = makeId('k');
    focusKey.current = key;
    onChange([...items, { key, name: '', minutes: newMinutes }]);
  };

  return (
    <div>
      <ol ref={listRef} className="space-y-2">
        {items.map((t, i) => {
          const label = t.name.trim() || `tarefa ${i + 1}`;
          return (
            <li key={t.key} className="rounded-xl bg-zinc-900 px-2 pb-1 pt-1 ring-1 ring-white/5">
              <input
                data-key={t.key}
                aria-label={`Nome da tarefa ${i + 1}`}
                value={t.name}
                maxLength={LIMITS.nameLength}
                placeholder="Nome da tarefa"
                // "go" shows an arrow and sends Enter; "next" would move focus natively, unseen by us.
                enterKeyHint="go"
                onKeyDown={onEnter(() => focusMinutes(t.key))}
                onChange={(e) => update(t.key, { name: e.target.value })}
                className="w-full scroll-mb-48 rounded-lg bg-transparent px-2 py-2 text-base text-zinc-100 placeholder:text-zinc-600 focus:bg-white/5 focus:outline-none"
              />
              <div className="flex gap-4 px-2 pb-2 text-sm text-zinc-400">
                <label className="flex min-h-9 items-center gap-2">
                  <input type="checkbox" checked={taskType(t) === 'fixed'} aria-label={`Fixo: ${label}`}
                    className="h-4 w-4 accent-lime-300"
                    onChange={(e) => update(t.key, { type: e.target.checked ? 'fixed' : undefined })} />
                  Fixo
                </label>
                <label className="flex min-h-9 items-center gap-2">
                  <input type="checkbox" checked={taskType(t) === 'buffer'} aria-label={`Folga: ${label}`}
                    disabled={taskType(t) !== 'buffer' && (bufferReserved || items.some((item) => taskType(item) === 'buffer'))}
                    className="h-4 w-4 accent-lime-300 disabled:opacity-30"
                    onChange={(e) => update(t.key, { type: e.target.checked ? 'buffer' : undefined })} />
                  Folga
                </label>
              </div>
              <div className="flex items-center gap-1">
                <IconButton label={`Subir ${label}`} disabled={i === 0} onClick={() => move(i, -1)} className="text-sm">▲</IconButton>
                <IconButton label={`Descer ${label}`} disabled={i === items.length - 1} onClick={() => move(i, 1)} className="text-sm">▼</IconButton>
                <span className="flex-1" />
                <IconButton label={`Menos minutos em ${label}`} disabled={clampMinutes(Number(t.minutes)) <= 1} onClick={() => update(t.key, { minutes: stepMinutes(t.minutes, -1) })}>−</IconButton>
                <label className="flex items-baseline gap-1 tabular-nums">
                  <input
                    type="number"
                    inputMode="numeric"
                    data-minutes-key={t.key}
                    enterKeyHint="go"
                    // Selected on focus: typing replaces the suggested minutes.
                    onFocus={(e) => e.target.select()}
                    onKeyDown={onEnter(afterMinutes(i))}
                    min={1}
                    max={LIMITS.taskMinutes}
                    aria-label={`Minutos de ${label}`}
                    value={t.minutes}
                    onChange={(e) => update(t.key, { minutes: e.target.value === '' ? '' : Number(e.target.value) })}
                    onBlur={() => update(t.key, { minutes: clampMinutes(t.minutes) })}
                    className="w-14 scroll-mb-32 rounded-lg bg-white/5 py-1.5 text-center text-base text-zinc-100 focus:outline-none focus:ring-1 focus:ring-lime-300/60"
                  />
                  <span className="text-xs text-zinc-500">min</span>
                </label>
                <IconButton label={`Mais minutos em ${label}`} onClick={() => update(t.key, { minutes: stepMinutes(t.minutes, 1) })}>+</IconButton>
                <IconButton label={`Remover ${label}`} onClick={() => remove(t.key)} className="ml-1 text-zinc-500 hover:text-rose-300">×</IconButton>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 px-1 text-xs text-zinc-500">Fixo mantém a duração. Folga absorve atrasos antes das outras tarefas; só pode haver uma por rotina.</p>
      <button type="button" onClick={add} disabled={items.length >= LIMITS.tasks}
        className="mt-3 w-full rounded-xl border border-dashed border-white/15 py-3 text-sm font-medium text-zinc-400 hover:border-lime-300/50 hover:text-lime-200 disabled:opacity-40">
        + Adicionar tarefa
      </button>
    </div>
  );
}

// Final, valid tasks from editor items.
export function cleanItems(items) {
  return normalizeTaskTypes(items.map((t, i) => ({ ...t, name: t.name.trim() || `Tarefa ${i + 1}`, minutes: clampMinutes(Number(t.minutes)) })));
}
