import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Boxes } from 'lucide-react';
import { authApi } from '../../api';
import { User } from '../../types';
import { usePasswordStrength } from '../../hooks/usePasswordStrength';
import { FormField } from '../ui/FormField';
import { PasswordInput } from '../ui/PasswordInput';
import { SlideReveal } from '../ui/SlideReveal';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { personError, sanitizePerson } from '../../utils/validation';
import { APP_NAME, APP_TAGLINE, APP_VERSION } from '../../config/appInfo';

interface Props {
  onSuccess: (user: User) => void;
}

export const RegisterView: React.FC<Props> = ({ onSuccess }) => {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const { strength: passwordStrength, pending: passwordPending } = usePasswordStrength(password);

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

    if (password.length > 0) {
      if (!confirmPassword) {
        errs.confirmPassword = 'Подтвердите пароль';
      } else if (confirmPassword !== password) {
        errs.confirmPassword = 'Пароли не совпадают';
      }
    }

    if (fullName.trim().length > 120) {
      errs.fullName = 'ФИО не должно превышать 120 символов';
    } else if (fullName.trim()) {
      const personErrorText = personError(fullName);
      if (personErrorText) errs.fullName = personErrorText;
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (passwordPending || submitting) return;
    if (!validate()) return;

    setSubmitting(true);
    try {
      const cleanLogin = login.trim();
      await authApi.register(cleanLogin, password, fullName.trim() || undefined);
      const res = await authApi.login(cleanLogin, password);
      onSuccess(res.user);
      navigate('/');
    } catch (err: any) {
      setError(err?.message || 'Не удалось зарегистрироваться. Попробуйте ещё раз');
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
            <h2>Регистрация</h2>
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
              autoComplete="new-password"
              onChange={(value) => {
                setPassword(value);
                if (error) setError('');

                const nextErrors: Record<string, string> = { ...errors, password: '' };
                if (errors.confirmPassword) nextErrors.confirmPassword = '';

                if (!value) {
                  setConfirmPassword('');
                  nextErrors.confirmPassword = '';
                }

                setErrors(nextErrors);
              }}
            />

            {password.length > 0 && (
              <div
                className={`password-strength${passwordPending ? ' is-pending' : ''}`}
                aria-live="polite"
              >
                <div className="password-strength-track">
                  <div
                    className={`password-strength-fill ${
                      passwordPending
                        ? 'strength-checking'
                        : passwordStrength?.className || ''
                    }`}
                    style={{
                      width: passwordPending ? '100%' : passwordStrength?.width || '0%',
                    }}
                  />
                </div>

                {passwordPending ? (
                  <div className="password-strength-label password-strength-checking">
                    <span className="strength-spinner" aria-hidden="true" />
                    Проверяем пароль…
                  </div>
                ) : (
                  passwordStrength && (
                    <>
                      <div className="password-strength-label">{passwordStrength.label}</div>
                      {passwordStrength.hint && (
                        <div className="password-strength-hint">{passwordStrength.hint}</div>
                      )}
                    </>
                  )
                )}
              </div>
            )}
          </FormField>

          {/* Поле подтверждения появляется только после ввода пароля */}
          {password.length > 0 && (
            <SlideReveal>
              <FormField label="Подтвердите пароль:" error={errors.confirmPassword}>
                <PasswordInput
                  value={confirmPassword}
                  ariaLabel="Подтверждение пароля"
                  autoComplete="new-password"
                  onChange={(value) => {
                    setConfirmPassword(value);
                    if (error) setError('');
                    if (errors.confirmPassword) setErrors({ ...errors, confirmPassword: '' });
                  }}
                />
              </FormField>
            </SlideReveal>
          )}

          <FormField label="ФИО (необязательно):" error={errors.fullName}>
            <input
              value={fullName}
              aria-label="ФИО"
              onChange={(e) => {
                setFullName(sanitizePerson(e.target.value));
                if (error) setError('');
                if (errors.fullName) setErrors({ ...errors, fullName: '' });
              }}
            />
          </FormField>

          <button
            type="submit"
            className="primary auth-submit"
            disabled={passwordPending || submitting}
            aria-busy={passwordPending || submitting}
          >
            {submitting ? 'Регистрация…' : 'Зарегистрироваться'}
          </button>
        </form>
        <div className="auth-alt">
          <Link to="/login" className="link-btn">
            Уже есть аккаунт? Войти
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
