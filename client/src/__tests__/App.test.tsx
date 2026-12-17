import React from 'react';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from '../App';
import { ApiError, authApi, userApi } from '../api';

jest.mock('../api', () => {
  const actual = jest.requireActual('../api');

  return {
    ...actual,
    userApi: {
      ...actual.userApi,
      getMe: jest.fn(),
    },
    authApi: {
      ...actual.authApi,
      logout: jest.fn(),
    },
  };
});

describe('App', () => {
  // Без активной сессии после проверки /user/me рендерится экран входа.
  test('показывает экран входа для неавторизованного пользователя', async () => {
    (userApi.getMe as jest.Mock).mockRejectedValue(new ApiError(401, 'Не авторизован'));

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(screen.getByText(/Загрузка сессии/i)).toBeInTheDocument();
    expect(await screen.findByText('Авторизация')).toBeInTheDocument();
  });

  // Сбой проверки сессии показывает экран ошибки.
  test('показывает ошибку, если сессию не удалось проверить', async () => {
    (userApi.getMe as jest.Mock).mockRejectedValue(new ApiError(500, 'Сервер упал'));

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('Ошибка сервера')).toBeInTheDocument();
  });

  // При mustChangePassword показывается экран смены пароля вместо навигации.
  test('для временного пароля показывает экран смены пароля вместо навигации', async () => {
    (userApi.getMe as jest.Mock).mockResolvedValue({
      id: 1,
      login: 'root',
      role: 'root',
      mustChangePassword: true,
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: 'Смена пароля' })
    ).toBeInTheDocument();
    expect(screen.queryByText('Авторизация')).not.toBeInTheDocument();
  });

  // Сотруднику закрыт /users (403), выход и auth:expired сбрасывают сессию.
  test('сотрудник получает 403 в /users, выход и auth:expired сбрасывают сессию', async () => {
    (userApi.getMe as jest.Mock).mockResolvedValue({
      id: 4,
      login: 'user',
      role: 'employee',
      fullName: 'Петров',
    });
    (authApi.logout as jest.Mock).mockResolvedValue({ ok: true });

    render(
      <MemoryRouter initialEntries={['/users']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText('403')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: /Выйти/ }));
    await waitFor(() => expect(authApi.logout).toHaveBeenCalledTimes(1));
    expect(await screen.findByText('Авторизация')).toBeInTheDocument();
  });

  // Событие auth:expired сбрасывает сессию и возвращает на экран входа.
  test('событие auth:expired возвращает на экран входа', async () => {
    (userApi.getMe as jest.Mock).mockResolvedValue({
      id: 1,
      login: 'admin',
      role: 'admin',
      fullName: 'Администратор',
    });

    render(
      <MemoryRouter initialEntries={['/profile']}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Профиль' })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new Event('auth:expired'));
    });

    expect(await screen.findByText('Авторизация')).toBeInTheDocument();
  });
});
