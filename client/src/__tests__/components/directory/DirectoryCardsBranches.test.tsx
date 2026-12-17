import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DepartmentsCard } from '../../../components/directory/DepartmentsCard';
import { SuppliersCard } from '../../../components/directory/SuppliersCard';
import { CategoriesCard } from '../../../components/directory/CategoriesCard';
import { LocationsCard } from '../../../components/directory/LocationsCard';
import { AuditsCard } from '../../../components/directory/AuditsCard';

const mockConfirm = jest.fn();

jest.mock('../../../context/ConfirmContext', () => ({
  useConfirm: () => ({ confirm: mockConfirm }),
}));

const at = String.fromCharCode(64);

const departments = [
  { id: 1, name: 'Отдел ИТ', code: 'DEP-IT', headName: 'Иванов И.И.' },
  { id: 2, name: 'Склад', code: 'DEP-WH' },
] as any;

const suppliers = [
  {
    id: 1,
    name: 'ООО Снаб',
    inn: '7701123451',
    contactPerson: 'Иванов Иван',
    phone: '+7 900 000-00-00',
    email: `a${at}b.ru`,
  },
  { id: 2, name: 'Минимал' },
] as any;

const categories = [
  { id: 1, name: 'Станки', code: 'CAT-ST', description: 'Металлообработка' },
  { id: 2, name: 'Прочее', code: 'CAT-OTH' },
] as any;

const locations = [
  { id: 1, name: 'Склад', building: 'Корпус А', room: '101', departmentId: 1, departmentName: 'Отдел ИТ' },
  { id: 2, name: 'Цех', building: 'Корпус Б' },
] as any;

const audits = [
  {
    id: 1,
    locationId: 1,
    locationName: 'Склад',
    auditor: 'Иванов',
    auditDate: '2026-12-01',
    status: 'В процессе',
  },
  {
    id: 2,
    locationId: 2,
    auditorName: 'Петров П.П.',
    auditDate: '2026-12-02',
    status: 'Завершена',
  },
] as any;

async function expectError(text: string) {
  await waitFor(() => {
    const alerts = screen.getAllByRole('alert').map((el) => el.textContent || '');
    expect(alerts.join(' ')).toContain(text);
  });
}

function clickAllSortHeaders() {
  for (const header of screen.getAllByRole('columnheader')) {
    if (header.className.includes('sortable')) fireEvent.click(header);
  }
}

describe('Directory cards: ветки', () => {
  beforeEach(() => {
    mockConfirm.mockReset();
  });

  test('DepartmentsCard: поиск, сортировка, CRUD, валидация и отмена', async () => {
    const onCreate = jest.fn().mockResolvedValue(undefined);
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    const onDelete = jest.fn();
    const { rerender } = render(
      <DepartmentsCard
        items={departments}
        canManage
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );

    const search = screen.getByLabelText('Поиск по подразделениям');
    await userEvent.type(search, 'склад');
    expect(screen.getByText('Склад')).toBeInTheDocument();
    expect(screen.queryByText('Отдел ИТ')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сортировать по названию' }));
    await userEvent.click(screen.getByRole('button', { name: 'Сортировать по названию' }));
    await userEvent.clear(search);

    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Склад' }));
    expect(onDelete).toHaveBeenCalledWith(2, 'Склад');

    // Создание: ошибки пустой формы и невалидного руководителя
    await userEvent.click(screen.getByRole('button', { name: 'Добавить подразделение' }));
    let dialog = screen.getByRole('dialog');
    fireEvent.submit(dialog.querySelector('form') as HTMLFormElement);
    await expectError('Укажите код подразделения');
    await expectError('Укажите название подразделения');

    let inputs = dialog.querySelectorAll('input');
    await userEvent.type(inputs[0], 'dep-qa');
    await userEvent.type(inputs[1], 'Отдел QA');
    fireEvent.change(inputs[2], { target: { value: 'A' } });
    fireEvent.blur(inputs[2]);
    await expectError('ФИО руководителя');

    fireEvent.change(inputs[2], { target: { value: 'Петров П.П.' } });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Добавить' }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({
        name: 'Отдел QA',
        code: 'DEP-QA',
        headName: 'Петров П.П.',
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Редактирование элемента без руководителя: headName undefined
    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Склад' }));
    dialog = screen.getByRole('dialog');
    inputs = dialog.querySelectorAll('input');
    expect(inputs[2]).toHaveValue('');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith(2, {
        name: 'Склад',
        code: 'DEP-WH',
        headName: undefined,
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Отмена с несохранёнными изменениями
    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Склад' }));
    dialog = screen.getByRole('dialog');
    await userEvent.type(dialog.querySelectorAll('input')[1], '!');
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Ошибка onCreate
    onCreate.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Добавить подразделение' }));
    dialog = screen.getByRole('dialog');
    inputs = dialog.querySelectorAll('input');
    await userEvent.type(inputs[0], 'qa2');
    await userEvent.type(inputs[1], 'Отдел QA2');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Добавить' }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(2));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    // Пустой список и фильтр без совпадений
    rerender(
      <DepartmentsCard
        items={[]}
        canManage={false}
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );
    expect(screen.getByText('Подразделений пока нет')).toBeInTheDocument();

    rerender(
      <DepartmentsCard
        items={departments}
        canManage={false}
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );
    await userEvent.type(screen.getByLabelText('Поиск по подразделениям'), 'zzz');
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('Отдел ИТ')).toBeInTheDocument();
  });

  test('SuppliersCard: реквизиты, сортировка, CRUD, валидация и отмена', async () => {
    const onCreate = jest.fn().mockResolvedValue(undefined);
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    const onDelete = jest.fn();
    const { rerender } = render(
      <SuppliersCard
        items={suppliers}
        canManage
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );

    expect(screen.getByText('Реквизиты не указаны')).toBeInTheDocument();
    const search = screen.getByLabelText('Поиск по поставщикам');
    await userEvent.type(search, 'снаб');
    expect(screen.getByText('ООО Снаб')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сортировать по названию' }));
    await userEvent.click(screen.getByRole('button', { name: 'Сортировать по названию' }));
    await userEvent.clear(search);

    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Минимал' }));
    expect(onDelete).toHaveBeenCalledWith(2, 'Минимал');

    // Редактирование минимальной записи: пустые поля остаются undefined
    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Минимал' }));
    let dialog = screen.getByRole('dialog');
    const inputs = dialog.querySelectorAll('input');
    expect(inputs[1]).toHaveValue('');
    fireEvent.blur(inputs[3]);
    await userEvent.type(inputs[0], ' 2');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith(2, {
        name: 'Минимал 2',
        inn: undefined,
        contactPerson: undefined,
        phone: undefined,
        email: undefined,
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Отмена с несохранёнными данными
    await userEvent.click(screen.getByRole('button', { name: 'Добавить поставщика' }));
    dialog = screen.getByRole('dialog');
    await userEvent.type(dialog.querySelectorAll('input')[0], 'ООО');
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Валидация необязательных полей и ошибка onCreate
    onCreate.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Добавить поставщика' }));
    dialog = screen.getByRole('dialog');
    fireEvent.submit(dialog.querySelector('form') as HTMLFormElement);
    await expectError('Укажите название организации');

    const createInputs = dialog.querySelectorAll('input');
    await userEvent.type(createInputs[0], 'ООО Тест');
    fireEvent.change(createInputs[1], { target: { value: '123' } });
    fireEvent.blur(createInputs[1]);
    await expectError('ИНН');
    fireEvent.change(createInputs[2], { target: { value: 'A' } });
    fireEvent.blur(createInputs[2]);
    await expectError('Контактное лицо');
    fireEvent.change(createInputs[4], { target: { value: 'bad' } });
    fireEvent.blur(createInputs[4]);
    await expectError('email');

    fireEvent.change(createInputs[1], { target: { value: '' } });
    fireEvent.change(createInputs[2], { target: { value: '' } });
    fireEvent.change(createInputs[4], { target: { value: '' } });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Добавить' }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    rerender(
      <SuppliersCard
        items={[]}
        canManage={false}
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );
    expect(screen.getByText('Поставщиков пока нет')).toBeInTheDocument();

    rerender(
      <SuppliersCard
        items={suppliers}
        canManage={false}
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );
    await userEvent.type(screen.getByLabelText('Поиск по поставщикам'), 'zzz');
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('ООО Снаб')).toBeInTheDocument();
  });

  test('CategoriesCard: описание, поиск, сортировка, CRUD и отмена', async () => {
    const onCreate = jest.fn().mockResolvedValue(undefined);
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    const onDelete = jest.fn();
    const { rerender } = render(
      <CategoriesCard
        items={categories}
        canManage
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );

    expect(screen.getByText(/Металлообработка/)).toBeInTheDocument();
    const search = screen.getByLabelText('Поиск по категориям');
    await userEvent.type(search, 'станки');
    expect(screen.getByText('Станки')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сортировать по названию' }));
    await userEvent.click(screen.getByRole('button', { name: 'Сортировать по названию' }));
    await userEvent.clear(search);

    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Прочее' }));
    expect(onDelete).toHaveBeenCalledWith(2, 'Прочее');

    // Редактирование без описания
    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Прочее' }));
    let dialog = screen.getByRole('dialog');
    let inputs = dialog.querySelectorAll('input');
    expect(inputs[2]).toHaveValue('');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith(2, {
        name: 'Прочее',
        code: 'CAT-OTH',
        description: undefined,
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Отмена с несохранёнными данными
    await userEvent.click(screen.getByRole('button', { name: 'Добавить категорию' }));
    dialog = screen.getByRole('dialog');
    await userEvent.type(dialog.querySelectorAll('input')[0], 'CAT');
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Отмена' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Ошибка onCreate
    onCreate.mockRejectedValueOnce(new Error('fail'));
    await userEvent.click(screen.getByRole('button', { name: 'Добавить категорию' }));
    dialog = screen.getByRole('dialog');
    inputs = dialog.querySelectorAll('input');
    await userEvent.type(inputs[0], 'CAT-X');
    await userEvent.type(inputs[1], 'Новая');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Добавить' }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(1));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    rerender(
      <CategoriesCard
        items={[]}
        canManage={false}
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );
    expect(screen.getByText('Категорий пока нет')).toBeInTheDocument();

    rerender(
      <CategoriesCard
        items={categories}
        canManage={false}
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );
    await userEvent.type(screen.getByLabelText('Поиск по категориям'), 'zzz');
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('Станки')).toBeInTheDocument();
  });

  test('LocationsCard: запись без помещения и подразделения, отмена и пустые состояния', async () => {
    const onCreate = jest.fn().mockResolvedValue(undefined);
    const onUpdate = jest.fn().mockResolvedValue(undefined);
    const onDelete = jest.fn();
    const { rerender } = render(
      <LocationsCard
        items={locations}
        departments={[{ id: 1, name: 'Отдел ИТ', code: 'DEP-IT' } as any]}
        canManage
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );

    const search = screen.getByLabelText('Поиск по локациям');
    await userEvent.type(search, 'цех');
    expect(screen.getByText('Цех')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сортировать по названию' }));
    await userEvent.click(screen.getByRole('button', { name: 'Сортировать по названию' }));
    await userEvent.clear(search);

    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Цех' }));
    const dialog = screen.getByRole('dialog');
    const inputs = dialog.querySelectorAll('input');
    expect(inputs[2]).toHaveValue('');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Сохранить' }));
    await waitFor(() =>
      expect(onUpdate).toHaveBeenCalledWith(2, {
        name: 'Цех',
        building: 'Корпус Б',
        room: undefined,
        departmentId: null,
      })
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    // Отмена с несохранёнными данными
    await userEvent.click(screen.getByRole('button', { name: 'Добавить локацию' }));
    const dialog2 = screen.getByRole('dialog');
    await userEvent.type(dialog2.querySelectorAll('input')[0], 'Зал');
    mockConfirm.mockResolvedValueOnce(false);
    await userEvent.click(within(dialog2).getByRole('button', { name: 'Отмена' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    mockConfirm.mockResolvedValueOnce(true);
    await userEvent.click(within(dialog2).getByRole('button', { name: 'Отмена' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

    rerender(
      <LocationsCard
        items={[]}
        departments={[]}
        canManage={false}
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );
    expect(screen.getByText('Локаций пока нет')).toBeInTheDocument();

    rerender(
      <LocationsCard
        items={locations}
        departments={[]}
        canManage={false}
        onCreate={onCreate}
        onUpdate={onUpdate}
        onDelete={onDelete}
      />
    );
    await userEvent.type(screen.getByLabelText('Поиск по локациям'), 'zzz');
    expect(screen.getByText('Ничего не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('Склад')).toBeInTheDocument();
  });

  test('AuditsCard: сортировка, статусы, создание и пустые состояния', async () => {
    const onCreate = jest.fn().mockResolvedValue(undefined);
    const onStatusChange = jest.fn();
    const { rerender } = render(
      <AuditsCard
        items={audits}
        locations={[{ id: 1, name: 'Склад', building: 'А' } as any]}
        canManage
        onCreate={onCreate}
        onStatusChange={onStatusChange}
      />
    );

    expect(screen.getByText('Петров П.П.')).toBeInTheDocument();
    clickAllSortHeaders();

    await userEvent.click(screen.getByRole('button', { name: 'Завершить' }));
    expect(onStatusChange).toHaveBeenCalledWith(1, 'Завершена');

    // Валидация и создание с пустыми необязательными полями
    const form = document.querySelector('.audits-create-form') as HTMLFormElement;
    fireEvent.submit(form);
    await expectError('Выберите локацию для инвентаризации');
    const select = form.querySelector('select') as HTMLSelectElement;
    await userEvent.selectOptions(select, '1');
    await userEvent.click(screen.getByRole('button', { name: 'Начать ревизию' }));
    await waitFor(() =>
      expect(onCreate).toHaveBeenCalledWith({
        locationId: 1,
        auditor: undefined,
        notes: undefined,
      })
    );

    // Ошибка onCreate
    onCreate.mockRejectedValueOnce(new Error('fail'));
    await userEvent.selectOptions(select, '1');
    await userEvent.click(screen.getByRole('button', { name: 'Начать ревизию' }));
    await waitFor(() => expect(onCreate).toHaveBeenCalledTimes(2));

    // Фильтр по статусу
    await userEvent.selectOptions(screen.getByLabelText('Фильтр: Статус'), 'В процессе');
    expect(screen.getByText('Иванов')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить' }));

    rerender(
      <AuditsCard
        items={[]}
        locations={[]}
        canManage={false}
        onCreate={onCreate}
        onStatusChange={onStatusChange}
      />
    );
    expect(screen.getByText('Актов инвентаризации пока нет')).toBeInTheDocument();

    await userEvent.type(
      screen.getByPlaceholderText('Найти акт по локации, аудитору, примечанию…'),
      'zzz'
    );
    expect(screen.getByText('Актов инвентаризации не найдено')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Сбросить фильтры' }));
    expect(screen.getByText('Актов инвентаризации пока нет')).toBeInTheDocument();
  });
});
