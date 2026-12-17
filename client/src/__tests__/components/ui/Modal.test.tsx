import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Modal } from '../../../components/ui/Modal';

function Harness() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Открыть
      </button>
      <Modal open={open} title="Тест" onClose={() => setOpen(false)}>
        <button type="button">Внутри</button>
      </Modal>
    </>
  );
}

function NestedHarness() {
  const [outer, setOuter] = useState(true);
  const [inner, setInner] = useState(true);

  return (
    <>
      <Modal open={outer} title="Внешний" onClose={() => setOuter(false)}>
        <button type="button">Снаружи</button>
      </Modal>
      <Modal open={inner} title="Внутренний" onClose={() => setInner(false)}>
        <button type="button">Внутри</button>
      </Modal>
    </>
  );
}

// Модалка открывается, закрывается по Esc и возвращает фокус инициатору.
test('открывается, закрывается по Esc и возвращает фокус', async () => {
  render(<Harness />);
  const opener = screen.getByRole('button', { name: 'Открыть' });

  await userEvent.click(opener);
  expect(screen.getByRole('dialog', { name: 'Тест' })).toBeInTheDocument();

  fireEvent.keyDown(document, { key: 'Escape' });

  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Тест' })).not.toBeInTheDocument();
  });
  expect(document.activeElement).toBe(opener);
});

// Клик по backdrop закрывает модалку, клик внутри — нет; блокировка скролла снимается.
test('закрывается по клику на backdrop, но не по клику внутри', async () => {
  render(<Harness />);
  await userEvent.click(screen.getByRole('button', { name: 'Открыть' }));

  fireEvent.mouseDown(screen.getByRole('button', { name: 'Внутри' }));
  expect(screen.getByRole('dialog', { name: 'Тест' })).toBeInTheDocument();

  const backdrop = document.querySelector('.modal-backdrop') as HTMLElement;
  fireEvent.mouseDown(backdrop);

  await waitFor(() => {
    expect(screen.queryByRole('dialog', { name: 'Тест' })).not.toBeInTheDocument();
  });
  expect(document.body.style.overflow).toBe('');
});

// Esc закрывает только верхний диалог из вложенных.
test('Esc закрывает только верхний из вложенных диалогов', () => {
  render(<NestedHarness />);

  expect(screen.getByRole('dialog', { name: 'Внешний' })).toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'Внутренний' })).toBeInTheDocument();

  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: 'Внутренний' })).not.toBeInTheDocument();
  expect(screen.getByRole('dialog', { name: 'Внешний' })).toBeInTheDocument();

  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog', { name: 'Внешний' })).not.toBeInTheDocument();
});
