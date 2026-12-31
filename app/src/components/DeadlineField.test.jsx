import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { vi } from 'vitest';
import DeadlineField from './DeadlineField';
import Sheet from './Sheet';

const touch = (matches) => vi.stubGlobal('matchMedia', (query) => ({ matches: matches && query === '(any-pointer: coarse)' }));
const pick = (name) => fireEvent.click(screen.getByRole('button', { name }));
afterEach(() => { vi.unstubAllGlobals(); });

test('on touch screens the hour, then the minutes are picked, and Definir confirms', () => {
  touch(true);
  const onChange = vi.fn();
  render(<DeadlineField value="15:00" onChange={onChange} />);
  pick('Deadline: 15:00');
  expect(within(screen.getByRole('group', { name: 'Hora' })).getAllByRole('button')).toHaveLength(24);
  expect(screen.getByRole('button', { name: '15 h' })).toHaveAttribute('aria-pressed', 'true');
  pick('7 h');
  pick('30 min');
  pick('Mais 1 minuto');
  expect(onChange).not.toHaveBeenCalled();
  pick('Definir');
  expect(onChange).toHaveBeenCalledExactlyOnceWith('07:31');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('minutes wrap without changing the hour, and cancelling keeps the time', () => {
  touch(true);
  const onChange = vi.fn();
  render(<DeadlineField value="00:00" onChange={onChange} />);
  pick('Deadline: 00:00');
  pick('Minutos: 00');
  pick('Menos 1 minuto');
  expect(screen.getByRole('button', { name: 'Hora: 00' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Minutos: 59' })).toBeInTheDocument();
  pick('Cancelar');
  expect(onChange).not.toHaveBeenCalled();
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('Escape closes only the picker, not the sheet it was opened from', () => {
  touch(true);
  const onClose = vi.fn();
  render(<Sheet title="Editar" onClose={onClose}><DeadlineField value="10:00" onChange={() => {}} /></Sheet>);
  pick('Deadline: 10:00');
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: 'Deadline' })).not.toBeInTheDocument();
  expect(onClose).not.toHaveBeenCalled();
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledOnce();
});

test('with a mouse and keyboard the time is typed in the browser field', () => {
  touch(false);
  const onChange = vi.fn();
  render(<DeadlineField value="15:00" onChange={onChange} />);
  fireEvent.change(screen.getByLabelText('Deadline'), { target: { value: '16:45' } });
  expect(onChange).toHaveBeenCalledWith('16:45');
});
