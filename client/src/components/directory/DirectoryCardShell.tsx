import React from 'react';
import { ArrowDownAZ, ArrowUpAZ, ArrowUpDown, Plus } from 'lucide-react';
import { Modal } from '../ui/Modal';
import { Pagination } from '../ui/Pagination';
import type { SortDir } from '../../hooks/useTableControls';

interface DirectoryCardShellProps {
  title: string;
  totalCount: number;
  filteredCount: number;
  hasActiveFilters: boolean;
  canManage: boolean;
  addLabel: string;
  onAdd: () => void;
  search: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder: string;
  searchAriaLabel: string;
  sortKey: string | null;
  sortDir: SortDir;
  onToggleSort: () => void;
  page: number;
  pageCount: number;
  pageSize: number;
  from: number;
  to: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  modalOpen: boolean;
  modalTitle: string;
  onCloseModal: () => void;
  modalContent: React.ReactNode;
  children: React.ReactNode;
}

export const DirectoryCardShell: React.FC<DirectoryCardShellProps> = ({
  title,
  totalCount,
  filteredCount,
  hasActiveFilters,
  canManage,
  addLabel,
  onAdd,
  search,
  onSearchChange,
  searchPlaceholder,
  searchAriaLabel,
  sortKey,
  sortDir,
  onToggleSort,
  page,
  pageCount,
  pageSize,
  from,
  to,
  onPageChange,
  onPageSizeChange,
  modalOpen,
  modalTitle,
  onCloseModal,
  modalContent,
  children,
}) => {
  const isSorted = sortKey === 'name';
  const sortLabel = isSorted ? (sortDir === 'asc' ? 'А–Я' : 'Я–А') : 'А–Я';
  const sortTitle = !isSorted
    ? 'Сортировать по названию'
    : sortDir === 'asc'
      ? 'По названию: А → Я (нажмите для Я → А)'
      : 'По названию: Я → А (нажмите для сброса)';

  return (
    <section className="card directory-card">
      <div className="directory-card-head">
        <div className="directory-card-title">
          <h4>{title}</h4>
          <span className="directory-count" aria-label={`Записей: ${filteredCount}`}>
            {hasActiveFilters ? `${filteredCount}/${totalCount}` : totalCount}
          </span>
        </div>
        {canManage && (
          <button
            type="button"
            className="directory-add-btn"
            onClick={onAdd}
            aria-label={addLabel}
            title={addLabel}
          >
            <Plus size={14} aria-hidden="true" />
            <span>Добавить</span>
          </button>
        )}
      </div>

      {totalCount > 0 && (
        <div className="directory-toolbar">
          <input
            type="search"
            className="directory-search"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            aria-label={searchAriaLabel}
          />
          <button
            type="button"
            className={`directory-sort-btn${isSorted ? ' active' : ''}`}
            onClick={onToggleSort}
            aria-label="Сортировать по названию"
            title={sortTitle}
          >
            {isSorted ? (
              sortDir === 'asc' ? (
                <ArrowDownAZ size={14} aria-hidden="true" />
              ) : (
                <ArrowUpAZ size={14} aria-hidden="true" />
              )
            ) : (
              <ArrowUpDown size={14} aria-hidden="true" />
            )}
            <span>{sortLabel}</span>
          </button>
        </div>
      )}

      <div className="directory-card-body">{children}</div>

      {pageCount > 1 && (
        <div className="directory-card-footer">
          <Pagination
            compact
            page={page}
            pageCount={pageCount}
            pageSize={pageSize}
            total={totalCount}
            filteredTotal={filteredCount}
            from={from}
            to={to}
            onPageChange={onPageChange}
            onPageSizeChange={onPageSizeChange}
          />
        </div>
      )}

      <Modal open={modalOpen} onClose={onCloseModal} title={modalTitle}>
        {modalContent}
      </Modal>
    </section>
  );
};
