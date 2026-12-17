import React from 'react';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { MaintenanceTab } from '../../../components/operations/MaintenanceTab';
import { TransfersTab } from '../../../components/operations/TransfersTab';
import { OrdersTab } from '../../../components/operations/OrdersTab';
import { OperationsTab } from '../../../components/operations/OperationsTab';

const mockShowAlert = jest.fn();
const mockShowApiError = jest.fn();

jest.mock('../../../context/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert, showApiError: mockShowApiError }),
}));

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: jest.fn().mockResolvedValue(true) }),
}));

jest.mock('../../../hooks/useMaintenance', () => ({ useMaintenance: jest.fn() }));
jest.mock('../../../hooks/useTransfers', () => ({ useTransfers: jest.fn() }));
jest.mock('../../../hooks/useOrders', () => ({ useOrders: jest.fn() }));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { useMaintenance } = require('../../../hooks/useMaintenance');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { useTransfers } = require('../../../hooks/useTransfers');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { useOrders } = require('../../../hooks/useOrders');

const manager = { id: 1, login: 'mgr', role: 'manager' as const };

const equipment = [{ id: 1, invNumber: 'ИНВ-1', name: 'Станок', status: 'Работает' }];
const locations = [{ id: 1, name: 'Цех', building: 'А', room: '1' }];
const maintenance = [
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
];
const transfers = [
  {
    id: 1,
    equipmentId: 1,
    invNumber: 'ИНВ-1',
    equipmentName: 'Станок',
    fromLocationName: 'Склад',
    toLocationName: 'Цех',
    transferDate: '2026-12-10',
    status: 'В пути',
    transferredBy: 'manager',
  },
];
const orders = [
  {
    id: 1,
    orderNumber: 'ORD-1',
    supplierName: 'ООО Снаб',
    title: 'Датчики',
    totalAmount: 1000,
    orderDate: '2026-12-10',
    status: 'Черновик',
    createdBy: 'manager',
  },
];

function mockMaintenance(overrides: Record<string, unknown> = {}) {
  const reload = jest.fn().mockResolvedValue(undefined);
  const create = jest.fn().mockResolvedValue(undefined);
  const updateStatus = jest.fn().mockResolvedValue(undefined);
  useMaintenance.mockReturnValue({
    maintenance,
    equipment,
    loading: false,
    error: null,
    reload,
    create,
    updateStatus,
    ...overrides,
  });
  return { reload, create, updateStatus };
}

function mockTransfers(overrides: Record<string, unknown> = {}) {
  const reload = jest.fn().mockResolvedValue(undefined);
  const create = jest.fn().mockResolvedValue(undefined);
  const updateStatus = jest.fn().mockResolvedValue(undefined);
  useTransfers.mockReturnValue({
    transfers,
    equipment,
    locations,
    loading: false,
    error: null,
    reload,
    create,
    updateStatus,
    ...overrides,
  });
  return { reload, create, updateStatus };
}

function mockOrders(overrides: Record<string, unknown> = {}) {
  const reload = jest.fn().mockResolvedValue(undefined);
  const create = jest.fn().mockResolvedValue(undefined);
  const updateStatus = jest.fn().mockResolvedValue(undefined);
  useOrders.mockReturnValue({
    orders,
    suppliers: [{ id: 1, name: 'ООО Снаб' }],
    loading: false,
    error: null,
    reload,
    create,
    updateStatus,
    ...overrides,
  });
  return { reload, create, updateStatus };
}

function inRouter(node: React.ReactElement) {
  return <MemoryRouter>{node}</MemoryRouter>;
}

describe('Operations tabs: ветки', () => {
  beforeEach(() => {
    useMaintenance.mockReset();
    useTransfers.mockReset();
    useOrders.mockReset();
    mockShowAlert.mockReset();
    mockShowApiError.mockReset();
  });

  test('состояния загрузки и ошибок вкладок', async () => {
    mockMaintenance({ loading: true });
    const maintenanceView = render(inRouter(<MaintenanceTab user={manager} />));
    expect(screen.getByText('Загрузка журнала ТО…')).toBeInTheDocument();
    maintenanceView.unmount();

    let state = mockMaintenance({ error: new Error('fail') });
    render(inRouter(<MaintenanceTab user={manager} />));
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(state.reload).toHaveBeenCalled();
    cleanup();

    mockTransfers({ loading: true });
    const transfersView = render(inRouter(<TransfersTab user={manager} />));
    expect(screen.getByText('Загрузка перемещений…')).toBeInTheDocument();
    transfersView.unmount();

    state = mockTransfers({ error: new Error('fail') });
    render(inRouter(<TransfersTab user={manager} />));
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(state.reload).toHaveBeenCalled();
    cleanup();

    mockOrders({ loading: true });
    const ordersView = render(inRouter(<OrdersTab user={manager} />));
    expect(screen.getByText('Загрузка заказов…')).toBeInTheDocument();
    ordersView.unmount();

    state = mockOrders({ error: new Error('fail') });
    render(inRouter(<OrdersTab user={manager} />));
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(state.reload).toHaveBeenCalled();
  });

  test('TransfersTab: отклонение, ошибки статуса и создания', async () => {
    const state = mockTransfers();
    render(inRouter(<TransfersTab user={manager} />));
    expect(await screen.findByText('TR-1')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Отклонить' }));
    await waitFor(() => expect(state.updateStatus).toHaveBeenCalledWith(1, 'Отклонено'));
    expect(mockShowAlert).toHaveBeenCalledWith('Перемещение отклонено', 'success');

    state.updateStatus.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Отклонить' }));
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(1));

    state.create.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Переместить' }));
    const dialog = screen.getByRole('dialog');
    const selects = dialog.querySelectorAll('select');
    await userEvent.selectOptions(selects[0] as HTMLSelectElement, '1');
    await userEvent.selectOptions(selects[1] as HTMLSelectElement, '1');
    await userEvent.click(dialog.querySelector('button[type="submit"]') as HTMLButtonElement);
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(2));
  });

  test('OperationsTab: редирект с неизвестного раздела и навигация', async () => {
    mockMaintenance();
    mockTransfers();
    mockOrders();

    render(
      <MemoryRouter initialEntries={['/operations/unknown']}>
        <Routes>
          <Route path="/operations/:section" element={<OperationsTab user={manager} />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Операции — ТО и ремонт')).toBeInTheDocument();
    expect(screen.getByText('ИНВ-1 (Станок)')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Перемещения' }));
    expect(await screen.findByText('Операции — Перемещения')).toBeInTheDocument();
    expect(screen.getByText('TR-1')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Снабжение и заказы' }));
    expect(await screen.findByText('Операции — Снабжение и заказы')).toBeInTheDocument();
    expect(screen.getByText('ORD-1')).toBeInTheDocument();
  });
});
