import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LoginView } from '../../../components/auth/LoginView';
import { RegisterView } from '../../../components/auth/RegisterView';
import { ForcePasswordChange } from '../../../components/auth/ForcePasswordChange';

jest.mock('../../../api', () => ({
  authApi: {
    login: jest.fn(),
    register: jest.fn(),
  },
  userApi: {
    changePassword: jest.fn(),
  },
}));

jest.mock('../../../hooks/usePasswordStrength', () => ({
  usePasswordStrength: jest.fn(),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { authApi, userApi } = require('../../../api');
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { usePasswordStrength } = require('../../../hooks/usePasswordStrength');

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<LoginView onSuccess={jest.fn()} />} />
        <Route path="/" element={<div>Главная</div>} />
      </Routes>
    </MemoryRouter>
  );
}

function renderRegister() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterView onSuccess={jest.fn()} />} />
        <Route path="/" element={<div>Главная</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Auth views: ветки', () => {
  beforeEach(() => {
    authApi.login.mockReset();
    authApi.register.mockReset();
    userApi.changePassword.mockReset();
    usePasswordStrength.mockReset();
    usePasswordStrength.mockReturnValue({ strength: null, pending: false });
  });

  test('LoginView: очистка ошибок при вводе и запасное сообщение об ошибке', async () => {
    renderLogin();

    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));
    expect(await screen.findByText('Введите логин')).toBeInTheDocument();
    expect(screen.getByText('Введите пароль')).toBeInTheDocument();

    // Ввод очищает ошибки поля
    await userEvent.type(screen.getByLabelText('Логин'), 'ab');
    expect(screen.queryByText('Введите логин')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Логин'), 'c');
    await userEvent.type(screen.getByLabelText('Пароль'), '123456');
    expect(screen.queryByText('Введите пароль')).not.toBeInTheDocument();

    // Ошибка API без message использует запасной текст
    authApi.login.mockRejectedValue({});
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));
    expect(
      await screen.findByText('Не удалось выполнить вход. Попробуйте ещё раз')
    ).toBeInTheDocument();

    // Ввод логина сбрасывает баннер ошибки
    await userEvent.type(screen.getByLabelText('Логин'), 'd');
    expect(
      screen.queryByText('Не удалось выполнить вход. Попробуйте ещё раз')
    ).not.toBeInTheDocument();
  });

  test('RegisterView: валидация, подсказка пароля, ожидание и ошибки API', async () => {
    renderRegister();

    // Пустая форма
    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
    expect(await screen.findByText('Введите логин')).toBeInTheDocument();
    expect(screen.getByText('Введите пароль')).toBeInTheDocument();

    // Ввод логина и пароля очищает ошибки и показывает подтверждение
    await userEvent.type(screen.getByLabelText('Логин'), 'ab');
    expect(screen.queryByText('Введите логин')).not.toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Пароль'), '123456');
    expect(screen.queryByText('Введите пароль')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Подтверждение пароля')).toBeInTheDocument();

    // Короткий логин, пустое подтверждение и невалидное ФИО
    const fullNameInput = screen.getByLabelText('ФИО');
    await userEvent.type(fullNameInput, 'A');
    fireEvent.submit(fullNameInput.closest('form') as HTMLFormElement);
    expect(await screen.findByText(/минимум 3 символа/)).toBeInTheDocument();
    expect(screen.getByText('Подтвердите пароль')).toBeInTheDocument();
    expect(screen.getByText(/ФИО: 2–120/)).toBeInTheDocument();

    // Исправляем ФИО и подтверждение
    await userEvent.clear(fullNameInput);
    await userEvent.type(fullNameInput, 'Иван');
    expect(screen.queryByText(/ФИО: 2–120/)).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Подтверждение пароля'), '123456');
    expect(screen.queryByText('Подтвердите пароль')).not.toBeInTheDocument();

    const loginInput = screen.getByLabelText('Логин');
    await userEvent.clear(loginInput);
    await userEvent.type(loginInput, 'valid_user');

    // Подсказка силы пароля
    usePasswordStrength.mockReturnValue({
      strength: { label: 'Надёжный', hint: 'Добавьте символ', className: 'x', width: '80%' },
      pending: false,
    });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'secret123' } });
    expect(await screen.findByText('Добавьте символ')).toBeInTheDocument();

    // Ожидание проверки пароля блокирует отправку
    usePasswordStrength.mockReturnValue({ strength: null, pending: true });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'secret124' } });
    expect(await screen.findByText('Проверяем пароль…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Зарегистрироваться' })).toBeDisabled();

    // Приводим пароль и подтверждение к валидному состоянию
    usePasswordStrength.mockReturnValue({ strength: null, pending: false });
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'secret125' } });
    fireEvent.change(screen.getByLabelText('Подтверждение пароля'), {
      target: { value: 'secret125' },
    });

    // Ошибка API без message; ввод логина сбрасывает баннер
    authApi.register.mockRejectedValue({});
    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
    expect(
      await screen.findByText('Не удалось зарегистрироваться. Попробуйте ещё раз')
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Логин'), 'x');
    expect(
      screen.queryByText('Не удалось зарегистрироваться. Попробуйте ещё раз')
    ).not.toBeInTheDocument();

    // Сброс баннера при вводе пароля
    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
    expect(
      await screen.findByText('Не удалось зарегистрироваться. Попробуйте ещё раз')
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'secret1234' } });
    expect(
      screen.queryByText('Не удалось зарегистрироваться. Попробуйте ещё раз')
    ).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Подтверждение пароля'), {
      target: { value: 'secret1234' },
    });

    // Сброс баннера при вводе подтверждения
    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
    expect(
      await screen.findByText('Не удалось зарегистрироваться. Попробуйте ещё раз')
    ).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Подтверждение пароля'), {
      target: { value: 'secret1234a' },
    });
    expect(
      screen.queryByText('Не удалось зарегистрироваться. Попробуйте ещё раз')
    ).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'secret1234a' } });

    // Сброс баннера при вводе ФИО
    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
    expect(
      await screen.findByText('Не удалось зарегистрироваться. Попробуйте ещё раз')
    ).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('ФИО'), 'в');
    expect(
      screen.queryByText('Не удалось зарегистрироваться. Попробуйте ещё раз')
    ).not.toBeInTheDocument();

    // Ошибка несовпадения подтверждения очищается при смене пароля
    fireEvent.change(screen.getByLabelText('Подтверждение пароля'), {
      target: { value: 'secret1234' },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
    expect(await screen.findByText('Пароли не совпадают')).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Пароль'), { target: { value: 'secret1235' } });
    expect(screen.queryByText('Пароли не совпадают')).not.toBeInTheDocument();
  });

  test('ForcePasswordChange: запасное сообщение об ошибке', async () => {
    userApi.changePassword.mockRejectedValue({});
    render(
      <MemoryRouter>
        <ForcePasswordChange
          user={{ id: 1, login: 'root', role: 'root' }}
          onChanged={jest.fn()}
          onLogout={jest.fn()}
        />
      </MemoryRouter>
    );

    await userEvent.type(screen.getByLabelText('Текущий пароль'), 'temp123');
    await userEvent.type(screen.getByLabelText('Новый пароль'), 'newsecret1');
    await userEvent.type(screen.getByLabelText('Повторите новый пароль'), 'newsecret1');
    await userEvent.click(screen.getByRole('button', { name: 'Сменить пароль' }));

    expect(
      await screen.findByText('Не удалось сменить пароль. Попробуйте ещё раз')
    ).toBeInTheDocument();
  });
});
