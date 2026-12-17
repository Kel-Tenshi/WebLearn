import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Package, Wrench } from 'lucide-react';
import { KpiGrid } from '../../../components/home/KpiGrid';

describe('KpiGrid', () => {
  // KPI-плитки показывают значения, подписи, тона и ссылки на разделы.
  test('отображает KPI-плитки со значениями, подписями и ссылками', () => {
    render(
      <MemoryRouter>
        <KpiGrid
          items={[
            {
              key: 'total',
              label: 'Единиц техники',
              value: 12,
              meta: 'В работе: 9',
              link: '/equipment',
              tone: 'primary',
              icon: Package,
            },
            {
              key: 'repair',
              label: 'В ремонте',
              value: 2,
              meta: 'Требует контроля',
              link: '/equipment',
              tone: 'danger',
              icon: Wrench,
            },
          ]}
        />
      </MemoryRouter>
    );

    const first = screen.getByRole('link', { name: /Единиц техники/ });
    expect(first).toHaveAttribute('href', '/equipment');
    expect(first).toHaveTextContent('12');
    expect(first).toHaveTextContent('В работе: 9');
    expect(first).toHaveClass('tone-primary');

    const second = screen.getByRole('link', { name: /В ремонте/ });
    expect(second).toHaveClass('tone-danger');
    expect(second).toHaveTextContent('2');
  });
});
