import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { EquipmentTab } from '../../../components/equipment/EquipmentTab';
import { ApiError, equipmentApi, directoryApi } from '../../../api';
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
const employeeUser: User = { id: 2, login: 'emp', role: 'employee' };

const sampleEquipment = [
  {
    id: 10,
    invNumber: 'ИНВ-0001',
    serialNumber: 'SN-1',
    name: 'Токарный станок',
    categoryId: 1,
    categoryName: 'Станки',
    locationId: 2,
    locationName: 'Цех 1',
    status: 'Работает' as const,
    purchaseCost: 120000,
  },
];

describe('EquipmentTab and EquipmentForm', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockShowAlert.mockReset();
    mockShowApiError.mockReset();
    mockConfirm.mockReset();
    jest.spyOn(directoryApi, 'getCategories').mockResolvedValue([
      { id: 1, name: 'Станки', code: 'CAT-1', description: '' },
    ]);
    jest.spyOn(directoryApi, 'getLocations').mockResolvedValue([
      { id: 2, name: 'Цех 1', building: 'Б', room: '1' },
    ]);
  });

  // Ошибка загрузки показывает ErrorView, повтор перезагружает список; добавление доступно только менеджеру.
  test('показывает ошибку при сбое загрузки и повторяет', async () => {
    const spy = jest
      .spyOn(equipmentApi, 'getAll')
      .mockRejectedValueOnce(new ApiError(500, 'Сбой БД'))
      .mockResolvedValueOnce(sampleEquipment);

    render(
      <MemoryRouter>
        <EquipmentTab user={employeeUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Ошибка сервера')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByText('Токарный станок')).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('button', { name: 'Добавить оборудование' })).not.toBeInTheDocument();
  });

  // Менеджер создаёт, редактирует, меняет статус и удаляет оборудование через API.
  test('руководитель создаёт, редактирует, меняет статус и удаляет оборудование', async () => {
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue(sampleEquipment);
    const createSpy = jest.spyOn(equipmentApi, 'create').mockResolvedValue({ ...sampleEquipment[0], id: 11 });
    const updateSpy = jest.spyOn(equipmentApi, 'update').mockResolvedValue(sampleEquipment[0]);
    const deleteSpy = jest.spyOn(equipmentApi, 'delete').mockResolvedValue({ message: 'deleted' });

    render(
      <MemoryRouter>
        <EquipmentTab user={managerUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Токарный станок')).toBeInTheDocument();

    // Создание нового оборудования с проверкой валидации дубля
    await userEvent.click(screen.getByRole('button', { name: 'Добавить оборудование' }));
    await userEvent.type(screen.getByPlaceholderText('ИНВ-000001'), 'ИНВ-0001');
    await userEvent.type(screen.getByPlaceholderText('Название оборудования'), 'Новый прибор');
    expect(await screen.findByText('Такой инвентарный номер уже есть в реестре')).toBeInTheDocument();

    await userEvent.clear(screen.getByPlaceholderText('ИНВ-000001'));
    await userEvent.type(screen.getByPlaceholderText('ИНВ-000001'), 'ИНВ-0002');
    await userEvent.type(screen.getByPlaceholderText('SN-...'), 'SN-99');
    await userEvent.type(screen.getByPlaceholderText('0'), '50000');
    await userEvent.click(screen.getByRole('button', { name: 'Добавить' }));

    await waitFor(() => expect(createSpy).toHaveBeenCalledTimes(1));
    expect(mockShowAlert).toHaveBeenCalledWith('Оборудование успешно добавлено в реестр', 'success');

    // Редактирование
    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Токарный станок' }));
    const nameInput = screen.getByPlaceholderText('Название оборудования');
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, 'Фрезерный станок');
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(updateSpy).toHaveBeenCalledWith(10, expect.objectContaining({ name: 'Фрезерный станок' })));

    // Смена статуса
    await userEvent.click(screen.getByRole('button', { name: 'В простой' }));
    await waitFor(() => expect(updateSpy).toHaveBeenCalledTimes(2));

    // Удаление
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Токарный станок' }));
    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith(10));
    expect(mockShowAlert).toHaveBeenCalledWith('Оборудование удалено', 'success');
  });
});
