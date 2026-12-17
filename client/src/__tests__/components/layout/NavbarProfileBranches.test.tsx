import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { Navbar } from '../../../components/layout/Navbar';
import { ProfileTab } from '../../../components/profile/ProfileTab';

jest.mock('../../../api', () => ({
  userApi: {
    updateProfile: jest.fn(),
    changePassword: jest.fn(),
  },
  directoryApi: {
    getDepartments: jest.fn(),
  },
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { userApi, directoryApi } = require('../../../api');

// Реальные пути импортов подставляются сборщиком тестов; ниже — проверка поведения.
const noNameUser = { id: 2, login: 'emp', role: 'employee' as const };

describe('Navbar и ProfileTab: ветки', () => {
  beforeEach(() => {
    userApi.updateProfile.mockReset();
    userApi.changePassword.mockReset();
    directoryApi.getDepartments.mockReset();
  });

  test('Navbar: логин без ФИО, закрытие меню и переход в профиль', async () => {
    const onLogout = jest.fn();
    render(
      <MemoryRouter initialEntries={['/']}>
        <Navbar user={noNameUser} onLogout={onLogout} />
        <Routes>
          <Route path="/" element={<div>Главная страница</div>} />
          <Route path="/profile" element={<div>Страница профиля</div>} />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Открыть профиль' })).toHaveTextContent('emp');

    // Закрытие меню крестиком
    await userEvent.click(screen.getByRole('button', { name: 'Открыть меню' }));
    await userEvent.click(screen.getByRole('button', { name: 'Скрыть меню' }));
    expect(screen.getByRole('button', { name: 'Открыть меню' })).toBeInTheDocument();

    // Ресайз до десктопной ширины закрывает меню
    await userEvent.click(screen.getByRole('button', { name: 'Открыть меню' }));
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 });
    fireEvent(window, new Event('resize'));
    expect(screen.getByRole('button', { name: 'Открыть меню' })).toBeInTheDocument();

    // Переход в профиль и на главную
    await userEvent.click(screen.getByRole('button', { name: 'Открыть меню' }));
    await userEvent.click(screen.getByRole('button', { name: 'Открыть профиль' }));
    expect(await screen.findByText('Страница профиля')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Открыть меню' })).toBeInTheDocument();

    await userEvent.click(screen.getByTitle('На главную'));
    expect(await screen.findByText('Главная страница')).toBeInTheDocument();
  });

  test('ProfileTab: минимальный пользователь, ошибка загрузки отделов и пустые поля', async () => {
    directoryApi.getDepartments.mockRejectedValue(new Error('fail'));
    userApi.updateProfile.mockResolvedValue({ id: 5, login: 'emp', role: 'employee' });
    const onUserUpdated = jest.fn();

    render(<ProfileTab user={{ id: 5, login: 'emp', role: 'employee' }} onUserUpdated={onUserUpdated} />);
    await waitFor(() => expect(directoryApi.getDepartments).toHaveBeenCalled());

    await userEvent.click(screen.getByRole('button', { name: 'Сохранить профиль' }));
    await waitFor(() =>
      expect(userApi.updateProfile).toHaveBeenCalledWith({
        fullName: null,
        departmentId: null,
      })
    );
    expect(onUserUpdated).toHaveBeenCalledWith({ id: 5, login: 'emp', role: 'employee' });
  });
});
