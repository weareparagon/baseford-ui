import type { HTMLAttributes, ReactNode } from "react";

// Numbers in Baseford never roll, spin or count. A value changes in one frame,
// set in tabular digits so its width holds. This keeps the NumberFlow prop
// shape the components were written against, and ignores its timing props.
export type Format = Intl.NumberFormatOptions;

type Props = Omit<HTMLAttributes<HTMLSpanElement>, "prefix"> & {
  value: number;
  format?: Format;
  locales?: Intl.LocalesArgument;
  prefix?: string;
  suffix?: string;
  // Accepted for compatibility, unused.
  animated?: boolean;
  isolate?: boolean;
  willChange?: boolean;
  continuous?: unknown;
  trend?: unknown;
  digits?: unknown;
  transformTiming?: unknown;
  spinTiming?: unknown;
  opacityTiming?: unknown;
  respectMotionPreference?: boolean;
  plugins?: unknown;
  onAnimationsStart?: unknown;
  onAnimationsFinish?: unknown;
};

export function NumberFlow({ value, format, locales, prefix, suffix, className, style, animated: _a, isolate: _i, willChange: _w, continuous: _c, trend: _t, digits: _d, transformTiming: _tt, spinTiming: _st, opacityTiming: _ot, respectMotionPreference: _r, plugins: _p, onAnimationsStart: _os, onAnimationsFinish: _of, ...rest }: Props) {
  const text = Number.isFinite(value) ? new Intl.NumberFormat(locales, format).format(value) : "—";
  return (
    <span {...rest} className={className} style={{ fontVariantNumeric: "tabular-nums", ...style }}>
      {prefix}
      {text}
      {suffix}
    </span>
  );
}

/** Groups are a no-op: there is no shared animation to coordinate. */
export function NumberFlowGroup({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export default NumberFlow;
