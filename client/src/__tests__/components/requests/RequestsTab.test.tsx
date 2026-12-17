import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { RequestsTab } from '../../../components/requests/RequestsTab';
import { equipmentApi, requestsApi } from '../../../api';
import { User } from '../../../types';

const mockShowAlert = jest.fn();
const mockShowApiError = jest.fn();

jest.mock('../../../context/AlertContext', () => ({
  useAlert: () => ({ showAlert: mockShowAlert, showApiError: mockShowApiError }),
}));

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: jest.fn().mockResolvedValue(true) }),
}));

const managerUser: User = { id: 1, login: 'mgr', role: 'manager' };

const sampleEq = [
  { id: 1, invNumber: 'ИНВ-1', name: 'Микроскоп', status: 'Работает' as const },
];
const sampleReq = [
  {
    id: 5,
    type: 'Ремонт' as const,
    equipmentId: 1,
    invNumber: 'ИНВ-1',
    equipmentName: 'Микроскоп',
    title: 'Калибровка оптики',
    applicant: 'user',
    priority: 'Средний' as const,
    status: 'На согласовании' as const,
    createdAt: '2026-12-10',
  },
];

describe('RequestsTab and RequestForm', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    mockShowAlert.mockReset();
    mockShowApiError.mockReset();
    jest.spyOn(equipmentApi, 'getAll').mockResolvedValue(sampleEq);
  });

  // Заявка создаётся с валидацией темы, смена статуса уходит в API.
  test('создаёт заявку с валидацией и обновляет статус', async () => {
    jest.spyOn(requestsApi, 'getAll').mockResolvedValue(sampleReq);
    const createSpy = jest.spyOn(requestsApi, 'create').mockResolvedValue(sampleReq[0]);
    const patchSpy = jest.spyOn(requestsApi, 'updateStatus').mockResolvedValue({ id: 5, status: 'В работе' });

    render(
      <MemoryRouter>
        <RequestsTab user={managerUser} />
      </MemoryRouter>
    );

    expect(await screen.findByText('Калибровка оптики')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Новая заявка' }));
    await userEvent.click(screen.getByRole('button', { name: 'Подать заявку' }));
    expect(await screen.findByText('Укажите тему заявки')).toBeInTheDocument();
    expect(screen.getByText('Выберите оборудование для этого типа заявки')).toBeInTheDocument();

    const dialog = screen.getByRole('dialog');
    const selects = dialog.querySelectorAll('select');
    await userEvent.selectOptions(selects[1] as HTMLSelectElement, '1');
    await userEvent.type(screen.getByPlaceholderText('Кратко опишите причину или задачу'), 'Заменить лампу подсветки');
    await userEvent.type(screen.getByPlaceholderText('По умолчанию — вы'), 'Петров А.С.');
    await userEvent.click(screen.getByRole('button', { name: 'Подать заявку' }));

    await waitFor(() =>
      expect(createSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          equipmentId: 1,
          title: 'Заменить лампу подсветки',
          applicant: 'Петров А.С.',
        })
      )
    );
    expect(mockShowAlert).toHaveBeenCalledWith('Заявка создана', 'success');

    await userEvent.click(screen.getByRole('button', { name: 'Одобрить' }));
    await waitFor(() => expect(patchSpy).toHaveBeenCalledWith(5, 'Одобрено'));
  });
});
