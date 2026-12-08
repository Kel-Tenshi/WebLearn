import { useCallback, useState } from 'react';
import { useConfirm } from '../context/ConfirmContext';

// Общее состояние модалки с формой: открытие/закрытие и подтверждение
// отмены, если пользователь уже что-то изменил.
export function useModalForm() {
  const { confirm } = useConfirm();
  const [open, setOpen] = useState(false);
  const [dirty, setDirty] = useState(false);

  const openModal = useCallback(() => {
    setDirty(false);
    setOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setDirty(false);
    setOpen(false);
  }, []);

  const requestClose = useCallback(async (): Promise<boolean> => {
    if (dirty) {
      const confirmed = await confirm({
        title: 'Отменить изменения?',
        message: 'Введённые данные не сохранятся.',
        confirmLabel: 'Отменить изменения',
        cancelLabel: 'Продолжить редактирование',
        tone: 'danger',
      });
      if (!confirmed) return false;
    }

    closeModal();
    return true;
  }, [closeModal, confirm, dirty]);

  return { open, dirty, setDirty, openModal, closeModal, requestClose };
}
