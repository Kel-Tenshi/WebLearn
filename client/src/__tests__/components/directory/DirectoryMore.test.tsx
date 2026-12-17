import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { DirectoryTab } from '../../../components/directory/DirectoryTab';
import { AuditsTab } from '../../../components/directory/AuditsTab';
import { directoryApi } from '../../../api';
import { User } from '../../../types';

const mockShowAlert = jest.fn();
const mockShowApiError = jest.fn();
const mockConfirm = jest.fn();

jest.mock('../../../context/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert, showApiError: mockShowApiError }),
}));

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));

const managerUser: User = { id: 1, login: 'mgr', role: 'manager' };

describe('DirectoryTab, CategoriesCard, SuppliersCard, AuditsTab and AuditsCard', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockShowAlert.mockReset();
    mockShowApiError.mockReset();
    mockConfirm.mockReset();
  });

  // DirectoryTab: CRUD категорий и поставщиков через API, перезагрузка и подтверждение удаления.
  test('DirectoryTab управляет категориями и поставщиками', async () => {
    jest.spyOn(directoryApi, 'getDepartments').mockResolvedValue([]);
    jest.spyOn(directoryApi, 'getLocations').mockResolvedValue([]);
    jest.spyOn(directoryApi, 'getCategories').mockResolvedValue([
      { id: 1, name: 'Приборы', code: 'CAT-1', description: 'Точные' },
    ]);
    jest.spyOn(directoryApi, 'getSuppliers').mockResolvedValue([
      { id: 2, name: 'ООО Снаб', inn: '7701123451', contactPerson: 'Иванов', phone: '+7 (999) 111-22-33', email: 'a@b.ru' },
    ]);
    const createCat = jest.spyOn(directoryApi, 'createCategory').mockResolvedValue({ id: 3, name: 'Оптика', code: 'OPT' });
    const updateCat = jest.spyOn(directoryApi, 'updateCategory').mockResolvedValue({ id: 1, name: 'Приборы-2', code: 'CAT-1' });
    const deleteCat = jest.spyOn(directoryApi, 'deleteCategory').mockResolvedValue({ message: 'ok' });
    const createSup = jest.spyOn(directoryApi, 'createSupplier').mockResolvedValue({ id: 4, name: 'ООО Тех' });
    const updateSup = jest.spyOn(directoryApi, 'updateSupplier').mockResolvedValue({ id: 2, name: 'ООО Снаб-2' });
    const deleteSup = jest.spyOn(directoryApi, 'deleteSupplier').mockResolvedValue({ message: 'ok' });

    render(
      <MemoryRouter>
        <DirectoryTab user={managerUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Приборы')).toBeInTheDocument();
    expect(screen.getByText('ООО Снаб')).toBeInTheDocument();

    // Создание и редактирование категории
    await userEvent.click(screen.getByRole('button', { name: 'Добавить категорию' }));
    await userEvent.type(screen.getByPlaceholderText('CAT-MEAS'), 'opt');
    await userEvent.type(screen.getByPlaceholderText('Измерительные приборы'), 'Оптика');
    await userEvent.type(screen.getByPlaceholderText('Осциллографы, мультиметры, датчики'), 'Линзы');
    await userEvent.click(screen.getByRole('button', { name: 'Добавить' }));
    await waitFor(() => expect(createCat).toHaveBeenCalledWith({ name: 'Оптика', code: 'OPT', description: 'Линзы' }));

    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Приборы' }));
    const catName = screen.getByPlaceholderText('Измерительные приборы');
    await userEvent.clear(catName);
    await userEvent.type(catName, 'Приборы-2');
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(updateCat).toHaveBeenCalled());

    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Приборы' }));
    await waitFor(() => expect(deleteCat).toHaveBeenCalledWith(1));

    // Создание, редактирование и удаление поставщика
    await userEvent.click(screen.getByRole('button', { name: 'Добавить поставщика' }));
    await userEvent.type(screen.getByPlaceholderText('ООО ПромСнаб-Тех'), 'ООО Тех');
    await userEvent.type(screen.getByPlaceholderText('7701123451'), '7701123451');
    await userEvent.type(screen.getByPlaceholderText('Васильев Олег'), 'Петров');
    await userEvent.type(screen.getByPlaceholderText('sales@example.ru'), 'info@teh.ru');
    await userEvent.click(screen.getByRole('button', { name: 'Добавить' }));
    await waitFor(() => expect(createSup).toHaveBeenCalled());

    await userEvent.click(screen.getByRole('button', { name: 'Изменить: ООО Снаб' }));
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(updateSup).toHaveBeenCalled());

    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: ООО Снаб' }));
    await waitFor(() => expect(deleteSup).toHaveBeenCalledWith(2));
  });

  // AuditsTab: создание акта инвентаризации и смена его статуса через API.
  test('AuditsTab создаёт акт инвентаризации и меняет статус', async () => {
    jest.spyOn(directoryApi, 'getLocations').mockResolvedValue([{ id: 1, name: 'Склад', building: 'А', room: '101' }]);
    jest.spyOn(directoryApi, 'getAudits').mockResolvedValue([
      { id: 10, locationId: 1, locationName: 'Склад', auditor: 'Иванов', auditDate: '2026-12-01', status: 'В процессе' },
    ]);
    const createAudit = jest.spyOn(directoryApi, 'createAudit').mockResolvedValue({ id: 11, locationId: 1, status: 'В процессе', auditDate: '2026-12-14' });
    const updateAudit = jest.spyOn(directoryApi, 'updateAuditStatus').mockResolvedValue({ ok: true, status: 'Завершена' });

    render(
      <MemoryRouter>
        <AuditsTab user={managerUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Иванов')).toBeInTheDocument();

    const locSelect = document.querySelector('.audits-create-form select') as HTMLSelectElement;
    await userEvent.selectOptions(locSelect, '1');
    await userEvent.type(screen.getByPlaceholderText('Комиссия или ФИО'), 'Комиссия №1');
    await userEvent.type(screen.getByPlaceholderText('Что проверяем'), 'Годовая сверка');
    await userEvent.click(screen.getByRole('button', { name: 'Начать ревизию' }));

    await waitFor(() =>
      expect(createAudit).toHaveBeenCalledWith({
        locationId: 1,
        auditor: 'Комиссия №1',
        notes: 'Годовая сверка',
      })
    );

    await userEvent.click(screen.getByRole('button', { name: 'Завершить' }));
    await waitFor(() => expect(updateAudit).toHaveBeenCalledWith(10, 'Завершена', 'Проверено без замечаний'));
  });
});
