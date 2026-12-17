import React from 'react';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import reportWebVitals from '../reportWebVitals';
import { Loading } from '../components/ui/Loading';
import { BrandMark } from '../components/ui/BrandMark';
import { SlideReveal } from '../components/ui/SlideReveal';
import { ListToolbar } from '../components/ui/ListToolbar';
import { Pagination } from '../components/ui/Pagination';
import { ErrorView } from '../components/layout/ErrorView';
import { StatusActions } from '../components/ui/StatusActions';
import { DirectoryCardShell } from '../components/directory/DirectoryCardShell';
import { AlertProvider, useAlert } from '../context/AlertContext';
import { ConfirmProvider, useConfirm } from '../context/ConfirmContext';
import { ThemeProvider, useTheme } from '../context/ThemeContext';
import { ThemeSwitcher } from '../components/ui/ThemeSwitcher';
import { useForm } from '../hooks/useForm';
import { describeStatus } from '../utils/apiErrors';
import { roleLabel } from '../utils/roles';
import {
  sanitizeCode,
  sanitizeInvNumber,
  sanitizeRoom,
} from '../utils/validation';
import { request, ApiError } from '../api/http';

jest.mock('web-vitals', () => ({
  getCLS: jest.fn(),
  getFID: jest.fn(),
  getFCP: jest.fn(),
  getLCP: jest.fn(),
  getTTFB: jest.fn(),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const webVitals = require('web-vitals');

describe('Разные мелкие ветки', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('reportWebVitals вызывает метрики только с функцией', async () => {
    reportWebVitals();
    expect(webVitals.getCLS).not.toHaveBeenCalled();

    // В jest-окружении jest.fn() не проходит instanceof Function — используем обычную функцию
    function handler() {}
    reportWebVitals(handler as any);
    await waitFor(() => expect(webVitals.getCLS).toHaveBeenCalledWith(handler));
    expect(webVitals.getFID).toHaveBeenCalledWith(handler);
    expect(webVitals.getFCP).toHaveBeenCalledWith(handler);
    expect(webVitals.getLCP).toHaveBeenCalledWith(handler);
    expect(webVitals.getTTFB).toHaveBeenCalledWith(handler);
  });

  test('значения по умолчанию мелких UI-компонентов', async () => {
    const onSearchChange = jest.fn();
    render(
      <MemoryRouter>
        <Loading />
        <BrandMark />
        <ListToolbar search="" onSearchChange={onSearchChange} />
        <Pagination
          page={1}
          pageCount={5}
          pageSize={10}
          total={50}
          filteredTotal={50}
          from={1}
          to={10}
          onPageChange={jest.fn()}
          onPageSizeChange={jest.fn()}
        />
        <Pagination
          page={10}
          pageCount={20}
          pageSize={10}
          total={200}
          filteredTotal={200}
          from={91}
          to={100}
          onPageChange={jest.fn()}
          onPageSizeChange={jest.fn()}
        />
        <ErrorView status={400} />
      </MemoryRouter>
    );

    expect(screen.getByText('Загрузка данных…')).toBeInTheDocument();
    await userEvent.type(screen.getByPlaceholderText('Поиск по записям…'), 'а');
    expect(onSearchChange).toHaveBeenCalled();
    expect(screen.getAllByRole('button', { name: /Страница/ }).length).toBeGreaterThan(0);
    expect(screen.getAllByText('…').length).toBeGreaterThan(0);
  });

  test('DirectoryCardShell: сортировка по возрастанию', () => {
    const props = {
      title: 'Справочник',
      totalCount: 1,
      filteredCount: 1,
      hasActiveFilters: false,
      canManage: false,
      addLabel: 'Добавить',
      onAdd: jest.fn(),
      search: '',
      onSearchChange: jest.fn(),
      searchPlaceholder: 'Поиск',
      searchAriaLabel: 'Поиск',
      sortKey: 'name' as string | null,
      sortDir: 'asc' as const,
      onToggleSort: jest.fn(),
      page: 1,
      pageCount: 1,
      pageSize: 10,
      from: 1,
      to: 1,
      onPageChange: jest.fn(),
      onPageSizeChange: jest.fn(),
      modalOpen: false,
      modalTitle: 'Модалка',
      onCloseModal: jest.fn(),
      modalContent: null,
      children: <div>Список</div>,
    };
    render(<DirectoryCardShell {...props} />);
    const sortButton = screen.getByRole('button', { name: 'Сортировать по названию' });
    expect(sortButton).toHaveAttribute('title', 'По названию: А → Я (нажмите для Я → А)');
  });

  test('SlideReveal: анимация раскрытия и очистка', () => {
    const raf = jest.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });
    const cancel = jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const { unmount } = render(
      <SlideReveal>
        <span>Содержимое</span>
      </SlideReveal>
    );
    expect(screen.getByText('Содержимое')).toBeInTheDocument();
    unmount();
    expect(cancel).toHaveBeenCalled();
    raf.mockRestore();
  });

  test('AlertContext: закрытие одного тоста не трогает второй', () => {
    jest.useFakeTimers();
    const Harness: React.FC = () => {
      const { showAlert } = useAlert();
      return (
        <div>
          <button onClick={() => showAlert('Первый тост')}>first</button>
          <button onClick={() => showAlert('Второй тост')}>second</button>
        </div>
      );
    };
    render(
      <AlertProvider>
        <Harness />
      </AlertProvider>
    );
    fireEvent.click(screen.getByText('first'));
    fireEvent.click(screen.getByText('second'));
    fireEvent.click(screen.getAllByTitle('Нажмите, чтобы закрыть')[0]);
    act(() => jest.advanceTimersByTime(250));
    expect(screen.queryByText('Первый тост')).not.toBeInTheDocument();
    expect(screen.getByText('Второй тост')).toBeInTheDocument();
    jest.useRealTimers();
  });

  test('ConfirmContext: значение по умолчанию вне провайдера', async () => {
    const Harness: React.FC = () => {
      const { confirm } = useConfirm();
      return (
        <button onClick={async () => { await confirm({ message: '?' }); }}>call</button>
      );
    };
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'call' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  test('ThemeContext: системная тема по умолчанию и переключение', async () => {
    localStorage.clear();
    const original = window.matchMedia;
    window.matchMedia = jest.fn().mockImplementation(() => ({
      matches: true,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    })) as unknown as typeof window.matchMedia;

    const Harness: React.FC = () => {
      const { resolved } = useTheme();
      return <span data-testid="resolved">{resolved}</span>;
    };
    render(
      <ThemeProvider>
        <Harness />
        <ThemeSwitcher />
      </ThemeProvider>
    );
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
    await userEvent.click(screen.getByRole('button', { name: 'Светлая тема' }));
    expect(screen.getByTestId('resolved')).toHaveTextContent('light');

    // Вне провайдера используется значение по умолчанию
    const { unmount } = render(
      <div>
        <ThemeSwitcher />
      </div>
    );
    await userEvent.click(screen.getAllByRole('button', { name: 'Тёмная тема' }).slice(-1)[0]);
    unmount();
    window.matchMedia = original;
  });

  test('StatusActions: ресайз и прокрутка закрывают меню', async () => {
    const onChange = jest.fn();
    render(
      <StatusActions
        actions={[
          { to: 'Одобрено', label: 'Одобрить', tone: 'primary' },
          { to: 'Отклонено', label: 'Отклонить', tone: 'danger' },
          { to: 'Отменено', label: 'Отменить', tone: 'neutral' },
        ]}
        onChange={onChange}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Другие действия' }));
    expect(screen.getByRole('menu')).toBeInTheDocument();
    fireEvent(window, new Event('resize'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Другие действия' }));
    fireEvent.scroll(window);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    // Пункт меню вызывает onChange и закрывает меню
    await userEvent.click(screen.getByRole('button', { name: 'Другие действия' }));
    await userEvent.click(screen.getByRole('button', { name: 'Отклонить' }));
    expect(onChange).toHaveBeenCalledWith('Отклонено');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('useForm: touchAll, validateNow и очистка ручной ошибки', () => {
    const { result } = renderHook(() =>
      useForm({ a: '', b: '' }, (v): Record<string, string> => (v.a ? {} : { a: 'errA' }))
    );

    act(() => result.current.touchAll());
    expect(result.current.errors.a).toBe('errA');

    act(() => {
      result.current.setErrors({ a: 'manual' });
    });
    expect(result.current.errors.a).toBe('manual');
    act(() => result.current.setValue('a', 'x'));
    expect(result.current.errors.a).toBeUndefined();

    // setValue по полю без ручной ошибки не меняет объект ошибок
    act(() => result.current.setValue('b', 'y'));

    let valid = false;
    act(() => {
      valid = result.current.validateNow();
    });
    expect(valid).toBe(true);
  });

  test('утилиты: роли, статусы ошибок и латинские форматы', () => {
    expect(roleLabel('unknown' as any)).toBe('unknown');
    expect(describeStatus(418).title).toBe('Неизвестная ошибка');
    expect(describeStatus(599).title).toBe('Ошибка сервера');

    expect(sanitizeInvNumber('ab-1234-cd')).toBe('AB-1234-CD');
    expect(sanitizeInvNumber('AB-1234-1')).toBe('AB-1234-1');
    expect(sanitizeInvNumber('AB-1234-АБ')).toBe('AB-1234-');
    expect(sanitizeCode('AB1')).toBe('AB1');
    expect(sanitizeRoom('a1b')).toBe('A1B');
    expect(sanitizeRoom('AБ')).toBe('A');
    expect(sanitizeRoom('АB')).toBe('А');
  });

  test('http: таймаут вызывает abort', async () => {
    jest.useFakeTimers();
    const abortSpy = jest.spyOn(AbortController.prototype, 'abort');
    const deferred: { resolve?: (value: Response) => void } = {};
    const originalFetch = global.fetch;
    global.fetch = jest.fn().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          deferred.resolve = resolve;
        })
    ) as unknown as typeof fetch;

    const promise = request('/api/timeout');
    jest.advanceTimersByTime(20000);
    expect(abortSpy).toHaveBeenCalled();
    deferred.resolve?.({
      status: 200,
      ok: true,
      json: jest.fn().mockResolvedValue({ ok: true }),
    } as unknown as Response);
    await expect(promise).resolves.toEqual({ ok: true });

    global.fetch = originalFetch;
    jest.useRealTimers();
  });
});
