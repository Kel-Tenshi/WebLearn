import React from 'react';
import {
  ArrowLeftRight,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  FilePlus,
  Package,
  Plus,
  ShoppingCart,
  Users,
  Wrench,
} from 'lucide-react';
import { User } from '../../types';
import { useDashboard } from '../../hooks/useDashboard';
import { Loading } from '../ui/Loading';
import { ErrorView } from '../layout/ErrorView';
import { AttentionList } from './AttentionList';
import type { AttentionItem } from './AttentionList';
import { KpiGrid } from './KpiGrid';
import type { KpiItem } from './KpiGrid';
import { RecentRequests } from './RecentRequests';
import { UpcomingMaintenance } from './UpcomingMaintenance';
import { QuickActions } from './QuickActions';
import type { QuickAction } from './QuickActions';
import { isAdminRole, isManagerRole, roleLabel } from '../../utils/roles';

const ACTIVE_REQUEST_STATUSES = ['На согласовании', 'Одобрено', 'В работе'];
const ACTIVE_MAINTENANCE_STATUSES = ['Запланировано', 'Ожидает запчастей', 'В процессе'];
const ACTIVE_ORDER_STATUSES = ['Черновик', 'Согласован', 'В доставке'];

function isWithinCurrentWeek(dateStr: string | undefined | null): boolean {
  if (!dateStr) return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateStr.trim());
  if (!match) return false;
  const target = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  // Текущая неделя: от понедельника этой недели до конца воскресенья
  const dayOfWeek = (today.getDay() + 6) % 7;
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - dayOfWeek);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  return target >= weekStart && target <= weekEnd;
}

export const HomeTab: React.FC<{ user: User }> = ({ user }) => {
  const { requests, equipment, maintenance, transfers, orders, loading, error, reload } = useDashboard();

  const canManage = isManagerRole(user.role);
  const myRequests = requests.filter((request) => request.applicant === user.login);

  // Руководителям показываем последние заявки по всей системе,
  // сотруднику — только его собственные.
  const recentRequests = [...(canManage ? requests : myRequests)]
    .sort((a, b) => {
      const byDate = (b.createdAt || '').localeCompare(a.createdAt || '');
      return byDate !== 0 ? byDate : b.id - a.id;
    })
    .slice(0, 4);

  const activeMaintenanceList = maintenance.filter((item) =>
    ACTIVE_MAINTENANCE_STATUSES.includes(item.status)
  );
  const upcomingMaintenance = [...activeMaintenanceList]
    .sort((a, b) => (a.startDate || '').localeCompare(b.startDate || '') || a.id - b.id)
    .slice(0, 3);

  const displayName = user.fullName || user.login;
  const roleName = roleLabel(user.role);
  const nameEqualsRole = displayName.toLowerCase() === roleName.toLowerCase();

  const countBy = (values: string[], list: string[]) =>
    list.filter((value) => values.includes(value)).length;

  const pendingRequests = requests.filter((r) => r.status === 'На согласовании').length;
  const requestsInWork = requests.filter((r) => ['Одобрено', 'В работе'].includes(r.status)).length;
  const activeMaintenance = activeMaintenanceList.length;
  const maintenanceThisWeek = activeMaintenanceList.filter((item) =>
    isWithinCurrentWeek(item.startDate)
  ).length;
  const hasUrgentMaintenance = activeMaintenanceList.some(
    (item) =>
      item.maintenanceType === 'Аварийный ремонт' || item.status === 'Ожидает запчастей'
  );
  const transfersInTransit = transfers.filter((item) => item.status === 'В пути').length;
  const activeOrders = countBy(ACTIVE_ORDER_STATUSES, orders.map((item) => item.status));
  const equipmentWorking = equipment.filter((item) => item.status === 'Работает').length;
  const equipmentInRepair = equipment.filter((item) => item.status === 'В ремонте').length;
  const myActiveRequests = myRequests.filter((r) => ACTIVE_REQUEST_STATUSES.includes(r.status)).length;

  const kpis: KpiItem[] = [
    {
      key: 'equipment-total',
      label: 'Единиц техники',
      value: equipment.length,
      meta: `В работе: ${equipmentWorking}`,
      link: '/equipment',
      tone: 'primary',
      icon: Package,
    },
    {
      key: 'equipment-repair',
      label: 'В ремонте',
      value: equipmentInRepair,
      meta: equipmentInRepair > 0 ? 'Требует контроля' : 'Неисправностей нет',
      link: '/equipment',
      tone: equipmentInRepair > 0 ? 'danger' : 'success',
      icon: Wrench,
    },
    {
      key: 'requests-active',
      label: 'Заявок в работе',
      value: canManage ? pendingRequests + requestsInWork : myActiveRequests,
      meta: canManage ? `На согласовании: ${pendingRequests}` : 'Ваши активные заявки',
      link: '/requests',
      tone: (canManage ? pendingRequests : myActiveRequests) > 0 ? 'warning' : 'neutral',
      icon: ClipboardList,
    },
    {
      key: 'maintenance-week',
      label: 'ТО на неделе',
      value: maintenanceThisWeek,
      meta: `Всего активных: ${activeMaintenance}`,
      link: '/operations/maintenance',
      tone: maintenanceThisWeek > 0 ? 'info' : 'neutral',
      icon: CalendarClock,
    },
  ];

  const attention: AttentionItem[] = [];

  if (canManage) {
    if (equipmentInRepair > 0) {
      attention.push({
        key: 'equipment-repair',
        title: 'Оборудование в ремонте',
        description: 'Техника выведена из работы — проверьте ход ремонта',
        count: equipmentInRepair,
        link: '/equipment',
        tone: 'danger',
      });
    }
    if (pendingRequests > 0) {
      attention.push({
        key: 'pending-requests',
        title: 'Заявки на согласовании',
        description: 'Нужно принять решение по заявкам сотрудников',
        count: pendingRequests,
        link: '/requests',
        tone: 'warning',
      });
    }
    if (activeMaintenance > 0) {
      attention.push({
        key: 'maintenance',
        title: 'ТО и ремонты',
        description: 'Запланированные, ожидающие запчастей или выполняемые работы',
        count: activeMaintenance,
        link: '/operations/maintenance',
        tone: hasUrgentMaintenance ? 'danger' : 'warning',
      });
    }
    if (transfersInTransit > 0) {
      attention.push({
        key: 'transfers',
        title: 'Перемещения в пути',
        description: 'Ожидают приёма или отклонения',
        count: transfersInTransit,
        link: '/operations/transfers',
        tone: 'warning',
      });
    }
    if (requestsInWork > 0) {
      attention.push({
        key: 'requests-in-work',
        title: 'Заявки в работе',
        description: 'Одобренные заявки, которые ещё не выполнены',
        count: requestsInWork,
        link: '/requests',
        tone: 'info',
      });
    }
    if (activeOrders > 0) {
      attention.push({
        key: 'orders',
        title: 'Заказы в работе',
        description: 'Черновики, согласованные и доставляемые заказы',
        count: activeOrders,
        link: '/operations/orders',
        tone: 'info',
      });
    }
  } else {
    if (equipmentInRepair > 0) {
      attention.push({
        key: 'equipment-repair',
        title: 'Оборудование в ремонте',
        description: 'Часть техники временно недоступна',
        count: equipmentInRepair,
        link: '/equipment',
        tone: 'danger',
      });
    }
    if (myActiveRequests > 0) {
      attention.push({
        key: 'my-requests',
        title: 'Ваши заявки в работе',
        description: 'Заявки, которые ещё не выполнены',
        count: myActiveRequests,
        link: '/requests',
        tone: 'info',
      });
    }
  }

  const actions: QuickAction[] = canManage
    ? [
        {
          to: '/equipment',
          title: 'Добавить оборудование',
          description: 'Открыть форму реестра',
          icon: Plus,
        },
        {
          to: '/operations/maintenance',
          title: 'Назначить ТО',
          description: 'План работ и ремонтов',
          icon: Wrench,
        },
        {
          to: '/operations/transfers',
          title: 'Оформить перемещение',
          description: 'Передача между локациями',
          icon: ArrowLeftRight,
        },
        {
          to: '/operations/orders',
          title: 'Создать заказ',
          description: 'Снабжение и поставщики',
          icon: ShoppingCart,
        },
        {
          to: '/audits',
          title: 'Начать инвентаризацию',
          description: 'Новый акт ревизии',
          icon: ClipboardCheck,
        },
      ]
    : [
        {
          to: '/requests',
          title: 'Подать заявку',
          description: 'Ремонт, перемещение, закупка',
          icon: FilePlus,
        },
        {
          to: '/equipment',
          title: 'Реестр оборудования',
          description: 'Статусы и местонахождение',
          icon: Package,
        },
      ];

  if (isAdminRole(user.role)) {
    actions.push({
      to: '/users',
      title: 'Пользователи',
      description: 'Роли и доступы',
      icon: Users,
    });
  }

  if (loading) {
    return (
      <div className="tab-container">
        <Loading label="Загрузка сводки…" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="tab-container">
        <ErrorView error={error} onRetry={reload} />
      </div>
    );
  }

  return (
    <div className="tab-container home-page">
      <section className="home-hero">
        <h2>Здравствуйте, {displayName}</h2>
        <p>
          {nameEqualsRole ? (
            <>У вас полный доступ ко всем разделам.</>
          ) : (
            <>Вы вошли как <b>{roleName}</b>.</>
          )}{' '}
          Ниже — текущая обстановка и быстрые действия.
        </p>
      </section>

      <KpiGrid items={kpis} />

      <div className="home-grid">
        <section className="card">
          <h3>Требует внимания</h3>
          <AttentionList items={attention} />
        </section>

        <div className="home-col">
          <section className="card">
            <h3>Последние заявки</h3>
            <RecentRequests
              items={recentRequests}
              emptyText={canManage ? 'Заявок пока нет.' : 'У вас пока нет заявок.'}
            />
          </section>

          <section className="card">
            <h3>Ближайшее ТО</h3>
            <UpcomingMaintenance items={upcomingMaintenance} />
          </section>
        </div>
      </div>

      <section className="home-section">
        <h3>Быстрые действия</h3>
        <QuickActions actions={actions} />
      </section>
    </div>
  );
};
