import React, { useState } from 'react';
import { Equipment, EquipmentStatus, User } from '../../types';
import { useEquipment } from '../../hooks/useEquipment';
import { useTableControls } from '../../hooks/useTableControls';
import { useAlert } from '../../context/AlertContext';
import { useConfirm } from '../../context/ConfirmContext';
import { EquipmentForm } from './EquipmentForm';
import { EquipmentTable } from './EquipmentTable';
import { ListToolbar } from '../ui/ListToolbar';
import { Pagination } from '../ui/Pagination';
import { Loading } from '../ui/Loading';
import { Modal } from '../ui/Modal';
import { ErrorView } from '../layout/ErrorView';
import { PageHeader } from '../ui/PageHeader';
import { isManagerRole } from '../../utils/roles';
import { useModalForm } from '../../hooks/useModalForm';
import { EQUIPMENT_STATUSES, toOptions } from '../../config/lists';

export const EquipmentTab: React.FC<{ user: User }> = ({ user }) => {
  const { showAlert, showApiError } = useAlert();
  const { confirm } = useConfirm();
  const { list, categories, locations, loading, error, reload, create, update, remove } = useEquipment();

  const [editingItem, setEditingItem] = useState<Equipment | null>(null);
  const form = useModalForm();

  const canManage = isManagerRole(user.role);

  const statusOptions = toOptions(EQUIPMENT_STATUSES);
  const categoryOptions = categories.map((category) => ({
    value: category.name,
    label: category.name,
  }));
  const locationOptions = locations.map((location) => ({
    value: location.name,
    label: location.name,
  }));

  const controls = useTableControls(list, {
    search: (item) => [
      item.invNumber,
      item.serialNumber,
      item.name,
      item.categoryName,
      item.locationName,
      item.status,
    ],
    filters: [
      {
        key: 'status',
        label: 'Статус',
        options: statusOptions,
        getValue: (item) => item.status,
      },
      {
        key: 'category',
        label: 'Категория',
        options: categoryOptions,
        getValue: (item) => item.categoryName,
      },
      {
        key: 'location',
        label: 'Локация',
        options: locationOptions,
        getValue: (item) => item.locationName,
      },
    ],
    sorters: {
      invNumber: (item) => item.invNumber,
      serialNumber: (item) => item.serialNumber || '',
      name: (item) => item.name,
      categoryName: (item) => item.categoryName || '',
      locationName: (item) => item.locationName || '',
      purchaseCost: (item) => item.purchaseCost || 0,
      status: (item) => item.status,
    },
  });

  const handleSave = async (data: Partial<Equipment>) => {
    try {
      if (editingItem) {
        await update(editingItem.id, data);
        showAlert('Оборудование успешно обновлено', 'success');
      } else {
        await create(data);
        showAlert('Оборудование успешно добавлено в реестр', 'success');
      }
      form.closeModal();
      setEditingItem(null);
      await reload();
    } catch (error) {
      showApiError(error);
      throw error;
    }
  };

  const openCreate = () => {
    setEditingItem(null);
    form.openModal();
  };

  const openEdit = (item: Equipment) => {
    setEditingItem(item);
    form.openModal();
  };

  const requestClose = async () => {
    if (await form.requestClose()) {
      setEditingItem(null);
    }
  };

  const handleStatusChange = async (item: Equipment, nextStatus: EquipmentStatus) => {
    if (nextStatus === 'Списано') {
      const confirmed = await confirm({
        title: 'Списать оборудование?',
        message: `«${item.name}» (${item.invNumber}) будет переведено в статус «Списано». Дальнейшая смена статуса будет недоступна.`,
        confirmLabel: 'Списать',
        tone: 'danger',
      });
      if (!confirmed) return;
    }

    try {
      await update(item.id, {
        invNumber: item.invNumber,
        serialNumber: item.serialNumber ?? null,
        name: item.name,
        categoryId: item.categoryId ?? null,
        locationId: item.locationId ?? null,
        status: nextStatus,
        purchaseCost: item.purchaseCost ?? 0,
      });
      showAlert(`Статус обновлён: ${nextStatus}`, 'success');
      await reload();
    } catch (error) {
      showApiError(error);
    }
  };

  const handleDelete = async (id: number) => {
    const target = list.find((item) => item.id === id);
    const confirmed = await confirm({
      title: 'Удалить оборудование?',
      message: target
        ? `«${target.name}» (инв. № ${target.invNumber}) будет удалено из реестра без возможности восстановления.`
        : 'Оборудование будет удалено из реестра без возможности восстановления.',
      confirmLabel: 'Удалить',
      tone: 'danger',
    });
    if (!confirmed) return;

    try {
      await remove(id);
      showAlert('Оборудование удалено', 'success');
      await reload();
    } catch (error) {
      showApiError(error);
    }
  };

  if (loading) {
    return (
      <div className="tab-container">
        <PageHeader
          title="Оборудование"
          description="Реестр техники: инвентарные номера, статусы, локации и стоимость."
        />
        <Loading label="Загрузка реестра оборудования…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="tab-container">
        <PageHeader
          title="Оборудование"
          description="Реестр техники: инвентарные номера, статусы, локации и стоимость."
        />
        <ErrorView error={error} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="tab-container">
      <PageHeader
        title="Оборудование"
        count={controls.filteredTotal}
        description="Реестр техники: инвентарные номера, статусы, локации и стоимость."
      />

      <ListToolbar
        search={controls.search}
        onSearchChange={controls.setSearch}
        placeholder="Найти оборудование по номеру, названию, категории…"
        hasActiveFilters={controls.hasActiveFilters}
        onReset={controls.resetFilters}
        action={
          canManage ? (
            <button type="button" className="primary" onClick={openCreate}>
              Добавить оборудование
            </button>
          ) : undefined
        }
        filters={[
          {
            key: 'status',
            label: 'Статус',
            value: controls.filterValues.status || '',
            options: statusOptions,
            onChange: (value) => controls.setFilter('status', value),
          },
          {
            key: 'category',
            label: 'Категория',
            value: controls.filterValues.category || '',
            options: categoryOptions,
            onChange: (value) => controls.setFilter('category', value),
          },
          {
            key: 'location',
            label: 'Локация',
            value: controls.filterValues.location || '',
            options: locationOptions,
            onChange: (value) => controls.setFilter('location', value),
          },
        ]}
      />

      <EquipmentTable
        items={controls.items}
        canManage={canManage}
        onStatusChange={handleStatusChange}
        onEdit={openEdit}
        onDelete={handleDelete}
        sortKey={controls.sortKey}
        sortDir={controls.sortDir}
        onSort={controls.toggleSort}
        hasActiveFilters={controls.hasActiveFilters}
        onResetFilters={controls.resetFilters}
      />

      <Pagination
        page={controls.page}
        pageCount={controls.pageCount}
        pageSize={controls.pageSize}
        total={controls.total}
        filteredTotal={controls.filteredTotal}
        from={controls.from}
        to={controls.to}
        onPageChange={controls.setPage}
        onPageSizeChange={controls.setPageSize}
      />

      {canManage && (
        <Modal
          open={form.open}
          title={editingItem ? 'Редактировать оборудование' : 'Добавить оборудование'}
          onClose={requestClose}
          className="modal-form-dialog"
        >
          <EquipmentForm
            categories={categories}
            locations={locations}
            editingItem={editingItem}
            existingInvNumbers={list.map((item) => item.invNumber)}
            onSubmit={handleSave}
            onCancel={requestClose}
            onDirtyChange={form.setDirty}
          />
        </Modal>
      )}
    </div>
  );
};
