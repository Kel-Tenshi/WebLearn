import React from 'react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider, useTheme } from '../../context/ThemeContext';

const Harness: React.FC = () => {
  const { mode, resolved, setMode } = useTheme();
  return (
    <div>
      <span data-testid="mode">{mode}</span>
      <span data-testid="resolved">{resolved}</span>
      <button onClick={() => setMode('dark')}>dark</button>
      <button onClick={() => setMode('light')}>light</button>
      <button onClick={() => setMode('system')}>system</button>
    </div>
  );
};

describe('ThemeContext', () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    localStorage.clear();
    document.head.innerHTML = '<meta name="theme-color" content="#f7f6fc" />';
    delete document.documentElement.dataset.theme;
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  // Смена темы обновляет data-theme, localStorage и meta theme-color.
  test('переключает темы, сохраняет в localStorage и обновляет meta theme-color', async () => {
    render(
      <ThemeProvider>
        <Harness />
      </ThemeProvider>
    );

    await userEvent.click(screen.getByText('dark'));
    expect(screen.getByTestId('mode')).toHaveTextContent('dark');
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBe('dark');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#0f0e17');

    await userEvent.click(screen.getByText('light'));
    expect(screen.getByTestId('resolved')).toHaveTextContent('light');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#f7f6fc');
  });

  // В режиме system тема следует за системной (matchMedia).
  test('в режиме system реагирует на смену системной темы', () => {
    let matches = false;
    let listener: (() => void) | null = null;
    window.matchMedia = jest.fn().mockImplementation(() => ({
      get matches() {
        return matches;
      },
      addEventListener: (_: string, cb: () => void) => {
        listener = cb;
      },
      removeEventListener: jest.fn(),
    })) as unknown as typeof window.matchMedia;

    localStorage.setItem('theme', 'system');
    render(
      <ThemeProvider>
        <Harness />
      </ThemeProvider>
    );
    expect(screen.getByTestId('resolved')).toHaveTextContent('light');

    act(() => {
      matches = true;
      listener?.();
    });
    expect(screen.getByTestId('resolved')).toHaveTextContent('dark');
  });
});
