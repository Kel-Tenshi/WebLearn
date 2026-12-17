import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MaintenanceSection } from '../../../components/operations/MaintenanceSection';
import { TransfersSection } from '../../../components/operations/TransfersSection';
import { OrdersSection } from '../../../components/operations/OrdersSection';

const mockConfirm = jest.fn();

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));

const equipment = [
  { id: 1, invNumber: 'ИНВ-1', name: 'Станок', status: 'Работает' },
  { id: 2, invNumber: 'ИНВ-2', name: 'Насос', status: 'Работает' },
] as any;

const maintenanceItems = [
  {
    id: 1,
    equipmentId: 1,
    invNumber: 'ИНВ-1',
    equipmentName: 'Станок',
    maintenanceType: 'Плановое ТО',
    performer: 'Иванов',
    cost: 100,
    startDate: '2026-12-10',
    status: 'Запланировано',
  },
  {
    id: 2,
    equipmentId: 2,
    equipmentName: 'Насос',
    maintenanceType: 'Аварийный ремонт',
    performerName: 'Петров П.П.',
    cost: 0,
    startDate: '2026-12-11',
    status: 'Ожидает запчастей',
  },
] as any;

const transferItems = [
  {
    id: 1,
    equipmentId: 1,
    invNumber: 'ИНВ-1',
    equipmentName: 'Станок',
    fromLocationId: 1,
    fromLocationName: 'Склад',
    toLocationId: 2,
    toLocationName: 'Цех',
    transferDate: '2026-12-10',
    status: 'В пути',
    transferredBy: 'manager',
  },
  {
    id: 2,
    equipmentId: 2,
    equipmentName: 'Насос',
    fromLocationName: undefined,
    toLocationId: 2,
    toLocationName: 'Цех',
    transferDate: '2026-12-11',
    status: 'Принято',
    transferredByName: 'Сидоров',
  },
] as any;

const orderItems = [
  {
    id: 1,
    orderNumber: 'ORD-1',
    supplierId: 1,
    supplierName: 'ООО Снаб',
    title: 'Датчики',
    totalAmount: 1000,
    orderDate: '2026-12-10',
    status: 'Черновик',
    createdBy: 'manager',
  },
  {
    id: 2,
    orderNumber: 'ORD-2',
    supplierName: undefined,
    title: 'Кабели',
    totalAmount: 0,
    orderDate: '2026-12-11',
    status: 'Согласован',
    createdByName: 'Админ',
  },
] as any;

async function expectError(text: string) {
  await waitFor(() => {
    const alerts = screen.getAllByRole('alert').map((el) => el.textContent || '');
    expect(alerts.join(' ')).toContain(text);
  });
}

function clickAllSortHeaders() {
  const headers = screen.getAllByRole('columnheader');
  for (const header of headers) {
    if (header.className.includes('sortable')) fireEvent.click(header);
  }
}

describe('OperationsSections: ветки', () => {
  beforeEach(() => {
    mockConfirm.mockReset();
  });

  test('MaintenanceSection: сортировка, пустые состояния, фильтр и сброс', async () => {
    const { rerender } = render(
      <MaintenanceSection
        items={maintenanceItems}
        equipment={equipment}
        canManage
        onCreate={jest.fn().mockResolvedValue(undefined)}
        onStatusChange={jest.fn()}
      />
    );

    expect(screen.getByText('Петров П.П.')).toBeInTheDocument();
    clickAllSortHeaders();

    // Пустой список без прав
    rerender(
      <MaintenanceSection
        items={[]}
        equipment={equipment}
        canManage={false}
        onCreate={jest.fn()}
        onStatusChange={jest.fn()}
      />
    );
    expect(screen.getByText('Записей ТО пока нет')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Назначить ТО' })).not.toBeInTheDocument();

    // Поиск без результатов показывает сброс фильтров
    await userEvent.type(
      screen.getByPlaceholderText('Найти работу по оборудованию, исполнителю, виду работ…'),
      'нет-такого'
    );
    expect(screen.getByText('Записей ТО не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('Записей ТО пока нет')).toBeInTheDocument();
  });

  test('MaintenanceSection: создание с пустыми необязательными полями, ошибка и отмена', async () => {
    const onCreate = jest.fn().mockResolvedValueOnce(undefined);
    const onStatusChange = jest.fn();
    render(
      <MaintenanceSection
        items={maintenanceItems}
        equipment={equipment}
        canManage
        onCreate={onCreate}
        onStatusChange={onStatusChange}
      />
    );

    // Смена статуса из строки
    await userEvent.click(screen.getByRole('button', { name: 'Ждать запчасти' }));
    expect(onStatusChange).toHaveBeenCalledWith(1, 'Ожидает запчастей');

    // Валидация: без оборудования форма не отправляется
    await userEvent.click(screen.getByRole('button', { name: 'Назначить ТО' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.submit(dialog.querySelector('form') as HTMLFormElement);
    await expectError('Выберите оборудование');
    expect(onCreate).not.toHaveBeenCalled();

    // Заполняем только обязательное поле, остальные пустые
    await userEvent.selectOptions(dialog.querySelector('select') as HTMLSelectElement, '1');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Назначить' }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          equipmentId: 1,
          performer: undefined,
          cost: 0,
          description: undefined,
        })
      )
    );

    // Повторное открытие и отмена с несохранёнными данными
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Назначить ТО' }));
    const dialog2 = screen.getByRole('dialog');
    await userEvent.type(within(dialog2).getByPlaceholderText('ФИО или организация'), 'Мастер');
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(within(dialog2).getByRole('button', { name: 'Отмена' }));
    expect(mockConfirm).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(dialog2).getByRole('button', { name: 'Отмена' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Ошибка onCreate проглатывается формой
    onCreate.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Назначить ТО' }));
    const dialog3 = screen.getByRole('dialog');
    await userEvent.selectOptions(dialog3.querySelector('select') as HTMLSelectElement, '1');
    await userEvent.click(within(dialog3).getByRole('button', { name: 'Назначить' }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('TransfersSection: сортировка, пустые состояния, fallback «Склад» и фильтр', async () => {
    const { rerender } = render(
      <TransfersSection
        items={transferItems}
        equipment={equipment}
        locations={[{ id: 1, name: 'Склад', building: 'А' } as any]}
        canManage
        onCreate={jest.fn().mockResolvedValue(undefined)}
        onStatusChange={jest.fn()}
      />
    );

    expect(screen.getAllByText('Склад').length).toBeGreaterThan(0);
    clickAllSortHeaders();

    rerender(
      <TransfersSection
        items={[]}
        equipment={equipment}
        locations={[]}
        canManage={false}
        onCreate={jest.fn()}
        onStatusChange={jest.fn()}
      />
    );
    expect(screen.getByText('Перемещений пока нет')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Переместить' })).not.toBeInTheDocument();

    await userEvent.type(
      screen.getByPlaceholderText('Найти перемещение по оборудованию, локации, причине…'),
      'нет-такого'
    );
    expect(screen.getByText('Перемещений не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('Перемещений пока нет')).toBeInTheDocument();
  });

  test('TransfersSection: создание, ошибка, статус и отмена', async () => {
    const onCreate = jest.fn().mockResolvedValue(undefined);
    const onStatusChange = jest.fn();
    render(
      <TransfersSection
        items={transferItems}
        equipment={equipment}
        locations={[
          { id: 1, name: 'Склад', building: 'А' } as any,
          { id: 2, name: 'Цех', building: 'Б' } as any,
        ]}
        canManage
        onCreate={onCreate}
        onStatusChange={onStatusChange}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Принять' }));
    expect(onStatusChange).toHaveBeenCalledWith(1, 'Принято');

    await userEvent.click(screen.getByRole('button', { name: 'Переместить' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.submit(dialog.querySelector('form') as HTMLFormElement);
    await expectError('Выберите оборудование');
    await expectError('Выберите, куда переместить оборудование');

    const selects = dialog.querySelectorAll('select');
    await userEvent.selectOptions(selects[0] as HTMLSelectElement, '1');
    await userEvent.selectOptions(selects[1] as HTMLSelectElement, '2');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Переместить' }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({ equipmentId: 1, toLocationId: 2, reason: '' })
    );

    // Отмена с изменёнными данными
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Переместить' }));
    const dialog2 = screen.getByRole('dialog');
    await userEvent.type(
      within(dialog2).getByPlaceholderText('Основание перемещения'),
      'Черновик'
    );
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(within(dialog2).getByRole('button', { name: 'Отмена' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(dialog2).getByRole('button', { name: 'Отмена' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Ошибка onCreate
    onCreate.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Переместить' }));
    const dialog3 = screen.getByRole('dialog');
    const selects3 = dialog3.querySelectorAll('select');
    await userEvent.selectOptions(selects3[0] as HTMLSelectElement, '1');
    await userEvent.selectOptions(selects3[1] as HTMLSelectElement, '2');
    await userEvent.click(within(dialog3).getByRole('button', { name: 'Переместить' }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(2));
  });

  test('OrdersSection: сортировка, пустые состояния, заказ без поставщика', async () => {
    const onCreate = jest.fn().mockResolvedValue(undefined);
    const onStatusChange = jest.fn();
    const { rerender } = render(
      <OrdersSection
        items={orderItems}
        suppliers={[{ id: 1, name: 'ООО Снаб' } as any]}
        canManage
        onCreate={onCreate}
        onStatusChange={onStatusChange}
      />
    );

    expect(screen.getByText('—')).toBeInTheDocument();
    clickAllSortHeaders();

    await userEvent.click(screen.getByRole('button', { name: 'Согласовать' }));
    expect(onStatusChange).toHaveBeenCalledWith(1, 'Согласован');

    await userEvent.click(screen.getByRole('button', { name: 'Создать заказ' }));
    const dialog = screen.getByRole('dialog');
    fireEvent.submit(dialog.querySelector('form') as HTMLFormElement);
    await expectError('Укажите номер заказа');
    await expectError('Укажите назначение заказа');

    await userEvent.type(within(dialog).getByPlaceholderText('ORD-2026-001'), 'ORD-9');
    await userEvent.type(within(dialog).getByPlaceholderText('Что закупаем'), 'Кабель');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Создать заказ' }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          orderNumber: 'ORD-9',
          supplierId: null,
          totalAmount: 0,
        })
      )
    );

    // Отмена с изменёнными данными
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Создать заказ' }));
    const dialog2 = screen.getByRole('dialog');
    await userEvent.type(within(dialog2).getByPlaceholderText('Что закупаем'), 'Текст');
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(within(dialog2).getByRole('button', { name: 'Отмена' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(dialog2).getByRole('button', { name: 'Отмена' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Ошибка onCreate
    onCreate.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Создать заказ' }));
    const dialog3 = screen.getByRole('dialog');
    await userEvent.type(within(dialog3).getByPlaceholderText('ORD-2026-001'), 'ORD-10');
    await userEvent.type(within(dialog3).getByPlaceholderText('Что закупаем'), 'Кабель');
    await userEvent.click(within(dialog3).getByRole('button', { name: 'Создать заказ' }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(2));

    rerender(
      <OrdersSection
        items={[]}
        suppliers={[]}
        canManage={false}
        onCreate={onCreate}
        onStatusChange={onStatusChange}
      />
    );
    expect(screen.getByText('Заказов пока нет')).toBeInTheDocument();
    await userEvent.type(
      screen.getByPlaceholderText('Найти заказ по номеру, наименованию, поставщику…'),
      'нет-такого'
    );
    expect(screen.getByText('Заказов не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('Заказов пока нет')).toBeInTheDocument();
  });
});
