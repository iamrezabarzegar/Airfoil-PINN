import { AIRFOILS } from '../lib/airfoils';
import type { AirfoilId, Placement } from '../lib/airfoils';
import { useI18n } from '../i18n/LanguageContext';
import { AirfoilScope } from './AirfoilScope';
import { LiquidButton } from './LiquidButton';
import { IconButton } from './IconButton';
import { DotsIcon } from './icons';

const CARD_PLACEMENT: Placement = { chord: 320, originX: 40, originY: 78 };

interface AirfoilCardProps {
  id: AirfoilId;
  chosen: boolean;
  onSelect: () => void;
  onDetails: () => void;
  /** Off-centre carousel cards are visible but not reachable. */
  interactive?: boolean;
  /** Run the incidence sweep on the drawing. */
  sweep?: boolean;
}

/**
 * Plate on top, then a single row carrying the designation and both controls.
 * Nothing sits below that row, which is what lets four of these fit two-by-two
 * without shrinking the drawings.
 */
export function AirfoilCard({
  id,
  chosen,
  onSelect,
  onDetails,
  interactive = true,
  sweep = false,
}: AirfoilCardProps) {
  const { strings, t } = useI18n();
  const airfoil = AIRFOILS[id];
  const copy = strings.airfoils[id];

  return (
    <article className={`card ${chosen ? 'is-chosen' : ''}`.trim()} aria-hidden={!interactive}>
      <div className="card-plate">
        <AirfoilScope
          points={airfoil.points}
          placement={CARD_PLACEMENT}
          viewBox="0 0 400 156"
          strokeWidth={2.6}
          grid
          animate={sweep}
          className="card-scope"
        />
      </div>

      <div className="card-foot">
        <div className="card-body">
          <h2 className="card-code">{airfoil.code}</h2>
          <p className="card-tagline">{copy.tagline}</p>
        </div>

        <div className="card-actions">
          <LiquidButton
            className="pill-sm"
            onClick={onSelect}
            active={chosen}
            disabled={!interactive}
          >
            {strings.select.choose}
          </LiquidButton>

          <IconButton
            className="dots-btn"
            onClick={onDetails}
            ariaLabel={t(strings.select.detailsAria, { name: airfoil.code })}
            disabled={!interactive}
          >
            <DotsIcon />
          </IconButton>
        </div>
      </div>
    </article>
  );
}
