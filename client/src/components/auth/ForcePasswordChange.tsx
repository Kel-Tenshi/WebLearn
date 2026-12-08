import React, { useState } from 'react';
import { userApi } from '../../api';
import { User } from '../../types';
import { useForm } from '../../hooks/useForm';
import { FormField } from '../ui/FormField';
import { PasswordInput } from '../ui/PasswordInput';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { collect, requiredText } from '../../utils/validation';

interface Props {
  user: User;
  onChanged: () => void;
  onLogout: () => void;
}

interface Values {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const validate = (values: Values) =>
  collect({
    currentPassword: requiredText(values.currentPassword, 'Введите текущий пароль'),
    newPassword:
      requiredText(values.newPassword, 'Введите новый пароль') ||
      (values.newPassword.trim().length < 6
        ? 'Пароль должен содержать минимум 6 символов'
        : undefined),
    confirmPassword:
      values.newPassword !== values.confirmPassword ? 'Пароли не совпадают' : undefined,
  });

// Экран принудительной смены пароля: показывается, когда сервер пометил учётную
// запись флагом mustChangePassword (root с паролем, выданным при первом запуске).
export const ForcePasswordChange: React.FC<Props> = ({ user, onChanged, onLogout }) => {
  const [error, setError] = useState('');
  const form = useForm<Values>(
    { currentPassword: '', newPassword: '', confirmPassword: '' },
    validate
  );

  const handleSubmit = form.submit(async (current) => {
    setError('');
    try {
      await userApi.changePassword({
        currentPassword: current.currentPassword,
        newPassword: current.newPassword,
      });
      onChanged();
    } catch (err: any) {
      setError(err?.message || 'Не удалось сменить пароль. Попробуйте ещё раз');
    }
  });

  return (
    <div className="auth-wrap">
      <div className="auth-box">
        <div className="auth-head">
          <h2>Смена пароля</h2>
          <ThemeSwitcher variant="surface" />
        </div>

        <p className="muted">
          Вы вошли как <b>{user.login}</b> с временным паролем. Его значение напечатано в
          консоли сервера при первом запуске. Смените пароль, чтобы продолжить работу.
        </p>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <FormField label="Текущий пароль:" error={form.errors.currentPassword}>
            <PasswordInput
              value={form.values.currentPassword}
              ariaLabel="Текущий пароль"
              autoComplete="current-password"
              onChange={(value) => form.setValue('currentPassword', value)}
            />
          </FormField>

          <FormField label="Новый пароль:" error={form.errors.newPassword}>
            <PasswordInput
              value={form.values.newPassword}
              ariaLabel="Новый пароль"
              autoComplete="new-password"
              onChange={(value) => form.setValue('newPassword', value)}
            />
          </FormField>

          <FormField label="Повторите новый пароль:" error={form.errors.confirmPassword}>
            <PasswordInput
              value={form.values.confirmPassword}
              ariaLabel="Повторите новый пароль"
              autoComplete="new-password"
              onChange={(value) => form.setValue('confirmPassword', value)}
            />
          </FormField>

          <button
            type="submit"
            className="primary"
            style={{ width: '100%', marginTop: '10px' }}
            disabled={form.submitting}
          >
            {form.submitting ? 'Сохранение…' : 'Сменить пароль'}
          </button>
        </form>

        <div style={{ marginTop: 12 }}>
          <button type="button" className="link-btn" onClick={onLogout}>
            Выйти из аккаунта
          </button>
        </div>
      </div>
    </div>
  );
};
