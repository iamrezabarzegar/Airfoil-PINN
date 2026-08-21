import { useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { createTimeline, stagger } from 'animejs';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion';
import type { Placement, Point } from '../lib/airfoils';
import { buildExplodedParts, quarterChord, toSvgPath } from '../lib/airfoils';
import { maxThicknessStation, resampleLoop, solvePanels, traceStreamlines } from '../lib/aero';
import { useI18n } from '../i18n/LanguageContext';
import { usePrefersReducedMotion } from '../hooks/useSequence';

const VIEW_W = 760;
const VIEW_H = 520;
const PLACEMENT: Placement = { chord: 360, originX: 200, originY: 262 };

const EXPLODE = 62;
const LABEL_REACH = 108;
/** View units drawn for a pressure coefficient of magnitude 1. */
const CP_SCALE = 34;
/** Every nth panel gets a pressure arrow. */
const CP_EVERY = 4;

const TILT_SPRING = { stiffness: 140, damping: 20, mass: 0.6 };
const DRAG_LIMIT_Y = 34;
const DRAG_LIMIT_X = 26;

const clamp = (v: number, limit: number) => Math.max(-limit, Math.min(limit, v));

const vx = (x: number) => PLACEMENT.originX + x * PLACEMENT.chord;
const vy = (y: number) => PLACEMENT.originY - y * PLACEMENT.chord;

interface Arrow {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  suction: boolean;
}

interface AeroVisuals {
  streamlines: string[];
  arrows: Arrow[];
  stagnation: { x: number; y: number };
  suctionPeak: { x: number; y: number; cp: number };
  cl: number;
}

/** Panel solve plus everything derived from it, in view coordinates. */
function computeAero(points: Point[]): AeroVisuals {
  const loop = resampleLoop(points, 140);
  const solution = solvePanels(loop, 0);
  const g = solution.geometry;

  const lines = traceStreamlines(solution, loop, {
    seeds: [-0.42, -0.28, -0.15, -0.05, 0.055, 0.15, 0.27, 0.4, 0.54],
    startX: -0.5,
    endX: 1.7,
    step: 0.02,
    maxSteps: 190,
  });

  const streamlines = lines.map((line) =>
    line.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${vx(x).toFixed(1)} ${vy(y).toFixed(1)}`).join(' '),
  );

  const arrows: Arrow[] = [];
  for (let i = 0; i < g.count; i += CP_EVERY) {
    const nx = -g.sin[i];
    const ny = g.cos[i];
    const reach = -solution.cp[i] * CP_SCALE;
    arrows.push({
      x1: vx(g.cx[i]),
      y1: vy(g.cy[i]),
      // Screen y runs the other way, so the normal's y component is negated.
      x2: vx(g.cx[i]) + nx * reach,
      y2: vy(g.cy[i]) - ny * reach,
      suction: solution.cp[i] < 0,
    });
  }

  let stagIdx = 0;
  let peakIdx = 0;
  for (let i = 0; i < g.count; i++) {
    if (solution.cp[i] > solution.cp[stagIdx]) stagIdx = i;
    if (solution.cp[i] < solution.cp[peakIdx]) peakIdx = i;
  }

  return {
    streamlines,
    arrows,
    stagnation: { x: vx(g.cx[stagIdx]), y: vy(g.cy[stagIdx]) },
    suctionPeak: { x: vx(g.cx[peakIdx]), y: vy(g.cy[peakIdx]), cp: solution.cp[peakIdx] },
    cl: solution.cl,
  };
}

interface ExplodedAirfoilProps {
  points: Point[];
  className?: string;
}

/**
 * A looping engineering walkthrough of the section: it plots itself like
 * CAD linework, dimensions itself, comes apart into named pieces, puts itself
 * back together, then shows the flow it actually produces — streamlines,
 * surface pressure and lift all come from a Hess–Smith panel solve in
 * lib/aero.ts, not from drawing something that merely looks right.
 *
 * The whole diagram can be tilted in 3D at any point, including mid-sequence,
 * because the tilt lives on a wrapper the timeline never touches.
 */
export function ExplodedAirfoil({ points, className = '' }: ExplodedAirfoilProps) {
  const { strings, num } = useI18n();
  const reducedMotion = usePrefersReducedMotion();

  const svgRef = useRef<SVGSVGElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, lastX: 0, lastY: 0 });

  const outline = useMemo(() => toSvgPath(points, PLACEMENT), [points]);
  const pivot = useMemo(() => quarterChord(points, PLACEMENT), [points]);
  const thickest = useMemo(() => maxThicknessStation(points), [points]);

  const parts = useMemo(() => {
    return buildExplodedParts(points, PLACEMENT).map((part) => {
      const [dx, dy] = part.dir;
      const length = Math.hypot(dx, dy) || 1;
      const ux = dx / length;
      const uy = dy / length;
      return {
        ...part,
        offset: { x: ux * EXPLODE, y: uy * EXPLODE },
        label: { x: part.anchor.x + ux * LABEL_REACH, y: part.anchor.y + uy * LABEL_REACH },
        leaderFrom: {
          x: part.anchor.x + ux * (EXPLODE + 14),
          y: part.anchor.y + uy * (EXPLODE + 14),
        },
        anchorAt: ux < -0.25 ? ('end' as const) : ux > 0.25 ? ('start' as const) : ('middle' as const),
      };
    });
  }, [points]);

  // The panel solve costs ~45 ms; keep it off the first paint.
  const [aero, setAero] = useState<AeroVisuals | null>(null);
  useEffect(() => {
    const id = window.setTimeout(() => setAero(computeAero(points)), 80);
    return () => window.clearTimeout(id);
  }, [points]);

  /* ---------- 3D tilt ---------- */

  const rotX = useMotionValue(0);
  const rotY = useMotionValue(0);
  const smoothX = useSpring(rotX, TILT_SPRING);
  const smoothY = useSpring(rotY, TILT_SPRING);
  const transform = useMotionTemplate`rotateX(${smoothX}deg) rotateY(${smoothY}deg)`;

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    drag.current = { active: true, lastX: event.clientX, lastY: event.clientY };
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      /* synthetic events have no live pointer to capture */
    }
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const state = drag.current;

    if (state.active) {
      rotY.set(clamp(rotY.get() + (event.clientX - state.lastX) * 0.38, DRAG_LIMIT_Y));
      rotX.set(clamp(rotX.get() - (event.clientY - state.lastY) * 0.38, DRAG_LIMIT_X));
      state.lastX = event.clientX;
      state.lastY = event.clientY;
      return;
    }

    if (event.pointerType !== 'mouse') return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    rotY.set(((event.clientX - rect.left) / rect.width - 0.5) * 15);
    rotX.set(-((event.clientY - rect.top) / rect.height - 0.5) * 11);
  };

  const releaseTilt = () => {
    drag.current.active = false;
    rotX.set(0);
    rotY.set(0);
  };

  /* ---------- the sequence ---------- */

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || reducedMotion || !aero) return;

    const q = <T extends SVGElement>(sel: string) => svg.querySelector<T>(sel);
    const all = <T extends SVGElement>(sel: string) => Array.from(svg.querySelectorAll<T>(sel));

    const rotor = q<SVGGElement>('.afx-rotor');
    const partNodes = all<SVGGElement>('.afx-part');
    const labelNodes = all<SVGGElement>('.afx-label');
    const outlinePath = q<SVGPathElement>('.afx-outline');
    const constructionPaths = all<SVGPathElement>('.afx-construction');
    const dimNodes = all<SVGGElement>('.afx-dim');
    const flowPaths = all<SVGPathElement>('.afx-stream');
    const flowGroup = q<SVGGElement>('.afx-flow');
    const pressureNodes = all<SVGLineElement>('.afx-cp');
    const pressureGroup = q<SVGGElement>('.afx-pressure');
    const markerNodes = all<SVGGElement>('.afx-marker');
    const forceGroup = q<SVGGElement>('.afx-forces');
    const ghost = q<SVGPathElement>('.afx-ghost');

    if (!rotor || !outlinePath || partNodes.length === 0) return;

    // Prime every draw-on path with a dash pattern equal to its own length.
    const primeDraw = (path: SVGPathElement) => {
      const len = path.getTotalLength();
      path.style.strokeDasharray = `${len}`;
      path.style.strokeDashoffset = `${len}`;
      return len;
    };

    const outlineLen = primeDraw(outlinePath);
    const constructionLens = constructionPaths.map(primeDraw);
    const streamLens = flowPaths.map(primeDraw);
    // Pressure arrows grow out of the surface using the same dash trick, which
    // avoids relying on transform-origin behaviour inside SVG.
    const cpLens = pressureNodes.map(primeDraw);

    const tl = createTimeline({ loop: true, defaults: { ease: 'outExpo' } });

    /* -- A. plot the section like CAD linework -- */
    tl.set(outlinePath, { opacity: 1 }, 0);
    tl.add(outlinePath, { strokeDashoffset: [outlineLen, 0], duration: 1500, ease: 'inOutQuad' }, 100);
    constructionPaths.forEach((path, i) => {
      tl.add(path, { strokeDashoffset: [constructionLens[i], 0], duration: 900, ease: 'inOutQuad' }, 1300 + i * 180);
    });

    /* -- B. dimension it -- */
    tl.add(dimNodes, { opacity: [0, 1], duration: 520, delay: stagger(150) }, 2500);
    tl.add(dimNodes, { opacity: 0, duration: 380, delay: stagger(70) }, 4700);

    /* -- C. take it apart -- */
    tl.add(outlinePath, { opacity: 0, duration: 300 }, 5200);
    tl.set(partNodes, { opacity: 1 }, 5200);
    if (ghost) {
      tl.add(ghost, { opacity: [0, 0.2], duration: 700 }, 5600);
      tl.add(ghost, { opacity: 0, duration: 450 }, 9000);
    }
    partNodes.forEach((node, i) => {
      tl.add(
        node,
        {
          translateX: Number(node.dataset.dx ?? 0),
          translateY: Number(node.dataset.dy ?? 0),
          duration: 1050,
        },
        5400 + i * 85,
      );
    });
    tl.add(labelNodes, { opacity: [0, 1], duration: 460, delay: stagger(75) }, 6300);
    tl.add(labelNodes, { opacity: 0, duration: 340, delay: stagger(40) }, 8500);

    /* -- D. put it back together -- */
    const lastPart = partNodes.length - 1;
    partNodes.forEach((node, i) => {
      tl.add(node, { translateX: 0, translateY: 0, duration: 1100 }, 8900 + (lastPart - i) * 60);
    });

    /* -- E. the flow it actually produces -- */
    if (flowGroup) tl.add(flowGroup, { opacity: [0, 1], duration: 400 }, 10400);
    flowPaths.forEach((path, i) => {
      tl.add(
        path,
        { strokeDashoffset: [streamLens[i], 0], duration: 1500, ease: 'inOutQuad' },
        10400 + i * 70,
      );
    });
    const stagMarker = markerNodes.find((n) => n.dataset.marker === 'stagnation');
    if (stagMarker) tl.add(stagMarker, { opacity: [0, 1], duration: 600 }, 11600);

    /* -- F. surface pressure -- */
    if (pressureGroup) tl.add(pressureGroup, { opacity: [0, 1], duration: 400 }, 13400);
    pressureNodes.forEach((node, i) => {
      // Sweep the arrows on from the leading edge round both surfaces.
      tl.add(node, { strokeDashoffset: [cpLens[i], 0], duration: 500 }, 13400 + i * 14);
    });
    const peakMarker = markerNodes.find((n) => n.dataset.marker === 'peak');
    if (peakMarker) tl.add(peakMarker, { opacity: [0, 1], duration: 600 }, 14900);

    if (flowGroup) tl.add(flowGroup, { opacity: 0.3, duration: 600 }, 13600);

    /* -- G. the resultant force, still at zero incidence so the numbers hold -- */
    if (forceGroup) tl.add(forceGroup, { opacity: [0, 1], duration: 450 }, 15400);

    /* Everything solved is cleared before the section moves — the panel result
       is only valid at the incidence it was computed at. */
    if (flowGroup) tl.add(flowGroup, { opacity: 0, duration: 500 }, 16400);
    if (pressureGroup) tl.add(pressureGroup, { opacity: 0, duration: 500 }, 16400);
    if (forceGroup) tl.add(forceGroup, { opacity: 0, duration: 500 }, 16400);
    markerNodes.forEach((node) => tl.add(node, { opacity: 0, duration: 400 }, 16400));

    /* -- H. incidence sweep on the finished section -- */
    tl.add(rotor, { rotate: -12, duration: 1350, ease: 'inOutQuad' }, 17100);
    tl.add(rotor, { rotate: 6, duration: 1350, ease: 'inOutQuad' }, 18450);
    tl.add(rotor, { rotate: 0, duration: 900, ease: 'inOutQuad' }, 19800);

    /* -- I. hold the finished drawing, then start over. Every phase animates
       from an explicit start value, so only still-visible things need hiding. */
    tl.add(partNodes, { opacity: 0, duration: 400 }, 20800);
    tl.set(outlinePath, { strokeDashoffset: 0 }, 20800);
    tl.add(outlinePath, { opacity: [0, 1], duration: 450 }, 20800);

    return () => {
      tl.pause();
      tl.revert();
    };
  }, [aero, parts, reducedMotion]);

  const chordY = vy(0) + 96;
  const cpText = aero ? `Cp min ${num(aero.suctionPeak.cp, 2)}` : '';
  const clText = aero ? `Cl ${num(aero.cl, 3)}` : '';

  return (
    <div
      className={`afx-stage ${className}`.trim()}
      ref={stageRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={releaseTilt}
      onPointerCancel={releaseTilt}
      onPointerLeave={releaseTilt}
    >
      <motion.div className="afx-tilt" style={{ transform }}>
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={strings.hero.title}
        >
          <defs>
            <marker
              id="afx-arrow"
              viewBox="0 0 8 8"
              refX="7"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto"
            >
              <path d="M0 0 L8 4 L0 8 z" className="afx-arrowhead" />
            </marker>
          </defs>

          {/* ---- flow field (behind the section) ---- */}
          {aero && (
            <g className="afx-flow" opacity={0}>
              {aero.streamlines.map((d, i) => (
                <path className="afx-stream" key={i} d={d} />
              ))}
              {aero.streamlines.map((d, i) =>
                [0, 1, 2].map((k) => (
                  <ellipse
                    className="afx-particle"
                    key={`${i}-${k}`}
                    rx="3.4"
                    ry="1.5"
                    style={{
                      offsetPath: `path("${d}")`,
                      animationDelay: `${(k * 1.25 + i * 0.24).toFixed(2)}s`,
                    }}
                  />
                )),
              )}
            </g>
          )}

          <g className="afx-pivot" transform={`translate(${pivot.x} ${pivot.y})`}>
            <g className="afx-rotor">
              <g transform={`translate(${-pivot.x} ${-pivot.y})`}>
                <path className="afx-ghost" d={outline} opacity={0} />
                <path className="afx-outline" d={outline} opacity={0} />

                {/* Construction geometry: chord datum and mean camber line. */}
                {parts
                  .filter((p) => p.id === 'chordLine' || p.id === 'camberLine')
                  .map((p) => (
                    <path className={`afx-construction afx-${p.id}`} key={`c-${p.id}`} d={p.d} />
                  ))}

                {parts.map((part) => (
                  <g
                    className="afx-part"
                    key={part.id}
                    opacity={0}
                    data-dx={part.offset.x.toFixed(2)}
                    data-dy={part.offset.y.toFixed(2)}
                  >
                    <path className={`afx-path afx-${part.id}`} d={part.d} />
                  </g>
                ))}
              </g>
            </g>
          </g>

          {/* ---- surface pressure ---- */}
          {aero && (
            <g className="afx-pressure" opacity={0}>
              {aero.arrows.map((a, i) => (
                <line
                  className={`afx-cp ${a.suction ? 'is-suction' : 'is-pressure'}`}
                  key={i}
                  x1={a.x1}
                  y1={a.y1}
                  x2={a.x2}
                  y2={a.y2}
                  markerEnd="url(#afx-arrow)"
                  style={{ transformOrigin: `${a.x1}px ${a.y1}px` }}
                />
              ))}
            </g>
          )}

          {/* ---- dimensions ---- */}
          <g className="afx-dim" opacity={0}>
            <line className="afx-ext" x1={vx(0)} y1={vy(0)} x2={vx(0)} y2={chordY + 10} />
            <line className="afx-ext" x1={vx(1)} y1={vy(0)} x2={vx(1)} y2={chordY + 10} />
            <line
              className="afx-dimline"
              x1={vx(0)}
              y1={chordY}
              x2={vx(1)}
              y2={chordY}
              markerStart="url(#afx-arrow)"
              markerEnd="url(#afx-arrow)"
            />
            <text className="afx-dimtext" x={vx(0.5)} y={chordY - 8} textAnchor="middle">
              c = 1.000
            </text>
          </g>

          <g className="afx-dim" opacity={0}>
            <line
              className="afx-ext"
              x1={vx(thickest.x)}
              y1={vy(thickest.yUpper)}
              x2={vx(thickest.x) - 74}
              y2={vy(thickest.yUpper)}
            />
            <line
              className="afx-ext"
              x1={vx(thickest.x)}
              y1={vy(thickest.yLower)}
              x2={vx(thickest.x) - 74}
              y2={vy(thickest.yLower)}
            />
            <line
              className="afx-dimline"
              x1={vx(thickest.x) - 62}
              y1={vy(thickest.yUpper)}
              x2={vx(thickest.x) - 62}
              y2={vy(thickest.yLower)}
              markerStart="url(#afx-arrow)"
              markerEnd="url(#afx-arrow)"
            />
            <text
              className="afx-dimtext"
              x={vx(thickest.x) - 68}
              y={vy((thickest.yUpper + thickest.yLower) / 2) - 6}
              textAnchor="end"
            >
              t = 12% c
            </text>
          </g>

          <g className="afx-dim" opacity={0}>
            <line
              className="afx-ext"
              x1={vx(thickest.x)}
              y1={vy(thickest.yLower)}
              x2={vx(thickest.x)}
              y2={chordY - 26}
            />
            <text className="afx-dimtext" x={vx(thickest.x) + 6} y={chordY - 30} textAnchor="start">
              x/c = {num(thickest.x, 3)}
            </text>
          </g>

          {/* ---- solved markers ---- */}
          {aero && (
            <>
              <g className="afx-marker" data-marker="stagnation" opacity={0}>
                <circle
                  className="afx-marker-dot"
                  cx={aero.stagnation.x}
                  cy={aero.stagnation.y}
                  r="4"
                />
                <line
                  className="afx-leader"
                  x1={aero.stagnation.x}
                  y1={aero.stagnation.y}
                  x2={aero.stagnation.x - 66}
                  y2={aero.stagnation.y + 54}
                />
                <text
                  className="afx-text"
                  x={aero.stagnation.x - 70}
                  y={aero.stagnation.y + 66}
                  textAnchor="end"
                >
                  {strings.parts.stagnation}
                </text>
              </g>

              <g className="afx-marker" data-marker="peak" opacity={0}>
                <circle
                  className="afx-marker-dot"
                  cx={aero.suctionPeak.x}
                  cy={aero.suctionPeak.y}
                  r="4"
                />
                {/* Leads away to the left so it clears the lift vector, which
                    rises from the quarter chord just downstream of here. */}
                <line
                  className="afx-leader"
                  x1={aero.suctionPeak.x}
                  y1={aero.suctionPeak.y}
                  x2={aero.suctionPeak.x - 52}
                  y2={aero.suctionPeak.y - 58}
                />
                <text
                  className="afx-text"
                  x={aero.suctionPeak.x - 56}
                  y={aero.suctionPeak.y - 64}
                  textAnchor="end"
                >
                  {strings.parts.suctionPeak}
                </text>
                <text
                  className="afx-value"
                  x={aero.suctionPeak.x - 56}
                  y={aero.suctionPeak.y - 49}
                  textAnchor="end"
                >
                  {cpText}
                </text>
              </g>
            </>
          )}

          {/* ---- call-outs on the exploded pieces ---- */}
          <g className="afx-labels">
            {parts.map((part) => (
              <g className="afx-label" key={part.id} opacity={0}>
                <line
                  className="afx-leader"
                  x1={part.leaderFrom.x}
                  y1={part.leaderFrom.y}
                  x2={part.label.x}
                  y2={part.label.y}
                />
                <circle className="afx-node" cx={part.leaderFrom.x} cy={part.leaderFrom.y} r={2.6} />
                <text
                  className="afx-text"
                  x={part.label.x}
                  y={part.label.y}
                  textAnchor={part.anchorAt}
                  dy="-6"
                >
                  {strings.parts[part.id]}
                </text>
              </g>
            ))}
          </g>

          {/* ---- resultant force ---- */}
          {aero && (
            <g className="afx-forces" opacity={0}>
              <line
                className="afx-force"
                x1={pivot.x}
                y1={pivot.y}
                x2={pivot.x}
                y2={pivot.y - 108}
                markerEnd="url(#afx-arrow)"
              />
              <circle className="afx-node" cx={pivot.x} cy={pivot.y} r="3" />
              <text className="afx-text" x={pivot.x + 12} y={pivot.y - 124} textAnchor="start">
                {strings.parts.lift}
              </text>
              <text className="afx-value" x={pivot.x + 12} y={pivot.y - 108} textAnchor="start">
                {clText}
              </text>
              <line
                className="afx-freestream"
                x1={vx(-0.42)}
                y1={pivot.y}
                x2={vx(-0.1)}
                y2={pivot.y}
                markerEnd="url(#afx-arrow)"
              />
              <text className="afx-value" x={vx(-0.42)} y={pivot.y - 10} textAnchor="start">
                V∞
              </text>
            </g>
          )}
        </svg>
      </motion.div>
    </div>
  );
}
