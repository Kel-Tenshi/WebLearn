import { act, renderHook } from '@testing-library/react';
import { PASSWORD_STRENGTH_DELAY, usePasswordStrength } from '../../hooks/usePasswordStrength';

jest.mock('../../utils/passwordStrength', () => ({
  getPasswordStrength: jest.fn(),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { getPasswordStrength } = require('../../utils/passwordStrength');

// resetMocks в конфиге react-scripts сбрасывает реализацию перед каждым тестом
const strengthFor = (password: string) => ({
  className: 'strength-strong',
  label: `сила:${password}`,
  hint: 'подсказка',
  width: '100%',
});

const flushCheck = () => {
  act(() => {
    jest.advanceTimersByTime(PASSWORD_STRENGTH_DELAY);
  });
  // После паузы расчёт откладывается на setTimeout 0, чтобы браузер успел отрисовать индикатор
  act(() => {
    jest.runOnlyPendingTimers();
  });
};

describe('usePasswordStrength', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    getPasswordStrength.mockImplementation(strengthFor);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  // Пустой пароль возвращает null и не запускает проверку.
  test('пустой пароль — без проверки и без ожидания', () => {
    const { result } = renderHook(() => usePasswordStrength(''));

    expect(result.current).toEqual({ strength: null, pending: false });
    expect(getPasswordStrength).not.toHaveBeenCalled();
  });

  // Во время debounce-паузы pending=true, zxcvbn не вызывается; после паузы приходит результат.
  test('во время паузы показывает ожидание и не вызывает zxcvbn', () => {
    const { result } = renderHook(() => usePasswordStrength('secret123'));

    expect(result.current.pending).toBe(true);
    expect(result.current.strength).toBeNull();

    act(() => {
      jest.advanceTimersByTime(PASSWORD_STRENGTH_DELAY - 1);
    });
    expect(getPasswordStrength).not.toHaveBeenCalled();

    flushCheck();

    expect(getPasswordStrength).toHaveBeenCalledTimes(1);
    expect(getPasswordStrength).toHaveBeenCalledWith('secret123');
    expect(result.current.pending).toBe(false);
    expect(result.current.strength?.label).toBe('сила:secret123');
  });

  // Новый ввод сбрасывает таймер, проверяется только последнее значение.
  test('новый символ сбрасывает таймер и проверяется только последний ввод', () => {
    const { rerender } = renderHook(({ value }) => usePasswordStrength(value), {
      initialProps: { value: 'secret' },
    });

    act(() => {
      jest.advanceTimersByTime(PASSWORD_STRENGTH_DELAY - 100);
    });

    rerender({ value: 'secret1' });

    act(() => {
      jest.advanceTimersByTime(PASSWORD_STRENGTH_DELAY - 100);
    });
    expect(getPasswordStrength).not.toHaveBeenCalled();

    flushCheck();

    expect(getPasswordStrength).toHaveBeenCalledTimes(1);
    expect(getPasswordStrength).toHaveBeenCalledWith('secret1');
  });

  // Во время новой паузы сохраняется предыдущий результат проверки.
  test('во время новой паузы сохраняется предыдущий результат', () => {
    const { result, rerender } = renderHook(({ value }) => usePasswordStrength(value), {
      initialProps: { value: 'secret' },
    });

    flushCheck();
    expect(result.current.strength?.label).toBe('сила:secret');

    rerender({ value: 'secret1' });

    expect(result.current.pending).toBe(true);
    expect(result.current.strength?.label).toBe('сила:secret');

    flushCheck();
    expect(result.current.pending).toBe(false);
    expect(result.current.strength?.label).toBe('сила:secret1');
  });

  // Очистка пароля сбрасывает результат и отменяет запланированную проверку.
  test('очистка поля сбрасывает результат и отменяет запланированную проверку', () => {
    const { result, rerender } = renderHook(({ value }) => usePasswordStrength(value), {
      initialProps: { value: 'secret' },
    });

    flushCheck();
    expect(result.current.strength).not.toBeNull();

    rerender({ value: '' });

    expect(result.current).toEqual({ strength: null, pending: false });

    act(() => {
      jest.runOnlyPendingTimers();
    });
    expect(getPasswordStrength).toHaveBeenCalledTimes(1);
  });
});
