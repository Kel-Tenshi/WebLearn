import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EmptyState } from '../../../components/ui/EmptyState';

describe('EmptyState', () => {
  // EmptyState выводит заголовок и подсказку с нужными классами.
  test('показывает заголовок и подсказку', () => {
    render(<EmptyState title="Заявок пока нет" hint="Новые заявки появятся здесь." />);

    expect(screen.getByText('Заявок пока нет')).toHaveClass('empty-state-title');
    expect(screen.getByText('Новые заявки появятся здесь.')).toHaveClass('empty-state-hint');
  });

  // Без onReset кнопка сброса не рендерится.
  test('без onReset не показывает кнопку сброса', () => {
    const { container } = render(<EmptyState title="Локаций пока нет" />);

    expect(container.querySelector('.empty-state-reset')).toBeNull();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  // Кнопка «Сбросить фильтры» вызывает onReset.
  test('кнопка «Сбросить фильтры» вызывает onReset', async () => {
    const onReset = jest.fn();
    render(<EmptyState title="Ничего не найдено" onReset={onReset} />);

    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));

    expect(onReset).toHaveBeenCalledTimes(1);
  });

  // Проп compact добавляет класс, не меняя разметку.
  test('compact меняет только класс, а не разметку', () => {
    const { container } = render(<EmptyState title="Категорий пока нет" compact />);

    expect(container.querySelector('.empty-state')).toHaveClass('compact');
  });
});
