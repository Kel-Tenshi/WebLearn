import React from 'react';
import { Link } from 'react-router-dom';
import { MaintenanceLog } from '../../types';
import { StatusBadge } from '../ui/StatusBadge';
import { formatDate } from '../../utils/dates';

interface Props {
  items: MaintenanceLog[];
}

export const UpcomingMaintenance: React.FC<Props> = ({ items }) => {
  if (items.length === 0) {
    return (
      <>
        <p className="muted">Запланированных и активных работ пока нет.</p>
        <div className="recent-more">
          <Link to="/operations/maintenance">Журнал ТО →</Link>
        </div>
      </>
    );
  }

  return (
    <ul className="recent-list">
      {items.map((item) => (
        <li key={item.id} className="recent-item">
          <div className="recent-main">
            <b>
              {item.equipmentName
                ? `${item.invNumber ? `${item.invNumber} · ` : ''}${item.equipmentName}`
                : item.maintenanceType}
            </b>
            <span className="recent-meta">
              {item.maintenanceType} · {formatDate(item.startDate)}
            </span>
          </div>
          <StatusBadge status={item.status} />
        </li>
      ))}
      <li className="recent-more">
        <Link to="/operations/maintenance">Все работы →</Link>
      </li>
    </ul>
  );
};
