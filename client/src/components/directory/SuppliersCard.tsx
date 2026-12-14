import React, { useEffect, useState } from 'react';
import { IMaskInput } from 'react-imask';
import { Pencil, Trash2 } from 'lucide-react';
import { Supplier } from '../../types';
import { FormField } from '../ui/FormField';
import { EmptyState } from '../ui/EmptyState';
import { DirectoryCardShell } from './DirectoryCardShell';
import { useForm } from '../../hooks/useForm';
import { useModalForm } from '../../hooks/useModalForm';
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
  const modal = useModalForm();
  const {
    values,
    errors,
    submitting,
    isDirty,
    hasVisibleErrors,
    setValue,
    touch,
    replace,
    reset,
    submit,
  } = useForm<FormState>(EMPTY_FORM, validateSupplier);

  useEffect(() => {
    modal.setDirty(isDirty);
  }, [isDirty, modal.setDirty]);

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

  const openCreate = () => {
    setEditingId(null);
    reset();
    modal.openModal();
  };

  const startEdit = (item: Supplier) => {
    setEditingId(item.id);
    replace({
      name: item.name,
      inn: item.inn || '',
      contactPerson: item.contactPerson || '',
      phone: item.phone || '',
      email: item.email || '',
    });
    modal.openModal();
  };

  const requestClose = async () => {
    if (await modal.requestClose()) {
      setEditingId(null);
      reset();
    }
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
      modal.closeModal();
      setEditingId(null);
      reset();
    } catch {
      // Ошибку уже показал родительский компонент
    }
  });

  return (
    <DirectoryCardShell
      title="Поставщики"
      totalCount={items.length}
      filteredCount={controls.filteredTotal}
      hasActiveFilters={controls.hasActiveFilters}
      canManage={canManage}
      addLabel="Добавить поставщика"
      onAdd={openCreate}
      search={controls.search}
      onSearchChange={controls.setSearch}
      searchPlaceholder="Поиск по поставщикам…"
      searchAriaLabel="Поиск по поставщикам"
      sortKey={controls.sortKey}
      sortDir={controls.sortDir}
      onToggleSort={() => controls.toggleSort('name')}
      page={controls.page}
      pageCount={controls.pageCount}
      pageSize={controls.pageSize}
      from={controls.from}
      to={controls.to}
      onPageChange={controls.setPage}
      onPageSizeChange={controls.setPageSize}
      modalOpen={modal.open}
      modalTitle={editingId ? 'Редактировать поставщика' : 'Новый поставщик'}
      onCloseModal={requestClose}
      modalContent={
        <form onSubmit={handleSubmit} className="modal-form directory-modal-form" noValidate>
          <FormField label="Название организации *" error={errors.name}>
            <input
              placeholder="ООО ПромСнаб-Тех"
              value={values.name}
              maxLength={120}
              onChange={(e) => setValue('name', sanitizeFreeText(e.target.value))}
              onBlur={() => {
                setValue('name', values.name.trim());
                touch('name');
              }}
            />
          </FormField>
          <FormField label="ИНН" error={errors.inn}>
            <input
              placeholder="7701123451"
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
          <FormField label="Контактное лицо" error={errors.contactPerson}>
            <input
              placeholder="Васильев Олег"
              value={values.contactPerson}
              maxLength={120}
              onChange={(e) => setValue('contactPerson', sanitizePerson(e.target.value))}
              onBlur={() => {
                setValue('contactPerson', values.contactPerson.trim());
                touch('contactPerson');
              }}
            />
          </FormField>
          <FormField label="Телефон" error={errors.phone}>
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
          <FormField label="Email" error={errors.email}>
            <input
              type="email"
              placeholder="sales@example.ru"
              value={values.email}
              maxLength={254}
              onChange={(e) => setValue('email', sanitizeEmail(e.target.value))}
              onBlur={() => {
                setValue('email', values.email.trim());
                touch('email');
              }}
            />
          </FormField>
          <div className="modal-form-actions">
            <button type="button" onClick={requestClose}>
              Отмена
            </button>
            <button
              type="submit"
              className="primary"
              disabled={submitting || hasVisibleErrors}
              onMouseDown={(e) => e.preventDefault()}
            >
              {editingId ? 'Сохранить' : 'Добавить'}
            </button>
          </div>
        </form>
      }
    >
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
            <li key={item.id} className="directory-item">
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
    </DirectoryCardShell>
  );
};
