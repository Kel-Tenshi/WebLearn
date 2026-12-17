import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HomeTab } from '../../../components/home/HomeTab';
import { RecentRequests } from '../../../components/home/RecentRequests';
import { UpcomingMaintenance } from '../../../components/home/UpcomingMaintenance';
import { equipmentApi, operationsApi, requestsApi } from '../../../api';

const rootUser = { id: 1, login: 'root', role: 'root' as const, fullName: 'Владелец системы' };

describe('HomeTab: граничные ветки', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  test('сортировки без дат, непредвиденные работы и совпадение имени с ролью', async () => {
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([
      { id: 1, invNumber: 'ИНВ-1', name: 'Станок', status: 'Работает' },
      { id: 2, invNumber: 'ИНВ-2', name: 'Прибор', status: 'В ремонте' },
    ] as any);
    jest.spyOn(requestsApi, 'getAll').mockResolvedValue([
      { id: 1, type: 'Ремонт', title: 'Без даты 1', applicant: 'emp', priority: 'Высокий', status: 'На согласовании' },
      { id: 2, type: 'Ремонт', title: 'Без даты 2', applicant: 'emp', priority: 'Высокий', status: 'Одобрено' },
      { id: 3, type: 'Закупка', title: 'С датой', applicant: 'emp', priority: 'Средний', status: 'В работе', createdAt: '2026-12-10' },
    ] as any);
    jest.spyOn(operationsApi, 'getMaintenance').mockResolvedValue([
      { id: 3, equipmentId: 1, maintenanceType: 'Калибровка', status: 'Запланировано' },
      { id: 1, equipmentId: 1, invNumber: 'ИНВ-1', equipmentName: 'Станок', maintenanceType: 'Плановое ТО', startDate: undefined, status: 'Запланировано' },
      { id: 2, equipmentId: 2, invNumber: '', equipmentName: 'Насос', maintenanceType: 'Плановое ТО', startDate: 'not-a-date', status: 'Запланировано' },
    ] as any);
    jest.spyOn(operationsApi, 'getTransfers').mockResolvedValue([]);
    jest.spyOn(operationsApi, 'getOrders').mockResolvedValue([
      { id: 1, status: 'Черновик' },
      { id: 2, status: 'Получен' },
    ] as any);

    render(
      <MemoryRouter>
        <HomeTab user={rootUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText(/Здравствуйте, Владелец системы/)).toBeInTheDocument();
    expect(screen.getByText(/У вас полный доступ ко всем разделам/)).toBeInTheDocument();
    expect(screen.getByText('ТО и ремонты')).toBeInTheDocument();
    expect(screen.getByText('С датой')).toBeInTheDocument();
    expect(screen.getByText('Калибровка')).toBeInTheDocument();
    expect(screen.getByText('Пользователи')).toBeInTheDocument();
  });

  test('RecentRequests и UpcomingMaintenance: значения по умолчанию', () => {
    render(
      <MemoryRouter>
        <RecentRequests items={[]} />
        <UpcomingMaintenance
          items={[
            {
              id: 1,
              equipmentId: 1,
              maintenanceType: 'Плановое ТО',
              startDate: '2026-12-10',
              status: 'Запланировано',
            } as any,
          ]}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Заявок пока нет.')).toBeInTheDocument();
    expect(screen.getAllByText(/Плановое ТО/).length).toBeGreaterThan(0);
  });
});
