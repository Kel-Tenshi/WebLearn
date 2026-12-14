import React from 'react';

interface Props {
  size?: number;
  className?: string;
}

/** Минималистичный знак бренда «Контур»: инвентарная рамка и центральный узел. */
export const BrandMark: React.FC<Props> = ({ size = 22, className }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.75}
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M6.5 2.5H4a1.5 1.5 0 0 0-1.5 1.5v2.5" />
    <path d="M17.5 2.5H20A1.5 1.5 0 0 1 21.5 4v2.5" />
    <path d="M21.5 17.5V20a1.5 1.5 0 0 1-1.5 1.5h-2.5" />
    <path d="M2.5 17.5V20A1.5 1.5 0 0 0 4 21.5h2.5" />
    <polygon points="12,6.75 16.55,9.38 16.55,14.62 12,17.25 7.45,14.62 7.45,9.38" />
    <path d="M7.6 9.45 12 12l4.4-2.55M12 12v5.05" />
  </svg>
);
