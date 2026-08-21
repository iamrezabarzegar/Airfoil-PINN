import type { AirfoilId, PartId } from '../lib/airfoils';

export type Lang = 'en' | 'fa';
export type Direction = 'ltr' | 'rtl';

/* ---------- book-format content model ---------- */

export type BookBlock =
  | { kind: 'p'; text: string }
  | { kind: 'eq'; tex: string; tag?: string; caption?: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'quote'; text: string; attribution?: string };

export interface BookSection {
  heading: string;
  blocks: BookBlock[];
}

/** One entry in the contextual explanation panel. */
export interface EduTopic {
  title: string;
  body: string;
}

export interface AirfoilCopy {
  /** Localised display name. */
  name: string;
  /** Single line shown under the name on the selection card. */
  tagline: string;
  /** Small caps line above the chapter title in the reader. */
  kicker: string;
  /** e.g. "Chapter I". */
  chapter: string;
  /** Opening paragraph, rendered with a drop cap. */
  lede: string;
  sections: BookSection[];
  footnotes: string[];
}

/* ---------- UI chrome ---------- */

export interface Strings {
  dir: Direction;
  htmlLang: string;

  hero: {
    title: string;
    sub1: string;
    sub2: string;
    chooseLanguage: string;
  };

  /** Call-outs on the exploded diagram, plus the solved-flow annotations. */
  parts: Record<PartId | 'stagnation' | 'suctionPeak' | 'lift', string>;

  langNames: Record<Lang, string>;

  select: {
    kicker: string;
    title: string;
    subtitle: string;
    choose: string;
    details: string;
    detailsAria: string;
    viewGrid: string;
    viewCarousel: string;
    prev: string;
    next: string;
  };

  workspace: {
    kicker: string;
    title: string;
    subtitle: string;
  };

  /** Results screen. */
  results: {
    kicker: string;
    demoNotice: string;

    alpha: string;
    reynolds: string;

    cl: string;
    cd: string;
    cm: string;
    ld: string;
    ldNote: string;

    fieldTitle: string;
    pressure: string;
    velocity: string;
    fieldCp: string;
    fieldSpeed: string;
    fixedScale: string;
    solving: string;

    cpTitle: string;
    upperSurface: string;
    lowerSurface: string;
    polarTitle: string;
    sweeping: string;

    attached: string;
    nearStall: string;
    stalled: string;
    toStall: string;
    pastStall: string;

    confidenceTitle: string;
    confidenceInRange: string;
    confidenceOutOfRange: string;

    speedTitle: string;
    speedThis: string;
    speedCfd: string;
    speedFaster: string;

    referenceTitle: string;
    referenceNone: string;
    referenceNoneNote: string;
    referencePlaceholder: string;
    model: string;
    reference: string;
    delta: string;

    eduTag: string;
    eduStall: EduTopic;
    eduNearStall: EduTopic;
    eduLowRe: EduTopic;
    eduPressure: EduTopic;
    eduVelocity: EduTopic;
    eduOutOfRange: EduTopic;

    exportCsv: string;
    exportPng: string;

    single: string;
    compare: string;
    compareTitle: string;
    compareSecond: string;

    panels: string;
  };

  reader: {
    close: string;
    /** Caption under the plate at the top of the chapter. */
    figure: string;
    properties: string;
    propertyLabels: {
      maxThickness: string;
      maxCamber: string;
      leRadius: string;
      teGap: string;
      area: string;
      points: string;
      definition: string;
    };
    definitionAnalytic: string;
    definitionTabulated: string;
    atChord: string;
    footnotes: string;
    source: string;
    /** Shown when a value has no meaningful entry for this section. */
    none: string;
  };

  aria: {
    toggleThemeToDark: string;
    toggleThemeToLight: string;
    back: string;
  };

  airfoils: Record<AirfoilId, AirfoilCopy>;
}
