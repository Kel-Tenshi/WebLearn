import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { MaintenanceTab } from '../../../components/operations/MaintenanceTab';
import { TransfersTab } from '../../../components/operations/TransfersTab';
import { OrdersTab } from '../../../components/operations/OrdersTab';
import { directoryApi, equipmentApi, operationsApi } from '../../../api';
import { User } from '../../../types';

const mockShowAlert = jest.fn();
const mockShowApiError = jest.fn();

jest.mock('../../../context/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert, showApiError: mockShowApiError }),
}));

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: jest.fn().mockResolvedValue(true) }),
}));

const managerUser: User = { id: 1, login: 'mgr', role: 'manager' };

describe('Operations tabs and sections', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockShowAlert.mockReset();
    mockShowApiError.mockReset();
  });

  // MaintenanceTab: создание записи ТО с валидацией и смена статуса через API.
  test('MaintenanceTab назначает ТО и меняет статус работы', async () => {
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([
      { id: 1, invNumber: 'ИНВ-1', name: 'Станок', status: 'Работает' },
    ]);
    jest.spyOn(operationsApi, 'getMaintenance').mockResolvedValue([
      {
        id: 2,
        equipmentId: 1,
        invNumber: 'ИНВ-1',
        equipmentName: 'Станок',
        maintenanceType: 'Плановое ТО',
        performer: 'Иванов',
        cost: 5000,
        startDate: '2026-12-10',
        status: 'Запланировано',
      },
    ]);
    const createSpy = jest.spyOn(operationsApi, 'createMaintenance').mockResolvedValue({ id: 3 } as any);
    const patchSpy = jest.spyOn(operationsApi, 'updateMaintenanceStatus').mockResolvedValue({ ok: true, status: 'Ожидает запчастей' });

    render(
      <MemoryRouter>
        <MaintenanceTab user={managerUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('ИНВ-1 (Станок)')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Назначить ТО' }));
    const dialog = screen.getByRole('dialog');
    const eqSelect = dialog.querySelector('select') as HTMLSelectElement;
    await userEvent.selectOptions(eqSelect, '1');
    await userEvent.type(screen.getByPlaceholderText('ФИО или организация'), 'Сервис-Центр');
    await userEvent.type(screen.getByPlaceholderText('0'), '1500');
    await userEvent.type(screen.getByPlaceholderText('Что нужно сделать'), 'Замена масла');
    await userEvent.click(screen.getByRole('button', { name: 'Назначить' }));

    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          equipmentId: 1,
          performer: 'Сервис-Центр',
          cost: 1500,
          description: 'Замена масла',
        })
      )
    );

    await userEvent.click(screen.getByRole('button', { name: 'Ждать запчасти' }));
    await waitFor(() => expect(patchSpy).toHaveBeenCalledWith(2, 'Ожидает запчастей'));
  });

  // TransfersTab: создание перемещения и смена статуса через API.
  test('TransfersTab оформляет перемещение и обновляет статус', async () => {
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([
      { id: 1, invNumber: 'ИНВ-1', name: 'Станок', status: 'Работает' },
    ]);
    jest.spyOn(directoryApi, 'getLocations').mockResolvedValue([
      { id: 1, name: 'Склад', building: 'А', room: '1' },
      { id: 2, name: 'Цех 1', building: 'Б', room: '2' },
    ]);
    jest.spyOn(operationsApi, 'getTransfers').mockResolvedValue([
      {
        id: 5,
        equipmentId: 1,
        invNumber: 'ИНВ-1',
        equipmentName: 'Станок',
        fromLocationId: 1,
        fromLocationName: 'Склад',
        toLocationId: 2,
        toLocationName: 'Цех 1',
        transferDate: '2026-12-11',
        status: 'В пути',
      },
    ]);
    const createSpy = jest.spyOn(operationsApi, 'createTransfer').mockResolvedValue({ id: 6 } as any);
    const patchSpy = jest.spyOn(operationsApi, 'updateTransferStatus').mockResolvedValue({ ok: true, status: 'Принято' });

    render(
      <MemoryRouter>
        <TransfersTab user={managerUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('TR-5')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Переместить' }));
    const dialog = screen.getByRole('dialog');
    const selects = dialog.querySelectorAll('select');
    await userEvent.selectOptions(selects[0] as HTMLSelectElement, '1');
    await userEvent.selectOptions(selects[1] as HTMLSelectElement, '2');
    await userEvent.type(screen.getByPlaceholderText('Основание перемещения'), 'Плановый перенос');
    await userEvent.click(dialog.querySelector('button[type="submit"]') as HTMLButtonElement);

    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith({
        equipmentId: 1,
        toLocationId: 2,
        reason: 'Плановый перенос',
      })
    );

    await userEvent.click(screen.getByRole('button', { name: 'Принять' }));
    await waitFor(() => expect(patchSpy).toHaveBeenCalledWith(5, 'Принято'));
  });

  // OrdersTab: создание заказа с проверкой дубля номера и смена статуса.
  test('OrdersTab создаёт заказ с проверкой дубля номера и меняет статус', async () => {
    jest.spyOn(directoryApi, 'getSuppliers').mockResolvedValue([
      { id: 3, name: 'ООО Снаб' },
    ]);
    jest.spyOn(operationsApi, 'getOrders').mockResolvedValue([
      {
        id: 7,
        orderNumber: 'ORD-001',
        supplierId: 3,
        supplierName: 'ООО Снаб',
        title: 'Оборудование',
        totalAmount: 20000,
        orderDate: '2026-12-09',
        status: 'Черновик',
      },
    ]);
    const createSpy = jest.spyOn(operationsApi, 'createOrder').mockResolvedValue({ id: 8 } as any);
    const patchSpy = jest.spyOn(operationsApi, 'updateOrderStatus').mockResolvedValue({ ok: true, status: 'Согласован' });

    render(
      <MemoryRouter>
        <OrdersTab user={managerUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('ORD-001')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Создать заказ' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(screen.getByPlaceholderText('ORD-2026-001'), 'ORD-001');
    await userEvent.type(screen.getByPlaceholderText('Что закупаем'), 'Набор датчиков');
    expect(await screen.findByText('Заказ с таким номером уже существует')).toBeInTheDocument();

    await userEvent.clear(screen.getByPlaceholderText('ORD-2026-001'));
    await userEvent.type(screen.getByPlaceholderText('ORD-2026-001'), 'ORD-002');
    await userEvent.selectOptions(dialog.querySelector('select') as HTMLSelectElement, '3');
    await userEvent.type(screen.getByPlaceholderText('0'), '45000');
    await userEvent.click(dialog.querySelector('button[type="submit"]') as HTMLButtonElement);

    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith({
        orderNumber: 'ORD-002',
        supplierId: 3,
        title: 'Набор датчиков',
        totalAmount: 45000,
      })
    );

    await userEvent.click(screen.getByRole('button', { name: 'Согласовать' }));
    await waitFor(() => expect(patchSpy).toHaveBeenCalledWith(7, 'Согласован'));
  });
});
