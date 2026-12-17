import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { OperationsTab } from '../../../components/operations/OperationsTab';
import { User } from '../../../types';

jest.mock('../../../components/operations/MaintenanceTab', () => ({
  MaintenanceTab: () => <div>maintenance-body</div>,
}));
jest.mock('../../../components/operations/TransfersTab', () => ({
  TransfersTab: () => <div>transfers-body</div>,
}));
jest.mock('../../../components/operations/OrdersTab', () => ({
  OrdersTab: () => <div>orders-body</div>,
}));

const manager: User = { id: 3, login: 'manager', role: 'manager', fullName: 'Менеджер' };

describe('OperationsTab', () => {
  // Шапка показывает активный подраздел, вкладки переключают разделы и подсвечиваются.
  test('показывает активный подраздел в шапке и переключает underline-вкладки', async () => {
    render(
      <MemoryRouter initialEntries={['/operations/maintenance']}>
        <Routes>
          <Route path="/operations/:section" element={<OperationsTab user={manager} />} />
        </Routes>
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { level: 2, name: 'Операции — ТО и ремонт' })
    ).toBeInTheDocument();
    expect(screen.getByText('maintenance-body')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'ТО и ремонт' })).toHaveClass('active');

    await userEvent.click(screen.getByRole('button', { name: 'Перемещения' }));

    expect(
      screen.getByRole('heading', { level: 2, name: 'Операции — Перемещения' })
    ).toBeInTheDocument();
    expect(screen.getByText('transfers-body')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Перемещения' })).toHaveClass('active');
  });
});
