import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { RegisterView } from '../../../components/auth/RegisterView';

jest.mock('../../../api', () => ({
  authApi: {
    register: jest.fn(),
    login: jest.fn(),
  },
}));

jest.mock('../../../hooks/usePasswordStrength', () => ({
  usePasswordStrength: jest.fn(),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { usePasswordStrength } = require('../../../hooks/usePasswordStrength');

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { authApi } = require('../../../api');

function renderRegister(onSuccess = jest.fn()) {
  const utils = render(
    <MemoryRouter initialEntries={['/register']}>
      <Routes>
        <Route path="/register" element={<RegisterView onSuccess={onSuccess} />} />
        <Route path="/" element={<div>Главная страница</div>} />
      </Routes>
    </MemoryRouter>
  );

  return {
    ...utils,
    onSuccess,
    getInputs: () => utils.container.querySelectorAll('input'),
  };
}

describe('RegisterView', () => {
  beforeEach(() => {
    authApi.register.mockReset();
    authApi.login.mockReset();
    usePasswordStrength.mockReturnValue({ strength: null, pending: false });
  });

  // Пустая форма регистрации не отправляется и показывает ошибки полей.
  test('валидация: пустая форма', async () => {
    renderRegister();

    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

    expect(await screen.findByText('Введите логин')).toBeInTheDocument();
    expect(screen.getByText('Введите пароль')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  // Короткий пароль и несовпадение подтверждения блокируют отправку.
  test('валидация: короткий пароль и несовпадение подтверждения', async () => {
    const { getInputs } = renderRegister();

    let inputs = getInputs();
    await userEvent.type(inputs[0], 'new_user');
    await userEvent.type(inputs[1], '123');

    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
    expect(await screen.findByText(/минимум 6 символов/)).toBeInTheDocument();

    // Подтверждение появляется после ввода пароля
    inputs = getInputs();
    expect(inputs.length).toBe(4);

    await userEvent.clear(inputs[1]);
    await userEvent.type(inputs[1], 'secret123');
    await userEvent.type(getInputs()[2], 'secret124');

    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
    expect(await screen.findByText('Пароли не совпадают')).toBeInTheDocument();
    expect(authApi.register).not.toHaveBeenCalled();
  });

  // Поле ФИО обрезает ввод до 120 символов.
  test('валидация: ФИО длиннее 120 символов не вводится', async () => {
    const { getInputs } = renderRegister();
    let inputs = getInputs();

    await userEvent.type(inputs[0], 'long_name');
    await userEvent.type(inputs[1], 'secret123');
    await userEvent.type(getInputs()[2], 'secret123');

    inputs = getInputs();
    fireEvent.change(inputs[3], { target: { value: 'Ф'.repeat(121) } });

    expect(getInputs()[3]).toHaveValue('Ф'.repeat(120));
  });

  // Регистрация создаёт пользователя, логинит его и переходит на главную.
  test('успешная регистрация: регистрирует, входит и переходит на главную', async () => {
    authApi.register.mockResolvedValue({
      id: 10,
      login: 'new_user',
      role: 'employee',
      fullName: 'Новый Пользователь',
    });
    authApi.login.mockResolvedValue({
      ok: true,
      user: { id: 10, login: 'new_user', role: 'employee', fullName: 'Новый Пользователь' },
    });

    const { getInputs, onSuccess } = renderRegister();
    const inputs = getInputs();

    await userEvent.type(inputs[0], '  new_user  ');
    await userEvent.type(inputs[1], 'secret123');
    await userEvent.type(getInputs()[2], 'secret123');
    await userEvent.type(getInputs()[3], '  Новый Пользователь  ');

    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

    await waitFor(() => {
      expect(authApi.register).toHaveBeenCalledWith(
        'new_user',
        'secret123',
        'Новый Пользователь'
      );
      expect(authApi.login).toHaveBeenCalledWith('new_user', 'secret123');
      expect(onSuccess).toHaveBeenCalled();
    });

    expect(await screen.findByText('Главная страница')).toBeInTheDocument();
  });

  // Пока идёт проверка пароля, кнопка disabled с aria-busy и запрос не уходит.
  test('пока идёт проверка пароля, кнопка заблокирована и регистрация не отправляется', async () => {
    usePasswordStrength.mockReturnValue({ strength: null, pending: true });

    const { getInputs } = renderRegister();
    const inputs = getInputs();

    await userEvent.type(inputs[0], 'new_user');
    await userEvent.type(inputs[1], 'secret123');
    await userEvent.type(getInputs()[2], 'secret123');

    const button = screen.getByRole('button', { name: 'Зарегистрироваться' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(await screen.findByText('Проверяем пароль…')).toBeInTheDocument();

    await userEvent.click(button);

    expect(authApi.register).not.toHaveBeenCalled();
    expect(authApi.login).not.toHaveBeenCalled();
  });

  // После проверки пароля кнопка снова активна и показывает оценку.
  test('после проверки пароля кнопка снова доступна', async () => {
    usePasswordStrength.mockReturnValue({ strength: null, pending: true });

    const { getInputs } = renderRegister();
    const inputs = getInputs();
    await userEvent.type(inputs[1], 'secret123');

    expect(screen.getByRole('button', { name: 'Зарегистрироваться' })).toBeDisabled();

    usePasswordStrength.mockReturnValue({
      strength: { className: 'strength-strong', label: 'Надёжный пароль', hint: '', width: '100%' },
      pending: false,
    });

    // Повторный рендер после завершения проверки
    await userEvent.type(screen.getByLabelText('Логин'), 'u');

    expect(screen.getByRole('button', { name: 'Зарегистрироваться' })).toBeEnabled();
    expect(screen.getByText('Надёжный пароль')).toBeInTheDocument();
  });

  // Ошибка регистрации выводится в баннере, вход не выполняется.
  test('ошибка регистрации показывается в баннере', async () => {
    authApi.register.mockRejectedValue(new Error('Такой пользователь уже есть'));

    const { getInputs } = renderRegister();
    const inputs = getInputs();

    await userEvent.type(inputs[0], 'admin');
    await userEvent.type(inputs[1], 'secret123');
    await userEvent.type(getInputs()[2], 'secret123');

    await userEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));

    expect(await screen.findByText('Такой пользователь уже есть')).toBeInTheDocument();
    expect(authApi.login).not.toHaveBeenCalled();
  });
});
