import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Archive,
  ArrowRight,
  Ban,
  Check,
  Clock,
  MoreHorizontal,
  Pause,
  Play,
  Wrench,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { StatusAction } from '../../config/statusMachine';

const ACTION_ICONS: Record<string, LucideIcon> = {
  'В процессе': Play,
  'Работает': Play,
  'Завершено': Check,
  'Завершена': Check,
  'Выполнено': Check,
  'Одобрено': Check,
  'Принято': Check,
  'Получен': Check,
  'Ожидает запчастей': Clock,
  'В работе': ArrowRight,
  'В доставке': ArrowRight,
  'Согласован': ArrowRight,
  'Простой': Pause,
  'В ремонте': Wrench,
  'На консервации': Archive,
  'Выявлены расхождения': AlertTriangle,
  'Списано': Ban,
  'Отменено': X,
  'Отменён': X,
  'Отклонено': X,
};

function renderActionIcon(to: string) {
  const Icon = ACTION_ICONS[to];
  return Icon ? <Icon size={13} aria-hidden="true" /> : null;
}

interface Props {
  actions: StatusAction[];
  onChange: (nextStatus: string) => void;
  disabled?: boolean;
  hideEmpty?: boolean;
}

interface MenuPos {
  top?: number;
  bottom?: number;
  right: number;
}

export const StatusActions: React.FC<Props> = ({
  actions,
  onChange,
  disabled,
  hideEmpty = false,
}) => {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<MenuPos>({ top: 0, right: 0 });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const right = Math.max(8, window.innerWidth - rect.right);
    const spaceBelow = window.innerHeight - rect.bottom;
    if (spaceBelow < 150 && rect.top > 150) {
      setPos({ bottom: window.innerHeight - rect.top + 4, right });
    } else {
      setPos({ top: rect.bottom + 4, right });
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;

    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const close = () => setOpen(false);

    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  if (actions.length === 0) {
    return hideEmpty ? null : <span className="status-actions-empty muted">—</span>;
  }

  // Когда 3+ переходов (например, заявки «На согласовании» или оборудование):
  // оставляем главное действие кнопкой, остальные убираем в меню «…».
  if (actions.length >= 3) {
    const [primary, ...rest] = actions;
    return (
      <div className="status-actions">
        <button
          type="button"
          className={`status-action tone-${primary.tone}`}
          onClick={() => onChange(primary.to)}
          disabled={disabled}
        >
          {renderActionIcon(primary.to)}
          <span>{primary.label}</span>
        </button>
        <button
          ref={triggerRef}
          type="button"
          className="status-action status-action-more"
          aria-label="Другие действия"
          title="Другие действия"
          aria-haspopup="menu"
          aria-expanded={open}
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
        >
          <MoreHorizontal size={14} aria-hidden="true" />
        </button>
        {open &&
          createPortal(
            <div
              ref={menuRef}
              className="status-menu"
              role="menu"
              style={{
                top: pos.top,
                bottom: pos.bottom,
                right: pos.right,
              }}
            >
              {rest.map((action) => (
                <button
                  key={action.to}
                  type="button"
                  className={`status-menu-item tone-${action.tone}`}
                  onClick={() => {
                    setOpen(false);
                    onChange(action.to);
                  }}
                >
                  {renderActionIcon(action.to)}
                  <span>{action.label}</span>
                </button>
              ))}
            </div>,
            document.body
          )}
      </div>
    );
  }

  return (
    <div className="status-actions">
      {actions.map((action) => (
        <button
          key={action.to}
          type="button"
          className={`status-action tone-${action.tone}`}
          onClick={() => onChange(action.to)}
          disabled={disabled}
        >
          {renderActionIcon(action.to)}
          <span>{action.label}</span>
        </button>
      ))}
    </div>
  );
};
