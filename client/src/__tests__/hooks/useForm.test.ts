import { act, renderHook } from '@testing-library/react';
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
