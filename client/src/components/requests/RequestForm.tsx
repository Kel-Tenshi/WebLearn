import React, { useEffect } from 'react';
import { Equipment, RequestItem, RequestPriority, RequestType } from '../../types';
import { FormField } from '../ui/FormField';
import { useForm } from '../../hooks/useForm';
import {
  collect,
  maxTextLength,
  minTextLength,
  requiredText,
  sanitizeFreeText,
  sanitizeServiceText,
} from '../../utils/validation';

interface Props {
  equipment: Equipment[];
  canManage: boolean;
  onSubmit: (data: Partial<RequestItem>) => Promise<void>;
  onCancel: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}

interface FormState {
  type: RequestType;
  equipmentId: number;
  priority: RequestPriority;
  title: string;
  applicant: string;
}

const EMPTY_FORM: FormState = {
  type: 'Ремонт',
  equipmentId: 0,
  priority: 'Средний',
  title: '',
  applicant: '',
};

const validateRequest = (values: FormState) =>
  collect({
    title:
      requiredText(values.title, 'Укажите тему заявки') ||
      minTextLength(values.title, 5, 'Тема должна содержать минимум 5 символов') ||
      maxTextLength(values.title, 200, 'Тема не должна превышать 200 символов'),
    equipmentId:
      (values.type === 'Ремонт' || values.type === 'Перемещение') && !values.equipmentId
        ? 'Выберите оборудование для этого типа заявки'
        : undefined,
    applicant: maxTextLength(values.applicant, 120, 'Заявитель не должен превышать 120 символов'),
  });

export const RequestForm: React.FC<Props> = ({
  equipment,
  canManage,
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
    reset,
    submit,
  } = useForm<FormState>(EMPTY_FORM, validateRequest);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  const handleSubmit = submit(async (current) => {
    try {
      await onSubmit({
        ...current,
        title: current.title.trim(),
        equipmentId: current.equipmentId ? Number(current.equipmentId) : null,
        applicant:
          canManage && current.applicant.trim() ? current.applicant.trim() : undefined,
      });
      reset();
    } catch {
      // Ошибку уже показал родительский компонент
    }
  });

  return (
    <form onSubmit={handleSubmit} className="modal-form" noValidate>
      <div className="form-row">
        <FormField label="Тип">
          <select
            value={values.type}
            onChange={(e) => setValue('type', e.target.value as RequestType)}
          >
            {['Перемещение', 'Списание', 'Закупка', 'Ремонт'].map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </FormField>

        <FormField label="Оборудование" error={errors.equipmentId}>
          <select
            value={values.equipmentId}
            onChange={(e) => setValue('equipmentId', Number(e.target.value))}
          >
            <option value={0}>Оборудование не выбрано</option>
            {equipment.map((item) => (
              <option key={item.id} value={item.id}>
                {item.invNumber} ({item.name})
              </option>
            ))}
          </select>
        </FormField>

        <FormField label="Приоритет">
          <select
            value={values.priority}
            onChange={(e) => setValue('priority', e.target.value as RequestPriority)}
          >
            {['Низкий', 'Средний', 'Высокий', 'Критический'].map((priority) => (
              <option key={priority}>{priority}</option>
            ))}
          </select>
        </FormField>

        <FormField label="Тема / основание *" error={errors.title} className="field-grow">
          <input
            placeholder="Кратко опишите причину или задачу"
            value={values.title}
            maxLength={200}
            onChange={(e) => setValue('title', sanitizeFreeText(e.target.value))}
            onBlur={() => {
              setValue('title', values.title.trim());
              touch('title');
            }}
          />
        </FormField>

        {canManage && (
          <FormField label="Заявитель" error={errors.applicant}>
            <input
              placeholder="По умолчанию — вы"
              value={values.applicant}
              maxLength={120}
              onChange={(e) => setValue('applicant', sanitizeServiceText(e.target.value))}
              onBlur={() => {
                setValue('applicant', values.applicant.trim());
                touch('applicant');
              }}
            />
          </FormField>
        )}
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
          Подать заявку
        </button>
      </div>
    </form>
  );
};
