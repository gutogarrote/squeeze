import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import Sheet, { Button } from './Sheet';

const pad = (n) => String(n).padStart(2, '0');
const range = (length, step = 1) => Array.from({ length }, (_, i) => i * step);
const HOURS = range(24);
const MINUTES = range(12, 5);

// Picks a time of day (24 h) by touch: the hour, then the minutes in steps of 5, with − and +
// for the exact minute. It replaces the system clock dialog, whose buttons run off the
// screen on some phones. Rendered on the body so it covers a sheet it was opened from.
export default function TimeSheet({ title, value, onSave, onClose }) {
  const [initialHour, initialMinute] = value.split(':').map(Number);
  const [hour, setHour] = useState(initialHour);
  const [minute, setMinute] = useState(initialMinute);
  const [part, setPart] = useState('hour');
  const picksHour = part === 'hour';

  const segment = (name, label, number) => (
    <button type="button" aria-label={`${label}: ${pad(number)}`} aria-pressed={part === name} onClick={() => setPart(name)}
      className={`rounded-2xl px-4 py-2 text-6xl font-semibold tabular-nums ${part === name ? 'bg-lime-300/15 text-lime-200 ring-1 ring-lime-300/40' : 'text-zinc-400'}`}>
      {pad(number)}
    </button>
  );
  const option = (number, selected, onClick, label) => (
    <button key={number} type="button" aria-label={label} aria-pressed={selected} onClick={onClick}
      className={`h-11 min-w-0 rounded-xl text-base font-medium tabular-nums ${selected ? 'bg-lime-300 text-zinc-950' : 'bg-white/5 text-zinc-200 hover:bg-white/10'}`}>
      {pad(number)}
    </button>
  );

  return createPortal(
    <Sheet title={title} onClose={onClose}
      footer={(
        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" className="min-w-0" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" className="min-w-0" onClick={() => onSave(`${pad(hour)}:${pad(minute)}`)}>Definir</Button>
        </div>
      )}>
      <div className="flex items-center justify-center gap-1 pb-4 pt-1">
        {segment('hour', 'Hora', hour)}
        <span aria-hidden="true" className="text-5xl font-semibold text-zinc-600">:</span>
        {segment('minute', 'Minutos', minute)}
      </div>
      {/* Same height for both steps, so the buttons below do not move. */}
      <div className="min-h-[12.5rem]">
        {picksHour ? (
          <div role="group" aria-label="Hora" className="grid grid-cols-6 gap-2">
            {HOURS.map((h) => option(h, h === hour, () => { setHour(h); setPart('minute'); }, `${h} h`))}
          </div>
        ) : (
          <div role="group" aria-label="Minutos">
            <div className="grid grid-cols-4 gap-2">
              {MINUTES.map((m) => option(m, m === minute, () => setMinute(m), `${m} min`))}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button className="min-w-0 py-2" aria-label="Menos 1 minuto" onClick={() => setMinute((m) => (m + 59) % 60)}>− 1 min</Button>
              <Button className="min-w-0 py-2" aria-label="Mais 1 minuto" onClick={() => setMinute((m) => (m + 1) % 60)}>+ 1 min</Button>
            </div>
          </div>
        )}
      </div>
    </Sheet>,
    document.body,
  );
}
