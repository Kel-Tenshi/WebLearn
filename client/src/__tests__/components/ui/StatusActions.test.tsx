import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StatusActions } from '../../../components/ui/StatusActions';
import type { StatusAction } from '../../../config/statusMachine';

const threeActions: StatusAction[] = [
  { to: 'Одобрено', label: 'Одобрить', tone: 'primary' },
  { to: 'Отклонено', label: 'Отклонить', tone: 'danger' },
  { to: 'Отменено', label: 'Отменить', tone: 'danger' },
];

describe('StatusActions', () => {
  // При пустом списке действий выводится «—» (или ничего при hideEmpty).
  test('при пустом списке выводит «—», если hideEmpty не задан', () => {
    const { rerender } = render(<StatusActions actions={[]} onChange={jest.fn()} />);
    expect(screen.getByText('—')).toBeInTheDocument();

    rerender(<StatusActions actions={[]} onChange={jest.fn()} hideEmpty />);
    expect(screen.queryByText('—')).not.toBeInTheDocument();
  });

  // До двух действий выводятся обычными кнопками без меню.
  test('до 2 действий выводятся кнопками в ряд', async () => {
    const onChange = jest.fn();
    render(<StatusActions actions={threeActions.slice(0, 2)} onChange={onChange} />);

    expect(screen.getByRole('button', { name: 'Одобрить' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Отклонить' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Другие действия' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Отклонить' }));
    expect(onChange).toHaveBeenCalledWith('Отклонено');
  });

  // При трёх и более действиях основное остаётся кнопкой, остальные — в меню «…», закрываемом по Esc.
  test('при 3+ действиях показывает основную кнопку и меню «…», закрываемое по Esc', async () => {
    const onChange = jest.fn();
    render(<StatusActions actions={threeActions} onChange={onChange} />);

    expect(screen.getByRole('button', { name: 'Одобрить' })).toBeInTheDocument();
    const more = screen.getByRole('button', { name: 'Другие действия' });
    expect(more).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(more);
    expect(more).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Отклонить' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Отменить' })).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(more).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(more);
    await userEvent.click(screen.getByRole('button', { name: 'Отменить' }));
    expect(onChange).toHaveBeenCalledWith('Отменено');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});
