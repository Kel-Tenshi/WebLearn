import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { Navbar } from '../../../components/layout/Navbar';
import { User } from '../../../types';

const rootUser: User = {
  id: 1,
  login: 'root',
  role: 'root',
  fullName: 'Иван Владелец',
};

const employeeUser: User = {
  id: 4,
  login: 'user',
  role: 'employee',
  fullName: 'Петров Алексей Сергеевич',
};

function renderNavbar(user: User) {
  const onLogout = jest.fn();
  const utils = render(
    <MemoryRouter initialEntries={['/']}>
      <Navbar user={user} onLogout={onLogout} />
    </MemoryRouter>
  );

  return { ...utils, onLogout };
}

describe('Navbar', () => {
  // В профиле показываются ФИО и русская подпись роли вместо логина.
  test('показывает ФИО и роль вместо логина', () => {
    renderNavbar(rootUser);

    const profile = screen.getByRole('button', { name: 'Открыть профиль' });
    expect(profile).toHaveTextContent('Иван Владелец');
    expect(profile).toHaveTextContent(/\(владелец системы\)/);
    expect(profile).not.toHaveTextContent(/\(root\)/);
  });

  // Вкладка «Пользователи» доступна admin/root и скрыта для сотрудника.
  test('раздел «Пользователи» виден admin и root, но не сотруднику', () => {
    const { unmount } = renderNavbar(rootUser);
    expect(screen.getByRole('button', { name: 'Пользователи' })).toBeInTheDocument();
    unmount();

    renderNavbar(employeeUser);
    expect(screen.queryByRole('button', { name: 'Пользователи' })).not.toBeInTheDocument();
  });

  // Кнопка выхода вызывает переданный обработчик.
  test('выход вызывает обработчик', async () => {
    const { onLogout } = renderNavbar(employeeUser);

    await userEvent.click(screen.getByRole('button', { name: /Выйти/ }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });

  // Активная вкладка получает класс active по текущему маршруту.
  test('активный раздел подсвечен', () => {
    render(
      <MemoryRouter initialEntries={['/equipment']}>
        <Navbar user={employeeUser} onLogout={jest.fn()} />
      </MemoryRouter>
    );

    expect(screen.getByRole('button', { name: 'Оборудование' })).toHaveClass('active');
    expect(screen.getByRole('button', { name: 'Главная' })).not.toHaveClass('active');
  });

  // Гамбургер открывает/закрывает меню и синхронизирует aria-expanded и класс topbar.
  test('гамбургер открывает и закрывает меню, сообщая состояние в aria-expanded', async () => {
    renderNavbar(employeeUser);

    const toggle = screen.getByRole('button', { name: 'Открыть меню' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'topbar-nav');
    expect(document.querySelector('.topbar')).not.toHaveClass('menu-open');

    await userEvent.click(toggle);

    const opened = screen.getByRole('button', { name: 'Закрыть меню' });
    expect(opened).toHaveAttribute('aria-expanded', 'true');
    expect(document.querySelector('.topbar')).toHaveClass('menu-open');

    await userEvent.click(opened);

    expect(screen.getByRole('button', { name: 'Открыть меню' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  // Переход по вкладке закрывает мобильное меню.
  test('меню закрывается после перехода по вкладке', async () => {
    renderNavbar(employeeUser);

    await userEvent.click(screen.getByRole('button', { name: 'Открыть меню' }));
    await userEvent.click(screen.getByRole('button', { name: 'Оборудование' }));

    expect(screen.getByRole('button', { name: 'Открыть меню' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  // Клавиша Esc закрывает открытое меню.
  test('Esc закрывает открытое меню', async () => {
    renderNavbar(employeeUser);

    await userEvent.click(screen.getByRole('button', { name: 'Открыть меню' }));
    expect(screen.getByRole('button', { name: 'Закрыть меню' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );

    await userEvent.keyboard('{Escape}');

    expect(screen.getByRole('button', { name: 'Открыть меню' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });

  // Клик по бэкдропу закрывает открытое меню.
  test('клик по бэкдропу закрывает открытое меню', async () => {
    renderNavbar(employeeUser);

    await userEvent.click(screen.getByRole('button', { name: 'Открыть меню' }));
    const backdrop = document.querySelector('.nav-drawer-backdrop') as HTMLElement;
    expect(backdrop).toBeInTheDocument();

    await userEvent.click(backdrop);

    expect(screen.getByRole('button', { name: 'Открыть меню' })).toHaveAttribute(
      'aria-expanded',
      'false'
    );
  });
});
