import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Boxes } from 'lucide-react';
import { authApi } from '../../api';
import { User } from '../../types';
import { FormField } from '../ui/FormField';
import { PasswordInput } from '../ui/PasswordInput';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { APP_NAME, APP_TAGLINE, APP_VERSION } from '../../config/appInfo';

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
    <div className="auth-page">
      <aside className="auth-brand">
        <span className="auth-brand-mark">
          <Boxes size={22} aria-hidden="true" />
        </span>
        <div>
          <p className="auth-brand-title">{APP_NAME}</p>
          <p className="auth-brand-sub">{APP_TAGLINE}</p>
          <p className="auth-brand-meta">версия {APP_VERSION}</p>
        </div>
      </aside>

      <main className="auth-panel">
        <div className="auth-box">
          <div className="auth-head">
            <h2>Авторизация</h2>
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
              className="primary auth-submit"
              disabled={submitting}
            >
              {submitting ? 'Вход…' : 'Войти'}
            </button>
          </form>
          <div className="auth-alt">
            <Link to="/register" className="link-btn">
              Нет аккаунта? Зарегистрироваться
            </Link>
          </div>
        </div>
      </main>

      <div className="auth-theme">
        <ThemeSwitcher variant="surface" />
      </div>
    </div>
  );
};
