import React, { useLayoutEffect, useRef, useState } from 'react';

interface FormFieldProps {
  label?: string;
  error?: string | null;
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}

type Placement = 'top' | 'bottom';

// Границы ближайшего контейнера со скроллом (или окна), за которые тултип
// обрезался бы: у .modal-body стоит overflow, абсолютный тултип внутри него
// не может выйти за пределы контейнера.
function getClipBounds(el: HTMLElement) {
  let node = el.parentElement;
  while (node && node !== document.documentElement) {
    const style = window.getComputedStyle(node);
    if (style.overflowY !== 'visible' || style.overflowX !== 'visible') {
      const rect = node.getBoundingClientRect();
      return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
    }
    node = node.parentElement;
  }
  return { top: 0, bottom: window.innerHeight, left: 0, right: window.innerWidth };
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  error,
  children,
  style,
  className,
}) => {
  const [placement, setPlacement] = useState<Placement>('top');
  const [shift, setShift] = useState(0);
  const controlRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!error) {
      setPlacement('top');
      setShift(0);
      return;
    }

    const control = controlRef.current;
    const tooltip = tooltipRef.current;
    if (!control || !tooltip) return;

    const gap = 8;
    const controlRect = control.getBoundingClientRect();
    const tooltipRect = tooltip.getBoundingClientRect();
    const bounds = getClipBounds(control);

    const fitsAbove = controlRect.top - bounds.top >= tooltipRect.height + gap;
    const fitsBelow = bounds.bottom - controlRect.bottom >= tooltipRect.height + gap;
    setPlacement(fitsAbove || !fitsBelow ? 'top' : 'bottom');

    // Сдвиг влево, если тултип шире поля и упирается в правый край контейнера.
    const maxShiftLeft = Math.max(0, controlRect.left - bounds.left - 6);
    const overflowRight = controlRect.left + tooltipRect.width - (bounds.right - 6);
    setShift(overflowRight > 0 ? -Math.min(overflowRight, maxShiftLeft) : 0);
  }, [error]);

  return (
    <div className={`field-wrapper ${error ? 'has-error' : ''} ${className || ''}`} style={style}>
      {label && <label className="field-label">{label}</label>}
      <div className="field-control" ref={controlRef}>
        {children}
        {error && (
          <div
            className="field-tooltip"
            role="alert"
            data-placement={placement}
            ref={tooltipRef}
            style={shift ? { left: shift } : undefined}
          >
            <span className="tooltip-arrow" />
            <span className="tooltip-icon">!</span>
            <span className="tooltip-text">{error}</span>
          </div>
        )}
      </div>
    </div>
  );
};
