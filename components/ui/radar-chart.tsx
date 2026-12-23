"use client";
import { animate, AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ease, spring } from "@/lib/motion";

const noop = () => () => {};
function useLocale(locale?: string) {
  const detected = useSyncExternalStore(noop, () => Intl.NumberFormat().resolvedOptions().locale, () => "en-US");
  return locale ?? detected;
}

/** Tracks an element's content width. 0 until the browser has measured it. */
function useWidth() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    if (!node) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(node);
    return () => ro.disconnect();
  }, [node]);
  return [setNode, width] as const;
}

/** The smallest round number at or above the largest value: the outer ring. */
function niceMax(v: number, levels: number) {
  if (!(v > 0)) return 1;
  const raw = v / levels;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * mag * levels;
}

// Each profile differs three ways, so none of them depends on ink alone.
const inks = [0.95, 0.6, 0.38];
const dashes = [undefined, "5 3", "1.5 3.5"];
const markers = ["circle", "square", "triangle"] as const;
type Marker = (typeof markers)[number];
const MAX_SERIES = 3;

function markerPath(kind: Marker, r: number) {
  if (kind === "square") return `M${-r * 0.9} ${-r * 0.9}h${r * 1.8}v${r * 1.8}h${-r * 1.8}Z`;
  if (kind === "triangle") return `M0 ${-r * 1.2}L${r * 1.15} ${r * 0.85}H${-r * 1.15}Z`;
  return `M${-r} 0a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
}

function Key({ index, className, size = 22 }: { index: number; className?: string; size?: number }) {
  return (
    <svg width={size} height="10" viewBox={`0 0 ${size} 10`} aria-hidden className={cn("shrink-0", className ?? "text-fg")} style={{ opacity: className ? 1 : Math.max(inks[index], 0.5) }}>
      <line x1="1" x2={size - 1} y1="5" y2="5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeDasharray={dashes[index]} />
      <path d={markerPath(markers[index], 2.6)} transform={`translate(${size / 2} 5)`} fill="currentColor" className="stroke-raised" strokeWidth="1" />
    </svg>
  );
}

export type RadarSeries = {
  /** The field in each datum that holds this profile's value. */
  key: string;
  label: string;
  /** Text-color class for this profile. Defaults to the foreground at a stepped opacity. */
  className?: string;
};

export type RadarChartProps<T extends Record<string, unknown>> = Omit<React.ComponentProps<"div">, "children"> & {
  /** One object per axis, in order around the chart. Four to eight read well. */
  data: T[];
  /** The field that names each axis: a readiness category, a scorecard criterion. */
  axisKey: keyof T & string;
  /** The profiles to compare. Only the first three are drawn. */
  series: RadarSeries[];
  /** Names the chart for screen readers. */
  label: string;
  /** The value of the outer ring, shared by every axis. Defaults to a round number above the data. */
  max?: number;
  /** The largest diameter of the plot in pixels. It shrinks to fit a narrow container. */
  size?: number;
  /** How many grid rings. */
  levels?: number;
  formatValue?: (value: number) => string;
  formatAxis?: (axis: string) => string;
  locale?: string;
  loading?: boolean;
  emptyLabel?: string;
  /** Open the profiles out from the center the first time the chart scrolls into view. */
  animated?: boolean;
  /** A key above the plot. Defaults on when there is more than one profile. */
  legend?: boolean;
};

export function RadarChart<T extends Record<string, unknown>>({
  data,
  axisKey,
  series: seriesProp,
  label,
  max: maxProp,
  size = 260,
  levels = 4,
  formatValue,
  formatAxis = (a) => a,
  locale: localeProp,
  loading = false,
  emptyLabel = "No scores yet",
  animated = true,
  legend,
  className,
  ...rest
}: RadarChartProps<T>) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const [index, setIndex] = useState<number | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const [emphasis, setEmphasis] = useState<string | null>(null);
  const descId = useId();

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale]);

  const series = seriesProp.slice(0, MAX_SERIES);
  const n = data.length;
  const ok = n >= 3;
  const names = useMemo(() => data.map((d) => formatAxis(String(d[axisKey]))), [data, axisKey, formatAxis]);

  // All the trigonometry, once per data or width change.
  const g = useMemo(() => {
    const num = (d: T, key: string) => {
      const v = Number(d[key]);
      return Number.isFinite(v) ? Math.max(0, v) : 0;
    };
    const values = series.map((s) => data.map((d) => num(d, s.key)));
    const max = maxProp ?? niceMax(Math.max(0, ...values.flat()), levels);
    // Side labels get the room their longest word needs, up to about a quarter of the width; the plot takes the rest.
    const count = Math.max(n, 3);
    const dirs = Array.from({ length: count }, (_, i) => {
      const a = -Math.PI / 2 + (i / count) * Math.PI * 2;
      return { cos: Math.cos(a), sin: Math.sin(a) };
    });
    // Top and bottom labels sit centered and need no side room; the rest wrap, so their longest word sets it.
    const words = names.filter((_, i) => Math.abs(dirs[i]?.cos ?? 0) >= 0.2).flatMap((s) => s.split(" "));
    const side = Math.min(Math.max(40, ...words.map((w) => w.length * 6.2 + 6)), Math.max(60, width * 0.26));
    const R = Math.max(24, Math.min(size / 2, (width - side * 2) / 2 - 8));
    const padY = 36;
    const cx = width / 2;
    const cy = padY + R;
    const at = (i: number, r: number) => ({ x: cx + dirs[i].cos * r, y: cy + dirs[i].sin * r });
    const poly = (r: (i: number) => number) => `${dirs.map((_, i) => `${i ? "L" : "M"}${at(i, r(i)).x.toFixed(2)} ${at(i, r(i)).y.toFixed(2)}`).join("")}Z`;
    const rings = Array.from({ length: levels }, (_, k) => ({ value: (max * (k + 1)) / levels, r: (R * (k + 1)) / levels, d: poly(() => (R * (k + 1)) / levels) }));
    const shapes = values.map((vals) => {
      const rOf = (i: number) => (Math.min(vals[i] ?? 0, max) / (max || 1)) * R;
      return { d: poly(rOf), d0: poly(() => 0), pts: dirs.map((_, i) => at(i, rOf(i))) };
    });
    return { values, max, R, cx, cy, dirs, at, rings, shapes, totalH: padY * 2 + R * 2 };
  }, [data, series, names, maxProp, levels, size, width, n]);
  const { R, cx, cy, dirs, totalH } = g;

  const empty = !loading && !ok;
  const skeleton = loading && !ok;
  const drawn = !animated || inView;
  const [settled, setSettled] = useState(!animated);
  useEffect(() => {
    if (!drawn || settled) return;
    const t = window.setTimeout(() => setSettled(true), 450);
    return () => window.clearTimeout(t);
  }, [drawn, settled]);

  const active = ok && index != null && index < n ? index : null;

  // The tooltip hangs off the end of the active axis, away from the center, and stays inside the chart's width.
  const TIP = 172;
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const sx = useMotionValue(0);
  const sy = useMotionValue(0);
  const tipLeft = useTransform(tx, (v) => `${v}px`);
  const tipTop = useTransform(ty, (v) => `${v}px`);
  const tipX = useTransform(sx, (v) => `${-v * 100}%`);
  const tipY = useTransform(sy, (v) => `${-v * 100}%`);
  const dir = active != null ? dirs[active] : null;
  const rightSide = dir ? dir.cos >= -0.01 : true;
  const below = dir ? dir.sin > 0.2 : false;
  const ax = dir ? (rightSide ? Math.min(cx + dir.cos * R + 10, Math.max(0, width - TIP)) : Math.max(cx + dir.cos * R - 10, Math.min(TIP, width))) : null;
  const ay = dir ? cy + dir.sin * R + (below ? 10 : -10) : null;
  const wasOn = useRef(false);
  useEffect(() => {
    if (ax == null || ay == null) {
      wasOn.current = false;
      return;
    }
    if (!wasOn.current || reduce || keyboard) {
      tx.jump(ax);
      ty.jump(ay);
      sx.jump(rightSide ? 0 : 1);
      sy.jump(below ? 0 : 1);
    } else {
      animate(tx, ax, spring.follow);
      animate(ty, ay, spring.follow);
      animate(sx, rightSide ? 0 : 1, spring.follow);
      animate(sy, below ? 0 : 1, spring.follow);
    }
    wasOn.current = true;
  }, [ax, ay, rightSide, below, reduce, keyboard, tx, ty, sx, sy]);

  // The nearest axis to the pointer, by angle. Outside the labels' ring, nothing.
  const nearest = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - r.left - cx;
    const dy = e.clientY - r.top - cy;
    if (Math.hypot(dx, dy) > R + 44 || Math.hypot(dx, dy) < 6) return null;
    const turn = (Math.atan2(dy, dx) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
    return Math.round((turn / (Math.PI * 2)) * n) % n;
  };

  const inkOf = (si: number) => (series[si]?.className ? 1 : inks[si]);
  const readout = (i: number) => `${names[i]}: ${series.map((s, si) => `${s.label} ${fmt(g.values[si][i])}`).join(", ")}`;
  const current = active ?? 0;
  const showKeys = legend ?? series.length > 1;

  return (
    <div
      ref={root}
      data-slot="radar-chart"
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 select-none flex-col gap-1 text-fg", className)}
      {...rest}
    >
      {showKeys && (
        <ul aria-label="Legend" className="-ml-1.5 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[12px] text-fg-2" onPointerLeave={() => setEmphasis(null)}>
          {series.map((s, si) => (
            <li
              key={s.key}
              onPointerEnter={(e) => e.pointerType === "mouse" && setEmphasis(s.key)}
              className={cn("flex h-7 cursor-default items-center gap-1.5 rounded-md px-1.5 transition-[background-color,color,opacity] duration-150", emphasis === s.key && "bg-hover text-fg", emphasis && emphasis !== s.key && "opacity-55")}
            >
              <Key index={si} className={s.className} />
              {s.label}
            </li>
          ))}
        </ul>
      )}

      <div
        ref={measure}
        role={ok ? "slider" : "img"}
        aria-label={label}
        aria-describedby={descId}
        aria-orientation={ok ? "horizontal" : undefined}
        aria-valuemin={ok ? 0 : undefined}
        aria-valuemax={ok ? n - 1 : undefined}
        aria-valuenow={ok ? current : undefined}
        aria-valuetext={ok ? readout(current) : undefined}
        tabIndex={ok ? 0 : undefined}
        className="relative w-full touch-pan-y rounded-md outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-fg-3"
        style={{ height: totalH }}
        onPointerMove={(e) => {
          if (!ok || (e.pointerType !== "mouse" && e.buttons === 0)) return;
          setKeyboard(false);
          setIndex(nearest(e));
        }}
        onPointerDown={(e) => {
          if (!ok) return;
          setKeyboard(false);
          setIndex(nearest(e));
        }}
        onPointerLeave={(e) => e.pointerType === "mouse" && setIndex(null)}
        onFocus={(e) => {
          if (ok && e.currentTarget.matches(":focus-visible")) {
            setKeyboard(true);
            setIndex((i) => i ?? 0);
          }
        }}
        onBlur={() => setIndex(null)}
        onKeyDown={(e) => {
          if (!ok) return;
          const from = active ?? 0;
          const to =
            e.key === "ArrowRight" || e.key === "ArrowDown" ? (from + 1) % n : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (from - 1 + n) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : undefined;
          if (e.key === "Escape" && index != null) {
            e.preventDefault();
            return setIndex(null);
          }
          if (to == null) return;
          e.preventDefault();
          setKeyboard(true);
          setIndex(to);
        }}
      >
        <span id={descId} className="sr-only">
          {ok ? `${n} axes, ${series.length} ${series.length === 1 ? "profile" : "profiles"}, scale 0 to ${fmt(g.max)}. Use the arrow keys to read each axis.` : emptyLabel}
        </span>
        {width > 0 && (
          <>
            <svg width={width} height={totalH} aria-hidden className={cn("block overflow-visible transition-opacity duration-200", loading && ok && "opacity-50")}>
              {/* Grid: straight-sided rings and spokes, the outer ring one step stronger. */}
              {g.rings.map((ring, k) => (
                <path key={k} d={ring.d} fill="none" className={k === levels - 1 ? "stroke-line-2" : "stroke-line"} strokeWidth={1} />
              ))}
              {dirs.map((_, i) => {
                const p = g.at(i, R);
                return <line key={i} x1={cx} y1={cy} x2={p.x} y2={p.y} className={cn("transition-[stroke] duration-150", active === i ? "stroke-fg-3" : "stroke-line")} strokeWidth={1} />;
              })}

              {skeleton && <path d={g.rings[Math.max(0, levels - 2)].d} className="fill-fg/[0.05] stroke-fg/[0.08] motion-safe:animate-pulse-soft" strokeWidth={2} />}

              {ok &&
                g.shapes.map((shape, si) => {
                  const s = series[si];
                  const dim = emphasis != null && emphasis !== s.key;
                  return (
                    <g key={s.key} className={cn("transition-opacity duration-150", s.className ?? "text-fg")} style={{ opacity: dim ? 0.25 : 1 }}>
                      <motion.path
                        fill="currentColor"
                        fillOpacity={si === 0 ? 0.08 : 0.04}
                        stroke="currentColor"
                        strokeOpacity={inkOf(si)}
                        strokeWidth={1.75}
                        strokeLinejoin="round"
                        strokeLinecap="round"
                        strokeDasharray={dashes[si]}
                        initial={false}
                        animate={{ d: drawn ? shape.d : shape.d0 }}
                        transition={reduce ? { duration: 0 } : settled ? { duration: 0.3, ease: ease.inOut } : { duration: 0.34, ease: ease.out, delay: si * 0.03 }}
                      />
                      {shape.pts.map((p, i) => (
                        <motion.path
                          key={i}
                          d={markerPath(markers[si], active === i ? 4 : 3)}
                          fill="currentColor"
                          fillOpacity={Math.max(inkOf(si), 0.55)}
                          className="stroke-raised"
                          strokeWidth={1.25}
                          initial={false}
                          animate={{ x: p.x, y: p.y, opacity: drawn ? 1 : 0 }}
                          transition={
                            reduce
                              ? { duration: 0 }
                              : settled
                                ? { duration: 0.3, ease: ease.inOut }
                                : { x: { duration: 0 }, y: { duration: 0 }, opacity: { duration: 0.15, delay: 0.26 } }
                          }
                        />
                      ))}
                    </g>
                  );
                })}
            </svg>

            {/* Text is HTML so it wraps and inherits the type. Each label grows away from the plot, never across it or off the edge. */}
            <div aria-hidden className="pointer-events-none absolute inset-0 text-[11.5px] leading-[14px]">
              {ok &&
                R >= 70 &&
                g.rings.map((ring, k) => (
                  <span key={k} className="absolute -translate-y-1/2 pl-1 text-[10px] text-fg-4 tabular" style={{ left: cx, top: cy - ring.r }}>
                    {fmt(ring.value)}
                  </span>
                ))}
              {ok &&
                names.map((name, i) => {
                  const p = g.at(i, R + 10);
                  const c = dirs[i].cos;
                  const middle = Math.abs(c) < 0.2;
                  return (
                    <span
                      key={i}
                      className={cn("absolute line-clamp-2 transition-colors duration-150", active === i ? "text-fg" : "text-fg-2", middle ? "text-center" : c > 0 ? "text-left" : "text-right")}
                      style={{
                        left: middle ? p.x : c > 0 ? p.x : undefined,
                        right: !middle && c < 0 ? width - p.x : undefined,
                        top: p.y,
                        maxWidth: middle ? Math.min(width, 160) : c > 0 ? Math.max(0, width - p.x) : Math.max(0, p.x),
                        translate: `${middle ? "-50%" : "0"} ${middle ? (dirs[i].sin < 0 ? "-100%" : "0") : "-50%"}`,
                      }}
                    >
                      {name}
                    </span>
                  );
                })}
            </div>

            {(empty || skeleton) && (
              <div className="absolute inset-0 grid place-items-center text-[12.5px] text-fg-3" role={empty ? "status" : undefined}>
                {empty ? <span className="rounded-md bg-raised px-2 py-1">{emptyLabel}</span> : <span className="sr-only">Loading chart</span>}
              </div>
            )}

            <AnimatePresence>
              {active != null && (
                <motion.div
                  key="tip"
                  className="pointer-events-none absolute z-(--z-tooltip)"
                  style={{ left: tipLeft, top: tipTop, x: tipX, y: tipY }}
                  initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  transition={{ duration: 0.14, ease: ease.out }}
                >
                  <div className="min-w-[148px] max-w-[172px] rounded-lg border border-line-2 bg-raised px-2.5 py-2 shadow-pop">
                    <div className="mb-1.5 truncate text-[11.5px] text-fg-2">{names[active]}</div>
                    <div className="flex flex-col gap-1">
                      {series.map((s, si) => (
                        <div key={s.key} className="flex items-center gap-2 text-[12px]">
                          <Key index={si} className={s.className} size={16} />
                          <span className="min-w-0 flex-1 truncate text-fg-2">{s.label}</span>
                          <span className="pl-2 font-medium text-fg tabular">{fmt(g.values[si][active])}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {ok && (
        <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Axis</th>
              {series.map((s) => (
                <th key={s.key} scope="col">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {names.map((name, i) => (
              <tr key={i}>
                <th scope="row">{name}</th>
                {series.map((s, si) => (
                  <td key={s.key}>{fmt(g.values[si][i])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
