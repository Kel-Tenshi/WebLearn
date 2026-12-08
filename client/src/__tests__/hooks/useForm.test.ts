import { act, renderHook } from '@testing-library/react';
import type { FormEvent } from 'react';
import { useForm } from '../../hooks/useForm';

interface Values {
  name: string;
  count: number;
}

const initial: Values = { name: '', count: 0 };

test('isDirty появляется после изменения и сбрасывается', () => {
  const { result } = renderHook(() => useForm(initial));

  expect(result.current.isDirty).toBe(false);

  act(() => result.current.setValue('name', 'Тест'));
  expect(result.current.isDirty).toBe(true);

  act(() => result.current.reset());
  expect(result.current.isDirty).toBe(false);
});

test('replace задаёт новую точку отсчёта для isDirty', () => {
  const { result } = renderHook(() => useForm(initial));

  act(() => result.current.replace({ name: 'Станок', count: 1 }));
  expect(result.current.values).toEqual({ name: 'Станок', count: 1 });
  expect(result.current.isDirty).toBe(false);

  act(() => result.current.setValue('count', 2));
  expect(result.current.isDirty).toBe(true);
});

interface ValidatedValues {
  name: string;
}

const validateName = (values: ValidatedValues): Record<string, string> => {
  const errors: Record<string, string> = {};
  if (values.name.trim().length < 3) errors.name = 'Минимум 3 символа';
  return errors;
};

test('ошибка не показывается до blur, затем пересчитывается на вводе', () => {
  const { result } = renderHook(() =>
    useForm<ValidatedValues>({ name: '' }, validateName)
  );

  expect(result.current.isValid).toBe(false);
  expect(result.current.hasVisibleErrors).toBe(false);
  expect(result.current.errors.name).toBeUndefined();

  act(() => result.current.touch('name'));
  expect(result.current.hasVisibleErrors).toBe(true);
  expect(result.current.errors.name).toBe('Минимум 3 символа');

  act(() => result.current.setValue('name', 'Станок'));
  expect(result.current.hasVisibleErrors).toBe(false);
  expect(result.current.errors.name).toBeUndefined();
  expect(result.current.isValid).toBe(true);
});

test('submit помечает все поля и не вызывает обработчик при ошибках', async () => {
  const { result } = renderHook(() =>
    useForm<ValidatedValues>({ name: '' }, validateName)
  );
  const handler = jest.fn().mockResolvedValue(undefined);
  const event = { preventDefault: jest.fn() } as unknown as FormEvent;

  await act(async () => {
    await result.current.submit(handler)(event);
  });

  expect(event.preventDefault).toHaveBeenCalled();
  expect(handler).not.toHaveBeenCalled();
  expect(result.current.errors.name).toBe('Минимум 3 символа');
  expect(result.current.hasVisibleErrors).toBe(true);
});

test('submit вызывает обработчик для валидной формы', async () => {
  const { result } = renderHook(() =>
    useForm<ValidatedValues>({ name: 'Станок' }, validateName)
  );
  const handler = jest.fn().mockResolvedValue(undefined);
  const event = { preventDefault: jest.fn() } as unknown as FormEvent;

  await act(async () => {
    await result.current.submit(handler)(event);
  });

  expect(handler).toHaveBeenCalledWith({ name: 'Станок' });
  expect(result.current.errors.name).toBeUndefined();
});

test('reset сбрасывает touched и submitAttempted', async () => {
  const { result } = renderHook(() =>
    useForm<ValidatedValues>({ name: '' }, validateName)
  );

  act(() => result.current.touch('name'));
  await act(async () => {
    await result.current.submit(() => Promise.resolve())({
      preventDefault: jest.fn(),
    } as unknown as FormEvent);
  });
  expect(result.current.hasVisibleErrors).toBe(true);

  act(() => result.current.reset());
  expect(result.current.touched).toEqual({});
  expect(result.current.hasVisibleErrors).toBe(false);
  expect(result.current.errors).toEqual({});
});
