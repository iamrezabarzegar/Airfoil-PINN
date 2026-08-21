import { useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import type { PanInfo } from 'framer-motion';
import type { AirfoilId } from '../lib/airfoils';
import { AIRFOILS } from '../lib/airfoils';
import { useI18n } from '../i18n/LanguageContext';
import { useLiquid } from '../hooks/useLiquid';
import { AirfoilCard } from './AirfoilCard';
import { IconButton } from './IconButton';
import { BackIcon } from './icons';

const SPRING = { type: 'spring' as const, stiffness: 240, damping: 30, mass: 0.9 };
/** Drag distance (px) or flick velocity needed to advance a slide. */
const DRAG_DISTANCE = 70;
const DRAG_VELOCITY = 380;
/** Ignore wheel noise below this, and rate-limit the ones that count. */
const WHEEL_THRESHOLD = 24;
const WHEEL_COOLDOWN = 420;

/** Shortest signed distance from `index` to `i` around a ring of `n`. */
function ringOffset(i: number, index: number, n: number): number {
  let d = i - index;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  return d;
}

function CarouselDot({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  const { ref, liquidProps } = useLiquid<HTMLButtonElement>({ minRadius: 2, pull: 2, tilt: 1 });

  return (
    <button
      ref={ref}
      type="button"
      className={`carousel-dot ${active ? 'is-active' : ''}`.trim()}
      onClick={onClick}
      aria-label={label}
      aria-current={active}
      {...liquidProps}
    />
  );
}

interface AirfoilCarouselProps {
  ids: AirfoilId[];
  index: number;
  onIndex: (index: number) => void;
  chosen: AirfoilId | null;
  onSelect: (id: AirfoilId) => void;
  onDetails: (id: AirfoilId) => void;
}

/**
 * A depth-of-field coverflow: the active section sits square to the viewer with
 * its incidence sweep running, while its neighbours rake away in 3D, fall back
 * in Z and blur out. Drag, flick, wheel, arrows, dots and keyboard all drive it.
 */
export function AirfoilCarousel({
  ids,
  index,
  onIndex,
  chosen,
  onSelect,
  onDetails,
}: AirfoilCarouselProps) {
  const { strings, isRtl, num } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const wheelLock = useRef(0);

  // In RTL, "next" should travel leftwards on screen.
  const sign = isRtl ? -1 : 1;
  const count = ids.length;

  const step = useCallback(
    (delta: number) => onIndex((index + delta + count) % count),
    [index, count, onIndex],
  );

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const travelled = info.offset.x * sign;
    const flick = info.velocity.x * sign;
    if (travelled < -DRAG_DISTANCE || flick < -DRAG_VELOCITY) step(1);
    else if (travelled > DRAG_DISTANCE || flick > DRAG_VELOCITY) step(-1);
  };

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') step(sign);
      else if (event.key === 'ArrowLeft') step(-sign);
      else return;
      event.preventDefault();
    };

    const onWheel = (event: WheelEvent) => {
      // Trackpads report both axes; take whichever gesture is dominant.
      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(delta) < WHEEL_THRESHOLD) return;

      const now = event.timeStamp;
      if (now - wheelLock.current < WHEEL_COOLDOWN) return;
      wheelLock.current = now;

      event.preventDefault();
      step(delta > 0 ? 1 : -1);
    };

    el.addEventListener('keydown', onKeyDown);
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      el.removeEventListener('keydown', onKeyDown);
      el.removeEventListener('wheel', onWheel);
    };
  }, [step, sign]);

  const active = AIRFOILS[ids[index]];

  return (
    <div className="carousel-wrap">
      <div
        className="carousel"
        ref={containerRef}
        tabIndex={0}
        role="group"
        aria-roledescription="carousel"
        aria-label={strings.select.title}
      >
        <motion.div
          className="carousel-track"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.16}
          onDragEnd={onDragEnd}
        >
          {ids.map((id, i) => {
            const offset = ringOffset(i, index, count);
            const distance = Math.abs(offset);
            const isCentre = distance === 0;
            const isNeighbour = distance === 1;

            return (
              <motion.div
                key={id}
                className={`carousel-slide ${isCentre ? 'is-centre' : ''}`.trim()}
                animate={{
                  x: `${offset * sign * 72}%`,
                  z: isCentre ? 0 : -190 - (distance - 1) * 120,
                  rotateY: offset * sign * 34,
                  opacity: isCentre ? 1 : isNeighbour ? 0.55 : 0,
                }}
                transition={SPRING}
                style={{
                  zIndex: 10 - distance,
                  pointerEvents: isCentre ? 'auto' : 'none',
                }}
                onClick={() => {
                  if (isNeighbour) step(offset);
                }}
              >
                <AirfoilCard
                  id={id}
                  chosen={chosen === id}
                  onSelect={() => onSelect(id)}
                  onDetails={() => onDetails(id)}
                  interactive={isCentre}
                  sweep={isCentre}
                />
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      <div className="carousel-controls">
        <IconButton
          className="carousel-arrow"
          onClick={() => step(-1)}
          ariaLabel={strings.select.prev}
        >
          <BackIcon />
        </IconButton>

        <div className="carousel-dots">
          {ids.map((id, i) => (
            <CarouselDot
              key={id}
              active={i === index}
              label={AIRFOILS[id].code}
              onClick={() => onIndex(i)}
            />
          ))}
        </div>

        <IconButton
          className="carousel-arrow is-next"
          onClick={() => step(1)}
          ariaLabel={strings.select.next}
        >
          <BackIcon />
        </IconButton>
      </div>

      <div className="carousel-readout" aria-live="polite">
        <span className="carousel-code">{active.code}</span>
        <span className="carousel-count">
          {num(index + 1, 0)} / {num(count, 0)}
        </span>
      </div>
    </div>
  );
}
