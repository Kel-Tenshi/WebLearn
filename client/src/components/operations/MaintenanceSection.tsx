import React, { useEffect } from 'react';
import { Equipment, MaintenanceLog, MaintenanceType } from '../../types';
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
  moneyError,
  moneyFromString,
  sanitizeFreeText,
  sanitizeMoney,
  sanitizeServiceText,
} from '../../utils/validation';
import { getStatusActions } from '../../config/statusMachine';
import { displayPerson } from '../../utils/people';
import { formatDate } from '../../utils/dates';
import {
  MAINTENANCE_STATUSES,
  MAINTENANCE_TYPES,
  toOptions,
} from '../../config/lists';

interface Props {
  items: MaintenanceLog[];
  equipment: Equipment[];
  canManage: boolean;
  onCreate: (data: Partial<MaintenanceLog>) => Promise<void>;
  onStatusChange: (id: number, status: string) => void;
}

interface FormState {
  equipmentId: number;
  maintenanceType: MaintenanceType;
  performer: string;
  cost: string;
  description: string;
}

const EMPTY_FORM: FormState = {
  equipmentId: 0,
  maintenanceType: 'Плановое ТО',
  performer: '',
  cost: '',
  description: '',
};

const validateMaintenance = (values: FormState) =>
  collect({
    equipmentId: values.equipmentId ? undefined : 'Выберите оборудование',
    performer: values.performer.trim()
      ? maxTextLength(values.performer, 120, 'Исполнитель не должен превышать 120 символов')
      : undefined,
    cost: moneyError(values.cost),
    description: values.description.trim()
      ? minTextLength(values.description, 3, 'Описание должно содержать минимум 3 символа') ||
        maxTextLength(values.description, 1000, 'Описание не должно превышать 1000 символов')
      : undefined,
  });

export const MaintenanceSection: React.FC<Props> = ({
  items,
  equipment,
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
  } = useForm<FormState>(EMPTY_FORM, validateMaintenance);
  const modal = useModalForm();

  useEffect(() => {
    modal.setDirty(isDirty);
  }, [isDirty, modal.setDirty]);

  useEffect(() => {
    if (!modal.open) reset();
  }, [modal.open, reset]);

  const typeOptions = toOptions(MAINTENANCE_TYPES);
  const statusOptions = toOptions(MAINTENANCE_STATUSES);

  const controls = useTableControls(items, {
    search: (item) => [
      item.id,
      item.invNumber,
      item.equipmentName,
      item.maintenanceType,
      item.performer,
      item.performerName,
      item.status,
      item.startDate,
      item.description,
    ],
    filters: [
      {
        key: 'type',
        label: 'Вид работ',
        options: typeOptions,
        getValue: (item) => item.maintenanceType,
      },
      {
        key: 'status',
        label: 'Статус',
        options: statusOptions,
        getValue: (item) => item.status,
      },
    ],
    sorters: {
      id: (item) => item.id,
      equipment: (item) => item.invNumber || '',
      type: (item) => item.maintenanceType,
      performer: (item) => displayPerson(item.performerName, item.performer),
      cost: (item) => item.cost,
      startDate: (item) => item.startDate,
      status: (item) => item.status,
    },
  });

  const handleSubmit = submit(async (current) => {
    try {
      await onCreate({
        ...current,
        performer: current.performer.trim() || undefined,
        cost: moneyFromString(current.cost),
        description: current.description.trim() || undefined,
      });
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
          title="Назначить ТО / Ремонт"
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

            <FormField label="Вид работ">
              <select
                value={values.maintenanceType}
                onChange={(e) => setValue('maintenanceType', e.target.value as MaintenanceType)}
              >
                {['Плановое ТО', 'Аварийный ремонт', 'Калибровка/Поверка', 'Модернизация'].map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </FormField>

            <FormField label="Исполнитель" error={errors.performer}>
              <input
                placeholder="ФИО или организация"
                value={values.performer}
                maxLength={120}
                onChange={(e) => setValue('performer', sanitizeServiceText(e.target.value))}
                onBlur={() => {
                  setValue('performer', values.performer.trim());
                  touch('performer');
                }}
              />
            </FormField>

            <FormField label="Стоимость, ₽" error={errors.cost}>
              <input
                inputMode="decimal"
                placeholder="0"
                value={values.cost}
                maxLength={15}
                onChange={(e) => setValue('cost', sanitizeMoney(e.target.value))}
                onBlur={() => {
                  setValue('cost', values.cost.replace(/\.$/, ''));
                  touch('cost');
                }}
              />
            </FormField>

            <FormField label="Описание работ" error={errors.description} className="field-grow">
              <input
                placeholder="Что нужно сделать"
                value={values.description}
                maxLength={1000}
                onChange={(e) => setValue('description', sanitizeFreeText(e.target.value))}
                onBlur={() => {
                  setValue('description', values.description.trim());
                  touch('description');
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
                Назначить
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ListToolbar
        search={controls.search}
        onSearchChange={controls.setSearch}
        placeholder="Найти работу по оборудованию, исполнителю, виду работ…"
        hasActiveFilters={controls.hasActiveFilters}
        onReset={controls.resetFilters}
        action={
          canManage ? (
            <button type="button" className="primary" onClick={modal.openModal}>
              Назначить ТО
            </button>
          ) : undefined
        }
        filters={[
          {
            key: 'type',
            label: 'Вид работ',
            value: controls.filterValues.type || '',
            options: typeOptions,
            onChange: (value) => controls.setFilter('type', value),
          },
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
              <SortHeader label="Оборудование" sortKey="equipment" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Вид работ" sortKey="type" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Исполнитель" sortKey="performer" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Стоимость" sortKey="cost" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} className="cell-num" />
              <SortHeader label="Дата" sortKey="startDate" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Статус" sortKey="status" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              {canManage && <th className="cell-actions">Действия</th>}
            </tr>
          </thead>
          <tbody>
            {controls.items.length === 0 ? (
              <tr className="empty-row">
                <td colSpan={canManage ? 8 : 7} className="empty-cell">
                  <EmptyState
                    title={controls.hasActiveFilters ? 'Записей ТО не найдено' : 'Записей ТО пока нет'}
                    hint={
                      controls.hasActiveFilters
                        ? 'Измените запрос или сбросьте фильтры.'
                        : 'Назначьте первое техническое обслуживание.'
                    }
                    onReset={controls.hasActiveFilters ? controls.resetFilters : undefined}
                  />
                </td>
              </tr>
            ) : (
              controls.items.map((item) => (
                <tr key={item.id}>
                  <td className="cell-nowrap cell-num" data-label="ID">{item.id}</td>
                  <td data-label="Оборудование">{item.invNumber} ({item.equipmentName})</td>
                  <td data-label="Вид работ">{item.maintenanceType}</td>
                  <td data-label="Исполнитель">{displayPerson(item.performerName, item.performer)}</td>
                  <td className="cell-nowrap cell-num" data-label="Стоимость">{item.cost.toLocaleString()} ₽</td>
                  <td className="cell-nowrap" data-label="Дата">{formatDate(item.startDate)}</td>
                  <td data-label="Статус"><StatusBadge status={item.status} /></td>
                  {canManage && (
                    <td className="cell-actions" data-label="Действия">
                      <StatusActions
                        actions={getStatusActions('maintenance', item.status)}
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
