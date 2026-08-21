/// <reference lib="webworker" />

/**
 * Off-thread solver.
 *
 * Field sampling costs a couple of hundred milliseconds and a polar sweep is
 * forty-odd solves — both would drop frames if they ran on the main thread
 * while the user is dragging a slider. The cheap single-point solve stays on
 * the main thread so the headline numbers stay instant.
 */

import type { Point } from '../lib/airfoils';
import { integrateLoads, resampleLoop, rotateLoop, sampleField, solvePanels } from '../lib/aero';

export interface FieldRequest {
  kind: 'field';
  token: number;
  points: Point[];
  alpha: number;
  panels: number;
  width: number;
  height: number;
  bounds: { x0: number; x1: number; y0: number; y1: number };
}

export interface PolarRequest {
  kind: 'polar';
  token: number;
  points: Point[];
  panels: number;
  alphasDeg: number[];
}

export type SolverRequest = FieldRequest | PolarRequest;

export interface FieldResponse {
  kind: 'field';
  token: number;
  width: number;
  height: number;
  bounds: { x0: number; x1: number; y0: number; y1: number };
  speed: Float32Array;
  cp: Float32Array;
  u: Float32Array;
  v: Float32Array;
  speedRange: [number, number];
  cpRange: [number, number];
  /** Wall-clock cost of this solve, in milliseconds. */
  elapsedMs: number;
}

export interface PolarResponse {
  kind: 'polar';
  token: number;
  alphasDeg: number[];
  clInviscid: number[];
  cm: number[];
  elapsedMs: number;
}

export type SolverResponse = FieldResponse | PolarResponse;

const scope = self as unknown as DedicatedWorkerGlobalScope;

scope.onmessage = (event: MessageEvent<SolverRequest>) => {
  const request = event.data;
  const started = performance.now();

  if (request.kind === 'field') {
    // Pitch the body and keep the free stream horizontal, so the solved field
    // is already in the frame the viewer draws.
    const loop = rotateLoop(
      resampleLoop(request.points, request.panels),
      (request.alpha * 180) / Math.PI,
    );
    const solution = solvePanels(loop, 0);
    const field = sampleField(
      solution,
      loop,
      request.width,
      request.height,
      request.bounds,
    );

    const response: FieldResponse = {
      kind: 'field',
      token: request.token,
      width: field.width,
      height: field.height,
      bounds: request.bounds,
      speed: field.speed,
      cp: field.cp,
      u: field.u,
      v: field.v,
      speedRange: field.speedRange,
      cpRange: field.cpRange,
      elapsedMs: performance.now() - started,
    };

    // Hand the buffers over rather than copying them.
    scope.postMessage(response, [
      field.speed.buffer,
      field.cp.buffer,
      field.u.buffer,
      field.v.buffer,
    ]);
    return;
  }

  const loop = resampleLoop(request.points, request.panels);
  const clInviscid: number[] = [];
  const cm: number[] = [];

  for (const deg of request.alphasDeg) {
    const solution = solvePanels(loop, (deg * Math.PI) / 180);
    clInviscid.push(solution.cl);
    cm.push(integrateLoads(solution).cm);
  }

  const response: PolarResponse = {
    kind: 'polar',
    token: request.token,
    alphasDeg: request.alphasDeg,
    clInviscid,
    cm,
    elapsedMs: performance.now() - started,
  };
  scope.postMessage(response);
};
