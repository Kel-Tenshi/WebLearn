import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { UpcomingMaintenance } from '../../../components/home/UpcomingMaintenance';
import { MaintenanceLog } from '../../../types';

const items: MaintenanceLog[] = [
  {
    id: 1,
    equipmentId: 2,
    invNumber: 'ИНВ-000002',
    equipmentName: 'Осциллограф Fluke',
    maintenanceType: 'Аварийный ремонт',
    performer: 'АО ЛабСервис',
    cost: 28000,
    startDate: '2026-04-05',
    status: 'В процессе',
  },
];

describe('UpcomingMaintenance', () => {
  // Ближайшее ТО выводит оборудование, тип, дату, статус и ссылку на журнал.
  test('показывает ближайшие работы ТО с датой и статусом', () => {
    render(
      <MemoryRouter>
        <UpcomingMaintenance items={items} />
      </MemoryRouter>
    );

    expect(screen.getByText('ИНВ-000002 · Осциллограф Fluke')).toBeInTheDocument();
    expect(screen.getByText('Аварийный ремонт · 05.04.2026')).toBeInTheDocument();
    expect(screen.getByText('В процессе')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Все работы/ })).toHaveAttribute(
      'href',
      '/operations/maintenance'
    );
  });

  // Пустой список показывает заглушку и ссылку на журнал ТО.
  test('при пустом списке показывает заглушку и ссылку на журнал', () => {
    render(
      <MemoryRouter>
        <UpcomingMaintenance items={[]} />
      </MemoryRouter>
    );

    expect(screen.getByText('Запланированных и активных работ пока нет.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Журнал ТО/ })).toHaveAttribute(
      'href',
      '/operations/maintenance'
    );
  });
});
