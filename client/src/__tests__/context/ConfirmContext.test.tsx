import React, { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmProvider, useConfirm } from '../../context/ConfirmContext';

const Harness: React.FC = () => {
  const { confirm } = useConfirm();
  const [result, setResult] = useState<string>('none');

  return (
    <div>
      <button
        onClick={async () => {
          const ok = await confirm({
            title: 'Удалить запись?',
            message: 'Действие необратимо',
            confirmLabel: 'Удалить',
            cancelLabel: 'Назад',
            tone: 'danger',
          });
          setResult(ok ? 'yes' : 'no');
        }}
      >
        open
      </button>
      <span data-testid="res">{result}</span>
    </div>
  );
};

describe('ConfirmContext', () => {
  // confirm() возвращает true при подтверждении и false при отмене.
  test('возвращает true при подтверждении и false при отмене', async () => {
    render(
      <ConfirmProvider>
        <Harness />
      </ConfirmProvider>
    );

    await userEvent.click(screen.getByText('open'));
    expect(screen.getByText('Удалить запись?')).toBeInTheDocument();
    expect(screen.getByText('Действие необратимо')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Удалить' }));
    await waitFor(() => expect(screen.getByTestId('res')).toHaveTextContent('yes'));

    await userEvent.click(screen.getByText('open'));
    await userEvent.click(screen.getByRole('button', { name: 'Назад' }));
    await waitFor(() => expect(screen.getByTestId('res')).toHaveTextContent('no'));
  });
});
