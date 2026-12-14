import React, { useState } from 'react';
import { ArrowUpDown, Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Category } from '../../types';
import { FormField } from '../ui/FormField';
import { EmptyState } from '../ui/EmptyState';
import { Pagination } from '../ui/Pagination';
import { useForm } from '../../hooks/useForm';
import { useTableControls } from '../../hooks/useTableControls';
import {
  codeError,
  collect,
  maxTextLength,
  minTextLength,
  requiredText,
  sanitizeCode,
  sanitizeFreeText,
} from '../../utils/validation';

interface CategoryData {
  name: string;
  code: string;
  description?: string;
}

interface Props {
  items: Category[];
  canManage: boolean;
  onCreate: (data: CategoryData) => Promise<void>;
  onUpdate: (id: number, data: CategoryData) => Promise<void>;
  onDelete: (id: number, name: string) => Promise<void>;
}

interface FormState {
  name: string;
  code: string;
  description: string;
}

const EMPTY_FORM: FormState = { name: '', code: '', description: '' };

const validateCategory = (values: FormState) =>
  collect({
    code:
      requiredText(values.code, 'Укажите код категории') ||
      codeError(values.code),
    name:
      requiredText(values.name, 'Укажите название категории') ||
      minTextLength(values.name, 2, 'Название должно содержать минимум 2 символа') ||
      maxTextLength(values.name, 120, 'Название не должно превышать 120 символов'),
    description: values.description.trim()
      ? minTextLength(values.description, 3, 'Описание должно содержать минимум 3 символа') ||
        maxTextLength(values.description, 1000, 'Описание не должно превышать 1000 символов')
      : undefined,
  });

export const CategoriesCard: React.FC<Props> = ({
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
  } = useForm<FormState>(EMPTY_FORM, validateCategory);

  const controls = useTableControls(items, {
    search: (item) => [item.name, item.code, item.description],
    sorters: { name: (item) => item.name },
    initialPageSize: 6,
  });

  const startEdit = (item: Category) => {
    setEditingId(item.id);
    replace({
      name: item.name,
      code: item.code,
      description: item.description || '',
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    reset();
  };

  const handleSubmit = submit(async (current) => {
    const payload: CategoryData = {
      name: current.name.trim(),
      code: current.code.trim().toUpperCase(),
      description: current.description.trim() || undefined,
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
        <h4>Категории оборудования</h4>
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
          placeholder="Поиск по категориям…"
          value={controls.search}
          onChange={(e) => controls.setSearch(e.target.value)}
          aria-label="Поиск по категориям"
        />
      )}

      {canManage && (
        <form onSubmit={handleSubmit} className="directory-form" noValidate>
          <FormField error={errors.code}>
            <input
              placeholder="Код"
              value={values.code}
              maxLength={10}
              onChange={(e) => setValue('code', sanitizeCode(e.target.value))}
              onBlur={() => {
                setValue('code', values.code.trim());
                touch('code');
              }}
            />
          </FormField>
          <FormField error={errors.name}>
            <input
              placeholder="Название"
              value={values.name}
              maxLength={120}
              onChange={(e) => setValue('name', sanitizeFreeText(e.target.value))}
              onBlur={() => {
                setValue('name', values.name.trim());
                touch('name');
              }}
            />
          </FormField>
          <div className="directory-form-row">
            <FormField error={errors.description}>
              <input
                placeholder="Описание"
                value={values.description}
                maxLength={1000}
                onChange={(e) => setValue('description', sanitizeFreeText(e.target.value))}
                onBlur={() => {
                  setValue('description', values.description.trim());
                  touch('description');
                }}
              />
            </FormField>
            <button
              type="submit"
              className="directory-add"
              disabled={submitting || hasVisibleErrors}
              aria-label={editingId ? 'Сохранить категорию' : 'Добавить категорию'}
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
          title={items.length === 0 ? 'Категорий пока нет' : 'Ничего не найдено'}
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
                  <code className="code-chip">{item.code}</code>
                  {item.description ? ` · ${item.description}` : ''}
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
