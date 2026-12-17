import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { EquipmentTab } from '../../../components/equipment/EquipmentTab';
import { directoryApi, equipmentApi } from '../../../api';

const mockShowAlert = jest.fn();
const mockShowApiError = jest.fn();
const mockConfirm = jest.fn();

jest.mock('../../../context/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert, showApiError: mockShowApiError }),
}));

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));

const manager = { id: 1, login: 'mgr', role: 'manager' as const };
const employee = { id: 2, login: 'emp', role: 'employee' as const };

const fullEquipment = {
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
};

const minimalEquipment = {
  id: 11,
  invNumber: 'ИНВ-0002',
  name: 'Без реквизитов',
  status: 'Работает' as const,
};

function clickAllSortHeaders() {
  for (const header of screen.getAllByRole('columnheader')) {
    if (header.className.includes('sortable')) fireEvent.click(header);
  }
}

function renderTab(user: typeof manager | typeof employee) {
  return render(
    <MemoryRouter>
      <EquipmentTab user={user} />
    </MemoryRouter>
  );
}

describe('EquipmentTab, EquipmentForm и EquipmentTable: ветки', () => {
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

  test('состояние загрузки и пустой список', async () => {
    jest.spyOn(equipmentApi, 'getAll').mockReturnValue(new Promise(() => {}));
    const first = renderTab(manager);
    expect(screen.getByText('Загрузка реестра оборудования…')).toBeInTheDocument();
    first.unmount();

    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([]);
    renderTab(manager);
    expect(await screen.findByText('Оборудование пока не добавлено')).toBeInTheDocument();

    await userEvent.type(
      screen.getByPlaceholderText('Найти оборудование по номеру, названию, категории…'),
      'zzz'
    );
    expect(screen.getByText('Оборудование не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('Оборудование пока не добавлено')).toBeInTheDocument();
  });

  test('сотрудник не видит действий, таблица показывает прочерки', async () => {
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([fullEquipment, minimalEquipment]);
    renderTab(employee);

    expect(await screen.findByText('Без реквизитов')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Добавить оборудование' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Изменить: Без реквизитов' })).not.toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
  });

  test('сортировка, списание, удаление и ошибки API', async () => {
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([fullEquipment, minimalEquipment]);
    const updateSpy = jest.spyOn(equipmentApi, 'update').mockResolvedValue(fullEquipment as any);
    const deleteSpy = jest.spyOn(equipmentApi, 'delete').mockResolvedValue({ message: 'ok' });

    renderTab(manager);
    expect(await screen.findByText('Без реквизитов')).toBeInTheDocument();
    clickAllSortHeaders();

    // Списание с отказом и подтверждением: поля minimalEquipment дают null/0
    const minimalRow = screen.getByText('Без реквизитов').closest('tr') as HTMLElement;
    await userEvent.click(within(minimalRow).getByRole('button', { name: 'Другие действия' }));
    await userEvent.click(screen.getByRole('button', { name: 'Списать' }));
    await waitFor(() => expect(mockConfirm).toHaveBeenCalled());
    expect(updateSpy).not.toHaveBeenCalled();

    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(minimalRow).getByRole('button', { name: 'Другие действия' }));
    await userEvent.click(screen.getByRole('button', { name: 'Списать' }));
    await waitFor(() =>
      expect(updateSpy).toHaveBeenCalledWith(11, {
        invNumber: 'ИНВ-0002',
        serialNumber: null,
        name: 'Без реквизитов',
        categoryId: null,
        locationId: null,
        status: 'Списано',
        purchaseCost: 0,
      })
    );
    expect(mockShowAlert).toHaveBeenCalledWith('Статус обновлён: Списано', 'success');

    // Ошибка смены статуса
    updateSpy.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getAllByRole('button', { name: 'В простой' })[0]);
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(1));

    // Удаление: отказ и подтверждение
    mockConfirm.mockReset();
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Токарный станок' }));
    expect(deleteSpy).not.toHaveBeenCalled();

    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Токарный станок' }));
    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith(10));
    expect(mockShowAlert).toHaveBeenCalledWith('Оборудование удалено', 'success');

    // Ошибка удаления
    deleteSpy.mockRejectedValueOnce(new Error('fail'));
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Токарный станок' }));
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(2));
  });

  test('редактирование минимальной записи, отмена и ошибка сохранения', async () => {
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue([minimalEquipment]);
    const updateSpy = jest.spyOn(equipmentApi, 'update').mockResolvedValue(minimalEquipment as any);

    renderTab(manager);
    expect(await screen.findByText('Без реквизитов')).toBeInTheDocument();

    // Редактирование: пустые реквизиты и смена select-полей
    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Без реквизитов' }));
    let dialog = screen.getByRole('dialog');
    const inputs = dialog.querySelectorAll('input');
    expect(inputs[1]).toHaveValue('');
    expect(inputs[3]).toHaveValue('');

    const selects = dialog.querySelectorAll('select');
    await userEvent.selectOptions(selects[0] as HTMLSelectElement, 'Простой');
    await userEvent.selectOptions(selects[1] as HTMLSelectElement, '1');
    await userEvent.selectOptions(selects[2] as HTMLSelectElement, '2');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() =>
      expect(updateSpy).toHaveBeenCalledWith(
        11,
        expect.objectContaining({
          status: 'Простой',
          categoryId: 1,
          locationId: 2,
          purchaseCost: 0,
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Отмена с несохранёнными изменениями
    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Без реквизитов' }));
    dialog = screen.getByRole('dialog');
    await userEvent.type(dialog.querySelectorAll('input')[2], '!');
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Ошибка сохранения
    updateSpy.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Без реквизитов' }));
    dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalled());
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
