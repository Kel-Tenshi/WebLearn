import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Стек нужен для вложенных диалогов: Esc и Tab обрабатывает только верхний,
// а блокировка прокрутки снимается после закрытия последнего.
const modalStack: symbol[] = [];
let previousOverflow = '';

function pushModal(id: symbol) {
  if (modalStack.length === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
  }
  modalStack.push(id);
}

function popModal(id: symbol) {
  const index = modalStack.lastIndexOf(id);
  if (index >= 0) modalStack.splice(index, 1);
  if (modalStack.length === 0) {
    document.body.style.overflow = previousOverflow;
  }
}

function isTopModal(id: symbol): boolean {
  return modalStack[modalStack.length - 1] === id;
}

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  role?: 'dialog' | 'alertdialog';
  labelledBy?: string;
  describedBy?: string;
  className?: string;
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  closeOnBackdrop?: boolean;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  role = 'dialog',
  labelledBy,
  describedBy,
  className = '',
  initialFocusRef,
  closeOnBackdrop = true,
  children,
}) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const instanceId = useRef(Symbol('modal'));
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const id = instanceId.current;
    const previousActive = document.activeElement as HTMLElement | null;

    pushModal(id);

    const dialog = dialogRef.current;
    const body = dialog?.querySelector<HTMLElement>('.modal-body');
    const firstInBody = body?.querySelector<HTMLElement>(FOCUSABLE);
    const firstAnywhere = dialog?.querySelector<HTMLElement>(FOCUSABLE);
    const focusTarget = initialFocusRef?.current || firstInBody || firstAnywhere;
    focusTarget?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopModal(id)) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }

      if (event.key !== 'Tab') return;

      const currentDialog = dialogRef.current;
      if (!currentDialog) return;

      const focusable = Array.from(currentDialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.offsetParent !== null
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      popModal(id);
      previousActive?.focus();
    };
  }, [open, initialFocusRef]);

  if (!open) return null;

  const handleBackdropMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!closeOnBackdrop) return;
    if (event.target !== event.currentTarget) return;
    if (!isTopModal(instanceId.current)) return;
    onCloseRef.current();
  };

  return createPortal(
    <div className="modal-backdrop" onMouseDown={handleBackdropMouseDown} role="presentation">
      <div
        ref={dialogRef}
        className={`modal-dialog ${className}`.trim()}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy || (title ? titleId : undefined)}
        aria-describedby={describedBy}
        aria-label={!labelledBy && !title ? 'Диалог' : undefined}
      >
        {title && (
          <div className="modal-head">
            <h3 id={titleId}>{title}</h3>
            <button
              type="button"
              className="icon-action modal-close"
              onClick={() => onCloseRef.current()}
              aria-label="Закрыть"
              title="Закрыть"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
};
