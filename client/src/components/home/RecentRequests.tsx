import React from 'react';
import { Link } from 'react-router-dom';
import { RequestItem } from '../../types';
import { StatusBadge } from '../ui/StatusBadge';
import { formatDateTime } from '../../utils/dates';

interface Props {
  items: RequestItem[];
  emptyText?: string;
}

export const RecentRequests: React.FC<Props> = ({
  items,
  emptyText = 'Заявок пока нет.',
}) => {
  if (items.length === 0) {
    return <p className="muted">{emptyText}</p>;
  }

  return (
    <ul className="recent-list">
      {items.map((item) => (
        <li key={item.id} className="recent-item">
          <div className="recent-main">
            <b>{item.title}</b>
            <span className="recent-meta">
              {item.type} · {formatDateTime(item.createdAt)}
            </span>
          </div>
          <StatusBadge status={item.status} />
        </li>
      ))}
      <li className="recent-more">
        <Link to="/requests">Все заявки →</Link>
      </li>
    </ul>
  );
};
