import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { UsersTab } from '../../../components/users/UsersTab';

const mockShowAlert = jest.fn();
const mockShowApiError = jest.fn();
const mockConfirm = jest.fn();

jest.mock('../../../hooks/useUsers', () => ({
  useUsers: jest.fn(),
}));

jest.mock('../../../context/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert, showApiError: mockShowApiError }),
}));

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { useUsers } = require('../../../hooks/useUsers');

const rootUser = { id: 1, login: 'root', role: 'root' as const, fullName: 'root' };
const adminUser = { id: 2, login: 'admin', role: 'admin' as const };
const managerUser = { id: 3, login: 'manager', role: 'manager' as const };
const employeeUser = { id: 4, login: 'user', role: 'employee' as const };

const users = [
  rootUser,
  adminUser,
  { id: 3, login: 'manager', role: 'manager', createdAt: '2026-12-08 20:00:00' },
  { id: 4, login: 'user', role: 'employee', fullName: 'Петров', departmentName: 'Цех' },
  { id: 5, login: 'guest', role: 'guest' },
] as any;

function mockUsers(overrides: Record<string, unknown> = {}) {
  const reload = jest.fn().mockResolvedValue(undefined);
  const updateRole = jest.fn().mockResolvedValue(undefined);
  const deleteUser = jest.fn().mockResolvedValue(undefined);
  const resetDb = jest.fn().mockResolvedValue({ message: 'База сброшена' });
  useUsers.mockReturnValue({
    users,
    loading: false,
    error: null,
    reload,
    updateRole,
    deleteUser,
    resetDb,
    ...overrides,
  });
  return { reload, updateRole, deleteUser, resetDb };
}

function clickAllSortHeaders() {
  for (const header of screen.getAllByRole('columnheader')) {
    if (header.className.includes('sortable')) fireEvent.click(header);
  }
}

describe('UsersTab и UsersTable: ветки', () => {
  beforeEach(() => {
    useUsers.mockReset();
    mockShowAlert.mockReset();
    mockShowApiError.mockReset();
    mockConfirm.mockReset();
  });

  test('состояния загрузки и ошибки', async () => {
    mockUsers({ loading: true });
    const { rerender } = render(
      <MemoryRouter>
        <UsersTab currentUser={rootUser} />
      </MemoryRouter>
    );
    expect(screen.getByText('Загрузка пользователей…')).toBeInTheDocument();

    const state = mockUsers({ error: new Error('fail') });
    rerender(
      <MemoryRouter>
        <UsersTab currentUser={rootUser} />
      </MemoryRouter>
    );
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(state.reload).toHaveBeenCalled();
  });

  test('поиск, фильтр, сортировка и пустые состояния', async () => {
    mockUsers();
    const { rerender } = render(<UsersTab currentUser={rootUser} />);

    clickAllSortHeaders();

    const search = screen.getByPlaceholderText(
      'Найти пользователя по логину, ФИО, подразделению…'
    );
    await userEvent.type(search, 'admin');
    expect(screen.getByText('admin')).toBeInTheDocument();
    expect(screen.queryByText('manager')).not.toBeInTheDocument();
    await userEvent.clear(search);

    await userEvent.selectOptions(screen.getByLabelText('Фильтр: Роль'), 'employee');
    expect(screen.getByText('user')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить' }));

    await userEvent.type(search, 'zzz');
    expect(screen.getByText('Пользователей не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('admin')).toBeInTheDocument();

    useUsers.mockReturnValue({
      users: [],
      loading: false,
      error: null,
      reload: jest.fn(),
      updateRole: jest.fn(),
      deleteUser: jest.fn(),
      resetDb: jest.fn(),
    });
    rerender(<UsersTab currentUser={rootUser} />);
    expect(screen.getByText('Пользователей пока нет')).toBeInTheDocument();
  });

  test('смена роли, отмена редактирования, удаление и сброс базы', async () => {
    const state = mockUsers();
    render(<UsersTab currentUser={rootUser} />);

    // Смена роли
    await userEvent.click(screen.getByRole('button', { name: 'Изменить роль: manager' }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Роль для manager' }), 'employee');
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить роль: manager' }));
    await waitFor(() => expect(state.updateRole).toHaveBeenCalledWith(3, 'employee'));
    expect(mockShowAlert).toHaveBeenCalledWith('Роль пользователя изменена', 'success');

    // Отмена редактирования роли
    await userEvent.click(screen.getByRole('button', { name: 'Изменить роль: manager' }));
    await userEvent.click(screen.getByRole('button', { name: 'Отменить смену роли' }));
    expect(screen.getByRole('button', { name: 'Изменить роль: manager' })).toBeInTheDocument();

    // Ошибка обновления роли
    state.updateRole.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Изменить роль: manager' }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Роль для manager' }), 'employee');
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить роль: manager' }));
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(1));

    // Удаление: отказ и подтверждение
    mockConfirm.mockResolvedValueOnce(false);
    const managerRow = screen.getByText('manager').closest('tr') as HTMLElement;
    await userEvent.click(within(managerRow).getByRole('button', { name: 'Удалить' }));
    expect(state.deleteUser).not.toHaveBeenCalled();

    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(managerRow).getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(state.deleteUser).toHaveBeenCalledWith(3));
    expect(mockShowAlert).toHaveBeenCalledWith('Пользователь удалён', 'success');

    // Ошибка удаления
    state.deleteUser.mockRejectedValueOnce(new Error('fail'));
    mockConfirm.mockResolvedValueOnce(true);
    const userRow = screen.getByText('user').closest('tr') as HTMLElement;
    await userEvent.click(within(userRow).getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(2));

    // Сброс базы: отказ и ошибка
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить базу данных' }));
    expect(state.resetDb).not.toHaveBeenCalled();

    state.resetDb.mockRejectedValueOnce(new Error('fail'));
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить базу данных' }));
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(3));
  });
});
