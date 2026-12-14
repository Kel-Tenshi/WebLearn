import React from 'react';
import { render, screen } from '@testing-library/react';
import { PageHeader } from '../../../components/ui/PageHeader';

describe('PageHeader', () => {
  test('показывает название, счётчик и описание', () => {
    render(
      <PageHeader
        title="Оборудование"
        count={5}
        description="Реестр техники: инвентарные номера, статусы."
      />
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Оборудование' })).toBeInTheDocument();
    expect(screen.getByText('5')).toHaveClass('page-header-count');
    expect(screen.getByText('Реестр техники: инвентарные номера, статусы.')).toHaveClass(
      'page-header-desc'
    );
  });

  test('без счётчика и описания рендерит только заголовок', () => {
    const { container } = render(<PageHeader title="Профиль" />);

    expect(container.querySelector('.page-header-count')).toBeNull();
    expect(container.querySelector('.page-header-desc')).toBeNull();
  });

  test('счётчик 0 показывается (пустая выборка после фильтров)', () => {
    render(<PageHeader title="Заявки" count={0} />);

    expect(screen.getByText('0')).toHaveClass('page-header-count');
  });
});
