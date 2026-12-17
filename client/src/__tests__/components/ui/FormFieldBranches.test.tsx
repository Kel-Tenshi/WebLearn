import React from 'react';
import { render, screen } from '@testing-library/react';
import { FormField } from '../../../components/ui/FormField';

function mockRects(rects: Record<string, DOMRect>) {
  // jsdom не раскрывает shorthand overflow в overflowX/overflowY,
  // поэтому подменяем и getComputedStyle: контейнер с data-testid="clip" клипует.
  const originalStyle = window.getComputedStyle.bind(window);
  jest.spyOn(window, 'getComputedStyle').mockImplementation((element: Element) => {
    const style = originalStyle(element);
    if ((element as HTMLElement).dataset.testid === 'clip') {
      return { ...style, overflowX: 'hidden', overflowY: 'hidden' } as CSSStyleDeclaration;
    }
    return { ...style, overflowX: 'visible', overflowY: 'visible' } as CSSStyleDeclaration;
  });

  return jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      if (rects[this.className]) return rects[this.className];
      if (this.className.includes('field-control')) return rects.control;
      if (this.className.includes('field-tooltip')) return rects.tooltip;
      if (this.dataset.testid === 'clip') return rects.clip;
      return rects.default;
    });
}

const makeRect = (top: number, bottom: number, left: number, right: number, width = 0, height = 0) =>
  ({
    top,
    bottom,
    left,
    right,
    width,
    height,
    x: left,
    y: top,
    toJSON: () => {},
  }) as DOMRect;

describe('FormField: позиционирование тултипа', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('ставит тултип сверху и сбрасывает состояние без ошибки', () => {
    const spy = mockRects({
      default: makeRect(0, 0, 0, 0),
      control: makeRect(100, 130, 10, 110),
      tooltip: makeRect(0, 0, 0, 0, 100, 30),
    });

    const { rerender } = render(
      <FormField label="Поле" error="Ошибка">
        <input />
      </FormField>
    );

    expect(screen.getByRole('alert')).toHaveAttribute('data-placement', 'top');

    rerender(
      <FormField label="Поле">
        <input />
      </FormField>
    );
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    spy.mockRestore();
  });

  test('ставит тултип снизу и сдвигает его у правого края контейнера со скроллом', () => {
    mockRects({
      default: makeRect(0, 0, 0, 0),
      clip: makeRect(0, 120, 0, 100),
      control: makeRect(5, 20, 80, 120),
      tooltip: makeRect(0, 0, 0, 0, 100, 30),
    });

    render(
      <div data-testid="clip" style={{ overflow: 'hidden' }}>
        <FormField label="Поле" error="Ошибка">
          <input />
        </FormField>
      </div>
    );

    const tooltip = screen.getByRole('alert');
    expect(tooltip).toHaveAttribute('data-placement', 'bottom');
    expect(tooltip.style.left).toBe('-74px');
  });

  test('не сдвигает тултип, если он помещается по ширине', () => {
    mockRects({
      default: makeRect(0, 0, 0, 1000),
      control: makeRect(100, 130, 10, 110),
      tooltip: makeRect(0, 0, 0, 0, 100, 30),
    });

    render(
      <FormField label="Поле" error="Ошибка">
        <input />
      </FormField>
    );

    const tooltip = screen.getByRole('alert');
    expect(tooltip).toHaveAttribute('data-placement', 'top');
    expect(tooltip.style.left).toBe('');
  });
});
