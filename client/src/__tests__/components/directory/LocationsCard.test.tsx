import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LocationsCard } from '../../../components/directory/LocationsCard';

const departments = [
  { id: 1, name: 'Производственный цех №1', code: 'DEP-PROD1' },
  { id: 2, name: 'Складской комплекс', code: 'DEP-WH' },
];

function renderCard(canManage = true, onCreate = jest.fn().mockResolvedValue(undefined)) {
  const onUpdate = jest.fn().mockResolvedValue(undefined);
  const onDelete = jest.fn().mockResolvedValue(undefined);

  const utils = render(
    <LocationsCard
      items={[
        {
          id: 1,
          name: 'Центральный склад',
          building: 'Корпус А',
          room: '101',
          departmentName: 'Складской комплекс',
        },
      ]}
      departments={departments}
      canManage={canManage}
      onCreate={onCreate}
      onUpdate={onUpdate}
      onDelete={onDelete}
    />
  );

  return { ...utils, onCreate, onUpdate, onDelete };
}

describe('LocationsCard', () => {
  // Кнопка добавления открывает модалку с заголовком и подписанными полями.
  test('кнопка добавления открывает модальное окно с лейблами полей', async () => {
    renderCard();

    const addBtn = screen.getByRole('button', { name: 'Добавить локацию' });
    expect(addBtn).toBeInTheDocument();

    await userEvent.click(addBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Новая локация')).toBeInTheDocument();
    expect(screen.getByText('Название *')).toBeInTheDocument();
    expect(screen.getByText('Здание *')).toBeInTheDocument();
  });

  // Список локаций выводится с вторичными данными и счётчиком.
  test('список отображается без маркеров и с вторичными данными', () => {
    const { container } = renderCard();

    expect(screen.getByText('Центральный склад')).toBeInTheDocument();
    expect(
      screen.getByText('Корпус А · 101 · Складской комплекс')
    ).toBeInTheDocument();
    expect(container.querySelector('ul.directory-list')).toBeInTheDocument();
    expect(container.querySelector('li')).toBeInTheDocument();
    expect(container.querySelector('.directory-count')).toHaveTextContent('1');
  });

  // Пустые обязательные поля показывают ошибки и не вызывают onCreate.
  test('валидация обязательных полей', async () => {
    const { onCreate } = renderCard();

    await userEvent.click(screen.getByRole('button', { name: 'Добавить локацию' }));
    await userEvent.click(screen.getByRole('button', { name: 'Добавить' }));

    expect(await screen.findByText('Укажите название локации')).toBeInTheDocument();
    expect(screen.getByText('Укажите здание')).toBeInTheDocument();
    expect(onCreate).not.toHaveBeenCalled();
  });

  // Отправка передаёт обрезанные значения и выбранное подразделение.
  test('отправляет обрезанные значения и выбранное подразделение', async () => {
    const onCreate = jest.fn().mockResolvedValue(undefined);
    renderCard(true, onCreate);

    await userEvent.click(screen.getByRole('button', { name: 'Добавить локацию' }));
    await userEvent.type(screen.getByPlaceholderText('Центральный склад'), '  Новая локация  ');
    await userEvent.type(screen.getByPlaceholderText('Корпус А'), '  Корпус В  ');
    await userEvent.type(screen.getByPlaceholderText('101'), '  5  ');
    await userEvent.selectOptions(screen.getByRole('combobox'), '2');

    await userEvent.click(screen.getByRole('button', { name: 'Добавить' }));

    await waitFor(() => {
      expect(onCreate).toHaveBeenCalledWith({
        name: 'Новая локация',
        building: 'Корпус В',
        room: '5',
        departmentId: 2,
      });
    });
  });

  // Редактирование заполняет модалку текущими данными и вызывает onUpdate.
  test('редактирование подставляет значения в модалку и вызывает onUpdate', async () => {
    const { onUpdate } = renderCard();

    await userEvent.click(screen.getByRole('button', { name: 'Изменить: Центральный склад' }));

    expect(screen.getByText('Редактировать локацию')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Центральный склад')).toHaveValue('Центральный склад');
    expect(screen.getByPlaceholderText('Корпус А')).toHaveValue('Корпус А');

    await userEvent.clear(screen.getByPlaceholderText('Центральный склад'));
    await userEvent.type(screen.getByPlaceholderText('Центральный склад'), 'Новый склад');
    await userEvent.click(screen.getByRole('button', { name: 'Сохранить' }));

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith(1, {
        name: 'Новый склад',
        building: 'Корпус А',
        room: '101',
        departmentId: null,
      });
    });
  });

  // Удаление передаёт в onDelete id и название локации.
  test('удаление передаёт id и название', async () => {
    const { onDelete } = renderCard();

    await userEvent.click(screen.getByRole('button', { name: 'Удалить: Центральный склад' }));
    expect(onDelete).toHaveBeenCalledWith(1, 'Центральный склад');
  });

  // Без прав кнопка добавления скрыта, список остаётся доступным.
  test('без прав кнопка добавления скрыта', () => {
    renderCard(false);

    expect(screen.queryByRole('button', { name: 'Добавить локацию' })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Центральный склад')).toBeInTheDocument();
  });

  // Пустой список показывает заглушку «Локаций пока нет».
  test('пустой список показывает заглушку', () => {
    render(
      <LocationsCard
        items={[]}
        departments={departments}
        canManage={false}
        onCreate={jest.fn()}
        onUpdate={jest.fn()}
        onDelete={jest.fn()}
      />
    );

    expect(screen.getByText('Локаций пока нет')).toBeInTheDocument();
  });
});
