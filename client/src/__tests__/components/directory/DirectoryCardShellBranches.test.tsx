import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DirectoryCardShell } from '../../../components/directory/DirectoryCardShell';

const baseProps = {
  title: 'Справочник',
  totalCount: 2,
  filteredCount: 1,
  hasActiveFilters: false,
  canManage: true,
  addLabel: 'Добавить запись',
  onAdd: jest.fn(),
  search: '',
  onSearchChange: jest.fn(),
  searchPlaceholder: 'Поиск…',
  searchAriaLabel: 'Поиск по справочнику',
  sortKey: 'name' as string | null,
  sortDir: 'desc' as const,
  onToggleSort: jest.fn(),
  page: 1,
  pageCount: 1,
  pageSize: 10,
  from: 1,
  to: 1,
  onPageChange: jest.fn(),
  onPageSizeChange: jest.fn(),
  modalOpen: false,
  modalTitle: 'Модалка',
  onCloseModal: jest.fn(),
  modalContent: <div>Содержимое модалки</div>,
  children: <div>Список</div>,
};

describe('DirectoryCardShell: ветки', () => {
  test('сортировка по убыванию и активные фильтры', async () => {
    const onSearchChange = jest.fn();
    const onToggleSort = jest.fn();
    const onAdd = jest.fn();

    render(
      <DirectoryCardShell
        {...baseProps}
        hasActiveFilters
        onSearchChange={onSearchChange}
        onToggleSort={onToggleSort}
        onAdd={onAdd}
      />
    );

    expect(screen.getByText('1/2')).toBeInTheDocument();
    const sortBtn = screen.getByRole('button', { name: 'Сортировать по названию' });
    expect(sortBtn).toHaveAttribute('title', 'По названию: Я → А (нажмите для сброса)');

    await userEvent.click(sortBtn);
    expect(onToggleSort).toHaveBeenCalledTimes(1);

    await userEvent.type(screen.getByLabelText('Поиск по справочнику'), 'а');
    expect(onSearchChange).toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'Добавить запись' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
  });

  test('без сортировки и с пагинацией показывает футер', () => {
    render(
      <DirectoryCardShell
        {...baseProps}
        canManage={false}
        totalCount={25}
        filteredCount={25}
        sortKey={null}
        sortDir="asc"
        pageCount={2}
      />
    );

    expect(screen.getByText('25')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Добавить запись' })).not.toBeInTheDocument();
    const sortBtn = screen.getByRole('button', { name: 'Сортировать по названию' });
    expect(sortBtn).toHaveAttribute('title', 'Сортировать по названию');
    expect(document.querySelector('.directory-card-footer')).toBeInTheDocument();
  });

  test('сортировка по возрастанию и пустой список без тулбара', () => {
    render(
      <DirectoryCardShell
        {...baseProps}
        totalCount={0}
        filteredCount={0}
        sortKey="name"
        sortDir="asc"
      />
    );

    expect(screen.queryByLabelText('Поиск по справочнику')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Сортировать по названию' })).not.toBeInTheDocument();
  });
});
