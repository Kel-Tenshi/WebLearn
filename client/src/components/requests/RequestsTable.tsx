import React from 'react';
import { RequestItem, RequestStatus } from '../../types';
import { StatusBadge } from '../ui/StatusBadge';
import { StatusActions } from '../ui/StatusActions';
import { SortHeader } from '../ui/SortHeader';
import { EmptyState } from '../ui/EmptyState';
import { getNextStatuses, getStatusActions } from '../../config/statusMachine';
import type { StatusAction } from '../../config/statusMachine';
import { displayPerson } from '../../utils/people';
import { formatDateTime } from '../../utils/dates';
import type { SortDir } from '../../hooks/useTableControls';

interface Props {
  requests: RequestItem[];
  canManage: boolean;
  currentUserLogin: string;
  onStatusChange: (id: number, status: RequestStatus) => void;
  sortKey?: string | null;
  sortDir?: SortDir;
  onSort?: (key: string) => void;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
}

export const RequestsTable: React.FC<Props> = ({
  requests,
  canManage,
  currentUserLogin,
  onStatusChange,
  sortKey,
  sortDir,
  onSort,
  hasActiveFilters = false,
  onResetFilters,
}) => {
  const getActions = (request: RequestItem): StatusAction[] => {
    if (canManage) return getStatusActions('request', request.status);

    // Сотрудник может отменить только свою заявку и только до выполнения.
    if (
      request.applicant === currentUserLogin &&
      getNextStatuses('request', request.status).includes('Отменено')
    ) {
      return [{ to: 'Отменено', label: 'Отменить', tone: 'danger' }];
    }

    return [];
  };

  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <SortHeader label="№" sortKey="id" activeKey={sortKey} dir={sortDir} onSort={onSort} className="cell-num" />
            <SortHeader label="Дата" sortKey="createdAt" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Тип" sortKey="type" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Тема" sortKey="title" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Оборудование" sortKey="equipment" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Заявитель" sortKey="applicant" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Приоритет" sortKey="priority" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Статус" sortKey="status" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <th className="cell-actions">Действия</th>
          </tr>
        </thead>
        <tbody>
          {requests.length === 0 ? (
            <tr className="empty-row">
              <td colSpan={9} className="empty-cell">
                <EmptyState
                  title={hasActiveFilters ? 'Заявок не найдено' : 'Заявок пока нет'}
                  hint={
                    hasActiveFilters
                      ? 'Измените запрос или сбросьте фильтры.'
                      : 'Новые заявки появятся здесь после создания.'
                  }
                  onReset={hasActiveFilters ? onResetFilters : undefined}
                />
              </td>
            </tr>
          ) : (
            requests.map((request) => (
              <tr key={request.id}>
                <td className="cell-nowrap cell-num" data-label="№">{request.id}</td>
                <td className="cell-nowrap" data-label="Дата">{formatDateTime(request.createdAt)}</td>
                <td data-label="Тип">{request.type}</td>
                <td data-label="Тема"><b>{request.title}</b></td>
                <td data-label="Оборудование">{request.invNumber ? `${request.invNumber} (${request.equipmentName})` : '—'}</td>
                <td data-label="Заявитель">{displayPerson(request.applicantName, request.applicant)}</td>
                <td data-label="Приоритет"><span className="badge">{request.priority}</span></td>
                <td data-label="Статус"><StatusBadge status={request.status} /></td>
                <td className="cell-actions" data-label="Действия">
                  <StatusActions
                    actions={getActions(request)}
                    onChange={(status) => onStatusChange(request.id, status as RequestStatus)}
                  />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};
