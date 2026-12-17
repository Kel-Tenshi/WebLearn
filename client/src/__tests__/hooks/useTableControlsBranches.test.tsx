import { act, renderHook } from '@testing-library/react';
import { useTableControls } from '../../hooks/useTableControls';

interface Item {
  id: number;
  name: string | null;
  value: number | null | undefined;
  group?: string | null;
}

const items: Item[] = [
  { id: 1, name: 'Бета', value: 2, group: 'a' },
  { id: 2, name: null, value: null, group: null },
  { id: 3, name: 'Альфа', value: undefined, group: 'b' },
  { id: 4, name: 'Гамма', value: 1, group: 'a' },
];

describe('useTableControls: ветки', () => {
  test('поиск строкой, фильтр с null и сброс', () => {
    const { result } = renderHook(() =>
      useTableControls(items, {
        search: (item) => item.name ?? '',
        filters: [
          {
            key: 'group',
            label: 'Группа',
            options: [],
            getValue: (item) => item.group,
          },
        ],
      })
    );

    expect(result.current.items).toHaveLength(4);
    expect(result.current.hasActiveFilters).toBe(false);

    act(() => result.current.setSearch('альфа'));
    expect(result.current.items).toHaveLength(1);
    expect(result.current.hasActiveFilters).toBe(true);

    act(() => result.current.resetFilters());
    expect(result.current.search).toBe('');
    expect(result.current.items).toHaveLength(4);

    act(() => result.current.setFilter('group', 'a'));
    expect(result.current.items.map((item) => item.id)).toEqual([1, 4]);

    act(() => result.current.setFilter('group', 'missing'));
    expect(result.current.items).toHaveLength(0);
    expect(result.current.from).toBe(0);
    expect(result.current.to).toBe(0);

    act(() => result.current.resetFilters());
    expect(result.current.hasActiveFilters).toBe(false);
  });

  test('поиск без searchFields ничего не находит при введённом запросе', () => {
    const { result } = renderHook(() => useTableControls(items));

    act(() => result.current.setSearch('бета'));
    expect(result.current.items).toHaveLength(0);
    expect(result.current.filteredTotal).toBe(0);
  });

  test('сортировка null/undefined, чисел и строк, переключение направления', () => {
    const { result } = renderHook(() =>
      useTableControls(items, {
        sorters: {
          name: (item) => item.name,
          value: (item) => item.value,
        },
      })
    );

    act(() => result.current.toggleSort('value'));
    expect(result.current.items.map((item) => item.id)).toEqual([4, 1, 2, 3]);

    act(() => result.current.toggleSort('value'));
    expect(result.current.sortDir).toBe('desc');
    // null/undefined при сортировке по убыванию оказываются в начале
    expect(result.current.items.map((item) => item.id)).toEqual([2, 3, 1, 4]);

    act(() => result.current.toggleSort('name'));
    expect(result.current.sortKey).toBe('name');
    expect(result.current.sortDir).toBe('asc');
    expect(result.current.items.map((item) => item.id)).toEqual([3, 1, 4, 2]);

    act(() => result.current.toggleSort('name'));
    expect(result.current.items.map((item) => item.id)).toEqual([2, 4, 1, 3]);

    // Неизвестный ключ сортировки не ломает список
    act(() => result.current.toggleSort('unknown'));
    expect(result.current.items).toHaveLength(4);
  });

  test('начальная сортировка, пагинация и смена размера страницы', () => {
    const { result } = renderHook(() =>
      useTableControls(items, { initialSort: { key: 'name', dir: 'desc' }, initialPageSize: 2 })
    );

    expect(result.current.sortKey).toBe('name');
    expect(result.current.sortDir).toBe('desc');
    expect(result.current.pageCount).toBe(2);
    expect(result.current.items).toHaveLength(2);
    expect(result.current.from).toBe(1);
    expect(result.current.to).toBe(2);

    act(() => result.current.setPage(2));
    expect(result.current.page).toBe(2);
    expect(result.current.from).toBe(3);

    act(() => result.current.setPageSize(3));
    expect(result.current.page).toBe(1);
    expect(result.current.pageSize).toBe(3);
  });
});
