import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EquipmentTable } from '../../../components/equipment/EquipmentTable';
import { Equipment } from '../../../types';

const items: Equipment[] = [
  {
    id: 1,
    invNumber: 'ИНВ-000001',
    serialNumber: 'SN-16K20',
    name: 'Токарный станок 16К20',
    categoryName: 'Станки',
    locationName: 'Цех №1',
    purchaseCost: 450000,
    status: 'Работает',
  },
];

describe('EquipmentTable', () => {
  // Для менеджера видны статусные кнопки, меню «…» и иконки редактирования/удаления.
  test('показывает статусные кнопки, меню «…» и иконки управления для менеджера', async () => {
    const onStatusChange = jest.fn();
    const onEdit = jest.fn();
    const onDelete = jest.fn();

    render(
      <EquipmentTable
        items={items}
        canManage
        onStatusChange={onStatusChange}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );

    expect(screen.getByText('Токарный станок 16К20')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'В простой' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Другие действия' }));
    await userEvent.click(screen.getByRole('button', { name: 'В ремонт' }));
    expect(onStatusChange).toHaveBeenCalledWith(items[0], 'В ремонте');

    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Токарный станок 16К20' }));
    expect(onEdit).toHaveBeenCalledWith(items[0]);

    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Токарный станок 16К20' }));
    expect(onDelete).toHaveBeenCalledWith(1);
  });

  // Сотрудник не видит колонку «Действия» и кнопки.
  test('сотрудник не видит колонку «Действия»', () => {
    render(
      <EquipmentTable
        items={items}
        canManage={false}
        onStatusChange={jest.fn()}
        onEdit={jest.fn()}
        onDelete={jest.fn()}
      />
    );

    expect(screen.queryByText('Действия')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  // При активных фильтрах пустой результат предлагает сбросить фильтры.
  test('пустой результат при активных фильтрах предлагает сброс', async () => {
    const onResetFilters = jest.fn();
    render(
      <EquipmentTable
        items={[]}
        canManage
        hasActiveFilters
        onResetFilters={onResetFilters}
        onStatusChange={jest.fn()}
        onEdit={jest.fn()}
        onDelete={jest.fn()}
      />
    );

    expect(screen.getByText('Оборудование не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(onResetFilters).toHaveBeenCalledTimes(1);
  });
});
