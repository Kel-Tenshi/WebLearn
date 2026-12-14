import React from 'react';
import { User, UserRole } from '../../types';
import { roleLabel } from '../../utils/roles';
import { SortHeader } from '../ui/SortHeader';
import { EmptyState } from '../ui/EmptyState';
import type { SortDir } from '../../hooks/useTableControls';

interface Props {
  users: User[];
  currentUser: User;
  onRoleChange: (id: number, role: UserRole) => void;
  onDelete: (id: number) => void;
  sortKey?: string | null;
  sortDir?: SortDir;
  onSort?: (key: string) => void;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
}

// Кем может управлять текущий пользователь:
// root — всеми, кроме себя; admin — сотрудниками и менеджерами.
function canManageTarget(actor: User, target: User): boolean {
  if (actor.id === target.id) return false;
  if (target.role === 'root') return false;
  if (target.role === 'admin') return actor.role === 'root';
  return true;
}

function assignableRoles(actor: User): UserRole[] {
  return actor.role === 'root'
    ? ['employee', 'manager', 'admin']
    : ['employee', 'manager'];
}

export const UsersTable: React.FC<Props> = ({
  users,
  currentUser,
  onRoleChange,
  onDelete,
  sortKey,
  sortDir,
  onSort,
  hasActiveFilters = false,
  onResetFilters,
}) => {
  const options = assignableRoles(currentUser);

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <SortHeader label="ID" sortKey="id" activeKey={sortKey} dir={sortDir} onSort={onSort} className="cell-num" />
            <SortHeader label="Логин" sortKey="login" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="ФИО" sortKey="fullName" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Роль" sortKey="role" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <th>Действия</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 ? (
            <tr className="empty-row">
              <td colSpan={5} className="empty-cell">
                <EmptyState
                  title={hasActiveFilters ? 'Пользователей не найдено' : 'Пользователей пока нет'}
                  hint={
                    hasActiveFilters
                      ? 'Измените запрос или сбросьте фильтры.'
                      : 'Зарегистрированные учётные записи появятся здесь.'
                  }
                  onReset={hasActiveFilters ? onResetFilters : undefined}
                />
              </td>
            </tr>
          ) : users.map((user) => {
          const editable = canManageTarget(currentUser, user);
          const isSelf = user.id === currentUser.id;

          return (
            <tr key={user.id}>
              <td className="cell-nowrap cell-num" data-label="ID">{user.id}</td>
              <td className="cell-nowrap" data-label="Логин"><b>{user.login}</b></td>
              <td data-label="ФИО">{user.fullName || '—'}</td>
              <td data-label="Роль">
                {editable ? (
                  <select
                    value={user.role}
                    onChange={(e) => onRoleChange(user.id, e.target.value as UserRole)}
                  >
                    {options.map((role) => (
                      <option key={role} value={role}>
                        {roleLabel(role)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span title={user.role === 'root' ? 'Аккаунт защищён от изменений' : undefined}>
                    {roleLabel(user.role)}
                    {isSelf && ' (вы)'}
                    {user.role === 'root' && ' · защищён'}
                  </span>
                )}
              </td>
              <td data-label="Действия">
                {editable && (
                  <button className="danger" onClick={() => onDelete(user.id)}>
                    Удалить
                  </button>
                )}
              </td>
            </tr>
          );
        })}
        </tbody>
      </table>
    </div>
  );
};
