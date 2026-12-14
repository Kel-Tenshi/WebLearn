import React from 'react';
import { AuditStatus, User } from '../../types';
import { useAudits } from '../../hooks/useAudits';
import { useAlert } from '../../context/AlertContext';
import { AuditsCard } from './AuditsCard';
import { Loading } from '../ui/Loading';
import { ErrorView } from '../layout/ErrorView';
import { PageHeader } from '../ui/PageHeader';
import { isManagerRole } from '../../utils/roles';

export const AuditsTab: React.FC<{ user: User }> = ({ user }) => {
  const { showAlert, showApiError } = useAlert();
  const { audits, locations, loading, error, reload, create, updateStatus } = useAudits();

  const canManage = isManagerRole(user.role);

  const handleCreate = async (data: { locationId: number; auditor?: string; notes?: string }) => {
    try {
      await create(data);
      showAlert('Акт инвентаризации создан', 'success');
      await reload();
    } catch (error) {
      showApiError(error);
      throw error;
    }
  };

  const handleStatusChange = async (id: number, status: string) => {
    try {
      const notes = status === 'Завершена' ? 'Проверено без замечаний' : undefined;
      await updateStatus(id, status as AuditStatus, notes);
      showAlert('Статус инвентаризации обновлён', 'success');
      await reload();
    } catch (error) {
      showApiError(error);
    }
  };

  if (loading) {
    return (
      <div className="tab-container">
        <PageHeader
          title="Инвентаризация"
          description="Акты сверки фактического наличия оборудования."
        />
        <Loading label="Загрузка актов инвентаризации…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="tab-container">
        <PageHeader
          title="Инвентаризация"
          description="Акты сверки фактического наличия оборудования."
        />
        <ErrorView error={error} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="tab-container">
      <PageHeader
        title="Инвентаризация"
        count={audits.length}
        description="Акты сверки фактического наличия оборудования."
      />
      <AuditsCard
        items={audits}
        locations={locations}
        canManage={canManage}
        onCreate={handleCreate}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
};
