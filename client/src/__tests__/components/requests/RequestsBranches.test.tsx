import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { RequestsTab } from '../../../components/requests/RequestsTab';

const mockShowAlert = jest.fn();
const mockShowApiError = jest.fn();
const mockConfirm = jest.fn();

jest.mock('../../../hooks/useRequests', () => ({
  useRequests: jest.fn(),
}));

jest.mock('../../../context/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert, showApiError: mockShowApiError }),
}));

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { useRequests } = require('../../../hooks/useRequests');

const manager = { id: 1, login: 'manager', role: 'manager' as const };

const requests = [
  {
    id: 1,
    type: 'Ремонт',
    equipmentId: 1,
    invNumber: 'ИНВ-1',
    equipmentName: 'Микроскоп',
    title: 'Калибровка оптики',
    applicant: 'user',
    applicantName: 'Петров А.С.',
    priority: 'Средний',
    status: 'На согласовании',
    createdAt: '2026-12-10 10:00',
  },
  {
    id: 2,
    type: 'Списание',
    title: 'Списание старого стенда',
    applicant: 'manager',
    priority: 'Неизвестный',
    status: 'Неизвестный',
  },
] as any;

const equipment = [{ id: 1, invNumber: 'ИНВ-1', name: 'Микроскоп', status: 'Работает' }] as any;

function mockRequests(overrides: Record<string, unknown> = {}) {
  const reload = jest.fn().mockResolvedValue(undefined);
  const create = jest.fn().mockResolvedValue(undefined);
  const updateStatus = jest.fn().mockResolvedValue(undefined);
  useRequests.mockReturnValue({
    requests,
    equipment,
    loading: false,
    error: null,
    reload,
    create,
    updateStatus,
    ...overrides,
  });
  return { reload, create, updateStatus };
}

function clickAllSortHeaders() {
  for (const header of screen.getAllByRole('columnheader')) {
    if (header.className.includes('sortable')) fireEvent.click(header);
  }
}

function renderTab() {
  return render(
    <MemoryRouter>
      <RequestsTab user={manager} />
    </MemoryRouter>
  );
}

describe('RequestsTab и RequestForm: ветки', () => {
  beforeEach(() => {
    useRequests.mockReset();
    mockShowAlert.mockReset();
    mockShowApiError.mockReset();
    mockConfirm.mockReset();
  });

  test('состояния загрузки и ошибки', async () => {
    mockRequests({ loading: true });
    const { unmount } = renderTab();
    expect(screen.getByText('Загрузка заявок…')).toBeInTheDocument();
    unmount();

    const state = mockRequests({ error: new Error('fail') });
    renderTab();
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(state.reload).toHaveBeenCalled();
  });

  test('поиск, сортировка, фильтры и пустые состояния', async () => {
    mockRequests();
    const { rerender } = renderTab();

    expect(screen.getByText('Калибровка оптики')).toBeInTheDocument();
    expect(screen.getAllByText('—').length).toBeGreaterThan(0);
    clickAllSortHeaders();

    const search = screen.getByPlaceholderText('Найти заявку по теме, заявителю, оборудованию…');
    await userEvent.type(search, 'калибровка');
    expect(screen.queryByText('Списание старого стенда')).not.toBeInTheDocument();
    await userEvent.clear(search);

    await userEvent.selectOptions(screen.getByLabelText('Фильтр: Тип'), 'Ремонт');
    await userEvent.selectOptions(screen.getByLabelText('Фильтр: Приоритет'), 'Средний');
    await userEvent.selectOptions(screen.getByLabelText('Фильтр: Статус'), 'На согласовании');
    expect(screen.getByText('Калибровка оптики')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить' }));

    // Таблица без совпадений
    await userEvent.type(search, 'zzz');
    expect(screen.getByText('Заявок не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('Калибровка оптики')).toBeInTheDocument();

    // Пустой список
    useRequests.mockReturnValue({
      requests: [],
      equipment: [],
      loading: false,
      error: null,
      reload: jest.fn(),
      create: jest.fn(),
      updateStatus: jest.fn(),
    });
    rerender(
      <MemoryRouter>
        <RequestsTab user={manager} />
      </MemoryRouter>
    );
    expect(screen.getByText('Заявок пока нет')).toBeInTheDocument();
  });

  test('смена статуса и обработка ошибок API', async () => {
    const state = mockRequests();
    renderTab();

    await userEvent.click(screen.getByRole('button', { name: 'Одобрить' }));
    await waitFor(() => expect(state.updateStatus).toHaveBeenCalledWith(1, 'Одобрено'));
    expect(mockShowAlert).toHaveBeenCalledWith('Статус заявки обновлён', 'success');

    state.updateStatus.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Одобрить' }));
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(1));

    state.create.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Новая заявка' }));
    const dialog = screen.getByRole('dialog');
    await userEvent.selectOptions(dialog.querySelectorAll('select')[1] as HTMLSelectElement, '1');
    fireEvent.change(
      within(dialog).getByPlaceholderText('Кратко опишите причину или задачу'),
      { target: { value: 'Описать проблему' } }
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Подать заявку' }));
    await waitFor(() => expect(mockShowApiError).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  test('создание без оборудования и заявителя, отмена с изменениями', async () => {
    const state = mockRequests();
    renderTab();

    await userEvent.click(screen.getByRole('button', { name: 'Новая заявка' }));
    let dialog = screen.getByRole('dialog');
    const selects = dialog.querySelectorAll('select');
    await userEvent.selectOptions(selects[0] as HTMLSelectElement, 'Списание');
    await userEvent.type(
      within(dialog).getByPlaceholderText('Кратко опишите причину или задачу'),
      'Списание старого стенда'
    );
    await userEvent.click(within(dialog).getByRole('button', { name: 'Подать заявку' }));
    await waitFor(() =>
      expect(state.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'Списание',
          equipmentId: null,
          applicant: undefined,
        })
      )
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Отмена с несохранёнными данными
    await userEvent.click(screen.getByRole('button', { name: 'Новая заявка' }));
    dialog = screen.getByRole('dialog');
    await userEvent.type(
      within(dialog).getByPlaceholderText('Кратко опишите причину или задачу'),
      'Черновик заявки'
    );
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
