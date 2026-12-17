import { authApi, directoryApi, equipmentApi, operationsApi, requestsApi, userApi } from '../../api';
import * as http from '../../api/http';

describe('API client endpoints', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  // Маршруты, методы и тела запросов authApi (login, refresh, logout, register).
  test('authApi вызывает правильные маршруты и методы', async () => {
    const spy = jest.spyOn(http, 'request').mockResolvedValue({ ok: true });

    await authApi.login('user', 'secret');
    expect(spy).toHaveBeenCalledWith('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ login: 'user', password: 'secret' }),
    });

    await authApi.refresh();
    expect(spy).toHaveBeenCalledWith('/auth/refresh', { method: 'POST' });

    await authApi.logout();
    expect(spy).toHaveBeenCalledWith('/auth/logout', { method: 'DELETE' });

    await authApi.register('newuser', 'pass123', 'Иван');
    expect(spy).toHaveBeenCalledWith('/user/register', {
      method: 'POST',
      body: JSON.stringify({ login: 'newuser', password: 'pass123', fullName: 'Иван' }),
    });
  });

  // CRUD оборудования и маршруты заявок, включая смену статуса.
  test('equipmentApi и requestsApi покрывают CRUD и статусы', async () => {
    const spy = jest.spyOn(http, 'request').mockResolvedValue([]);

    await equipmentApi.getAll();
    expect(spy).toHaveBeenCalledWith('/api/equipment');

    await equipmentApi.getById(5);
    expect(spy).toHaveBeenCalledWith('/api/equipment/5');

    await equipmentApi.create({ name: 'Станок' });
    expect(spy).toHaveBeenCalledWith('/api/equipment', {
      method: 'POST',
      body: JSON.stringify({ name: 'Станок' }),
    });

    await equipmentApi.update(5, { name: 'Станок-2' });
    expect(spy).toHaveBeenCalledWith('/api/equipment/5', {
      method: 'PUT',
      body: JSON.stringify({ name: 'Станок-2' }),
    });

    await equipmentApi.delete(5);
    expect(spy).toHaveBeenCalledWith('/api/equipment/5', { method: 'DELETE' });

    await requestsApi.getAll();
    expect(spy).toHaveBeenCalledWith('/api/requests');

    await requestsApi.create({ equipmentId: 1, type: 'repair', description: 'Шум' });
    expect(spy).toHaveBeenCalledWith('/api/requests', {
      method: 'POST',
      body: JSON.stringify({ equipmentId: 1, type: 'repair', description: 'Шум' }),
    });

    await requestsApi.updateStatus(9, 'approved');
    expect(spy).toHaveBeenCalledWith('/api/requests/9', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'approved' }),
    });
  });

  // Вызовы API для ТО, перемещений и заказов, включая смену статуса.
  test('operationsApi вызывает маршруты ТО, перемещений и заказов', async () => {
    const spy = jest.spyOn(http, 'request').mockResolvedValue([]);

    await operationsApi.getMaintenance();
    expect(spy).toHaveBeenCalledWith('/api/operations/maintenance');
    await operationsApi.createMaintenance({ equipmentId: 1, type: 'preventive' });
    expect(spy).toHaveBeenCalledWith('/api/operations/maintenance', {
      method: 'POST',
      body: JSON.stringify({ equipmentId: 1, type: 'preventive' }),
    });
    await operationsApi.updateMaintenanceStatus(2, 'completed', '2026-12-14');
    expect(spy).toHaveBeenCalledWith('/api/operations/maintenance/2/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'completed', endDate: '2026-12-14' }),
    });

    await operationsApi.getTransfers();
    expect(spy).toHaveBeenCalledWith('/api/operations/transfers');
    await operationsApi.createTransfer({ equipmentId: 1, toLocationId: 2, reason: 'В цех' });
    expect(spy).toHaveBeenCalledWith('/api/operations/transfers', {
      method: 'POST',
      body: JSON.stringify({ equipmentId: 1, toLocationId: 2, reason: 'В цех' }),
    });
    await operationsApi.updateTransferStatus(3, 'completed');
    expect(spy).toHaveBeenCalledWith('/api/operations/transfers/3/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'completed' }),
    });

    await operationsApi.getOrders();
    expect(spy).toHaveBeenCalledWith('/api/operations/orders');
    await operationsApi.createOrder({ supplierId: 4, itemName: 'Датчик', quantity: 2 });
    expect(spy).toHaveBeenCalledWith('/api/operations/orders', {
      method: 'POST',
      body: JSON.stringify({ supplierId: 4, itemName: 'Датчик', quantity: 2 }),
    });
    await operationsApi.updateOrderStatus(7, 'ordered');
    expect(spy).toHaveBeenCalledWith('/api/operations/orders/7/status', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'ordered' }),
    });
  });

  // Маршруты всех справочников (с инвентаризациями) и профиля/пользователей.
  test('directoryApi и userApi вызывают все справочники и профильные маршруты', async () => {
    const spy = jest.spyOn(http, 'request').mockResolvedValue([]);

    await directoryApi.getDepartments();
    await directoryApi.createDepartment({ name: 'Цех', code: 'D1' });
    await directoryApi.updateDepartment(1, { name: 'Цех 2', code: 'D1' });
    await directoryApi.deleteDepartment(1);

    await directoryApi.getLocations();
    await directoryApi.createLocation({ name: 'Склад', building: 'А' });
    await directoryApi.updateLocation(2, { name: 'Склад Б', building: 'Б' });
    await directoryApi.deleteLocation(2);

    await directoryApi.getCategories();
    await directoryApi.createCategory({ name: 'Станки', code: 'C1' });
    await directoryApi.updateCategory(3, { name: 'Приборы', code: 'C1' });
    await directoryApi.deleteCategory(3);

    await directoryApi.getSuppliers();
    await directoryApi.createSupplier({ name: 'ООО Поставка' });
    await directoryApi.updateSupplier(4, { name: 'ООО Новая' });
    await directoryApi.deleteSupplier(4);

    await directoryApi.getAudits();
    await directoryApi.createAudit({ locationId: 2, auditor: 'Иванов' });
    await directoryApi.updateAuditStatus(5, 'completed', 'Ок');

    await userApi.getMe();
    await userApi.updateProfile({ fullName: 'Петров', departmentId: 1 });
    await userApi.changePassword({ currentPassword: 'old', newPassword: 'new' });
    await userApi.getUsers();
    await userApi.updateRole(6, 'manager');
    await userApi.deleteUser(6);
    await userApi.resetDb();

    expect(spy).toHaveBeenCalledWith('/api/directory/audits/5', {
      method: 'PATCH',
      body: JSON.stringify({ status: 'completed', notes: 'Ок' }),
    });
    expect(spy).toHaveBeenCalledWith('/user/reset-db', { method: 'POST' });
    expect(spy).toHaveBeenCalledWith('/user/6/role', {
      method: 'PATCH',
      body: JSON.stringify({ role: 'manager' }),
    });
  });
});
