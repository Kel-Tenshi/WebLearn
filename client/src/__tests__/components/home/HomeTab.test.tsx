import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { HomeTab } from '../../../components/home/HomeTab';
import { equipmentApi, operationsApi, requestsApi } from '../../../api';
import { User } from '../../../types';

const adminUser: User = { id: 1, login: 'admin', role: 'admin', fullName: 'Администратор' };
const employeeUser: User = { id: 2, login: 'emp', role: 'employee', fullName: 'Смирнова О.Н.' };

describe('HomeTab', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  // При ошибке загрузки показывается сообщение, повтор перезагружает сводку.
  test('показывает ошибку при сбое загрузки и повторяет запрос', async () => {
    jest.spyOn(requestsApi, 'getAll').mockRejectedValueOnce({ status: 500, message: 'Сервер недоступен' }).mockResolvedValueOnce([]);
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([]);
    jest.spyOn(operationsApi, 'getMaintenance').mockResolvedValue([]);
    jest.spyOn(operationsApi, 'getTransfers').mockResolvedValue([]);
    jest.spyOn(operationsApi, 'getOrders').mockResolvedValue([]);

    render(
      <MemoryRouter>
        <HomeTab user={employeeUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Сервер недоступен')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByText(/Здравствуйте, Смирнова О.Н./)).toBeInTheDocument();
    expect(screen.getByText('Всё под контролем — срочных задач нет.')).toBeInTheDocument();
  });

  // Для руководителя/админа и сотрудника выводятся KPI, блок внимания и быстрые действия.
  test('отображает KPI, блок внимания и быстрые действия для руководителя/админа и сотрудника', async () => {
    const today = new Date().toISOString().slice(0, 10);
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([
      { id: 1, invNumber: 'ИНВ-1', name: 'Станок', status: 'Работает' },
      { id: 2, invNumber: 'ИНВ-2', name: 'Прибор', status: 'В ремонте' },
    ]);
    jest.spyOn(requestsApi, 'getAll').mockResolvedValue([
      { id: 1, type: 'Ремонт', title: 'Шум мотора', applicant: 'emp', priority: 'Высокий', status: 'На согласовании', createdAt: today },
      { id: 2, type: 'Закупка', title: 'Фильтры', applicant: 'other', priority: 'Средний', status: 'В работе', createdAt: today },
    ]);
    jest.spyOn(operationsApi, 'getMaintenance').mockResolvedValue([
      { id: 1, equipmentId: 2, maintenanceType: 'Аварийный ремонт', startDate: today, status: 'Ожидает запчастей' },
    ]);
    jest.spyOn(operationsApi, 'getTransfers').mockResolvedValue([
      { id: 1, equipmentId: 1, fromLocationId: 1, toLocationId: 2, status: 'В пути' },
    ]);
    jest.spyOn(operationsApi, 'getOrders').mockResolvedValue([
      { id: 1, itemName: 'Датчик', quantity: 2, status: 'В доставке' },
    ]);

    const { rerender } = render(
      <MemoryRouter>
        <HomeTab user={adminUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Оборудование в ремонте')).toBeInTheDocument();
    expect(screen.getByText('Заявки на согласовании')).toBeInTheDocument();
    expect(screen.getByText('ТО и ремонты')).toBeInTheDocument();
    expect(screen.getByText('Перемещения в пути')).toBeInTheDocument();
    expect(screen.getByText('Заявки в работе')).toBeInTheDocument();
    expect(screen.getByText('Заказы в работе')).toBeInTheDocument();
    expect(screen.getByText('Шум мотора')).toBeInTheDocument();
    expect(screen.getByText('Пользователи')).toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <HomeTab user={employeeUser} />
      </MemoryRouter>
    );
    expect(screen.getByText('Ваши заявки в работе')).toBeInTheDocument();
    expect(screen.getByText('Подать заявку')).toBeInTheDocument();
    expect(screen.queryByText('Фильтры')).not.toBeInTheDocument();
  });
});
