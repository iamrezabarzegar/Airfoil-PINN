import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import type { AirfoilDef, Placement } from '../lib/airfoils';
import type { BookBlock } from '../i18n/types';
import { useI18n } from '../i18n/LanguageContext';
import { AirfoilScope } from './AirfoilScope';
import { IconButton } from './IconButton';
import { CloseIcon } from './icons';

const PLATE_PLACEMENT: Placement = { chord: 460, originX: 50, originY: 92 };
const CLOSE_ANIMATION_MS = 240;

function Equation({ tex, tag, caption }: { tex: string; tag?: string; caption?: string }) {
  const html = useMemo(
    () => katex.renderToString(tex, { displayMode: true, throwOnError: false, output: 'html' }),
    [tex],
  );

  return (
    <figure className="book-eq">
      <div className="book-eq-row">
        {/* The formula itself always reads left-to-right, even on a Persian page. */}
        <div className="book-eq-body" dir="ltr" dangerouslySetInnerHTML={{ __html: html }} />
        {tag && <span className="book-eq-tag">({tag})</span>}
      </div>
      {caption && <figcaption className="book-eq-caption">{caption}</figcaption>}
    </figure>
  );
}

function Block({ block }: { block: BookBlock }) {
  switch (block.kind) {
    case 'p':
      return <p className="book-p">{block.text}</p>;
    case 'eq':
      return <Equation tex={block.tex} tag={block.tag} caption={block.caption} />;
    case 'list':
      return (
        <ul className="book-list">
          {block.items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      );
    case 'quote':
      return (
        <blockquote className="book-quote">
          <p>{block.text}</p>
          {block.attribution && <cite>{block.attribution}</cite>}
        </blockquote>
      );
  }
}

interface AirfoilReaderProps {
  airfoil: AirfoilDef;
  onClose: () => void;
}

export function AirfoilReader({ airfoil, onClose }: AirfoilReaderProps) {
  const { strings, t, num, pct } = useI18n();
  const copy = strings.airfoils[airfoil.id];
  const labels = strings.reader.propertyLabels;
  const metrics = airfoil.metrics;

  const panelRef = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);

  const requestClose = useCallback(() => {
    setClosing(true);
    window.setTimeout(onClose, CLOSE_ANIMATION_MS);
  }, [onClose]);

  // Escape to dismiss, and keep Tab inside the dialog while it is open.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        requestClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const panel = panelRef.current;
      if (!panel) return;
      const focusable = panel.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [requestClose]);

  // Lock the page behind the dialog and hand focus back on the way out.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, []);

  const properties: Array<[string, string]> = [];

  properties.push([
    labels.maxThickness,
    `${pct(metrics.maxThickness)} · ${t(strings.reader.atChord, { v: pct(metrics.maxThicknessAt, 1) })}`,
  ]);

  properties.push([
    labels.maxCamber,
    Math.abs(metrics.maxCamber) < 1e-6
      ? pct(0)
      : `${pct(metrics.maxCamber)} · ${t(strings.reader.atChord, { v: pct(metrics.maxCamberAt, 1) })}`,
  ]);

  if (airfoil.leRadius !== undefined) {
    properties.push([labels.leRadius, pct(airfoil.leRadius)]);
  }

  properties.push([labels.teGap, pct(metrics.teGap)]);
  properties.push([labels.area, num(metrics.area, 4)]);
  properties.push([labels.points, num(airfoil.points.length, 0)]);
  properties.push([
    labels.definition,
    airfoil.analytic ? strings.reader.definitionAnalytic : strings.reader.definitionTabulated,
  ]);

  return (
    <div
      className={`reader-overlay ${closing ? 'is-closing' : ''}`.trim()}
      onMouseDown={(event) => {
        const target = event.target as HTMLElement;
        if (target === event.currentTarget || target.classList.contains('reader-scrim')) {
          requestClose();
        }
      }}
    >
      <div className="reader-scrim" aria-hidden="true" />

      <div
        className="reader-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="reader-title"
        tabIndex={-1}
        ref={panelRef}
      >
        <div className="reader-rail" aria-hidden="true" />

        <IconButton className="reader-close" onClick={requestClose} ariaLabel={strings.reader.close}>
          <CloseIcon />
        </IconButton>

        <div className="reader-scroll">
          <header className="book-head">
            <div className="book-kicker">{copy.kicker}</div>
            <div className="book-chapter">{copy.chapter}</div>
            <h2 className="book-title" id="reader-title">
              {airfoil.code}
            </h2>
            <div className="book-byline">{copy.tagline}</div>
          </header>

          <figure className="book-plate">
            <AirfoilScope
              points={airfoil.points}
              grid={false}
              placement={PLATE_PLACEMENT}
              viewBox="0 0 560 184"
              strokeWidth={2.4}
              className="plate-scope"
            />
            <figcaption>{t(strings.reader.figure, { code: airfoil.code })}</figcaption>
          </figure>

          <p className="book-lede">{copy.lede}</p>

          {copy.sections.map((section) => (
            <section className="book-section" key={section.heading}>
              <h3 className="book-heading">{section.heading}</h3>
              {section.blocks.map((block, i) => (
                <Block block={block} key={i} />
              ))}
            </section>
          ))}

          <section className="book-section">
            <h3 className="book-heading">{strings.reader.properties}</h3>
            <dl className="book-props">
              {properties.map(([label, value]) => (
                <div className="book-prop" key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="book-notes">
            <h4 className="book-notes-heading">{strings.reader.footnotes}</h4>
            <ol>
              {copy.footnotes.map((note, i) => (
                <li key={i}>{note}</li>
              ))}
            </ol>
            <p className="book-source">
              {strings.reader.source}: {airfoil.provenance}
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
