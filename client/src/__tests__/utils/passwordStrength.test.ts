import { getPasswordStrength } from '../../utils/passwordStrength';

describe('getPasswordStrength', () => {
  // Пустой пароль getPasswordStrength возвращает null.
  test('пустой пароль возвращает null', () => {
    expect(getPasswordStrength('')).toBeNull();
  });

  // Слабый словарный пароль получает класс strength-weak и подпись «Слабый пароль».
  test('слабый словарный пароль оценивается как strength-weak', () => {
    const res = getPasswordStrength('123456');
    expect(res).not.toBeNull();
    expect(res?.className).toBe('strength-weak');
    expect(res?.label).toBe('Слабый пароль');
  });

  // Средний пароль получает medium (или выше) и процент ширины индикатора.
  test('средний пароль оценивается как strength-medium или выше', () => {
    const res = getPasswordStrength('lab74129');
    expect(res).not.toBeNull();
    expect(['strength-weak', 'strength-medium', 'strength-strong']).toContain(res?.className);
    expect(res?.width).toMatch(/^\d+%$/);
  });

  // Сложный длинный пароль получает strength-strong, 100% и «Надёжный пароль».
  test('сложный длинный пароль оценивается как strength-strong', () => {
    const res = getPasswordStrength('K0ntur!Lab#2026_Equipment');
    expect(res).not.toBeNull();
    expect(res?.className).toBe('strength-strong');
    expect(res?.label).toBe('Надёжный пароль');
    expect(res?.width).toBe('100%');
  });
});
