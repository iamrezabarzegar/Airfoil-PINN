import { motion } from 'framer-motion';
import { useI18n } from '../i18n/LanguageContext';
import { useLiquid } from '../hooks/useLiquid';
import { CarouselViewIcon, GridViewIcon } from './icons';

export type ViewMode = 'grid' | 'carousel';

function ToggleButton({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  const { ref, liquidProps } = useLiquid<HTMLButtonElement>({ minRadius: 5, pull: 5, tilt: 3 });

  return (
    <button
      ref={ref}
      type="button"
      className={`vt-btn ${active ? 'is-active' : ''}`.trim()}
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      {...liquidProps}
    >
      {active && (
        // One shared element slides between the two buttons.
        <motion.span
          className="vt-halo"
          layoutId="view-toggle-halo"
          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
        />
      )}
      <span className="vt-glyph">{children}</span>
    </button>
  );
}

interface ViewToggleProps {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}

/**
 * Layout switcher. Held at `direction: ltr` so the carousel glyph is always on
 * the left and the grid glyph always on the right, in both languages — the
 * icons describe physical layouts, not reading order.
 */
export function ViewToggle({ mode, onChange }: ViewToggleProps) {
  const { strings } = useI18n();

  return (
    <div className="view-toggle" role="group" aria-label={strings.select.title} dir="ltr">
      <ToggleButton
        active={mode === 'carousel'}
        onClick={() => onChange('carousel')}
        label={strings.select.viewCarousel}
      >
        <CarouselViewIcon />
      </ToggleButton>
      <ToggleButton
        active={mode === 'grid'}
        onClick={() => onChange('grid')}
        label={strings.select.viewGrid}
      >
        <GridViewIcon />
      </ToggleButton>
    </div>
  );
}
