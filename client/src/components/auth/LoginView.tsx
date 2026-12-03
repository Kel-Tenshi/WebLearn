import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api';
import { User } from '../../types';
import { FormField } from '../ui/FormField';
import { PasswordInput } from '../ui/PasswordInput';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';

interface Props {
  onSuccess: (user: User) => void;
}

export const LoginView: React.FC<Props> = ({ onSuccess }) => {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const validate = (): boolean => {
    const errs: Record<string, string> = {};

    if (!login.trim()) {
      errs.login = 'Введите логин';
    } else if (login.trim().length < 3) {
      errs.login = 'Логин должен содержать минимум 3 символа';
    }

    if (!password) {
      errs.password = 'Введите пароль';
    } else if (password.length < 6) {
      errs.password = 'Пароль должен содержать минимум 6 символов';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (submitting || !validate()) return;

    setSubmitting(true);
    try {
      const res = await authApi.login(login.trim(), password);
      onSuccess(res.user);
      navigate('/');
    } catch (err: any) {
      setError(err?.message || 'Не удалось выполнить вход. Попробуйте ещё раз');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-box">
        <div className="auth-head">
          <h2>Авторизация</h2>
          <ThemeSwitcher variant="surface" />
        </div>
        {error && <div className="error-banner">{error}</div>}
        <form onSubmit={handleSubmit} noValidate>
          <FormField label="Логин:" error={errors.login}>
            <input
              value={login}
              aria-label="Логин"
              onChange={(e) => {
                setLogin(e.target.value);
                if (error) setError('');
                if (errors.login) setErrors({ ...errors, login: '' });
              }}
            />
          </FormField>
          <FormField label="Пароль:" error={errors.password}>
            <PasswordInput
              value={password}
              ariaLabel="Пароль"
              autoComplete="current-password"
              onChange={(value) => {
                setPassword(value);
                if (error) setError('');
                if (errors.password) setErrors({ ...errors, password: '' });
              }}
            />
          </FormField>
          <button
            type="submit"
            className="primary"
            style={{ width: '100%', marginTop: '10px' }}
            disabled={submitting}
          >
            {submitting ? 'Вход…' : 'Войти'}
          </button>
        </form>
        <div style={{ marginTop: 12 }}>
          <Link to="/register" className="link-btn">
            Нет аккаунта? Зарегистрироваться
          </Link>
        </div>
        <details className="demo-hint">
          <summary>Тестовые аккаунты</summary>
          <div className="demo-hint-body">
            <div><b>root</b> / root123 — владелец системы</div>
            <div><b>admin</b> / admin123 — администратор</div>
            <div><b>manager</b> / manager123 — руководитель</div>
            <div><b>user</b> / user123 — сотрудник</div>
          </div>
        </details>
      </div>
    </div>
  );
};
