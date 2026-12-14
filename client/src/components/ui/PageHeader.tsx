import React from 'react';

export interface PageHeaderProps {
  title: string;
  /** Количество записей в текущей выборке (с учётом поиска и фильтров). */
  count?: number;
  description?: string;
}

/**
 * Шапка страницы: название, счётчик записей и короткое описание.
 * Отделена от содержимого тонким разделителем; используется во всех разделах.
 */
export const PageHeader: React.FC<PageHeaderProps> = ({ title, count, description }) => (
  <header className="page-header">
    <div className="page-header-title">
      <h2>{title}</h2>
      {typeof count === 'number' && (
        <span className="page-header-count" aria-label={`Записей: ${count}`}>
          {count}
        </span>
      )}
    </div>
    {description && <p className="page-header-desc">{description}</p>}
  </header>
);
