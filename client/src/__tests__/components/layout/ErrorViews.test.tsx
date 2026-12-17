import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ErrorBoundary } from '../../../components/layout/ErrorBoundary';
import { ErrorView } from '../../../components/layout/ErrorView';
import { NotFoundView } from '../../../components/layout/NotFoundView';
import { User } from '../../../types';

const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const Bomb: React.FC<{ shouldThrow: boolean }> = ({ shouldThrow }) => {
  if (shouldThrow) throw new Error('Crash!');
  return <div>Нормальная работа</div>;
};

describe('Layout error and fallback views', () => {
  beforeEach(() => {
    mockNavigate.mockReset();
  });

  // ErrorBoundary перехватывает ошибку рендера и показывает ErrorView 500 с повтором.
  test('ErrorBoundary ловит ошибку дочернего компонента и показывает 500', () => {
    const errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <MemoryRouter>
        <ErrorBoundary>
          <Bomb shouldThrow />
        </ErrorBoundary>
      </MemoryRouter>
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('500')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument();
    errSpy.mockRestore();
  });

  // ErrorView отображает разные коды и кнопки повтора, входа, назад и на главную.
  test('ErrorView рендерит разные статусы и навигационные кнопки', async () => {
    const onRetry = jest.fn();
    const { rerender } = render(
      <MemoryRouter>
        <ErrorView status={0} onRetry={onRetry} />
      </MemoryRouter>
    );
    expect(screen.getByText('—')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    rerender(
      <MemoryRouter>
        <ErrorView status={401} />
      </MemoryRouter>
    );
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));
    expect(mockNavigate).toHaveBeenCalledWith('/login');

    await userEvent.click(screen.getByRole('button', { name: 'Назад' }));
    expect(mockNavigate).toHaveBeenCalledWith(-1);

    await userEvent.click(screen.getByRole('button', { name: 'На главную' }));
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  // NotFoundView показывает 404 и ссылки, доступные по роли пользователя.
  test('NotFoundView показывает ссылки по роли пользователя', () => {
    const employee: User = { id: 2, login: 'emp', role: 'employee' };
    const { rerender } = render(
      <MemoryRouter initialEntries={['/unknown-page']}>
        <NotFoundView user={employee} />
      </MemoryRouter>
    );
    expect(screen.getByText('Страница не найдена')).toBeInTheDocument();
    expect(screen.getByText(/\/unknown-page/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Пользователи' })).not.toBeInTheDocument();

    const admin: User = { id: 1, login: 'adm', role: 'admin' };
    rerender(
      <MemoryRouter initialEntries={['/missing']}>
        <NotFoundView user={admin} />
      </MemoryRouter>
    );
    expect(screen.getByRole('link', { name: 'Пользователи' })).toBeInTheDocument();
  });
});
