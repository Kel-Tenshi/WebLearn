import React, { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Department } from '../../types';
import { FormField } from '../ui/FormField';
import { EmptyState } from '../ui/EmptyState';
import { DirectoryCardShell } from './DirectoryCardShell';
import { useForm } from '../../hooks/useForm';
import { useModalForm } from '../../hooks/useModalForm';
import { useTableControls } from '../../hooks/useTableControls';
import {
  codeError,
  collect,
  maxTextLength,
  minTextLength,
  personError,
  requiredText,
  sanitizeCode,
  sanitizeFreeText,
  sanitizePerson,
} from '../../utils/validation';

interface Props {
  items: Department[];
  canManage: boolean;
  onCreate: (data: { name: string; code: string; headName?: string }) => Promise<void>;
  onUpdate: (
    id: number,
    data: { name: string; code: string; headName?: string }
  ) => Promise<void>;
  onDelete: (id: number, name: string) => Promise<void>;
}

interface FormState {
  name: string;
  code: string;
  headName: string;
}

const EMPTY_FORM: FormState = { name: '', code: '', headName: '' };

const validateDepartment = (values: FormState) =>
  collect({
    code:
      requiredText(values.code, 'Укажите код подразделения') ||
      codeError(values.code),
    name:
      requiredText(values.name, 'Укажите название подразделения') ||
      minTextLength(values.name, 2, 'Название должно содержать минимум 2 символа') ||
      maxTextLength(values.name, 120, 'Название не должно превышать 120 символов'),
    headName: values.headName.trim()
      ? personError(values.headName, 'ФИО руководителя')
      : undefined,
  });

export const DepartmentsCard: React.FC<Props> = ({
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
  } = useForm<FormState>(EMPTY_FORM, validateDepartment);

  useEffect(() => {
    modal.setDirty(isDirty);
  }, [isDirty, modal.setDirty]);

  const controls = useTableControls(items, {
    search: (item) => [item.name, item.code, item.headName],
    sorters: { name: (item) => item.name },
    initialPageSize: 6,
  });

  const openCreate = () => {
    setEditingId(null);
    reset();
    modal.openModal();
  };

  const startEdit = (item: Department) => {
    setEditingId(item.id);
    replace({
      name: item.name,
      code: item.code,
      headName: item.headName || '',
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
    const payload = {
      name: current.name.trim(),
      code: current.code.trim().toUpperCase(),
      headName: current.headName.trim() || undefined,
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
      title="Подразделения"
      totalCount={items.length}
      filteredCount={controls.filteredTotal}
      hasActiveFilters={controls.hasActiveFilters}
      canManage={canManage}
      addLabel="Добавить подразделение"
      onAdd={openCreate}
      search={controls.search}
      onSearchChange={controls.setSearch}
      searchPlaceholder="Поиск по подразделениям…"
      searchAriaLabel="Поиск по подразделениям"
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
      modalTitle={editingId ? 'Редактировать подразделение' : 'Новое подразделение'}
      onCloseModal={requestClose}
      modalContent={
        <form onSubmit={handleSubmit} className="modal-form directory-modal-form" noValidate>
          <FormField label="Код *" error={errors.code}>
            <input
              placeholder="DEP-IT"
              value={values.code}
              maxLength={10}
              onChange={(e) => setValue('code', sanitizeCode(e.target.value))}
              onBlur={() => {
                setValue('code', values.code.trim());
                touch('code');
              }}
            />
          </FormField>
          <FormField label="Название *" error={errors.name}>
            <input
              placeholder="Отдел информационных технологий"
              value={values.name}
              maxLength={120}
              onChange={(e) => setValue('name', sanitizeFreeText(e.target.value))}
              onBlur={() => {
                setValue('name', values.name.trim());
                touch('name');
              }}
            />
          </FormField>
          <FormField label="Руководитель" error={errors.headName}>
            <input
              placeholder="Иванов И.И."
              value={values.headName}
              maxLength={120}
              onChange={(e) => setValue('headName', sanitizePerson(e.target.value))}
              onBlur={() => {
                setValue('headName', values.headName.trim());
                touch('headName');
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
          title={items.length === 0 ? 'Подразделений пока нет' : 'Ничего не найдено'}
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
                  <code className="code-chip">{item.code}</code>
                  {item.headName ? ` · ${item.headName}` : ''}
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
