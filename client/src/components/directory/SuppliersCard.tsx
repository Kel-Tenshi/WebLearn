import React, { useState } from 'react';
import { IMaskInput } from 'react-imask';
import { ArrowUpDown, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Supplier } from '../../types';
import { FormField } from '../ui/FormField';
import { EmptyState } from '../ui/EmptyState';
import { Pagination } from '../ui/Pagination';
import { useForm } from '../../hooks/useForm';
import { useTableControls } from '../../hooks/useTableControls';
import {
  collect,
  emailError,
  innError,
  maxTextLength,
  minTextLength,
  personError,
  phoneError,
  requiredText,
  sanitizeEmail,
  sanitizeFreeText,
  sanitizeInn,
  sanitizePerson,
} from '../../utils/validation';

interface Props {
  items: Supplier[];
  canManage: boolean;
  onCreate: (data: Partial<Supplier>) => Promise<void>;
  onUpdate: (id: number, data: Partial<Supplier>) => Promise<void>;
  onDelete: (id: number, name: string) => Promise<void>;
}

interface FormState {
  name: string;
  inn: string;
  contactPerson: string;
  phone: string;
  email: string;
}

const EMPTY_FORM: FormState = {
  name: '',
  inn: '',
  contactPerson: '',
  phone: '',
  email: '',
};

const validateSupplier = (values: FormState) =>
  collect({
    name:
      requiredText(values.name, 'Укажите название организации') ||
      minTextLength(values.name, 2, 'Название должно содержать минимум 2 символа') ||
      maxTextLength(values.name, 120, 'Название не должно превышать 120 символов'),
    inn: values.inn.trim() ? innError(values.inn) : undefined,
    contactPerson: values.contactPerson.trim()
      ? personError(values.contactPerson, 'Контактное лицо')
      : undefined,
    phone: values.phone.trim() ? phoneError(values.phone) : undefined,
    email: values.email.trim() ? emailError(values.email) : undefined,
  });

export const SuppliersCard: React.FC<Props> = ({
  items,
  canManage,
  onCreate,
  onUpdate,
  onDelete,
}) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const {
    values,
    errors,
    submitting,
    hasVisibleErrors,
    setValue,
    touch,
    replace,
    reset,
    submit,
  } = useForm<FormState>(EMPTY_FORM, validateSupplier);

  const controls = useTableControls(items, {
    search: (item) => [
      item.name,
      item.inn,
      item.contactPerson,
      item.phone,
      item.email,
    ],
    sorters: { name: (item) => item.name },
    initialPageSize: 6,
  });

  const startEdit = (item: Supplier) => {
    setEditingId(item.id);
    replace({
      name: item.name,
      inn: item.inn || '',
      contactPerson: item.contactPerson || '',
      phone: item.phone || '',
      email: item.email || '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    reset();
  };

  const handleSubmit = submit(async (current) => {
    const payload: Partial<Supplier> = {
      name: current.name.trim(),
      inn: current.inn.trim() || undefined,
      contactPerson: current.contactPerson.trim() || undefined,
      phone: current.phone.trim() || undefined,
      email: current.email.trim().toLowerCase() || undefined,
    };

    try {
      if (editingId) {
        await onUpdate(editingId, payload);
      } else {
        await onCreate(payload);
      }
      setEditingId(null);
      reset();
    } catch {
      // Ошибку уже показал родительский компонент
    }
  });

  return (
    <div className="card directory-card">
      <div className="directory-card-head">
        <h4>Поставщики</h4>
        <span className="directory-card-tools">
          {editingId && <span className="directory-editing">редактирование</span>}
          <span className="directory-count">
            {controls.hasActiveFilters ? `${controls.filteredTotal}/${items.length}` : items.length}
          </span>
          <button
            type="button"
            className="icon-action"
            onClick={() => controls.toggleSort('name')}
            aria-label="Сортировать по названию"
            title={controls.sortDir === 'asc' ? 'По названию: А → Я' : 'По названию: Я → А'}
          >
            <ArrowUpDown size={14} aria-hidden="true" />
          </button>
        </span>
      </div>

      {items.length > 0 && (
        <input
          type="search"
          className="directory-search"
          placeholder="Поиск по поставщикам…"
          value={controls.search}
          onChange={(e) => controls.setSearch(e.target.value)}
          aria-label="Поиск по поставщикам"
        />
      )}

      {canManage && (
        <form onSubmit={handleSubmit} className="directory-form" noValidate>
          <FormField error={errors.name}>
            <input
              placeholder="Название организации"
              value={values.name}
              maxLength={120}
              onChange={(e) => setValue('name', sanitizeFreeText(e.target.value))}
              onBlur={() => {
                setValue('name', values.name.trim());
                touch('name');
              }}
            />
          </FormField>
          <FormField error={errors.inn}>
            <input
              placeholder="ИНН"
              value={values.inn}
              maxLength={12}
              inputMode="numeric"
              onChange={(e) => setValue('inn', sanitizeInn(e.target.value))}
              onBlur={() => {
                setValue('inn', values.inn.trim());
                touch('inn');
              }}
            />
          </FormField>
          <FormField error={errors.contactPerson}>
            <input
              placeholder="Контактное лицо"
              value={values.contactPerson}
              maxLength={120}
              onChange={(e) => setValue('contactPerson', sanitizePerson(e.target.value))}
              onBlur={() => {
                setValue('contactPerson', values.contactPerson.trim());
                touch('contactPerson');
              }}
            />
          </FormField>
          <FormField error={errors.phone}>
            <IMaskInput
              mask="+{7} (000) 000-00-00"
              placeholder="+7 (___) ___-__-__"
              prepare={(value: string) => value.replace(/^\+?8/, '')}
              inputMode="tel"
              value={values.phone}
              onAccept={(value: string) => setValue('phone', value)}
              onBlur={() => touch('phone')}
            />
          </FormField>
          <div className="directory-form-row">
            <FormField error={errors.email}>
              <input
                type="email"
                placeholder="Email"
                value={values.email}
                maxLength={254}
                onChange={(e) => setValue('email', sanitizeEmail(e.target.value))}
                onBlur={() => {
                  setValue('email', values.email.trim());
                  touch('email');
                }}
              />
            </FormField>
            <button
              type="submit"
              className="directory-add"
              disabled={submitting || hasVisibleErrors}
              aria-label={editingId ? 'Сохранить поставщика' : 'Добавить поставщика'}
              title={editingId ? 'Сохранить' : 'Добавить'}
            >
              {editingId ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}
            </button>
            {editingId && (
              <button
                type="button"
                className="directory-cancel"
                onClick={cancelEdit}
                aria-label="Отменить редактирование"
                title="Отмена"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </div>
        </form>
      )}

      {controls.filteredTotal === 0 ? (
        <EmptyState
          compact
          title={items.length === 0 ? 'Поставщиков пока нет' : 'Ничего не найдено'}
          hint={items.length === 0 ? undefined : 'Измените запрос или сбросьте фильтры.'}
          onReset={items.length === 0 ? undefined : controls.resetFilters}
        />
      ) : (
        <ul className="directory-list">
          {controls.items.map((item) => (
            <li
              key={item.id}
              className={`directory-item${editingId === item.id ? ' is-editing' : ''}`}
            >
              <div className="directory-item-text">
                <span className="directory-item-title">{item.name}</span>
                <span className="directory-item-meta">
                  {[
                    item.inn ? `ИНН: ${item.inn}` : null,
                    item.contactPerson,
                    item.phone,
                    item.email,
                  ]
                    .filter(Boolean)
                    .join(' · ') || 'Реквизиты не указаны'}
                </span>
              </div>
              {canManage && (
                <div className="directory-item-actions">
                  <button
                    type="button"
                    className="icon-action"
                    onClick={() => startEdit(item)}
                    aria-label={`Изменить: ${item.name}`}
                    title="Изменить"
                  >
                    <Pencil size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-action danger"
                    onClick={() => onDelete(item.id, item.name)}
                    aria-label={`Удалить: ${item.name}`}
                    title="Удалить"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {controls.pageCount > 1 && (
        <Pagination
          compact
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
      )}
    </div>
  );
};
