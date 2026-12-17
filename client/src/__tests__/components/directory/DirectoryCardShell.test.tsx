import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DirectoryCardShell } from '../../../components/directory/DirectoryCardShell';

describe('DirectoryCardShell', () => {
  // Карточка показывает заголовок, счётчик и кнопку сортировки с циклическим переключением.
  test('показывает заголовок, статичный счётчик и цикличную кнопку сортировки', async () => {
    const onToggleSort = jest.fn();
    const { rerender } = render(
      <DirectoryCardShell
        title="Подразделения"
        totalCount={3}
        filteredCount={3}
        hasActiveFilters={false}
        canManage
        addLabel="Добавить подразделение"
        onAdd={jest.fn()}
        search=""
        onSearchChange={jest.fn()}
        searchPlaceholder="Поиск…"
        searchAriaLabel="Поиск"
        sortKey={null}
        sortDir="asc"
        onToggleSort={onToggleSort}
        page={1}
        pageCount={1}
        pageSize={6}
        from={1}
        to={3}
        onPageChange={jest.fn()}
        onPageSizeChange={jest.fn()}
        modalOpen={false}
        modalTitle=""
        onCloseModal={jest.fn()}
        modalContent={null}
      >
        <div>list</div>
      </DirectoryCardShell>
    );

    const sortBtn = screen.getByRole('button', { name: 'Сортировать по названию' });
    expect(sortBtn).not.toHaveClass('active');
    expect(sortBtn).toHaveTextContent('А–Я');

    await userEvent.click(sortBtn);
    expect(onToggleSort).toHaveBeenCalledTimes(1);

    rerender(
      <DirectoryCardShell
        title="Подразделения"
        totalCount={3}
        filteredCount={2}
        hasActiveFilters
        canManage={false}
        addLabel="Добавить подразделение"
        onAdd={jest.fn()}
        search="лаб"
        onSearchChange={jest.fn()}
        searchPlaceholder="Поиск…"
        searchAriaLabel="Поиск"
        sortKey="name"
        sortDir="desc"
        onToggleSort={onToggleSort}
        page={1}
        pageCount={1}
        pageSize={6}
        from={1}
        to={2}
        onPageChange={jest.fn()}
        onPageSizeChange={jest.fn()}
        modalOpen={false}
        modalTitle=""
        onCloseModal={jest.fn()}
        modalContent={null}
      >
        <div>list</div>
      </DirectoryCardShell>
    );

    expect(screen.getByText('2/3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Сортировать по названию' })).toHaveClass('active');
    expect(screen.getByRole('button', { name: 'Сортировать по названию' })).toHaveTextContent('Я–А');
  });
});
