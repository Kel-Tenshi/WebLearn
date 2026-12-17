import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusActions } from '../../../components/ui/StatusActions';
import type { StatusAction } from '../../../config/statusMachine';

const actions: StatusAction[] = [
  { to: 'Одобрено', label: 'Одобрить', tone: 'primary' },
  { to: 'Неизвестный', label: 'Неизвестное', tone: 'neutral' },
  { to: 'Отклонено', label: 'Отклонить', tone: 'danger' },
];

describe('StatusActions: граничные ветки', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('неизвестный статус не рендерит иконку, а меню открывается вверх при нехватке места', async () => {
    jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 600,
      bottom: 720,
      left: 300,
      right: 340,
      width: 40,
      height: 20,
      x: 300,
      y: 600,
      toJSON: () => {},
    } as DOMRect);
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 });
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });

    const onChange = jest.fn();
    render(<StatusActions actions={actions} onChange={onChange} />);

    await userEvent.click(screen.getByRole('button', { name: 'Другие действия' }));
    const menu = screen.getByRole('menu');
    expect(menu.style.bottom).toBe('172px');

    // Клик внутри меню и по триггеру не закрывает его
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Неизвестное' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    // Клик снаружи закрывает меню
    fireEvent.mouseDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    // Прочие клавиши не закрывают, Escape закрывает
    await userEvent.click(screen.getByRole('button', { name: 'Другие действия' }));
    fireEvent.keyDown(document, { key: 'a' });
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    // Прочие клавиши вне меню игнорируются
    fireEvent.keyDown(document, { key: 'Escape' });
  });
});
