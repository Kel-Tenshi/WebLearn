import { useCallback, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import type { FormErrors } from '../utils/validation';

type Validator<T> = (values: T) => FormErrors;

export function useForm<T extends object>(
  initialValues: T,
  validate?: Validator<T>
) {
  const [values, setValues] = useState<T>(initialValues);
  const [baseline, setBaseline] = useState<T>(initialValues);
  const [manualErrors, setManualErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Полный набор ошибок пересчитывается на каждое изменение значений, но
  // показываются только поля, которых пользователь уже касался или которые
  // проверялись при отправке.
  const validationErrors = useMemo(
    () => (validate ? validate(values) : {}),
    [validate, values]
  );

  const errors = useMemo(() => {
    const visible: FormErrors = {};
    Object.entries({ ...validationErrors, ...manualErrors }).forEach(
      ([field, error]) => {
        if (error && (submitAttempted || touched[field])) visible[field] = error;
      }
    );
    return visible;
  }, [validationErrors, manualErrors, submitAttempted, touched]);

  const setValue = useCallback(<K extends keyof T>(name: K, value: T[K]) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    setManualErrors((prev) =>
      prev[name as string] ? { ...prev, [name as string]: '' } : prev
    );
  }, []);

  const touch = useCallback((name: keyof T) => {
    setTouched((prev) =>
      prev[name as string] ? prev : { ...prev, [name as string]: true }
    );
  }, []);

  const touchAll = useCallback(() => {
    setTouched(
      Object.keys(values).reduce<Record<string, boolean>>((acc, field) => {
        acc[field] = true;
        return acc;
      }, {})
    );
  }, [values]);

  /** Перепроверить форму вручную (например, перед запросом). */
  const validateNow = useCallback((): boolean => {
    setSubmitAttempted(true);
    return Object.keys(validationErrors).length === 0;
  }, [validationErrors]);

  const replace = useCallback((next: T) => {
    setValues(next);
    setBaseline(next);
    setManualErrors({});
    setTouched({});
    setSubmitAttempted(false);
  }, []);

  const reset = useCallback(() => {
    setValues(initialValues);
    setBaseline(initialValues);
    setManualErrors({});
    setTouched({});
    setSubmitAttempted(false);
  }, [initialValues]);

  const submit = useCallback(
    (handler: (current: T) => Promise<void>) => async (event: FormEvent) => {
      event.preventDefault();
      setSubmitAttempted(true);
      if (Object.keys(validationErrors).length > 0) return;

      setSubmitting(true);
      try {
        await handler(values);
      } catch {
        // Ошибку уже обработал и показал вызывающий код
      } finally {
        setSubmitting(false);
      }
    },
    [validationErrors, values]
  );

  const isDirty = useMemo(
    () => JSON.stringify(values) !== JSON.stringify(baseline),
    [values, baseline]
  );

  return {
    values,
    errors,
    touched,
    submitting,
    isDirty,
    isValid: Object.keys(validationErrors).length === 0,
    hasVisibleErrors: Object.keys(errors).length > 0,
    setValue,
    setErrors: setManualErrors,
    touch,
    touchAll,
    replace,
    reset,
    validateNow,
    submit,
  };
}
