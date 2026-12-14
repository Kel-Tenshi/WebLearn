import React from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';

export type KpiTone = 'primary' | 'warning' | 'danger' | 'info' | 'success' | 'neutral';

export interface KpiItem {
  key: string;
  label: string;
  value: number;
  meta: string;
  link: string;
  tone: KpiTone;
  icon: LucideIcon;
}

interface Props {
  items: KpiItem[];
}

export const KpiGrid: React.FC<Props> = ({ items }) => (
  <section className="kpi-grid" aria-label="Ключевые показатели">
    {items.map((item) => {
      const Icon = item.icon;
      return (
        <Link key={item.key} to={item.link} className={`kpi-card tone-${item.tone}`}>
          <div className="kpi-head">
            <span className="kpi-label">{item.label}</span>
            <span className="kpi-icon" aria-hidden="true">
              <Icon size={16} />
            </span>
          </div>
          <div className="kpi-value">{item.value}</div>
          <div className="kpi-meta">{item.meta}</div>
        </Link>
      );
    })}
  </section>
);
