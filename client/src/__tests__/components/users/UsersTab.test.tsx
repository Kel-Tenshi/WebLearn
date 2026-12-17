import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { UsersTab } from '../../../components/users/UsersTab';
import { userApi } from '../../../api';
import { User } from '../../../types';

const mockShowAlert = jest.fn();
const mockShowApiError = jest.fn();
const mockConfirm = jest.fn();

jest.mock('../../../context/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert, showApiError: mockShowApiError }),
}));

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));

const rootUser: User = { id: 1, login: 'root', role: 'root' };
const adminUser: User = { id: 2, login: 'admin', role: 'admin' };

const sampleUsers: User[] = [
  rootUser,
  { id: 3, login: 'emp', role: 'employee', fullName: 'Петров', departmentName: 'Цех', createdAt: '2026-12-01' },
];

describe('UsersTab and ResetDatabaseCard', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockShowAlert.mockReset();
    mockShowApiError.mockReset();
    mockConfirm.mockReset();
  });

  // Смена роли и удаление идут через API, а сброс БД доступен только root.
  test('меняет роль, удаляет пользователя и сбрасывает БД только для root', async () => {
    jest.spyOn(userApi, 'getUsers').mockResolvedValue(sampleUsers);
    const roleSpy = jest.spyOn(userApi, 'updateRole').mockResolvedValue({ id: 3, role: 'manager' });
    const delSpy = jest.spyOn(userApi, 'deleteUser').mockResolvedValue({ message: 'deleted' });
    const resetSpy = jest.spyOn(userApi, 'resetDb').mockResolvedValue({ ok: true, message: 'База сброшена' });

    const { rerender } = render(
      <MemoryRouter>
        <UsersTab currentUser={adminUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Петров')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Сбросить базу данных' })).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <UsersTab currentUser={rootUser} />
      </MemoryRouter>
    );

    await userEvent.click(screen.getByRole('button', { name: 'Изменить роль: emp' }));
    await userEvent.selectOptions(screen.getByLabelText('Роль для emp'), 'manager');
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить роль: emp' }));
    await waitFor(() => expect(roleSpy).toHaveBeenCalledWith(3, 'manager'));

    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(delSpy).toHaveBeenCalledWith(3));

    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить базу данных' }));
    await waitFor(() => expect(resetSpy).toHaveBeenCalledTimes(1));
    expect(mockShowAlert).toHaveBeenCalledWith('База сброшена', 'success');
  });
});
