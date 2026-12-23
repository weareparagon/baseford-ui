// Motion tokens for Baseford. Components import these instead of writing
// numbers inline, so the whole library shares one restrained feel. The CSS side lives in
// globals.css as --ease-out-expo, --ease-in-out-quart and --ease-drawer.

export const ease = {
  /** Entrances. Strong deceleration: the first 50ms carry the motion. */
  out: [0.16, 1, 0.3, 1] as const,
  /** Softer entrance for larger surfaces. */
  outQuart: [0.25, 1, 0.5, 1] as const,
  /** Things moving while on screen: indicators, reorders, resizes. */
  inOut: [0.76, 0, 0.24, 1] as const,
  /** Exits only. */
  in: [0.4, 0, 1, 1] as const,
  /** iOS-style sheets and drawers. */
  drawer: [0.32, 0.72, 0, 1] as const,
};

// Baseford motion: feedback that confirms an action and stops. Springs are
// critically damped (no overshoot, no bounce) and settle in about 150ms. The
// names are kept so every component reads the same file.
export const spring = {
  /** Indicators, chips, thumbs, small moves. */
  snappy: { type: "spring", stiffness: 700, damping: 60, mass: 0.6 },
  /** Panels and list reorder. */
  soft: { type: "spring", stiffness: 520, damping: 52, mass: 0.7 },
  /** Highlights that follow the pointer. */
  follow: { type: "spring", stiffness: 800, damping: 64, mass: 0.5 },
  /** Icon and label swaps. */
  pop: { type: "spring", stiffness: 700, damping: 60, mass: 0.6 },
  /** Sheets settling after a release. */
  sheet: { type: "spring", stiffness: 520, damping: 52, mass: 0.8 },
  /** Kept for compatibility; no overshoot in Baseford. */
  bouncy: { type: "spring", stiffness: 700, damping: 60, mass: 0.6 },
} as const;

/** Seconds. Nothing that is not a surface entering exceeds 0.15. */
export const dur = {
  press: 0.08,
  hover: 0.1,
  tooltip: 0.1,
  menu: 0.12,
  indicator: 0.14,
  dialog: 0.16,
  toast: 0.16,
  page: 0.18,
  reveal: 0.2,
} as const;

export const stagger = { tight: 0, items: 0, words: 0, lines: 0 } as const;

/** Small popups: a short fade with a 1% scale so the origin is readable. No blur. */
export const pop = {
  initial: { opacity: 0, scale: 0.99 },
  animate: { opacity: 1, scale: 1 },
  exit: { opacity: 0, scale: 1, transition: { duration: 0.08 } },
} as const;

/** Content swap inside a fixed box: icons, labels. Opacity only. */
export const swap = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
} as const;
