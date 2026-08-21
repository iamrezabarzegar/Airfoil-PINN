import type { ReactNode } from 'react';
import { useTheme } from '../app/ThemeContext';
import { useI18n } from '../i18n/LanguageContext';
import { useLiquid } from '../hooks/useLiquid';
import { BackIcon, MoonIcon, SunIcon } from './icons';

interface IconButtonProps {
  onClick: () => void;
  ariaLabel: string;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}

/**
 * Round control. Carries the same liquid deformation as the pills — on a
 * circle the resting radius is half the box, so the shape blobs toward the
 * pointer rather than squaring off.
 */
export function IconButton({
  onClick,
  ariaLabel,
  children,
  className = '',
  disabled = false,
}: IconButtonProps) {
  const { ref, liquidProps } = useLiquid<HTMLButtonElement>({ minRadius: 12, pull: 4, tilt: 3 });

  return (
    <button
      ref={ref}
      type="button"
      className={`icon-btn ${className}`.trim()}
      onClick={onClick}
      disabled={disabled}
      tabIndex={disabled ? -1 : undefined}
      aria-label={ariaLabel}
      {...liquidProps}
    >
      {children}
    </button>
  );
}

/**
 * Shows the icon for the theme you would move *to*: a sun while the page is
 * dark, a moon while it is light. Only ever one icon on screen.
 */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { strings } = useI18n();
  const isDark = theme === 'dark';

  return (
    <IconButton
      onClick={toggleTheme}
      ariaLabel={isDark ? strings.aria.toggleThemeToLight : strings.aria.toggleThemeToDark}
      className="theme-toggle"
    >
      <span key={theme} className="icon-swap">
        {isDark ? <SunIcon /> : <MoonIcon />}
      </span>
    </IconButton>
  );
}

export function BackButton({ onClick }: { onClick: () => void }) {
  const { strings } = useI18n();
  return (
    <IconButton onClick={onClick} ariaLabel={strings.aria.back} className="back-btn">
      <BackIcon />
    </IconButton>
  );
}
