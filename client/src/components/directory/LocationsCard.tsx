import React, { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Department, LocationItem } from '../../types';
import { FormField } from '../ui/FormField';
import { EmptyState } from '../ui/EmptyState';
import { DirectoryCardShell } from './DirectoryCardShell';
import { useForm } from '../../hooks/useForm';
import { useModalForm } from '../../hooks/useModalForm';
import { useTableControls } from '../../hooks/useTableControls';
import {
  collect,
  maxTextLength,
  minTextLength,
  requiredText,
  roomError,
  sanitizeFreeText,
  sanitizeRoom,
} from '../../utils/validation';

interface LocationData {
  name: string;
  building: string;
  room?: string;
  departmentId?: number | null;
}

interface Props {
  items: LocationItem[];
  departments: Department[];
  canManage: boolean;
  onCreate: (data: LocationData) => Promise<void>;
  onUpdate: (id: number, data: LocationData) => Promise<void>;
  onDelete: (id: number, name: string) => Promise<void>;
}

interface FormState {
  name: string;
  building: string;
  room: string;
  departmentId: number;
}

const EMPTY_FORM: FormState = {
  name: '',
  building: '',
  room: '',
  departmentId: 0,
};

const validateLocation = (values: FormState) =>
  collect({
    name:
      requiredText(values.name, 'Укажите название локации') ||
      minTextLength(values.name, 2, 'Название должно содержать минимум 2 символа') ||
      maxTextLength(values.name, 120, 'Название не должно превышать 120 символов'),
    building:
      requiredText(values.building, 'Укажите здание') ||
      maxTextLength(values.building, 40, 'Здание не должно превышать 40 символов'),
    room: values.room.trim() ? roomError(values.room) : undefined,
  });

export const LocationsCard: React.FC<Props> = ({
  items,
  departments,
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
  } = useForm<FormState>(EMPTY_FORM, validateLocation);

  useEffect(() => {
    modal.setDirty(isDirty);
  }, [isDirty, modal.setDirty]);

  const controls = useTableControls(items, {
    search: (item) => [item.name, item.building, item.room, item.departmentName],
    sorters: { name: (item) => item.name },
    initialPageSize: 6,
  });

  const openCreate = () => {
    setEditingId(null);
    reset();
    modal.openModal();
  };

  const startEdit = (item: LocationItem) => {
    setEditingId(item.id);
    replace({
      name: item.name,
      building: item.building,
      room: item.room || '',
      departmentId: item.departmentId || 0,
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
    const payload: LocationData = {
      name: current.name.trim(),
      building: current.building.trim(),
      room: current.room.trim().toUpperCase() || undefined,
      departmentId: current.departmentId || null,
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
      title="Локации"
      totalCount={items.length}
      filteredCount={controls.filteredTotal}
      hasActiveFilters={controls.hasActiveFilters}
      canManage={canManage}
      addLabel="Добавить локацию"
      onAdd={openCreate}
      search={controls.search}
      onSearchChange={controls.setSearch}
      searchPlaceholder="Поиск по локациям…"
      searchAriaLabel="Поиск по локациям"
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
      modalTitle={editingId ? 'Редактировать локацию' : 'Новая локация'}
      onCloseModal={requestClose}
      modalContent={
        <form onSubmit={handleSubmit} className="modal-form directory-modal-form" noValidate>
          <FormField label="Название *" error={errors.name}>
            <input
              placeholder="Центральный склад"
              value={values.name}
              maxLength={120}
              onChange={(e) => setValue('name', sanitizeFreeText(e.target.value))}
              onBlur={() => {
                setValue('name', values.name.trim());
                touch('name');
              }}
            />
          </FormField>
          <FormField label="Здание *" error={errors.building}>
            <input
              placeholder="Корпус А"
              value={values.building}
              maxLength={40}
              onChange={(e) => setValue('building', sanitizeFreeText(e.target.value))}
              onBlur={() => {
                setValue('building', values.building.trim());
                touch('building');
              }}
            />
          </FormField>
          <FormField label="Помещение" error={errors.room}>
            <input
              placeholder="101"
              value={values.room}
              maxLength={10}
              onChange={(e) => setValue('room', sanitizeRoom(e.target.value))}
              onBlur={() => {
                setValue('room', values.room.trim());
                touch('room');
              }}
            />
          </FormField>
          <FormField label="Подразделение">
            <select
              value={values.departmentId}
              onChange={(e) => setValue('departmentId', Number(e.target.value))}
            >
              <option value={0}>Без подразделения</option>
              {departments.map((department) => (
                <option key={department.id} value={department.id}>
                  {department.code} — {department.name}
                </option>
              ))}
            </select>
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
          title={items.length === 0 ? 'Локаций пока нет' : 'Ничего не найдено'}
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
                  {[item.building, item.room, item.departmentName].filter(Boolean).join(' · ')}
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
