import type { ChangeEvent } from 'react';
import type { OperatingPoint } from '../../lib/performance';
import { useI18n } from '../../i18n/LanguageContext';

interface ControlStripProps {
  point: OperatingPoint;
  onChange: (point: OperatingPoint) => void;
  validAlpha: readonly [number, number];
  validRe: readonly [number, number];
}

/** Reynolds is dragged in log space — it spans more than two decades. */
const RE_MIN_LOG = Math.log10(5e4);
const RE_MAX_LOG = Math.log10(1.2e7);

const ALPHA_MIN = -12;
const ALPHA_MAX = 22;

const SUPERSCRIPTS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** e.g. 3.0 x 10^6, rendered with a real superscript. */
export function formatRe(re: number): string {
  const exponent = Math.floor(Math.log10(re));
  const mantissa = re / Math.pow(10, exponent);
  const sup = String(exponent)
    .split('')
    .map((c) => SUPERSCRIPTS[Number(c)] ?? c)
    .join('');
  return `${mantissa.toFixed(1)} × 10${sup}`;
}

export function ControlStrip({ point, onChange, validAlpha, validRe }: ControlStripProps) {
  const { strings, num } = useI18n();
  const s = strings.results;

  const alphaPct = (v: number) => ((v - ALPHA_MIN) / (ALPHA_MAX - ALPHA_MIN)) * 100;
  const rePct = (v: number) => ((Math.log10(v) - RE_MIN_LOG) / (RE_MAX_LOG - RE_MIN_LOG)) * 100;

  const onAlpha = (e: ChangeEvent<HTMLInputElement>) =>
    onChange({ ...point, alphaDeg: Number(e.target.value) });

  const onRe = (e: ChangeEvent<HTMLInputElement>) =>
    onChange({ ...point, reynolds: Math.pow(10, Number(e.target.value)) });

  return (
    <div className="controls">
      <div className="control">
        <div className="control-head">
          <label htmlFor="alpha-input">{s.alpha}</label>
          <output dir="ltr">{num(point.alphaDeg, 1)}&deg;</output>
        </div>
        <div className="control-track">
          {/* Shaded span marks where the model is characterised. */}
          <span
            className="control-valid"
            style={{
              insetInlineStart: `${alphaPct(validAlpha[0])}%`,
              width: `${alphaPct(validAlpha[1]) - alphaPct(validAlpha[0])}%`,
            }}
          />
          <input
            id="alpha-input"
            type="range"
            min={ALPHA_MIN}
            max={ALPHA_MAX}
            step={0.5}
            value={point.alphaDeg}
            onChange={onAlpha}
          />
        </div>
      </div>

      <div className="control">
        <div className="control-head">
          <label htmlFor="re-input">{s.reynolds}</label>
          <output dir="ltr">{formatRe(point.reynolds)}</output>
        </div>
        <div className="control-track">
          <span
            className="control-valid"
            style={{
              insetInlineStart: `${rePct(validRe[0])}%`,
              width: `${rePct(validRe[1]) - rePct(validRe[0])}%`,
            }}
          />
          <input
            id="re-input"
            type="range"
            min={RE_MIN_LOG}
            max={RE_MAX_LOG}
            step={0.01}
            value={Math.log10(point.reynolds)}
            onChange={onRe}
          />
        </div>
      </div>
    </div>
  );
}
