import React from 'react';

const KPI_PLACEHOLDERS = [0, 1, 2, 3];
const ATTENTION_PLACEHOLDERS = [0, 1, 2];
const RECENT_PLACEHOLDERS = [0, 1, 2];
const MAINTENANCE_PLACEHOLDERS = [0, 1];
const ACTION_PLACEHOLDERS = [0, 1, 2];

/**
 * Скелетон главной страницы: повторяет сетку hero, KPI, списков и быстрых действий,
 * чтобы при загрузке сводки не было резкого скачка макета.
 */
export const HomeSkeleton: React.FC = () => (
  <div
    className="tab-container home-page home-skeleton"
    role="status"
    aria-live="polite"
    aria-busy="true"
    aria-label="Загрузка сводки…"
  >
    <section className="home-hero" aria-hidden="true">
      <div className="skeleton skeleton-title" />
      <div className="skeleton skeleton-subtitle" />
    </section>

    <div className="kpi-grid" aria-hidden="true">
      {KPI_PLACEHOLDERS.map((item) => (
        <div key={item} className="kpi-card">
          <div className="kpi-head">
            <span className="skeleton skeleton-line skeleton-w-55" />
            <span className="skeleton skeleton-kpi-icon" />
          </div>
          <div className="skeleton skeleton-kpi-value" />
          <div className="skeleton skeleton-line skeleton-w-45" />
        </div>
      ))}
    </div>

    <div className="home-grid" aria-hidden="true">
      <section className="card">
        <div className="skeleton skeleton-card-title" />
        <div className="skeleton-stack">
          {ATTENTION_PLACEHOLDERS.map((item) => (
            <div key={item} className="skeleton-attention-row">
              <span className="skeleton skeleton-circle" />
              <div className="skeleton-lines">
                <span className="skeleton skeleton-line skeleton-w-55" />
                <span className="skeleton skeleton-line skeleton-w-85" />
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="home-col">
        <section className="card">
          <div className="skeleton skeleton-card-title" />
          <div className="skeleton-list">
            {RECENT_PLACEHOLDERS.map((item) => (
              <div key={item} className="skeleton-list-row">
                <div className="skeleton-lines">
                  <span className="skeleton skeleton-line skeleton-w-70" />
                  <span className="skeleton skeleton-line skeleton-w-45" />
                </div>
                <span className="skeleton skeleton-pill" />
              </div>
            ))}
          </div>
        </section>

        <section className="card">
          <div className="skeleton skeleton-card-title" />
          <div className="skeleton-list">
            {MAINTENANCE_PLACEHOLDERS.map((item) => (
              <div key={item} className="skeleton-list-row">
                <div className="skeleton-lines">
                  <span className="skeleton skeleton-line skeleton-w-75" />
                  <span className="skeleton skeleton-line skeleton-w-50" />
                </div>
                <span className="skeleton skeleton-pill" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>

    <section className="home-section" aria-hidden="true">
      <div className="skeleton skeleton-card-title" />
      <div className="quick-links">
        {ACTION_PLACEHOLDERS.map((item) => (
          <div key={item} className="quick-link quick-action">
            <span className="skeleton skeleton-action-icon" />
            <div className="skeleton-lines">
              <span className="skeleton skeleton-line skeleton-w-65" />
              <span className="skeleton skeleton-line skeleton-w-85" />
            </div>
          </div>
        ))}
      </div>
    </section>
  </div>
);
