import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pagination } from '../../../components/ui/Pagination';
import { ListToolbar } from '../../../components/ui/ListToolbar';
import { SortHeader } from '../../../components/ui/SortHeader';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { PasswordInput } from '../../../components/ui/PasswordInput';

describe('UI controls', () => {
  // Pagination показывает диапазон, многоточия и вызывает смену страницы и размера.
  test('Pagination рендерит страницы с разрывами и меняет размер/страницу', async () => {
    const onPageChange = jest.fn();
    const onPageSizeChange = jest.fn();

    const { rerender } = render(
      <Pagination
        page={1}
        pageCount={1}
        pageSize={10}
        total={0}
        filteredTotal={0}
        from={0}
        to={0}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );
    expect(document.querySelector('.list-pagination')).toBeNull();

    rerender(
      <Pagination
        page={5}
        pageCount={10}
        pageSize={10}
        total={100}
        filteredTotal={95}
        from={41}
        to={50}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    );

    expect(screen.getByText('41–50 из 95 (всего 100)')).toBeInTheDocument();
    expect(screen.getAllByText('…').length).toBe(2);

    await userEvent.click(screen.getByRole('button', { name: 'Предыдущая страница' }));
    expect(onPageChange).toHaveBeenCalledWith(4);

    await userEvent.click(screen.getByRole('button', { name: 'Следующая страница' }));
    expect(onPageChange).toHaveBeenCalledWith(6);

    await userEvent.click(screen.getByRole('button', { name: 'Страница 10' }));
    expect(onPageChange).toHaveBeenCalledWith(10);

    await userEvent.selectOptions(screen.getByLabelText('Записей на странице'), '25');
    expect(onPageSizeChange).toHaveBeenCalledWith(25);
  });

  // ListToolbar передаёт поиск, фильтр, сброс и рендерит кнопку добавления.
  test('ListToolbar управляет поиском, фильтрами и сбросом', async () => {
    const onSearchChange = jest.fn();
    const onFilterChange = jest.fn();
    const onReset = jest.fn();

    render(
      <ListToolbar
        search="станок"
        onSearchChange={onSearchChange}
        placeholder="Найти..."
        filters={[
          {
            key: 'status',
            label: 'Статус',
            value: '',
            options: [{ value: 'active', label: 'В работе' }],
            onChange: onFilterChange,
          },
        ]}
        hasActiveFilters
        onReset={onReset}
        action={<button type="button">Добавить</button>}
      />
    );

    await userEvent.type(screen.getByPlaceholderText('Найти...'), 'А');
    expect(onSearchChange).toHaveBeenCalled();

    await userEvent.selectOptions(screen.getByLabelText('Фильтр: Статус'), 'active');
    expect(onFilterChange).toHaveBeenCalledWith('active');

    await userEvent.click(screen.getByRole('button', { name: /Сбросить/ }));
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Добавить' })).toBeInTheDocument();
  });

  // SortHeader переключает сортировку кликом и клавиатурой, выставляя aria-sort.
  test('SortHeader поддерживает клик и клавиатуру', async () => {
    const onSort = jest.fn();
    render(
      <table>
        <thead>
          <tr>
            <SortHeader label="Название" sortKey="name" activeKey="name" dir="asc" onSort={onSort} />
            <SortHeader label="Без сортировки" />
          </tr>
        </thead>
      </table>
    );

    const sortable = screen.getByText('Название').closest('th')!;
    expect(sortable).toHaveAttribute('aria-sort', 'ascending');

    await userEvent.click(sortable);
    expect(onSort).toHaveBeenCalledWith('name');

    fireEvent.keyDown(sortable, { key: 'Enter' });
    fireEvent.keyDown(sortable, { key: ' ' });
    expect(onSort).toHaveBeenCalledTimes(3);

    expect(screen.getByText('Без сортировки').closest('th')).not.toHaveAttribute('aria-sort');
  });

  // ConfirmDialog вызывает onConfirm/onCancel, PasswordInput переключает видимость пароля.
  test('ConfirmDialog и PasswordInput реагируют на действия пользователя', async () => {
    const onConfirm = jest.fn();
    const onCancel = jest.fn();
    const onPwdChange = jest.fn();

    render(
      <>
        <ConfirmDialog
          open
          message="Точно?"
          tone="primary"
          onConfirm={onConfirm}
          onCancel={onCancel}
        />
        <PasswordInput value="123" onChange={onPwdChange} ariaLabel="Секрет" />
      </>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Подтвердить' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Отмена' }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    const input = screen.getByLabelText('Секрет') as HTMLInputElement;
    expect(input.type).toBe('password');

    const toggle = screen.getByRole('button', { name: 'Показать пароль' });
    fireEvent.mouseEnter(toggle);
    expect(input.type).toBe('text');
    fireEvent.mouseLeave(toggle);
    expect(input.type).toBe('password');

    await userEvent.click(toggle);
    expect(input.type).toBe('text');
  });
});
