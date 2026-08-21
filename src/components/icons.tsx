export function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.5v2.4M12 19.1v2.4M4.2 4.2l1.7 1.7M18.1 18.1l1.7 1.7M2.5 12h2.4M19.1 12h2.4M4.2 19.8l1.7-1.7M18.1 5.9l1.7-1.7" />
    </svg>
  );
}

export function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z" />
    </svg>
  );
}

/** Chevron pointing back along the reading direction. */
export function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

export function DotsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <circle cx="5.5" cy="12" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="18.5" cy="12" r="1.75" />
    </svg>
  );
}

/** Four panes inside a rounded frame — the 2×2 grid layout. */
export function GridViewIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none">
      <rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.4" stroke="currentColor" strokeWidth="1.5" />
      <rect x="6.1" y="6.1" width="5.2" height="5.2" rx="1.7" fill="currentColor" />
      <rect x="12.7" y="6.1" width="5.2" height="5.2" rx="1.7" fill="currentColor" />
      <rect x="6.1" y="12.7" width="5.2" height="5.2" rx="1.7" fill="currentColor" />
      <rect x="12.7" y="12.7" width="5.2" height="5.2" rx="1.7" fill="currentColor" />
    </svg>
  );
}

/** One pane forward with two faded ones behind it — the swipeable carousel. */
export function CarouselViewIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none">
      <rect x="2.6" y="2.6" width="18.8" height="18.8" rx="5.4" stroke="currentColor" strokeWidth="1.5" />
      <rect x="4.7" y="9" width="3.1" height="6" rx="1.2" fill="currentColor" opacity="0.35" />
      <rect x="16.2" y="9" width="3.1" height="6" rx="1.2" fill="currentColor" opacity="0.35" />
      <rect x="8.6" y="6.6" width="6.8" height="10.8" rx="2.1" fill="currentColor" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}
