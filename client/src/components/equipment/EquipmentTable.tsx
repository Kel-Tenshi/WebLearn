import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Equipment, EquipmentStatus } from '../../types';
import { StatusBadge } from '../ui/StatusBadge';
import { StatusActions } from '../ui/StatusActions';
import { SortHeader } from '../ui/SortHeader';
import { EmptyState } from '../ui/EmptyState';
import { getStatusActions } from '../../config/statusMachine';
import type { SortDir } from '../../hooks/useTableControls';

interface Props {
  items: Equipment[];
  canManage: boolean;
  onStatusChange: (item: Equipment, status: EquipmentStatus) => void;
  onEdit: (item: Equipment) => void;
  onDelete: (id: number) => void;
  sortKey?: string | null;
  sortDir?: SortDir;
  onSort?: (key: string) => void;
  hasActiveFilters?: boolean;
  onResetFilters?: () => void;
}

export const EquipmentTable: React.FC<Props> = ({
  items,
  canManage,
  onStatusChange,
  onEdit,
  onDelete,
  sortKey,
  sortDir,
  onSort,
  hasActiveFilters = false,
  onResetFilters,
}) => {
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <SortHeader label="Инв. №" sortKey="invNumber" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Серийный №" sortKey="serialNumber" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Наименование" sortKey="name" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Категория" sortKey="categoryName" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Локация" sortKey="locationName" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            <SortHeader label="Стоимость" sortKey="purchaseCost" activeKey={sortKey} dir={sortDir} onSort={onSort} className="cell-num" />
            <SortHeader label="Статус" sortKey="status" activeKey={sortKey} dir={sortDir} onSort={onSort} />
            {canManage && <th className="cell-actions">Действия</th>}
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr className="empty-row">
              <td colSpan={canManage ? 8 : 7} className="empty-cell">
                <EmptyState
                  title={hasActiveFilters ? 'Оборудование не найдено' : 'Оборудование пока не добавлено'}
                  hint={
                    hasActiveFilters
                      ? 'Измените запрос или сбросьте фильтры.'
                      : 'Добавьте первую единицу техники — она появится в реестре.'
                  }
                  onReset={hasActiveFilters ? onResetFilters : undefined}
                />
              </td>
            </tr>
          ) : (
            items.map((item) => (
              <tr key={item.id}>
                <td className="cell-nowrap" data-label="Инв. №"><code>{item.invNumber}</code></td>
                <td className="cell-nowrap" data-label="Серийный №">{item.serialNumber || '—'}</td>
                <td data-label="Наименование"><b>{item.name}</b></td>
                <td data-label="Категория">{item.categoryName || '—'}</td>
                <td data-label="Локация">{item.locationName || '—'}</td>
                <td className="cell-nowrap cell-num" data-label="Стоимость">{item.purchaseCost ? `${item.purchaseCost.toLocaleString()} ₽` : '—'}</td>
                <td data-label="Статус"><StatusBadge status={item.status} /></td>
                {canManage && (
                  <td className="cell-actions" data-label="Действия">
                    <div className="table-actions">
                      <StatusActions
                        actions={getStatusActions('equipment', item.status)}
                        onChange={(status) => onStatusChange(item, status as EquipmentStatus)}
                        hideEmpty
                      />
                      <button
                        type="button"
                        className="icon-action"
                        onClick={() => onEdit(item)}
                        aria-label={`Изменить: ${item.name}`}
                        title="Изменить"
                      >
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        className="icon-action danger"
                        onClick={() => onDelete(item.id)}
                        aria-label={`Удалить: ${item.name}`}
                        title="Удалить"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};
