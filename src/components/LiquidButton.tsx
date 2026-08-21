import type { ReactNode } from 'react';
import { useLiquid } from '../hooks/useLiquid';

interface LiquidButtonProps {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  active?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  type?: 'button' | 'submit';
}

/** Pill-shaped action with the shared liquid pointer behaviour. */
export function LiquidButton({
  children,
  onClick,
  className = '',
  active = false,
  disabled = false,
  ariaLabel,
  type = 'button',
}: LiquidButtonProps) {
  const { ref, liquidProps } = useLiquid<HTMLButtonElement>();

  return (
    <button
      ref={ref}
      type={type}
      className={`pill ${active ? 'is-active' : ''} ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
      tabIndex={disabled ? -1 : undefined}
      aria-label={ariaLabel}
      {...liquidProps}
    >
      <span className="pill-label">{children}</span>
    </button>
  );
}
