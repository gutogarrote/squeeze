import React, { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import TaskListEditor, { stepMinutes } from './TaskListEditor';

test('minus and plus move by 1 minute up to 10 and by 5 from there, on multiples of 5', () => {
  const up = (m) => stepMinutes(m, 1);
  const down = (m) => stepMinutes(m, -1);
  expect([1, 5, 9, 10, 12, 15, 58].map(up)).toEqual([2, 6, 10, 15, 15, 20, 60]);
  expect([2, 9, 10, 11, 12, 15, 20, 58].map(down)).toEqual([1, 8, 9, 10, 10, 10, 15, 55]);
  expect(down(1)).toBe(1);
  expect(up(720)).toBe(720);
  expect(up('')).toBe(2);
});

function Editor({ initial }) {
  const [items, setItems] = useState(initial);
  return <TaskListEditor items={items} onChange={setItems} />;
}
// eslint-disable-next-line testing-library/no-node-access -- the test types wherever the focus is, like a keyboard
const enter = (extra) => fireEvent.keyDown(document.activeElement, { key: 'Enter', keyCode: 13, ...extra });
// eslint-disable-next-line testing-library/no-node-access -- the test types wherever the focus is, like a keyboard
const type = (value) => fireEvent.change(document.activeElement, { target: { value } });
const name = (n) => screen.getByLabelText(`Nome da tarefa ${n}`);

test('a list can be created using only the keyboard', () => {
  render(<Editor initial={[]} />);
  fireEvent.click(screen.getByRole('button', { name: '+ Adicionar tarefa' }));
  expect(name(1)).toHaveFocus();
  type('Banho');
  enter();
  expect(screen.getByLabelText('Minutos de Banho')).toHaveFocus();
  type('8');
  enter();
  expect(name(2)).toHaveFocus();
  type('Café');
  // Android reports a word being typed as composing; the arrow still works.
  enter({ isComposing: true });
  expect(screen.getByLabelText('Minutos de Café')).toHaveFocus();
  enter();
  expect(name(3)).toHaveFocus();
  expect(screen.getByLabelText('Minutos de Banho')).toHaveValue(8);
  expect(screen.getByLabelText('Minutos de Café')).toHaveValue(15);
});

test('in the middle of the list the arrow goes to the next task; confirming composed text stays', () => {
  render(<Editor initial={[{ key: 'a', name: 'A', minutes: 5 }, { key: 'b', name: 'B', minutes: 5 }]} />);
  name(1).focus();
  enter({ keyCode: 229 });
  expect(name(1)).toHaveFocus();
  enter();
  enter();
  expect(name(2)).toHaveFocus();
  expect(screen.queryByLabelText('Nome da tarefa 3')).not.toBeInTheDocument();
});

test('at 100 tasks no more are created', () => {
  const full = Array.from({ length: 100 }, (_, i) => ({ key: `k${i}`, name: `T${i}`, minutes: 1 }));
  render(<Editor initial={full} />);
  expect(screen.getByRole('button', { name: '+ Adicionar tarefa' })).toBeDisabled();
  screen.getByLabelText('Minutos de T99').focus();
  enter();
  expect(screen.queryByLabelText('Nome da tarefa 101')).not.toBeInTheDocument();
  expect(document.body).toHaveFocus();
});
