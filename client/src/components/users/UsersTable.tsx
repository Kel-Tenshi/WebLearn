import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { User, UserRole } from '../../types';
import { roleLabel } from '../../utils/roles';
import { formatDate } from '../../utils/dates';
import { SortHeader } from '../ui/SortHeader';
import { EmptyState } from '../ui/EmptyState';
import type { SortDir } from '../../hooks/useTableControls';
import type { StatusTone } from '../../config/statusMachine';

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

const ROLE_TONES: Record<UserRole, StatusTone | 'primary'> = {
  root: 'primary',
  admin: 'warning',
  manager: 'info',
  employee: 'neutral',
};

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
  const [editingRoleId, setEditingRoleId] = useState<number | null>(null);
  const [draftRole, setDraftRole] = useState<UserRole>('employee');

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <SortHeader label="ID" sortKey="id" activeKey={sortKey} dir={sortDir} onSort={onSort} className="cell-num" />
            <SortHeader label="Логин" sortKey="login" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="ФИО" sortKey="fullName" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Подразделение" sortKey="departmentName" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Роль" sortKey="role" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Дата" sortKey="createdAt" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <th className="cell-actions">Действия</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 ? (
            <tr className="empty-row">
              <td colSpan={7} className="empty-cell">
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
          ) : (
            users.map((user) => {
              const editable = canManageTarget(currentUser, user);
              const isSelf = user.id === currentUser.id;
              const isEditing = editable && editingRoleId === user.id;

              return (
                <tr key={user.id}>
                  <td className="cell-nowrap cell-num" data-label="ID">{user.id}</td>
                  <td className="cell-nowrap" data-label="Логин"><b>{user.login}</b></td>
                  <td data-label="ФИО">{user.fullName || '—'}</td>
                  <td data-label="Подразделение">{user.departmentName || '—'}</td>
                  <td data-label="Роль">
                    {isEditing ? (
                      <div className="user-role-edit">
                        <select
                          aria-label={`Роль для ${user.login}`}
                          value={draftRole}
                          onChange={(e) => setDraftRole(e.target.value as UserRole)}
                        >
                          {options.map((role) => (
                            <option key={role} value={role}>
                              {roleLabel(role)}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          className="status-action tone-primary"
                          aria-label={`Сохранить роль: ${user.login}`}
                          title="Сохранить"
                          onClick={() => {
                            if (draftRole !== user.role) onRoleChange(user.id, draftRole);
                            setEditingRoleId(null);
                          }}
                        >
                          <Check size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="status-action tone-neutral"
                          aria-label="Отменить смену роли"
                          title="Отмена"
                          onClick={() => setEditingRoleId(null)}
                        >
                          <X size={14} aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <div className="user-role-cell">
                        <span className="user-role-main">
                          <span
                            className={`status-badge tone-${ROLE_TONES[user.role]}`}
                            title={user.role === 'root' ? 'Аккаунт защищён от изменений' : undefined}
                          >
                            {roleLabel(user.role)}
                          </span>
                          {isSelf && <span className="user-role-note">(вы)</span>}
                          {user.role === 'root' && <span className="user-role-note">защищён</span>}
                        </span>
                        {editable && (
                          <button
                            type="button"
                            className="status-action tone-neutral user-role-trigger"
                            aria-label={`Изменить роль: ${user.login}`}
                            onClick={() => {
                              setEditingRoleId(user.id);
                              setDraftRole(user.role);
                            }}
                          >
                            Изменить
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="cell-nowrap" data-label="Дата">
                    {formatDate(user.createdAt)}
                  </td>
                  <td className="cell-actions" data-label="Действия">
                    {editable ? (
                      <button className="danger" onClick={() => onDelete(user.id)}>
                        Удалить
                      </button>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
};
