import React from 'react';
import { History, ShieldCheck, SlidersHorizontal, Smartphone } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { BrandMark } from '../ui/BrandMark';
import { APP_NAME, APP_SLOGAN, APP_TAGLINE } from '../../config/appInfo';

interface HighlightItem {
  icon: LucideIcon;
  title: string;
  text: string;
}

const HIGHLIGHTS: HighlightItem[] = [
  {
    icon: History,
    title: 'Вся история техники под рукой',
    text: 'Сразу видно локацию, прошлые ремонты, плановое ТО и перемещения каждого прибора или станка.',
  },
  {
    icon: ShieldCheck,
    title: 'Прозрачные права и переходы статусов',
    text: 'Сотрудник видит только свои заявки, а допустимые смены статусов проверяются автоматически.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Быстрый поиск без лишних кликов',
    text: 'Мгновенная фильтрация и сортировка по категориям, подразделениям, локациям и поставщикам.',
  },
  {
    icon: Smartphone,
    title: 'Удобно на компьютере и с телефона',
    text: 'Светлая и тёмная темы без мерцания и адаптивные экраны для работы из цеха или лаборатории.',
  },
];

/** Брендовая панель для экранов авторизации и регистрации. */
export const AuthBrand: React.FC = () => (
  <aside className="auth-brand">
    <div className="auth-brand-top">
      <span className="auth-brand-mark">
        <BrandMark size={24} />
      </span>
      <div>
        <p className="auth-brand-title">{APP_NAME}</p>
        <p className="auth-brand-slogan">{APP_SLOGAN}</p>
        <p className="auth-brand-sub">{APP_TAGLINE}</p>
      </div>
    </div>

    <ul className="auth-brand-highlights" aria-label="Что даёт система">
      {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
        <li key={title} className="auth-brand-item">
          <span className="auth-brand-item-icon" aria-hidden="true">
            <Icon size={17} />
          </span>
          <div>
            <p className="auth-brand-item-title">{title}</p>
            <p className="auth-brand-item-text">{text}</p>
          </div>
        </li>
      ))}
    </ul>

    <div className="auth-brand-footer">
      Единое пространство для сотрудников, руководителей и администраторов
    </div>
  </aside>
);
