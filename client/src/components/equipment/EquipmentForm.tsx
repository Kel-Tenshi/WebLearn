import React, { useEffect } from 'react';
import { Category, Equipment, EquipmentStatus, LocationItem } from '../../types';
import { FormField } from '../ui/FormField';
import { useForm } from '../../hooks/useForm';
import {
  collect,
  invNumberError,
  maxTextLength,
  minTextLength,
  moneyError,
  moneyFromString,
  requiredText,
  sanitizeFreeText,
  sanitizeInvNumber,
  sanitizeMoney,
  sanitizeSerialNumber,
  serialNumberError,
} from '../../utils/validation';
import {
  EQUIPMENT_INITIAL_STATUSES,
  getNextStatuses,
} from '../../config/statusMachine';

interface Props {
  categories: Category[];
  locations: LocationItem[];
  editingItem: Equipment | null;
  existingInvNumbers: string[];
  onSubmit: (data: Partial<Equipment>) => Promise<void>;
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

interface FormState {
  invNumber: string;
  serialNumber: string;
  name: string;
  categoryId: number;
  locationId: number;
  purchaseCost: string;
  status: EquipmentStatus;
}

const EMPTY_FORM: FormState = {
  invNumber: '',
  serialNumber: '',
  name: '',
  categoryId: 0,
  locationId: 0,
  purchaseCost: '',
  status: 'Работает',
};

const validateEquipment = (
  values: FormState,
  editingItem: Equipment | null,
  existingInvNumbers: string[]
) => {
  const invNumber = values.invNumber.trim().toUpperCase();
  const duplicate =
    invNumber &&
    (!editingItem || editingItem.invNumber.trim().toUpperCase() !== invNumber) &&
    existingInvNumbers.some((value) => value.trim().toUpperCase() === invNumber);

  return collect({
    invNumber:
      requiredText(values.invNumber, 'Укажите инвентарный номер') ||
      invNumberError(values.invNumber) ||
      (duplicate ? 'Такой инвентарный номер уже есть в реестре' : undefined),
    name:
      requiredText(values.name, 'Укажите наименование техники') ||
      minTextLength(values.name, 2, 'Минимум 2 символа') ||
      maxTextLength(values.name, 120, 'Максимум 120 символов'),
    serialNumber: values.serialNumber.trim()
      ? serialNumberError(values.serialNumber)
      : undefined,
    purchaseCost: moneyError(values.purchaseCost),
  });
};

export const EquipmentForm: React.FC<Props> = ({
  categories,
  locations,
  editingItem,
  existingInvNumbers,
  onSubmit,
  onCancel,
  onDirtyChange,
}) => {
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
  } = useForm<FormState>(EMPTY_FORM, (current) =>
    validateEquipment(current, editingItem, existingInvNumbers)
  );

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (editingItem) {
      replace({
        invNumber: editingItem.invNumber,
        serialNumber: editingItem.serialNumber || '',
        name: editingItem.name,
        categoryId: editingItem.categoryId || 0,
        locationId: editingItem.locationId || 0,
        purchaseCost:
          editingItem.purchaseCost === null || editingItem.purchaseCost === undefined
            ? ''
            : String(editingItem.purchaseCost),
        status: editingItem.status,
      });
    } else {
      reset();
    }
  }, [editingItem, replace, reset]);

  const statusOptions = editingItem
    ? Array.from(new Set([editingItem.status, ...getNextStatuses('equipment', editingItem.status)]))
    : EQUIPMENT_INITIAL_STATUSES;

  const handleSubmit = submit(async (current) => {
    const payload: Partial<Equipment> = {
      ...current,
      invNumber: current.invNumber.trim().toUpperCase(),
      serialNumber: current.serialNumber.trim().toUpperCase(),
      name: current.name.trim(),
      categoryId: current.categoryId ? Number(current.categoryId) : null,
      locationId: current.locationId ? Number(current.locationId) : null,
      purchaseCost: moneyFromString(current.purchaseCost),
    };

    try {
      await onSubmit(payload);
      if (!editingItem) reset();
    } catch {
      // Ошибку уже показал родительский компонент
    }
  });

  return (
    <form onSubmit={handleSubmit} className="modal-form" noValidate>
      <div className="form-row">
        <FormField label="Инв. номер *" error={errors.invNumber}>
          <input
            placeholder="ИНВ-000001"
            value={values.invNumber}
            maxLength={22}
            onChange={(e) => setValue('invNumber', sanitizeInvNumber(e.target.value))}
            onBlur={() => {
              setValue('invNumber', values.invNumber.trim());
              touch('invNumber');
            }}
          />
        </FormField>

        <FormField label="Серийный номер" error={errors.serialNumber}>
          <input
            placeholder="SN-..."
            value={values.serialNumber}
            maxLength={40}
            onChange={(e) => setValue('serialNumber', sanitizeSerialNumber(e.target.value))}
            onBlur={() => {
              setValue('serialNumber', values.serialNumber.trim());
              touch('serialNumber');
            }}
          />
        </FormField>

        <FormField label="Наименование *" error={errors.name} className="field-grow">
          <input
            placeholder="Название оборудования"
            value={values.name}
            maxLength={120}
            onChange={(e) => setValue('name', sanitizeFreeText(e.target.value))}
            onBlur={() => {
              setValue('name', values.name.trim());
              touch('name');
            }}
          />
        </FormField>

        <FormField label="Статус">
          <select
            value={values.status}
            onChange={(e) => setValue('status', e.target.value as EquipmentStatus)}
          >
            {statusOptions.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
        </FormField>
      </div>

      <div className="form-row">
        <FormField label="Категория">
          <select
            value={values.categoryId}
            onChange={(e) => setValue('categoryId', Number(e.target.value))}
          >
            <option value={0}>Без категории</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </FormField>

        <FormField label="Локация">
          <select
            value={values.locationId}
            onChange={(e) => setValue('locationId', Number(e.target.value))}
          >
            <option value={0}>Без локации</option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>{l.name}</option>
            ))}
          </select>
        </FormField>

        <FormField label="Стоимость, ₽" error={errors.purchaseCost}>
          <input
            inputMode="decimal"
            placeholder="0"
            value={values.purchaseCost}
            maxLength={15}
            onChange={(e) => setValue('purchaseCost', sanitizeMoney(e.target.value))}
            onBlur={() => {
              setValue('purchaseCost', values.purchaseCost.replace(/\.$/, ''));
              touch('purchaseCost');
            }}
          />
        </FormField>
      </div>

      <div className="modal-form-actions">
        <button type="button" onClick={onCancel} disabled={submitting}>
          Отмена
        </button>
        <button
          type="submit"
          className="primary"
          disabled={submitting || hasVisibleErrors}
        >
          {editingItem ? 'Сохранить' : 'Добавить'}
        </button>
      </div>
    </form>
  );
};
