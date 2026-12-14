import React from 'react';
import { Inbox, SearchX, X } from 'lucide-react';

interface Props {
  /** Заголовок: что именно пусто («Заявок пока нет» / «Заявок не найдено»). */
  title: string;
  /** Пояснение в одну строку: что сделать дальше. */
  hint?: string;
  /** Передаётся только при активных фильтрах — добавляет кнопку «Сбросить фильтры». */
  onReset?: () => void;
  /** Компактный вид для узких карточек справочников. */
  compact?: boolean;
}

export const EmptyState: React.FC<Props> = ({ title, hint, onReset, compact = false }) => {
  const Icon = onReset ? SearchX : Inbox;

  return (
    <div className={`empty-state${compact ? ' compact' : ''}`} role="status">
      <span className="empty-state-icon" aria-hidden="true">
        <Icon size={compact ? 18 : 26} />
      </span>
      <p className="empty-state-title">{title}</p>
      {hint && <p className="empty-state-hint">{hint}</p>}
      {onReset && (
        <button type="button" className="empty-state-reset" onClick={onReset}>
          <X size={14} aria-hidden="true" />
          Сбросить фильтры
        </button>
      )}
    </div>
  );
};
