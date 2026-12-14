import React, { useEffect } from 'react';
import { Equipment, LocationItem, Transfer } from '../../types';
import { FormField } from '../ui/FormField';
import { StatusBadge } from '../ui/StatusBadge';
import { StatusActions } from '../ui/StatusActions';
import { SortHeader } from '../ui/SortHeader';
import { ListToolbar } from '../ui/ListToolbar';
import { EmptyState } from '../ui/EmptyState';
import { Pagination } from '../ui/Pagination';
import { Modal } from '../ui/Modal';
import { useForm } from '../../hooks/useForm';
import { useModalForm } from '../../hooks/useModalForm';
import { useTableControls } from '../../hooks/useTableControls';
import {
  collect,
  maxTextLength,
  minTextLength,
  sanitizeFreeText,
} from '../../utils/validation';
import { getStatusActions } from '../../config/statusMachine';
import { displayPerson } from '../../utils/people';
import { formatDate } from '../../utils/dates';
import { TRANSFER_STATUSES, toOptions } from '../../config/lists';

interface Props {
  items: Transfer[];
  equipment: Equipment[];
  locations: LocationItem[];
  canManage: boolean;
  onCreate: (data: { equipmentId: number; toLocationId: number; reason?: string }) => Promise<void>;
  onStatusChange: (id: number, status: string) => void;
}

interface FormState {
  equipmentId: number;
  toLocationId: number;
  reason: string;
}

const EMPTY_FORM: FormState = {
  equipmentId: 0,
  toLocationId: 0,
  reason: '',
};

const validateTransfer = (values: FormState) =>
  collect({
    equipmentId: values.equipmentId ? undefined : 'Выберите оборудование',
    toLocationId: values.toLocationId ? undefined : 'Выберите, куда переместить оборудование',
    reason: values.reason.trim()
      ? minTextLength(values.reason, 3, 'Причина должна содержать минимум 3 символа') ||
        maxTextLength(values.reason, 1000, 'Причина не должна превышать 1000 символов')
      : undefined,
  });

export const TransfersSection: React.FC<Props> = ({
  items,
  equipment,
  locations,
  canManage,
  onCreate,
  onStatusChange,
}) => {
  const {
    values,
    errors,
    submitting,
    isDirty,
    hasVisibleErrors,
    setValue,
    touch,
    reset,
    submit,
  } = useForm<FormState>(EMPTY_FORM, validateTransfer);
  const modal = useModalForm();

  useEffect(() => {
    modal.setDirty(isDirty);
  }, [isDirty, modal.setDirty]);

  useEffect(() => {
    if (!modal.open) reset();
  }, [modal.open, reset]);

  const statusOptions = toOptions(TRANSFER_STATUSES);

  const controls = useTableControls(items, {
    search: (item) => [
      item.id,
      item.invNumber,
      item.equipmentName,
      item.fromLocationName,
      item.toLocationName,
      item.transferredBy,
      item.transferredByName,
      item.status,
      item.transferDate,
      item.reason,
    ],
    filters: [
      {
        key: 'status',
        label: 'Статус',
        options: statusOptions,
        getValue: (item) => item.status,
      },
    ],
    sorters: {
      id: (item) => item.id,
      transferDate: (item) => item.transferDate,
      equipment: (item) => item.invNumber || '',
      from: (item) => item.fromLocationName || '',
      to: (item) => item.toLocationName || '',
      status: (item) => item.status,
    },
  });

  const handleSubmit = submit(async (current) => {
    try {
      await onCreate({ ...current, reason: current.reason.trim() });
      modal.closeModal();
      reset();
    } catch {
      // Ошибку уже показал родительский компонент
    }
  });

  return (
    <>
      {canManage && (
        <Modal
          open={modal.open}
          title="Оформить перемещение"
          onClose={modal.requestClose}
          className="modal-form-dialog"
        >
          <form onSubmit={handleSubmit} className="modal-form" noValidate>
            <div className="form-row">
            <FormField label="Оборудование" error={errors.equipmentId}>
              <select
                value={values.equipmentId}
                onChange={(e) => setValue('equipmentId', Number(e.target.value))}
              >
                <option value={0} disabled>Выберите оборудование</option>
                {equipment.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.invNumber} ({item.name})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Куда переместить" error={errors.toLocationId}>
              <select
                value={values.toLocationId}
                onChange={(e) => setValue('toLocationId', Number(e.target.value))}
              >
                <option value={0} disabled>Выберите локацию</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>{location.name}</option>
                ))}
              </select>
            </FormField>

            <FormField label="Причина / Приказ" error={errors.reason} className="field-grow">
              <input
                placeholder="Основание перемещения"
                value={values.reason}
                maxLength={1000}
                onChange={(e) => setValue('reason', sanitizeFreeText(e.target.value))}
                onBlur={() => {
                  setValue('reason', values.reason.trim());
                  touch('reason');
                }}
              />
            </FormField>
            </div>

            <div className="modal-form-actions">
              <button type="button" onClick={modal.requestClose} disabled={submitting}>
                Отмена
              </button>
              <button
                type="submit"
                className="primary"
                disabled={submitting || hasVisibleErrors}
              >
                Переместить
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ListToolbar
        search={controls.search}
        onSearchChange={controls.setSearch}
        placeholder="Найти перемещение по оборудованию, локации, причине…"
        hasActiveFilters={controls.hasActiveFilters}
        onReset={controls.resetFilters}
        action={
          canManage ? (
            <button type="button" className="primary" onClick={modal.openModal}>
              Переместить
            </button>
          ) : undefined
        }
        filters={[
          {
            key: 'status',
            label: 'Статус',
            value: controls.filterValues.status || '',
            options: statusOptions,
            onChange: (value) => controls.setFilter('status', value),
          },
        ]}
      />

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <SortHeader label="ID" sortKey="id" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} className="cell-num" />
              <SortHeader label="Дата" sortKey="transferDate" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Оборудование" sortKey="equipment" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Откуда" sortKey="from" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Куда" sortKey="to" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <th>Оформил</th>
              <SortHeader label="Статус" sortKey="status" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              {canManage && <th className="cell-actions">Действия</th>}
            </tr>
          </thead>
          <tbody>
            {controls.items.length === 0 ? (
              <tr className="empty-row">
                <td colSpan={canManage ? 8 : 7} className="empty-cell">
                  <EmptyState
                    title={controls.hasActiveFilters ? 'Перемещений не найдено' : 'Перемещений пока нет'}
                    hint={
                      controls.hasActiveFilters
                        ? 'Измените запрос или сбросьте фильтры.'
                        : 'Оформите первое перемещение оборудования между локациями.'
                    }
                    onReset={controls.hasActiveFilters ? controls.resetFilters : undefined}
                  />
                </td>
              </tr>
            ) : (
              controls.items.map((item) => (
                <tr key={item.id}>
                  <td className="cell-nowrap cell-num" data-label="ID">TR-{item.id}</td>
                  <td className="cell-nowrap" data-label="Дата">{formatDate(item.transferDate)}</td>
                  <td data-label="Оборудование">{item.invNumber} ({item.equipmentName})</td>
                  <td data-label="Откуда">{item.fromLocationName || 'Склад'}</td>
                  <td data-label="Куда"><b>{item.toLocationName}</b></td>
                  <td data-label="Оформил">{displayPerson(item.transferredByName, item.transferredBy)}</td>
                  <td data-label="Статус"><StatusBadge status={item.status} /></td>
                  {canManage && (
                    <td className="cell-actions" data-label="Действия">
                      <StatusActions
                        actions={getStatusActions('transfer', item.status)}
                        onChange={(status) => onStatusChange(item.id, status)}
                      />
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={controls.page}
        pageCount={controls.pageCount}
        pageSize={controls.pageSize}
        total={controls.total}
        filteredTotal={controls.filteredTotal}
        from={controls.from}
        to={controls.to}
        onPageChange={controls.setPage}
        onPageSizeChange={controls.setPageSize}
      />
    </>
  );
};
