import React, { useState } from 'react';
import TimeSheet from './TimeSheet';

// Touch screens get the app's own time picker; a mouse and keyboard keep the browser's field,
// where the time can be typed.
const usesTouch = () => !!window.matchMedia?.('(any-pointer: coarse)').matches;

export default function DeadlineField({ value, onChange }) {
  const [touch] = useState(usesTouch);
  const [picking, setPicking] = useState(false);
  const box = 'mt-4 flex w-full items-center justify-between gap-4 rounded-2xl bg-zinc-900 px-4 py-4 ring-1 ring-white/10';
  const caption = <span className="text-sm font-medium uppercase tracking-widest text-zinc-400">Deadline</span>;

  if (touch) {
    return (
      <>
        <button type="button" aria-label={`Deadline: ${value}`} aria-haspopup="dialog" onClick={() => setPicking(true)} className={`${box} text-left hover:ring-white/25`}>
          {caption}
          <span className="text-2xl font-medium tabular-nums text-zinc-100">{value}</span>
        </button>
        {picking && (
          <TimeSheet title="Deadline" value={value} onClose={() => setPicking(false)}
            onSave={(clock) => { onChange(clock); setPicking(false); }} />
        )}
      </>
    );
  }
  return (
    <label className={box}>
      {caption}
      <input type="time" aria-label="Deadline" value={value} required
        onChange={(event) => event.target.value && onChange(event.target.value)}
        className="min-w-0 rounded-lg bg-transparent text-xl font-medium tabular-nums text-zinc-100 focus:outline-none focus:ring-1 focus:ring-lime-300/60 [color-scheme:dark]" />
    </label>
  );
}
