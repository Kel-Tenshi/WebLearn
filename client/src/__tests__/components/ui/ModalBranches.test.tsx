import React, { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Modal } from '../../../components/ui/Modal';

describe('Modal: дополнительные ветки', () => {
  test('удерживает фокус по Tab и Shift+Tab внутри диалога', () => {
    // В jsdom offsetParent всегда null — имитируем видимые элементы
    const offsetParentSpy = jest
      .spyOn(HTMLElement.prototype, 'offsetParent', 'get')
      .mockReturnValue(document.body);

    render(
      <Modal open onClose={jest.fn()} title="Фокус">
        <button type="button">Первый</button>
        <button type="button">Последний</button>
      </Modal>
    );

    const close = screen.getByRole('button', { name: 'Закрыть' });
    const firstBody = screen.getByRole('button', { name: 'Первый' });
    const last = screen.getByRole('button', { name: 'Последний' });

    // При открытии фокус уходит на первый элемент тела
    expect(document.activeElement).toBe(firstBody);

    // Прочие клавиши и Tab из середины не меняют фокус
    fireEvent.keyDown(document, { key: 'a' });
    firstBody.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(firstBody);

    close.focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(last);

    last.focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(close);

    offsetParentSpy.mockRestore();
  });

  test('без фокусируемых элементов и заголовка не падает по Tab и имеет aria-label', () => {
    render(
      <Modal open onClose={jest.fn()}>
        <span>Только текст</span>
      </Modal>
    );

    expect(screen.getByRole('dialog', { name: 'Диалог' })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Tab' });
  });

  test('поддерживает initialFocusRef, labelledBy, describedBy и role', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <Modal
        open
        onClose={jest.fn()}
        role="alertdialog"
        labelledBy="modal-label"
        describedBy="modal-desc"
        initialFocusRef={ref}
      >
        <span id="modal-label">Заголовок</span>
        <p id="modal-desc">Описание</p>
        <button type="button" ref={ref}>
          Цель фокуса
        </button>
      </Modal>
    );

    const dialog = screen.getByRole('alertdialog', { name: 'Заголовок' });
    expect(dialog).toHaveAttribute('aria-describedby', 'modal-desc');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Цель фокуса' }));
  });

  test('closeOnBackdrop=false не закрывает по клику на фон, а кнопка закрывает', () => {
    const onClose = jest.fn();
    render(
      <Modal open onClose={onClose} title="Без фона" closeOnBackdrop={false}>
        <button type="button">Внутри</button>
      </Modal>
    );

    const backdrop = document.querySelector('.modal-backdrop') as HTMLElement;
    fireEvent.mouseDown(backdrop);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('клик по фону нижней модалки не закрывает её, пока сверху открыта другая', () => {
    const outerClose = jest.fn();
    const innerClose = jest.fn();

    render(
      <>
        <Modal open onClose={outerClose} title="Внешний">
          <button type="button">Снаружи</button>
        </Modal>
        <Modal open onClose={innerClose} title="Внутренний">
          <button type="button">Внутри</button>
        </Modal>
      </>
    );

    const backdrops = document.querySelectorAll('.modal-backdrop');
    fireEvent.mouseDown(backdrops[0]);
    expect(outerClose).not.toHaveBeenCalled();
    expect(innerClose).not.toHaveBeenCalled();

    fireEvent.mouseDown(backdrops[1]);
    expect(innerClose).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: 'Tab' });
  });
});
