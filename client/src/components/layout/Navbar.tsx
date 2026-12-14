import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { LogOut, Menu, UserRound, X } from 'lucide-react';
import { User } from '../../types';
import { ThemeSwitcher } from '../ui/ThemeSwitcher';
import { BrandMark } from '../ui/BrandMark';
import { APP_NAME } from '../../config/appInfo';
import { isAdminRole, roleLabel } from '../../utils/roles';

interface Props {
  user: User;
  onLogout: () => void;
}

export const Navbar: React.FC<Props> = ({ user, onLogout }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  // Меню закрывается при любом переходе, в том числе на текущий раздел
  const go = (path: string) => {
    setMenuOpen(false);
    navigate(path);
  };

  // Esc закрывает открытое меню; при переходе на десктопную ширину оно тоже не нужно.
  // Пока открыт мобильный drawer, блокируем прокрутку фона.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    const onResize = () => {
      if (window.innerWidth > 768) setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  // Переход вне меню (назад/вперёд в браузере, редирект) тоже закрывает меню
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const displayName = user.fullName || user.login;
  const role = roleLabel(user.role);
  // Для root ФИО и название роли совпадают — не дублируем подпись
  const showRole = displayName.toLowerCase() !== role.toLowerCase();

  const tabs = [
    { path: '/', label: 'Главная', active: location.pathname === '/' },
    { path: '/equipment', label: 'Оборудование', active: location.pathname === '/equipment' },
    { path: '/requests', label: 'Заявки', active: location.pathname === '/requests' },
    {
      path: '/operations',
      label: 'Операции',
      active: location.pathname.startsWith('/operations'),
    },
    { path: '/directory', label: 'Справочники', active: location.pathname === '/directory' },
    { path: '/audits', label: 'Инвентаризация', active: location.pathname === '/audits' },
  ];

  if (isAdminRole(user.role)) {
    tabs.push({ path: '/users', label: 'Пользователи', active: location.pathname === '/users' });
  }

  return (
    <header className={`topbar${menuOpen ? ' menu-open' : ''}`}>
      <button className="brand" onClick={() => go('/')} title="На главную">
        <BrandMark size={19} className="brand-mark" />
        <span>{APP_NAME}</span>
      </button>
      <button
        type="button"
        className="menu-toggle"
        aria-expanded={menuOpen}
        aria-controls="topbar-nav"
        aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
        title={menuOpen ? 'Закрыть меню' : 'Открыть меню'}
        onClick={() => setMenuOpen((open) => !open)}
      >
        {menuOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
      </button>
      {menuOpen && (
        <div
          className="nav-drawer-backdrop"
          aria-hidden="true"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <div className="topbar-drawer">
        <div className="drawer-head">
          <span className="drawer-title">Меню</span>
          <button
            type="button"
            className="drawer-close"
            aria-label="Скрыть меню"
            onClick={() => setMenuOpen(false)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <nav className="tabs" id="topbar-nav">
          {tabs.map((tab) => (
            <button
              key={tab.path}
              className={tab.active ? 'active' : ''}
              onClick={() => go(tab.path)}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="profile">
          <ThemeSwitcher />
          <button
            type="button"
            className="profile-user"
            onClick={() => go('/profile')}
            title="Открыть профиль"
            aria-label="Открыть профиль"
          >
            <UserRound size={14} aria-hidden="true" />
            <span>
              {displayName}
              {showRole && (
                <>
                  {' '}(<strong>{role.toLowerCase()}</strong>)
                </>
              )}
            </span>
          </button>
          <button onClick={onLogout}>
            <LogOut size={14} aria-hidden="true" />
            Выйти
          </button>
        </div>
      </div>
    </header>
  );
};
