import React from 'react';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DirectoryTab } from '../../../components/directory/DirectoryTab';

const mockShowAlert = jest.fn();
const mockShowApiError = jest.fn();
const mockConfirm = jest.fn();

jest.mock('../../../hooks/useDirectory', () => ({
  useDirectory: jest.fn(),
}));

jest.mock('../../../context/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert, showApiError: mockShowApiError }),
}));

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { useDirectory } = require('../../../hooks/useDirectory');

const manager = { id: 3, login: 'manager', role: 'manager' as const, fullName: 'Менеджер' };

function mockDirectory(overrides: Record<string, unknown> = {}) {
  const reload = jest.fn().mockResolvedValue(undefined);
  const value = {
    departments: [{ id: 1, name: 'Отдел ИТ', code: 'DEP-IT' }],
    locations: [{ id: 1, name: 'Склад', building: 'Корпус А', room: '101' }],
    categories: [{ id: 1, name: 'Станки', code: 'CAT-ST' }],
    suppliers: [{ id: 1, name: 'ООО Снаб' }],
    loading: false,
    error: null,
    reload,
    createDepartment: jest.fn().mockResolvedValue(undefined),
    createLocation: jest.fn().mockResolvedValue(undefined),
    createCategory: jest.fn().mockResolvedValue(undefined),
    createSupplier: jest.fn().mockResolvedValue(undefined),
    updateDepartment: jest.fn().mockResolvedValue(undefined),
    updateLocation: jest.fn().mockResolvedValue(undefined),
    updateCategory: jest.fn().mockResolvedValue(undefined),
    updateSupplier: jest.fn().mockResolvedValue(undefined),
    deleteDepartment: jest.fn().mockResolvedValue(undefined),
    deleteLocation: jest.fn().mockResolvedValue(undefined),
    deleteCategory: jest.fn().mockResolvedValue(undefined),
    deleteSupplier: jest.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  useDirectory.mockReturnValue(value);
  return value;
}

describe('DirectoryTab: ветки', () => {
  beforeEach(() => {
    useDirectory.mockReset();
    mockShowAlert.mockReset();
    mockShowApiError.mockReset();
    mockConfirm.mockReset();
  });

  test('обновление и удаление подразделений и локаций', async () => {
    const state = mockDirectory();
    render(<DirectoryTab user={manager} />);

    // Подразделение: обновление
    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Отдел ИТ' }));
    let dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() =>
      expect(state.updateDepartment).toHaveBeenCalledWith(1, {
        name: 'Отдел ИТ',
        code: 'DEP-IT',
        headName: undefined,
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Подразделение: удаление с отказом и подтверждением
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Отдел ИТ' }));
    expect(state.deleteDepartment).not.toHaveBeenCalled();
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Отдел ИТ' }));
    await waitFor(() => expect(state.deleteDepartment).toHaveBeenCalledWith(1));

    // Локация: создание
    await userEvent.click(screen.getByRole('button', { name: 'Добавить локацию' }));
    dialog = screen.getByRole('dialog');
    const inputs = dialog.querySelectorAll('input');
    await userEvent.type(inputs[0], 'Зал');
    await userEvent.type(inputs[1], 'Корпус В');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Добавить' }));
    await waitFor(() =>
      expect(state.createLocation).toHaveBeenCalledWith({
        name: 'Зал',
        building: 'Корпус В',
        room: undefined,
        departmentId: null,
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Локация: обновление
    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Склад' }));
    dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() =>
      expect(state.updateLocation).toHaveBeenCalledWith(1, {
        name: 'Склад',
        building: 'Корпус А',
        room: '101',
        departmentId: null,
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Локация: удаление
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Склад' }));
    await waitFor(() => expect(state.deleteLocation).toHaveBeenCalledWith(1));
  });

  test('ошибки действий показываются через showApiError', async () => {
    const state = mockDirectory({
      createLocation: jest.fn().mockRejectedValue(new Error('fail')),
      deleteDepartment: jest.fn().mockRejectedValue(new Error('fail')),
    });
    render(<DirectoryTab user={manager} />);

    await userEvent.click(screen.getByRole('button', { name: 'Добавить локацию' }));
    const dialog = screen.getByRole('dialog');
    const inputs = dialog.querySelectorAll('input');
    await userEvent.type(inputs[0], 'Зал');
    await userEvent.type(inputs[1], 'Корпус В');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Добавить' }));
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(1));

    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Отдел ИТ' }));
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(2));
    expect(state.deleteDepartment).toHaveBeenCalledWith(1);
  });

  test('состояния загрузки и ошибки с повтором', async () => {
    mockDirectory({ loading: true });
    const { rerender } = render(
      <MemoryRouter>
        <DirectoryTab user={manager} />
      </MemoryRouter>
    );
    expect(screen.getByText('Загрузка справочников…')).toBeInTheDocument();

    const state = mockDirectory({ error: new Error('fail') });
    rerender(
      <MemoryRouter>
        <DirectoryTab user={manager} />
      </MemoryRouter>
    );
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(state.reload).toHaveBeenCalled();
  });
});
