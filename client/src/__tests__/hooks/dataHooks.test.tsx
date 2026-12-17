import { act, renderHook, waitFor } from '@testing-library/react';
import {
  directoryApi,
  equipmentApi,
  operationsApi,
  requestsApi,
  userApi,
} from '../../api';
import { useEquipment } from '../../hooks/useEquipment';
import { useRequests } from '../../hooks/useRequests';
import { useMaintenance } from '../../hooks/useMaintenance';
import { useTransfers } from '../../hooks/useTransfers';
import { useOrders } from '../../hooks/useOrders';
import { useDirectory } from '../../hooks/useDirectory';
import { useAudits } from '../../hooks/useAudits';
import { useUsers } from '../../hooks/useUsers';
import { useDashboard } from '../../hooks/useDashboard';
import { useModalForm } from '../../hooks/useModalForm';

const mockConfirm = jest.fn();
jest.mock('../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));

describe('Data hooks and useModalForm', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockConfirm.mockReset();
  });

  // Хуки оборудования, заявок и операций загружают данные и выставляют error при сбое.
  test('useEquipment, useRequests, useMaintenance, useTransfers, useOrders загружают данные и ошибки', async () => {
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([{ id: 1, name: 'Станок' }] as any);
    jest.spyOn(directoryApi, 'getCategories').mockResolvedValue([{ id: 2, name: 'Станки' }] as any);
    jest.spyOn(directoryApi, 'getLocations').mockResolvedValue([{ id: 3, name: 'Цех' }] as any);
    jest.spyOn(directoryApi, 'getSuppliers').mockResolvedValue([{ id: 4, name: 'ООО' }] as any);
    jest.spyOn(requestsApi, 'getAll').mockResolvedValue([{ id: 5, type: 'repair' }] as any);
    jest.spyOn(operationsApi, 'getMaintenance').mockResolvedValue([{ id: 6 }] as any);
    jest.spyOn(operationsApi, 'getTransfers').mockResolvedValue([{ id: 7 }] as any);
    jest.spyOn(operationsApi, 'getOrders').mockResolvedValue([{ id: 8 }] as any);

    const eq = renderHook(() => useEquipment());
    const req = renderHook(() => useRequests());
    const mnt = renderHook(() => useMaintenance());
    const tr = renderHook(() => useTransfers());
    const ord = renderHook(() => useOrders());

    await waitFor(() => expect(eq.result.current.loading).toBe(false));
    await waitFor(() => expect(req.result.current.loading).toBe(false));
    await waitFor(() => expect(mnt.result.current.loading).toBe(false));
    await waitFor(() => expect(tr.result.current.loading).toBe(false));
    await waitFor(() => expect(ord.result.current.loading).toBe(false));

    expect(eq.result.current.list).toHaveLength(1);
    expect(req.result.current.requests).toHaveLength(1);
    expect(mnt.result.current.maintenance).toHaveLength(1);
    expect(tr.result.current.transfers).toHaveLength(1);
    expect(ord.result.current.orders).toHaveLength(1);

    jest.spyOn(equipmentApi, 'getAll').mockRejectedValueOnce(new Error('fail-eq'));
    await act(async () => {
      await eq.result.current.reload();
    });
    expect(eq.result.current.error).toBeInstanceOf(Error);
  });

  // Хуки справочников, инвентаризаций, пользователей и сводки загружают данные и ловят ошибки.
  test('useDirectory, useAudits, useUsers, useDashboard загружают данные и обрабатывают ошибки', async () => {
    jest.spyOn(directoryApi, 'getDepartments').mockResolvedValue([{ id: 1 }] as any);
    jest.spyOn(directoryApi, 'getLocations').mockResolvedValue([{ id: 2 }] as any);
    jest.spyOn(directoryApi, 'getCategories').mockResolvedValue([{ id: 3 }] as any);
    jest.spyOn(directoryApi, 'getSuppliers').mockResolvedValue([{ id: 4 }] as any);
    jest.spyOn(directoryApi, 'getAudits').mockResolvedValue([{ id: 5 }] as any);
    jest.spyOn(userApi, 'getUsers').mockResolvedValue([{ id: 6 }] as any);
    jest.spyOn(requestsApi, 'getAll').mockResolvedValue([{ id: 7 }] as any);
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([{ id: 8 }] as any);
    jest.spyOn(operationsApi, 'getMaintenance').mockResolvedValue([{ id: 9 }] as any);
    jest.spyOn(operationsApi, 'getTransfers').mockResolvedValue([{ id: 10 }] as any);
    jest.spyOn(operationsApi, 'getOrders').mockResolvedValue([{ id: 11 }] as any);

    const dir = renderHook(() => useDirectory());
    const aud = renderHook(() => useAudits());
    const usr = renderHook(() => useUsers());
    const dash = renderHook(() => useDashboard());

    await waitFor(() => expect(dir.result.current.loading).toBe(false));
    await waitFor(() => expect(aud.result.current.loading).toBe(false));
    await waitFor(() => expect(usr.result.current.loading).toBe(false));
    await waitFor(() => expect(dash.result.current.loading).toBe(false));

    expect(dir.result.current.departments).toHaveLength(1);
    expect(aud.result.current.audits).toHaveLength(1);
    expect(usr.result.current.users).toHaveLength(1);
    expect(dash.result.current.orders).toHaveLength(1);

    jest.spyOn(userApi, 'getUsers').mockRejectedValueOnce(new Error('fail-usr'));
    jest.spyOn(directoryApi, 'getAudits').mockRejectedValueOnce(new Error('fail-aud'));
    jest.spyOn(directoryApi, 'getDepartments').mockRejectedValueOnce(new Error('fail-dir'));
    jest.spyOn(requestsApi, 'getAll').mockRejectedValueOnce(new Error('fail-dash'));

    await act(async () => {
      await Promise.all([
        usr.result.current.reload(),
        aud.result.current.reload(),
        dir.result.current.reload(),
        dash.result.current.reload(),
      ]);
    });

    expect(usr.result.current.error).toBeInstanceOf(Error);
    expect(aud.result.current.error).toBeInstanceOf(Error);
    expect(dir.result.current.error).toBeInstanceOf(Error);
    expect(dash.result.current.error).toBeInstanceOf(Error);
  });

  // useModalForm при грязной форме спрашивает подтверждение, а чистую закрывает сразу.
  test('useModalForm запрашивает подтверждение при наличии несохранённых изменений', async () => {
    const { result } = renderHook(() => useModalForm());

    act(() => result.current.openModal());
    expect(result.current.open).toBe(true);

    let closed = false;
    await act(async () => {
      closed = await result.current.requestClose();
    });
    expect(closed).toBe(true);
    expect(result.current.open).toBe(false);
    expect(mockConfirm).not.toHaveBeenCalled();

    act(() => {
      result.current.openModal();
      result.current.setDirty(true);
    });

    mockConfirm.mockResolvedValueOnce(false);
    await act(async () => {
      closed = await result.current.requestClose();
    });
    expect(closed).toBe(false);
    expect(result.current.open).toBe(true);

    mockConfirm.mockResolvedValueOnce(true);
    await act(async () => {
      closed = await result.current.requestClose();
    });
    expect(closed).toBe(true);
    expect(result.current.open).toBe(false);
  });
});
