import { isAdminRole, isManagerRole, roleLabel } from '../../utils/roles';

describe('roles', () => {
  // isManagerRole истинна для manager, admin и root.
  test('isManagerRole: manager и выше', () => {
    expect(isManagerRole('employee')).toBe(false);
    expect(isManagerRole('manager')).toBe(true);
    expect(isManagerRole('admin')).toBe(true);
    expect(isManagerRole('root')).toBe(true);
  });

  // isAdminRole истинна только для admin и root.
  test('isAdminRole: только admin и root', () => {
    expect(isAdminRole('employee')).toBe(false);
    expect(isAdminRole('manager')).toBe(false);
    expect(isAdminRole('admin')).toBe(true);
    expect(isAdminRole('root')).toBe(true);
  });

  // roleLabel возвращает русские подписи всех ролей.
  test('roleLabel: русские подписи всех ролей', () => {
    expect(roleLabel('employee')).toBe('Сотрудник');
    expect(roleLabel('manager')).toBe('Руководитель');
    expect(roleLabel('admin')).toBe('Администратор');
    expect(roleLabel('root')).toBe('Владелец системы');
  });
});
