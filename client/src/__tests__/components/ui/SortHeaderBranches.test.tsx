import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { SortHeader } from '../../../components/ui/SortHeader';

describe('SortHeader: дополнительные ветки', () => {
  test('активная сортировка по убыванию', () => {
    render(
      <table>
        <thead>
          <tr>
            <SortHeader label="Название" sortKey="name" activeKey="name" dir="desc" onSort={jest.fn()} />
          </tr>
        </thead>
      </table>
    );

    const th = screen.getByText('Название').closest('th')!;
    expect(th).toHaveAttribute('aria-sort', 'descending');
  });

  test('без onSort заголовок не интерактивен и не реагирует на клавиши', () => {
    render(
      <table>
        <thead>
          <tr>
            <SortHeader label="Без сортировки" sortKey="name" />
          </tr>
        </thead>
      </table>
    );

    const th = screen.getByText('Без сортировки').closest('th')!;
    expect(th).not.toHaveAttribute('tabindex');
    fireEvent.click(th);
    fireEvent.keyDown(th, { key: 'Enter' });
  });

  test('прочие клавиши не запускают сортировку', () => {
    const onSort = jest.fn();
    render(
      <table>
        <thead>
          <tr>
            <SortHeader label="Название" sortKey="name" activeKey={null} onSort={onSort} />
          </tr>
        </thead>
      </table>
    );

    const th = screen.getByText('Название').closest('th')!;
    expect(th).toHaveAttribute('aria-sort', 'none');
    fireEvent.keyDown(th, { key: 'a' });
    expect(onSort).not.toHaveBeenCalled();
  });
});
