import { useState } from 'react';
import type { SurfaceCp } from '../../lib/aero';
import { AIRFOILS } from '../../lib/airfoils';
import type { AirfoilId } from '../../lib/airfoils';
import type { Loads, OperatingPoint } from '../../lib/performance';
import { useI18n } from '../../i18n/LanguageContext';
import { LiquidButton } from '../LiquidButton';

interface ExportActionsProps {
  id: AirfoilId;
  point: OperatingPoint;
  loads: Loads;
  cp: SurfaceCp;
}

function download(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Flatten the current result into the CSV a student would want. */
function buildCsv(id: AirfoilId, point: OperatingPoint, loads: Loads, cp: SurfaceCp): string {
  const lines: string[] = [];
  lines.push('# Airfoil Simulator export');
  lines.push('# NOTE: demo data. Inviscid quantities are solved with a panel method;');
  lines.push('# drag, stall and uncertainty come from engineering correlations.');
  lines.push(`section,${AIRFOILS[id].code}`);
  lines.push(`alpha_deg,${point.alphaDeg}`);
  lines.push(`reynolds,${point.reynolds.toExponential(3)}`);
  lines.push('');
  lines.push('quantity,value,uncertainty');
  lines.push(`Cl,${loads.cl.toFixed(5)},${loads.uncertainty.cl.toFixed(5)}`);
  lines.push(`Cd,${loads.cd.toFixed(5)},${loads.uncertainty.cd.toFixed(5)}`);
  lines.push(`Cm_c4,${loads.cm.toFixed(5)},${loads.uncertainty.cm.toFixed(5)}`);
  lines.push(`L_over_D,${loads.ld.toFixed(4)},`);
  lines.push(`attached_fraction,${loads.attachment.toFixed(4)},`);
  lines.push(`confidence,${loads.confidence.toFixed(4)},`);
  lines.push('');
  lines.push('surface,x_over_c,cp');
  for (const p of cp.upper) lines.push(`upper,${p.x.toFixed(5)},${p.cp.toFixed(5)}`);
  for (const p of cp.lower) lines.push(`lower,${p.x.toFixed(5)},${p.cp.toFixed(5)}`);
  return lines.join('\n');
}

/** Compose the stacked field canvases into one flat image. */
async function buildPng(): Promise<Blob | null> {
  const wrap = document.querySelector<HTMLElement>('.field-canvas');
  if (!wrap) return null;
  const layers = Array.from(wrap.querySelectorAll<HTMLCanvasElement>('canvas'));
  if (layers.length === 0) return null;

  const out = document.createElement('canvas');
  out.width = layers[0].width;
  out.height = layers[0].height;
  const ctx = out.getContext('2d');
  if (!ctx) return null;

  const surface = getComputedStyle(document.body).backgroundColor;
  ctx.fillStyle = surface;
  ctx.fillRect(0, 0, out.width, out.height);
  for (const layer of layers) ctx.drawImage(layer, 0, 0, out.width, out.height);

  return new Promise((resolve) => out.toBlob((blob) => resolve(blob), 'image/png'));
}

export function ExportActions({ id, point, loads, cp }: ExportActionsProps) {
  const { strings } = useI18n();
  const s = strings.results;
  const [busy, setBusy] = useState(false);

  const stem = `${id}_a${point.alphaDeg}_re${point.reynolds.toExponential(1)}`;

  return (
    <div className="export-row">
      <LiquidButton
        className="pill-sm"
        onClick={() => download(`${stem}.csv`, new Blob([buildCsv(id, point, loads, cp)], { type: 'text/csv' }))}
      >
        {s.exportCsv}
      </LiquidButton>

      <LiquidButton
        className="pill-sm pill-ghost"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          const blob = await buildPng();
          if (blob) download(`${stem}.png`, blob);
          setBusy(false);
        }}
      >
        {s.exportPng}
      </LiquidButton>
    </div>
  );
}
