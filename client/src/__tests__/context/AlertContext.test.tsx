import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { AlertProvider, useAlert } from '../../context/AlertContext';

const Harness: React.FC = () => {
  const { showAlert, showApiError } = useAlert();
  return (
    <div>
      <button onClick={() => showAlert('Сохранено', 'success', 200, 1000)}>success</button>
      <button onClick={() => showAlert('Просто инфо')}>info</button>
      <button onClick={() => showApiError({ status: 0, message: 'Нет сети' })}>net-err</button>
      <button onClick={() => showApiError({ status: 500, message: 'БД упала' })}>srv-err</button>
      <button onClick={() => showApiError({ status: 409, message: 'Конфликт' })}>warn-err</button>
      <button onClick={() => showApiError({})}>unknown-err</button>
    </div>
  );
};

describe('AlertContext', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // Тосты разных типов показываются, закрываются по таймеру и клику.
  test('показывает уведомления разных типов и закрывает по таймеру и клику', () => {
    render(
      <AlertProvider>
        <Harness />
      </AlertProvider>
    );

    fireEvent.click(screen.getByText('success'));
    expect(screen.getByText('Успешно')).toBeInTheDocument();
    expect(screen.getByText('Сохранено')).toBeInTheDocument();
    expect(screen.getByText('200')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(1000);
      jest.advanceTimersByTime(250);
    });
    expect(screen.queryByText('Сохранено')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('info'));
    expect(screen.getByText('Информация')).toBeInTheDocument();
    fireEvent.click(screen.getByTitle('Нажмите, чтобы закрыть'));
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(screen.queryByText('Просто инфо')).not.toBeInTheDocument();
  });

  // showApiError выбирает тон и заголовок для сетевой, серверной, клиентской и пустой ошибки.
  test('showApiError выбирает правильный тип для 0, 5xx, 4xx и пустой ошибки', () => {
    render(
      <AlertProvider>
        <Harness />
      </AlertProvider>
    );

    fireEvent.click(screen.getByText('net-err'));
    expect(screen.getByText('Нет связи')).toBeInTheDocument();
    expect(screen.getByText('Нет сети')).toBeInTheDocument();

    fireEvent.click(screen.getByText('srv-err'));
    expect(screen.getByText('Ошибка сервера')).toBeInTheDocument();
    expect(screen.getByText('БД упала')).toBeInTheDocument();

    fireEvent.click(screen.getByText('warn-err'));
    expect(screen.getByText('Предупреждение')).toBeInTheDocument();
    expect(screen.getByText('Конфликт')).toBeInTheDocument();

    fireEvent.click(screen.getByText('unknown-err'));
    expect(screen.getByText('Непредвиденная ошибка сети или сервера')).toBeInTheDocument();
  });
});
