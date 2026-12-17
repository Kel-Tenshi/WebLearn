import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HomeSkeleton } from '../../../components/home/HomeSkeleton';
import { HomeTab } from '../../../components/home/HomeTab';
import { useDashboard } from '../../../hooks/useDashboard';

jest.mock('../../../hooks/useDashboard');

describe('HomeSkeleton', () => {
  // Скелетон помечен aria-busy, содержит 4 KPI-заглушки и блоки-заглушки.
  test('рендерит доступный статус загрузки и блоки скелетона', () => {
    render(<HomeSkeleton />);

    const status = screen.getByRole('status', { name: 'Загрузка сводки…' });
    expect(status).toHaveAttribute('aria-busy', 'true');
    expect(document.querySelectorAll('.kpi-grid .kpi-card')).toHaveLength(4);
    expect(document.querySelectorAll('.skeleton').length).toBeGreaterThan(10);
  });

  // HomeTab во время загрузки сводки показывает доступный скелетон.
  test('HomeTab показывает скелетон во время загрузки сводки', () => {
    (useDashboard as jest.Mock).mockReturnValue({
      requests: [],
      equipment: [],
      maintenance: [],
      transfers: [],
      orders: [],
      loading: true,
      error: null,
      reload: jest.fn(),
    });

    render(
      <MemoryRouter>
        <HomeTab user={{ id: 1, login: 'root', role: 'root' }} />
      </MemoryRouter>
    );

    expect(screen.getByRole('status', { name: 'Загрузка сводки…' })).toBeInTheDocument();
  });
});
