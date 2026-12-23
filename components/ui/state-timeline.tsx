"use client";
import { animate, AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { memo, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ease, spring } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

const noop = () => () => {};
function useLocale(locale?: string) {
  const detected = useSyncExternalStore(noop, () => Intl.DateTimeFormat().resolvedOptions().locale, () => "en-US");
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

/* -------------------------------------------------------------------------------------------------
 * States and their arithmetic
 * -----------------------------------------------------------------------------------------------*/

export type StateTimelineDate = Date | number | string;

export type StateDef = {
  key: string;
  label: string;
  /** The second cue beside ink: a flat fill, diagonal hatch, knocked-out cross hatch, or dots. */
  pattern?: "solid" | "hatch" | "cross" | "dots";
  /** Ink strength, 0 to 1. */
  ink?: number;
  /** Semantic tone, for faults only. */
  tone?: "neutral" | "danger" | "warning";
  /** How the state counts toward availability: up time, down time, or left out of the sum (planned stops). */
  counts?: "up" | "down" | "excluded";
};

/** The usual machine states. Pass your own list to rename, reorder or add to them. */
export const machineStates: StateDef[] = [
  { key: "running", label: "Running", pattern: "solid", ink: 0.82, counts: "up" },
  { key: "idle", label: "Idle", pattern: "solid", ink: 0.2, counts: "down" },
  { key: "setup", label: "Setup", pattern: "hatch", ink: 0.6, counts: "down" },
  { key: "down", label: "Down", pattern: "cross", ink: 1, tone: "danger", counts: "down" },
  { key: "planned", label: "Planned stop", pattern: "dots", ink: 0.5, counts: "excluded" },
];

export type StateSegment = { state: string; start: StateTimelineDate; end: StateTimelineDate; /** A line for the tooltip: the alarm, the job, the reason code. */ note?: string };
export type StateRow = { id: string; label: string; segments: StateSegment[] };
export type StateRange = [start: number, end: number];

const ms = (d: StateTimelineDate) => (d instanceof Date ? d.getTime() : typeof d === "number" ? d : new Date(d).getTime());

/** Time in each state inside a window, and availability: up time over up plus down time. */
export function summarizeStates(segments: StateSegment[], states: StateDef[] = machineStates, range?: StateRange) {
  const durations: Record<string, number> = {};
  let up = 0;
  let down = 0;
  for (const s of segments) {
    const a = Math.max(ms(s.start), range?.[0] ?? -Infinity);
    const b = Math.min(ms(s.end), range?.[1] ?? Infinity);
    if (!(b > a)) continue;
    durations[s.state] = (durations[s.state] ?? 0) + (b - a);
    const counts = states.find((d) => d.key === s.state)?.counts ?? "excluded";
    if (counts === "up") up += b - a;
    else if (counts === "down") down += b - a;
  }
  return { durations, availability: up + down > 0 ? up / (up + down) : null };
}

export function formatDuration(msec: number) {
  const s = Math.round(msec / 1000);
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  return h < 48 ? `${h}h${m % 60 ? ` ${m % 60}m` : ""}` : `${Math.floor(h / 24)}d${h % 24 ? ` ${h % 24}h` : ""}`;
}

const TONE = {
  neutral: { fill: "fill-fg", stroke: "stroke-fg" },
  danger: { fill: "fill-danger", stroke: "stroke-danger" },
  warning: { fill: "fill-warning", stroke: "stroke-warning" },
};
const UNKNOWN: StateDef = { key: "", label: "Unknown", pattern: "solid", ink: 0.1 };
const STEPS = [1, 5, 15, 30, 60, 120, 180, 360, 720, 1440, 2880, 10080].map((m) => m * 60_000);
const GAP = 6;
// Seconds only appear when a segment doesn't start and end on the minute.
const whole = (sg: { s: number; e: number }) => sg.s % 60_000 === 0 && sg.e % 60_000 === 0;
const AXIS = 22;

type Seg = { s: number; e: number; state: string; note?: string };

/** A swatch or a band paints with a flat fill or one of the patterns defined once per chart. */
function paint(def: StateDef, uid: string) {
  const tone = TONE[def.tone ?? "neutral"];
  return def.pattern && def.pattern !== "solid" ? { fill: `url(#${uid}-${def.key})` } : { className: tone.fill, fillOpacity: def.ink ?? 0.8 };
}

function Patterns({ states, uid }: { states: StateDef[]; uid: string }) {
  return (
    <defs>
      {states.map((d) => {
        const tone = TONE[d.tone ?? "neutral"];
        const ink = d.ink ?? 0.8;
        if (d.pattern === "hatch")
          return (
            <pattern key={d.key} id={`${uid}-${d.key}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="5" height="5" className={tone.fill} fillOpacity={ink * 0.22} />
              <line x1="1" x2="1" y1="0" y2="5" className={tone.stroke} strokeOpacity={ink} strokeWidth="1.5" />
            </pattern>
          );
        if (d.pattern === "cross")
          return (
            <pattern key={d.key} id={`${uid}-${d.key}`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="5" height="5" className={tone.fill} fillOpacity={ink} />
              <path d="M0 2.5H5M2.5 0V5" className="stroke-raised" strokeOpacity="0.55" strokeWidth="1" />
            </pattern>
          );
        if (d.pattern === "dots")
          return (
            <pattern key={d.key} id={`${uid}-${d.key}`} width="4" height="4" patternUnits="userSpaceOnUse">
              <rect width="4" height="4" className={tone.fill} fillOpacity={ink * 0.16} />
              <circle cx="2" cy="2" r="0.8" className={tone.fill} fillOpacity={ink} />
            </pattern>
          );
        return null;
      })}
    </defs>
  );
}

// One row of bands. Memoized on plain values, so pointing at a segment never re-renders the rects.
const Band = memo(function Band({ segs, v0, v1, plotW, y, h, states, uid }: { segs: Seg[]; v0: number; v1: number; plotW: number; y: number; h: number; states: StateDef[]; uid: string }) {
  const k = plotW / (v1 - v0 || 1);
  return (
    <g>
      <rect x={0} y={y} width={plotW} height={h} rx={2} className="fill-fg/[0.04]" />
      {segs.map((sg, i) => {
        if (sg.e <= v0 || sg.s >= v1) return null;
        const x = Math.max(0, (sg.s - v0) * k);
        const w = Math.min(plotW, (sg.e - v0) * k) - x;
        const def = states.find((d) => d.key === sg.state) ?? UNKNOWN;
        return <rect key={i} x={x} y={y} width={Math.max(0.75, w)} height={h} {...paint(def, uid)} />;
      })}
    </g>
  );
});

export type StateTimelineProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** One row per machine or asset. Segments may leave gaps; a gap reads as no data. */
  rows: StateRow[];
  /** What each state key means and how it is drawn. */
  states?: StateDef[];
  /** Names the chart for screen readers. */
  label: string;
  /** The visible window in epoch milliseconds (controlled). null shows everything. */
  range?: StateRange | null;
  defaultRange?: StateRange | null;
  onRangeChange?: (range: StateRange | null) => void;
  /** The full extent. Defaults to the earliest start and latest end in the data. */
  from?: StateTimelineDate;
  to?: StateTimelineDate;
  /** Drag across the bands to zoom into that window. */
  brush?: boolean;
  /** IANA zone for the axis and tooltip. */
  timeZone?: string;
  locale?: string;
  /** Band height in pixels. */
  rowHeight?: number;
  /** Availability per row at the right, for the visible window. */
  summary?: boolean;
  /** The key above the bands. */
  legend?: boolean;
  loading?: boolean;
  emptyLabel?: string;
  /** Wipe the bands in the first time the chart scrolls into view. */
  animated?: boolean;
};

export function StateTimeline({
  rows,
  states = machineStates,
  label,
  range: rangeProp,
  defaultRange = null,
  onRangeChange,
  from,
  to,
  brush = true,
  timeZone = "UTC",
  locale: localeProp,
  rowHeight = 22,
  summary = true,
  legend = true,
  loading = false,
  emptyLabel = "No state history for this period",
  animated = true,
  className,
  ...rest
}: StateTimelineProps) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const descId = useId();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.35 });
  const drawn = !animated || inView;
  const [range, setRange] = useControllableState<StateRange | null>({ value: rangeProp, defaultValue: defaultRange, onChange: onRangeChange });
  const [active, setActive] = useState<{ row: number; seg: number } | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const [brushing, setBrushing] = useState(false);

  const parsed = useMemo(
    () => rows.map((r) => r.segments.map((s): Seg => ({ s: ms(s.start), e: ms(s.end), state: s.state, note: s.note })).filter((s) => s.e > s.s).sort((a, b) => a.s - b.s)),
    [rows],
  );
  const fromMs = from != null ? ms(from) : null;
  const toMs = to != null ? ms(to) : null;
  const domain = useMemo<StateRange>(() => {
    const all = parsed.flat();
    const a = fromMs ?? (all.length ? Math.min(...all.map((s) => s.s)) : 0);
    const b = toMs ?? (all.length ? Math.max(...all.map((s) => s.e)) : 3_600_000);
    return [a, Math.max(b, a + 1000)];
  }, [parsed, fromMs, toMs]);
  const v0 = range ? Math.max(domain[0], Math.min(range[0], range[1])) : domain[0];
  const v1 = range ? Math.min(domain[1], Math.max(range[0], range[1])) : domain[1];
  const zoomed = range != null && (v0 > domain[0] || v1 < domain[1]);

  const n = rows.length;
  const narrow = width > 0 && width < 420;
  const labelW = n ? Math.min(narrow ? 64 : 128, Math.max(...rows.map((r) => r.label.length)) * 6.8 + 14) : 0;
  const sumW = summary && n ? 44 : 0;
  const plotW = Math.max(0, width - labelW - sumW);
  const count = n || (loading ? 4 : 0);
  const bodyH = count ? count * rowHeight + (count - 1) * GAP : 96;
  const rowY = (i: number) => i * (rowHeight + GAP);
  const tX = (t: number) => ((t - v0) / (v1 - v0 || 1)) * plotW;
  const tAt = (px: number) => v0 + (Math.min(plotW, Math.max(0, px)) / (plotW || 1)) * (v1 - v0);

  const fmts = useMemo(() => {
    const clock = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone });
    const secs = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23", timeZone });
    const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone });
    const full = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone, timeZoneName: "short" });
    const zone = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "short" }).formatToParts(0).find((p) => p.type === "timeZoneName")?.value ?? timeZone;
    const pct = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
    return { clock, secs, day, full, zone, pct };
  }, [locale, timeZone]);

  // Ticks land on round wall-clock times in the chart's zone, as many as fit 72px apart.
  const ticks = useMemo(() => {
    if (!plotW) return [];
    const spanMs = v1 - v0;
    const step = STEPS.find((s) => (spanMs / s) * 72 <= plotW) ?? STEPS[STEPS.length - 1];
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(v0).map((x) => [x.type, x.value]));
    const offset = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(v0 / 1000) * 1000;
    const out: { t: number; text: string }[] = [];
    for (let t = Math.ceil((v0 + offset) / step) * step - offset; t <= v1; t += step) {
      const midnight = (t + offset) % 86_400_000 === 0;
      out.push({ t, text: step >= 86_400_000 || (midnight && spanMs > 86_400_000) ? fmts.day.format(t) : step < 60_000 * 5 && spanMs < 60_000 * 10 ? fmts.secs.format(t) : fmts.clock.format(t) });
    }
    return out;
  }, [v0, v1, plotW, timeZone, fmts]);

  const stats = useMemo(() => rows.map((r) => summarizeStates(r.segments, states, [v0, v1])), [rows, states, v0, v1]);
  const defOf = (key: string) => states.find((d) => d.key === key) ?? { ...UNKNOWN, label: key };
  const visible = (ri: number) => parsed[ri]?.map((s, i) => (s.e > v0 && s.s < v1 ? i : -1)).filter((i) => i >= 0) ?? [];
  const segAt = (ri: number, t: number) => {
    const segs = parsed[ri];
    if (!segs) return -1;
    let lo = 0;
    let hi = segs.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (segs[mid].e <= t) lo = mid + 1;
      else if (segs[mid].s > t) hi = mid - 1;
      else return mid;
    }
    return -1;
  };

  const cur = active && parsed[active.row]?.[active.seg] ? { ...parsed[active.row][active.seg], row: active.row } : null;
  const describe = (ri: number, sg: Seg) =>
    `${rows[ri].label}: ${defOf(sg.state).label}, ${fmts.full.format(sg.s)} to ${fmts.full.format(sg.e)}, ${formatDuration(sg.e - sg.s)}${sg.note ? `. ${sg.note}` : ""}`;

  // Tooltip and brush are motion values: they track the pointer without a render per frame.
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const tipShift = useTransform(tx, (x) => `${-Math.min(1, Math.max(0, x / (plotW || 1))) * 100}%`);
  const bx = useMotionValue(0);
  const bw = useMotionValue(0);
  const showing = useRef(false);
  const drag = useRef<{ x: number; id: number; moved: boolean } | null>(null);
  const point = (ri: number, si: number, px: number, instant: boolean) => {
    const y = rowY(ri);
    if (instant || !showing.current || reduce) {
      tx.jump(px);
      ty.jump(y);
    } else {
      tx.set(px);
      animate(ty, y, spring.follow);
    }
    showing.current = true;
    if (active?.row !== ri || active?.seg !== si) setActive({ row: ri, seg: si });
  };
  const hide = () => {
    showing.current = false;
    setActive(null);
  };
  const local = (e: React.PointerEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  const hit = (e: React.PointerEvent) => {
    const { x, y } = local(e);
    const ri = Math.floor((y + GAP / 2) / (rowHeight + GAP));
    if (ri < 0 || ri >= n || x < 0 || x > plotW) return null;
    const si = segAt(ri, tAt(x));
    return si < 0 ? null : { ri, si, x };
  };

  const zoomTo = (a: number, b: number) => {
    const lo = Math.max(domain[0], Math.min(a, b));
    const hi = Math.min(domain[1], Math.max(a, b));
    if (hi - lo < 60_000) return null;
    setRange(lo <= domain[0] && hi >= domain[1] ? null : [lo, hi]);
    return [lo, hi] as const;
  };
  const focusSeg = (ri: number, si: number) => {
    const sg = parsed[ri][si];
    point(ri, si, tX(Math.min(v1, Math.max(v0, (Math.max(sg.s, v0) + Math.min(sg.e, v1)) / 2))), true);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!n) return;
    if (e.key === "Escape") {
      if (active) hide();
      else if (zoomed) setRange(null);
      return;
    }
    if (e.key === "0" && zoomed) {
      hide();
      return setRange(null);
    }
    const at = active ?? { row: 0, seg: visible(0)[0] ?? 0 };
    if (e.key === "+" || e.key === "=" || e.key === "-") {
      const sg = parsed[at.row]?.[at.seg];
      const mid = sg ? (Math.max(sg.s, v0) + Math.min(sg.e, v1)) / 2 : (v0 + v1) / 2;
      const half = ((v1 - v0) * (e.key === "-" ? 2 : 0.5)) / 2;
      e.preventDefault();
      const next = zoomTo(mid - half, mid + half);
      // The segment being read stays marked; its tooltip moves to where it now sits.
      if (next && active) tx.jump(((mid - next[0]) / (next[1] - next[0])) * plotW);
      return;
    }
    const list = visible(at.row);
    const pos = list.indexOf(at.seg);
    let row = at.row;
    let seg: number | undefined;
    if (e.key === "ArrowRight") seg = list[Math.min(list.length - 1, pos + 1)];
    else if (e.key === "ArrowLeft") seg = list[Math.max(0, pos - 1)];
    else if (e.key === "Home") seg = list[0];
    else if (e.key === "End") seg = list[list.length - 1];
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      row = Math.min(n - 1, Math.max(0, at.row + (e.key === "ArrowDown" ? 1 : -1)));
      const sg = parsed[at.row]?.[at.seg];
      const t = sg ? (Math.max(sg.s, v0) + Math.min(sg.e, v1)) / 2 : v0;
      const same = segAt(row, t);
      // Stay at the same moment when the next row has a segment there, else take its nearest.
      seg = same >= 0 ? same : visible(row).reduce((best, i) => (best < 0 || Math.abs(parsed[row][i].s - t) < Math.abs(parsed[row][best].s - t) ? i : best), -1);
    } else return;
    e.preventDefault();
    if (seg == null || seg < 0) return;
    setKeyboard(true);
    focusSeg(row, seg);
  };

  const empty = !loading && n === 0;
  const skeleton = loading && n === 0;
  const totalH = bodyH + AXIS;

  return (
    <div
      ref={root}
      data-slot="state-timeline"
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      data-zoomed={zoomed || undefined}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 flex-col gap-2 text-fg", className)}
      {...rest}
    >
      {(legend || brush) && n > 0 && (
        <div className="flex min-h-7 items-start justify-between gap-3">
          {legend ? (
            <ul aria-label="Legend" className="flex flex-wrap items-center gap-x-3.5 gap-y-1 py-1 text-[11.5px] text-fg-2">
              {states.map((d) => (
                <li key={d.key} className="flex items-center gap-1.5">
                  <svg width="12" height="8" aria-hidden className="shrink-0 overflow-hidden rounded-[2px]">
                    <rect width="12" height="8" {...paint(d, uid)} />
                  </svg>
                  {d.label}
                </li>
              ))}
            </ul>
          ) : (
            <span />
          )}
          {zoomed && (
            <button
              type="button"
              onClick={() => setRange(null)}
              className="h-7 shrink-0 rounded-md border border-line-2 bg-raised px-2 text-[12px] text-fg-2 shadow-[var(--shadow)] outline-none transition-[background-color,border-color,color,scale] duration-150 hover:border-fg-4 hover:text-fg focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3 active:scale-[0.97]"
            >
              Reset zoom
            </button>
          )}
        </div>
      )}

      <div ref={measure} className="relative w-full" style={{ height: totalH }}>
        {width > 0 && (
          <>
            {/* Row names and the per-row summary sit outside the plot, in HTML, so they truncate and align. */}
            {rows.map((r, i) => (
              <div key={r.id} className="absolute left-0 flex items-center" style={{ top: rowY(i), height: rowHeight, width }}>
                <span className={cn("truncate pr-2.5 font-mono text-[11.5px] transition-colors duration-150", active?.row === i ? "text-fg" : "text-fg-2")} style={{ width: labelW }}>
                  {r.label}
                </span>
                {summary && (
                  <span className="ml-auto text-right font-mono text-[11.5px] text-fg tabular" style={{ width: sumW }}>
                    {stats[i].availability == null ? "–" : fmts.pct.format(stats[i].availability)}
                  </span>
                )}
              </div>
            ))}

            <div
              role={n ? "application" : undefined}
              aria-roledescription={n ? "state timeline" : undefined}
              aria-label={n ? label : undefined}
              aria-describedby={n ? descId : undefined}
              tabIndex={n ? 0 : undefined}
              className={cn(
                "absolute top-0 touch-pan-y select-none rounded-[3px] outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-[5px] focus-visible:outline-fg-3",
                brush && n > 0 && "cursor-crosshair",
              )}
              style={{ left: labelW, width: plotW, height: bodyH }}
              onKeyDown={onKey}
              onFocus={(e) => {
                if (!n || !e.currentTarget.matches(":focus-visible")) return;
                const first = visible(0)[0];
                if (first == null) return;
                setKeyboard(true);
                focusSeg(active?.row ?? 0, active?.seg ?? first);
              }}
              onBlur={() => {
                setKeyboard(false);
                hide();
              }}
              onPointerDown={(e) => {
                if (!n || (e.pointerType === "mouse" && e.button !== 0)) return;
                setKeyboard(false);
                const { x } = local(e);
                if (brush) {
                  drag.current = { x, id: e.pointerId, moved: false };
                  e.currentTarget.setPointerCapture(e.pointerId);
                }
                if (e.pointerType !== "mouse") {
                  const h = hit(e);
                  if (h) point(h.ri, h.si, h.x, true);
                  else hide();
                }
              }}
              onPointerMove={(e) => {
                if (!n) return;
                const d = drag.current;
                if (d && d.id === e.pointerId) {
                  const x = Math.min(plotW, Math.max(0, local(e).x));
                  if (!d.moved && Math.abs(x - d.x) > 4) {
                    d.moved = true;
                    setBrushing(true);
                    hide();
                  }
                  if (d.moved) {
                    bx.set(Math.min(x, d.x));
                    bw.set(Math.abs(x - d.x));
                  }
                  return;
                }
                if (e.pointerType !== "mouse") return;
                const h = hit(e);
                if (h) point(h.ri, h.si, h.x, false);
                else if (active && !keyboard) hide();
              }}
              onPointerUp={(e) => {
                const d = drag.current;
                drag.current = null;
                if (!d) return;
                if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
                if (!d.moved) return;
                setBrushing(false);
                const x = Math.min(plotW, Math.max(0, local(e).x));
                if (Math.abs(x - d.x) >= 6) zoomTo(tAt(Math.min(x, d.x)), tAt(Math.max(x, d.x)));
              }}
              onPointerCancel={() => {
                drag.current = null;
                setBrushing(false);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse" && !keyboard && !drag.current) hide();
              }}
              onDoubleClick={() => zoomed && setRange(null)}
            >
              <span id={descId} className="sr-only">
                {n} rows from {fmts.full.format(v0)} to {fmts.full.format(v1)}. Left and Right move between segments, Up and Down between rows, plus and minus zoom, zero resets.
              </span>
              <svg aria-hidden width={plotW} height={bodyH} className={cn("block overflow-visible transition-opacity duration-200", loading && n > 0 && "opacity-50")}>
                <Patterns states={states} uid={uid} />
                <clipPath id={`${uid}-wipe`}>
                  <motion.rect x={0} y={-2} height={bodyH + 4} initial={false} animate={{ width: drawn ? plotW : 0 }} transition={{ duration: reduce ? 0 : 0.35, ease: ease.outQuart }} />
                </clipPath>
                {ticks.map((t) => (
                  <line key={t.t} x1={Math.round(tX(t.t)) + 0.5} x2={Math.round(tX(t.t)) + 0.5} y1={-3} y2={bodyH + 5} className="stroke-line" strokeWidth={1} />
                ))}
                {skeleton &&
                  Array.from({ length: count }, (_, i) => <rect key={i} x={0} y={rowY(i)} width={plotW} height={rowHeight} rx={2} className="fill-fg/[0.06] motion-safe:animate-pulse-soft" />)}
                <g clipPath={`url(#${uid}-wipe)`}>
                  {parsed.map((segs, i) => (
                    <Band key={rows[i].id} segs={segs} v0={v0} v1={v1} plotW={plotW} y={rowY(i)} h={rowHeight} states={states} uid={uid} />
                  ))}
                </g>
                {/* The mark on the segment being read: an outline in the surface color, then one in ink. */}
                {cur && (
                  <g>
                    <rect
                      x={Math.max(0, tX(cur.s)) - 1}
                      y={rowY(cur.row) - 1}
                      width={Math.max(2.5, Math.min(plotW, tX(cur.e)) - Math.max(0, tX(cur.s)) + 2)}
                      height={rowHeight + 2}
                      rx={2}
                      fill="none"
                      className="stroke-raised"
                      strokeWidth={3}
                    />
                    <rect
                      x={Math.max(0, tX(cur.s)) - 1.5}
                      y={rowY(cur.row) - 1.5}
                      width={Math.max(3, Math.min(plotW, tX(cur.e)) - Math.max(0, tX(cur.s)) + 3)}
                      height={rowHeight + 3}
                      rx={2.5}
                      fill="none"
                      className="stroke-fg"
                      strokeWidth={1.25}
                    />
                  </g>
                )}
                {brushing && <motion.rect y={-3} height={bodyH + 6} rx={2} className="fill-fg/[0.12] stroke-fg-3" strokeWidth={1} style={{ x: bx, width: bw }} />}
              </svg>

              <AnimatePresence>
                {cur && !brushing && (
                  <motion.div
                    key="tip"
                    aria-hidden
                    className="pointer-events-none absolute left-0 top-0 z-(--z-tooltip)"
                    style={{ x: tx, y: ty }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, transition: { duration: 0.08 } }}
                    transition={{ duration: 0.12, ease: ease.out }}
                  >
                    <motion.div className="-translate-y-full pb-2" style={{ x: tipShift }}>
                      <div className="w-max min-w-[168px] max-w-64 rounded-lg border border-line-2 bg-raised px-2.5 py-2 text-[12px] shadow-pop">
                        <div className="flex items-center gap-2">
                          <svg width="12" height="8" aria-hidden className="shrink-0 overflow-hidden rounded-[2px]">
                            <rect width="12" height="8" {...paint(defOf(cur.state), uid)} />
                          </svg>
                          <span className={cn("flex-1 font-medium", defOf(cur.state).tone === "danger" ? "text-danger" : defOf(cur.state).tone === "warning" ? "text-warning" : "text-fg")}>{defOf(cur.state).label}</span>
                          <span className="pl-3 font-mono text-[11px] text-fg-3">{rows[cur.row].label}</span>
                        </div>
                        <div className="mt-1.5 flex flex-col gap-1">
                          <div className="flex items-center gap-3 whitespace-nowrap">
                            <span className="flex-1 text-fg-2">Start</span>
                            <span className="text-fg tabular">{(whole(cur) ? fmts.clock : fmts.secs).format(cur.s)}</span>
                          </div>
                          <div className="flex items-center gap-3 whitespace-nowrap">
                            <span className="flex-1 text-fg-2">End</span>
                            <span className="text-fg tabular">{(whole(cur) ? fmts.clock : fmts.secs).format(cur.e)}</span>
                          </div>
                          <div className="flex items-center gap-3 whitespace-nowrap">
                            <span className="flex-1 text-fg-2">Duration</span>
                            <span className="font-medium text-fg tabular">{formatDuration(cur.e - cur.s)}</span>
                          </div>
                        </div>
                        {cur.note && <div className="mt-1.5 border-t border-line pt-1.5 leading-4 text-fg-3">{cur.note}</div>}
                      </div>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Axis: wall-clock ticks under the bands, the zone at the left, the summary's name at the right. */}
            <div aria-hidden className="pointer-events-none absolute text-2xs text-fg-3 tabular" style={{ left: labelW, top: bodyH + 8, width: plotW }}>
              {ticks.map((t) => (
                <span key={t.t} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: tX(t.t) }}>
                  {t.text}
                </span>
              ))}
            </div>
            {n > 0 && (
              <>
                <span aria-hidden className="absolute left-0 truncate pr-2 font-mono text-[10.5px] text-fg-4" style={{ top: bodyH + 8, width: labelW }}>
                  {fmts.zone}
                </span>
                {summary && (
                  <span aria-hidden className="absolute right-0 text-right text-2xs text-fg-4" style={{ top: bodyH + 8, width: sumW }}>
                    Avail.
                  </span>
                )}
              </>
            )}

            {(empty || skeleton) && (
              <div className="absolute inset-x-0 top-0 grid place-items-center text-[12.5px] text-fg-3" style={{ height: bodyH }} role={empty ? "status" : undefined}>
                {empty ? emptyLabel : <span className="sr-only">Loading state history</span>}
              </div>
            )}
          </>
        )}
      </div>

      <span role="status" aria-live="polite" className="sr-only">
        {keyboard && cur ? describe(cur.row, cur) : ""}
      </span>

      {/* Time in each state per row. Listing every segment would bury the answer in thousands of rows. */}
      {n > 0 && (
        <div className="sr-only">
        <table>
          <caption>
            {label}, {fmts.full.format(v0)} to {fmts.full.format(v1)}
          </caption>
          <thead>
            <tr>
              <th scope="col">Asset</th>
              {states.map((d) => (
                <th key={d.key} scope="col">
                  {d.label}
                </th>
              ))}
              <th scope="col">Availability</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id}>
                <th scope="row">{r.label}</th>
                {states.map((d) => (
                  <td key={d.key}>{formatDuration(stats[i].durations[d.key] ?? 0)}</td>
                ))}
                <td>{stats[i].availability == null ? "No data" : fmts.pct.format(stats[i].availability)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
