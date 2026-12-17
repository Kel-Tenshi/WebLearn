import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UsersTable } from '../../../components/users/UsersTable';
import { User } from '../../../types';

const users: User[] = [
  {
    id: 1,
    login: 'root',
    role: 'root',
    fullName: 'Владелец системы',
    departmentName: 'Складской комплекс',
    createdAt: '2026-12-08 20:00:00',
  },
  {
    id: 2,
    login: 'admin',
    role: 'admin',
    fullName: 'Администратор Системы',
    departmentName: 'Складской комплекс',
    createdAt: '2026-12-08 20:00:00',
  },
  {
    id: 3,
    login: 'manager',
    role: 'manager',
    fullName: 'Иванов Иван Иванович',
    departmentName: 'Производственный цех №1',
    createdAt: '2026-12-08 20:00:00',
  },
  {
    id: 4,
    login: 'user',
    role: 'employee',
    fullName: 'Петров Алексей Сергеевич',
    departmentName: 'Лаборатория неразрушающего контроля',
    createdAt: '2026-12-08 20:00:00',
  },
];

describe('UsersTable', () => {
  // Таблица показывает подразделение, дату и бейдж роли; root защищён от изменений.
  test('показывает подразделение, дату и роль бейджем; root защищён', () => {
    render(
      <UsersTable
        users={users}
        currentUser={users[0]}
        onRoleChange={jest.fn()}
        onDelete={jest.fn()}
      />
    );

    const rootRow = screen.getByText('root').closest('tr') as HTMLElement;
    expect(within(rootRow).getByText('Складской комплекс')).toBeInTheDocument();
    expect(within(rootRow).getByText('08.12.2026')).toBeInTheDocument();
    expect(within(rootRow).getByText('(вы)')).toBeInTheDocument();
    expect(within(rootRow).getByText('защищён')).toBeInTheDocument();
    expect(within(rootRow).queryByRole('button', { name: /Изменить роль/ })).not.toBeInTheDocument();

    const adminRow = screen.getByText('admin').closest('tr') as HTMLElement;
    expect(within(adminRow).getByRole('button', { name: 'Изменить роль: admin' })).toBeInTheDocument();
    expect(within(adminRow).getByRole('button', { name: 'Удалить' })).toBeInTheDocument();
  });

  // admin не может назначать администраторов и трогать admin/root.
  test('admin не может назначать администраторов и трогать admin/root', async () => {
    render(
      <UsersTable
        users={users}
        currentUser={users[1]}
        onRoleChange={jest.fn()}
        onDelete={jest.fn()}
      />
    );

    const adminRow = screen.getByText('admin').closest('tr') as HTMLElement;
    expect(within(adminRow).getByText('(вы)')).toBeInTheDocument();
    expect(within(adminRow).queryByRole('button')).not.toBeInTheDocument();

    // Удалять можно только сотрудников и менеджеров
    expect(screen.getAllByRole('button', { name: 'Удалить' })).toHaveLength(2);

    await userEvent.click(screen.getByRole('button', { name: 'Изменить роль: user' }));
    expect(screen.queryByRole('option', { name: 'Администратор' })).not.toBeInTheDocument();
  });

  // Смена роли через кнопку «Изменить» и подтверждение передаёт id и новую роль.
  test('смена роли по кнопке «Изменить» и подтверждению передаёт id и новую роль', async () => {
    const onRoleChange = jest.fn();
    render(
      <UsersTable
        users={users}
        currentUser={users[1]}
        onRoleChange={onRoleChange}
        onDelete={jest.fn()}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Изменить роль: user' }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Роль для user' }), 'manager');
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить роль: user' }));

    expect(onRoleChange).toHaveBeenCalledWith(4, 'manager');
  });

  // Кнопка удаления передаёт id пользователя в onDelete.
  test('удаление передаёт id', async () => {
    const onDelete = jest.fn();
    render(
      <UsersTable
        users={users}
        currentUser={users[0]}
        onRoleChange={jest.fn()}
        onDelete={onDelete}
      />
    );

    const managerRow = screen.getByText('manager').closest('tr') as HTMLElement;
    await userEvent.click(within(managerRow).getByRole('button', { name: 'Удалить' }));

    expect(onDelete).toHaveBeenCalledWith(3);
  });
});
