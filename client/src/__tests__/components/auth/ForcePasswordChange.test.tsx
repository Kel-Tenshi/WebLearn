import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ForcePasswordChange } from '../../../components/auth/ForcePasswordChange';

jest.mock('../../../api', () => ({
  userApi: {
    changePassword: jest.fn(),
  },
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { userApi } = require('../../../api');

describe('ForcePasswordChange', () => {
  const rootUser = { id: 1, login: 'root', role: 'root' as const };

  beforeEach(() => {
    userApi.changePassword.mockReset();
  });

  // Валидация требует текущий и новый пароль, длину ≥ 6 и совпадение подтверждения.
  test('проверяет заполненность, длину и совпадение паролей', async () => {
    render(<ForcePasswordChange user={rootUser} onChanged={jest.fn()} onLogout={jest.fn()} />);

    await userEvent.click(screen.getByRole('button', { name: 'Сменить пароль' }));
    expect(await screen.findByText('Введите текущий пароль')).toBeInTheDocument();
    expect(screen.getByText('Введите новый пароль')).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Текущий пароль'), 'temp123');
    await userEvent.type(screen.getByLabelText('Новый пароль'), '123');
    await userEvent.click(screen.getByRole('button', { name: 'Сменить пароль' }));
    expect(await screen.findByText(/минимум 6 символов/)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Новый пароль'), '456789');
    await userEvent.type(screen.getByLabelText('Повторите новый пароль'), 'other123');
    await userEvent.click(screen.getByRole('button', { name: 'Сменить пароль' }));
    expect(await screen.findByText('Пароли не совпадают')).toBeInTheDocument();
    expect(userApi.changePassword).not.toHaveBeenCalled();
  });

  // Ошибка API показывается, успешная смена вызывает onChanged, выход работает.
  test('успешно меняет пароль, обрабатывает ошибку API и выход', async () => {
    const onChanged = jest.fn();
    const onLogout = jest.fn();
    userApi.changePassword.mockRejectedValueOnce({ message: 'Неверный текущий пароль' });

    render(<ForcePasswordChange user={rootUser} onChanged={onChanged} onLogout={onLogout} />);

    await userEvent.type(screen.getByLabelText('Текущий пароль'), 'wrong123');
    await userEvent.type(screen.getByLabelText('Новый пароль'), 'newSecret1');
    await userEvent.type(screen.getByLabelText('Повторите новый пароль'), 'newSecret1');
    await userEvent.click(screen.getByRole('button', { name: 'Сменить пароль' }));

    expect(await screen.findByText('Неверный текущий пароль')).toBeInTheDocument();
    expect(onChanged).not.toHaveBeenCalled();

    userApi.changePassword.mockResolvedValueOnce({ ok: true, message: 'ok' });
    await userEvent.click(screen.getByRole('button', { name: 'Сменить пароль' }));
    await waitFor(() => expect(onChanged).toHaveBeenCalledTimes(1));

    await userEvent.click(screen.getByRole('button', { name: 'Выйти из аккаунта' }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
