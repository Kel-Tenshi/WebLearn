import React, { useEffect } from 'react';
import { PurchaseOrder, Supplier } from '../../types';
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
  orderNumberError,
  requiredText,
  sanitizeFreeText,
  sanitizeMoney,
  sanitizeOrderNumber,
} from '../../utils/validation';
import { getStatusActions } from '../../config/statusMachine';
import { displayPerson } from '../../utils/people';
import { formatDate } from '../../utils/dates';
import { ORDER_STATUSES, toOptions } from '../../config/lists';

interface Props {
  items: PurchaseOrder[];
  suppliers: Supplier[];
  canManage: boolean;
  onCreate: (data: Partial<PurchaseOrder>) => Promise<void>;
  onStatusChange: (id: number, status: string) => void;
}

interface FormState {
  orderNumber: string;
  supplierId: number;
  title: string;
  totalAmount: string;
}

const EMPTY_FORM: FormState = {
  orderNumber: '',
  supplierId: 0,
  title: '',
  totalAmount: '',
};

const validateOrder = (values: FormState, existingNumbers: string[]) => {
  const orderNumber = values.orderNumber.trim().toUpperCase();
  const duplicate =
    orderNumber &&
    existingNumbers.some((value) => value.trim().toUpperCase() === orderNumber);

  return collect({
    orderNumber:
      requiredText(values.orderNumber, 'Укажите номер заказа') ||
      orderNumberError(values.orderNumber) ||
      (duplicate ? 'Заказ с таким номером уже существует' : undefined),
    title:
      requiredText(values.title, 'Укажите назначение заказа') ||
      minTextLength(values.title, 3, 'Назначение должно содержать минимум 3 символа') ||
      maxTextLength(values.title, 200, 'Назначение не должно превышать 200 символов'),
    totalAmount: moneyError(values.totalAmount),
  });
};

export const OrdersSection: React.FC<Props> = ({
  items,
  suppliers,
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
  } = useForm<FormState>(EMPTY_FORM, (current) =>
    validateOrder(current, items.map((item) => item.orderNumber))
  );
  const modal = useModalForm();

  useEffect(() => {
    modal.setDirty(isDirty);
  }, [isDirty, modal.setDirty]);

  useEffect(() => {
    if (!modal.open) reset();
  }, [modal.open, reset]);

  const statusOptions = toOptions(ORDER_STATUSES);

  const controls = useTableControls(items, {
    search: (item) => [
      item.orderNumber,
      item.title,
      item.supplierName,
      item.createdBy,
      item.createdByName,
      item.status,
      item.orderDate,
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
      orderNumber: (item) => item.orderNumber,
      orderDate: (item) => item.orderDate,
      supplier: (item) => item.supplierName || '',
      title: (item) => item.title,
      totalAmount: (item) => item.totalAmount,
      status: (item) => item.status,
    },
  });

  const handleSubmit = submit(async (current) => {
    try {
      await onCreate({
        ...current,
        orderNumber: current.orderNumber.trim().toUpperCase(),
        title: current.title.trim(),
        supplierId: current.supplierId || null,
        totalAmount: moneyFromString(current.totalAmount),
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
          title="Создать заказ на закупку"
          onClose={modal.requestClose}
          className="modal-form-dialog"
        >
          <form onSubmit={handleSubmit} className="modal-form" noValidate>
            <div className="form-row">
            <FormField label="Номер заказа" error={errors.orderNumber}>
              <input
                placeholder="ORD-2026-001"
                value={values.orderNumber}
                maxLength={30}
                onChange={(e) => setValue('orderNumber', sanitizeOrderNumber(e.target.value))}
                onBlur={() => {
                  setValue('orderNumber', values.orderNumber.trim());
                  touch('orderNumber');
                }}
              />
            </FormField>

            <FormField label="Поставщик">
              <select
                value={values.supplierId}
                onChange={(e) => setValue('supplierId', Number(e.target.value))}
              >
                <option value={0}>Без поставщика</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                ))}
              </select>
            </FormField>

            <FormField label="Наименование" error={errors.title} className="field-grow">
              <input
                placeholder="Что закупаем"
                value={values.title}
                maxLength={200}
                onChange={(e) => setValue('title', sanitizeFreeText(e.target.value))}
                onBlur={() => {
                  setValue('title', values.title.trim());
                  touch('title');
                }}
              />
            </FormField>

            <FormField label="Сумма, ₽" error={errors.totalAmount}>
              <input
                inputMode="decimal"
                placeholder="0"
                value={values.totalAmount}
                maxLength={15}
                onChange={(e) => setValue('totalAmount', sanitizeMoney(e.target.value))}
                onBlur={() => {
                  setValue('totalAmount', values.totalAmount.replace(/\.$/, ''));
                  touch('totalAmount');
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
                Создать заказ
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ListToolbar
        search={controls.search}
        onSearchChange={controls.setSearch}
        placeholder="Найти заказ по номеру, наименованию, поставщику…"
        hasActiveFilters={controls.hasActiveFilters}
        onReset={controls.resetFilters}
        action={
          canManage ? (
            <button type="button" className="primary" onClick={modal.openModal}>
              Создать заказ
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
              <SortHeader label="Номер" sortKey="orderNumber" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Дата" sortKey="orderDate" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Поставщик" sortKey="supplier" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Наименование" sortKey="title" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              <SortHeader label="Сумма" sortKey="totalAmount" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} className="cell-num" />
              <th>Создал</th>
              <SortHeader label="Статус" sortKey="status" activeKey={controls.sortKey} dir={controls.sortDir} onSort={controls.toggleSort} />
              {canManage && <th className="cell-actions">Действия</th>}
            </tr>
          </thead>
          <tbody>
            {controls.items.length === 0 ? (
              <tr className="empty-row">
                <td colSpan={canManage ? 8 : 7} className="empty-cell">
                  <EmptyState
                    title={controls.hasActiveFilters ? 'Заказов не найдено' : 'Заказов пока нет'}
                    hint={
                      controls.hasActiveFilters
                        ? 'Измените запрос или сбросьте фильтры.'
                        : 'Созданные заказы поставщикам появятся здесь.'
                    }
                    onReset={controls.hasActiveFilters ? controls.resetFilters : undefined}
                  />
                </td>
              </tr>
            ) : (
              controls.items.map((item) => (
                <tr key={item.id}>
                  <td className="cell-nowrap" data-label="Номер"><code>{item.orderNumber}</code></td>
                  <td className="cell-nowrap" data-label="Дата">{formatDate(item.orderDate)}</td>
                  <td data-label="Поставщик">{item.supplierName || '—'}</td>
                  <td data-label="Наименование"><b>{item.title}</b></td>
                  <td className="cell-nowrap cell-num" data-label="Сумма">{item.totalAmount.toLocaleString()} ₽</td>
                  <td data-label="Создал">{displayPerson(item.createdByName, item.createdBy)}</td>
                  <td data-label="Статус"><StatusBadge status={item.status} /></td>
                  {canManage && (
                    <td className="cell-actions" data-label="Действия">
                      <StatusActions
                        actions={getStatusActions('order', item.status)}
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
