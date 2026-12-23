"use client";
import { animate, AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
 * Days. A schedule is planned in whole calendar days, so every date becomes a day number
 * (days since 1970-01-01) in the chart's time zone and the geometry is integer arithmetic.
 * -----------------------------------------------------------------------------------------------*/

export type GanttDate = Date | number | string;

const DAY = 86_400_000;
const zoneFormats = new Map<string, Intl.DateTimeFormat>();

/** The calendar day a moment falls on in `timeZone`, as days since the epoch. "2026-11-03" is taken as written. */
export function toDay(input: GanttDate, timeZone = "UTC"): number {
  if (typeof input === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input)) return Date.UTC(+input.slice(0, 4), +input.slice(5, 7) - 1, +input.slice(8, 10)) / DAY;
  const date = input instanceof Date ? input : new Date(input);
  let f = zoneFormats.get(timeZone);
  if (!f) zoneFormats.set(timeZone, (f = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" })));
  const p = Object.fromEntries(f.formatToParts(date).map((x) => [x.type, x.value]));
  return Date.UTC(+p.year, +p.month - 1, +p.day) / DAY;
}
const weekday = (day: number) => (((day + 4) % 7) + 7) % 7; // 0 is Sunday
const monthStart = (day: number, add = 0) => {
  const d = new Date(day * DAY);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + add, 1) / DAY;
};

/* -------------------------------------------------------------------------------------------------
 * Tasks
 * -----------------------------------------------------------------------------------------------*/

export type GanttTask = {
  id: string;
  name: string;
  /** First day of work. Groups may leave dates out and take them from their children. */
  start?: GanttDate;
  /** Last day of work, inclusive. */
  end?: GanttDate;
  /** 0 to 1. Groups default to their children's progress, weighted by duration. */
  progress?: number;
  /** The id of the task this one sits under. */
  parent?: string;
  /** A single date drawn as a diamond: a gate, a delivery, a release. */
  milestone?: boolean;
  /** Ids of tasks that must finish before this one starts. */
  dependsOn?: string[];
  /** The approved plan, drawn as a thin bar under the actual. */
  baseline?: { start: GanttDate; end: GanttDate };
  /** WBS code. Defaults to the outline number: 1, 1.1, 1.2. */
  code?: string;
  /** Who or which crew owns it. Shown in the tooltip. */
  owner?: string;
};

export type GanttScale = "day" | "week" | "month";

export type GanttRow = {
  task: GanttTask;
  depth: number;
  code: string;
  group: boolean;
  start: number;
  end: number;
  progress: number;
  baseline: { start: number; end: number } | null;
  /** Ids of every ancestor, nearest last. */
  path: string[];
};

/** Flattens the parent links into outline order and resolves each task to day numbers. */
export function buildGanttRows(tasks: GanttTask[], timeZone = "UTC"): GanttRow[] {
  const ids = new Set(tasks.map((t) => t.id));
  const kids = new Map<string, GanttTask[]>();
  const roots: GanttTask[] = [];
  for (const t of tasks) {
    if (t.parent && ids.has(t.parent) && t.parent !== t.id) kids.set(t.parent, [...(kids.get(t.parent) ?? []), t]);
    else roots.push(t);
  }
  const out: GanttRow[] = [];
  const walk = (t: GanttTask, depth: number, code: string, path: string[]): GanttRow => {
    const children = kids.get(t.id) ?? [];
    const row: GanttRow = { task: t, depth, code: t.code ?? code, group: children.length > 0, start: NaN, end: NaN, progress: t.progress ?? 0, baseline: null, path };
    out.push(row);
    const below = children.map((c, i) => walk(c, depth + 1, `${code}.${i + 1}`, [...path, t.id]));
    const own0 = t.start != null ? toDay(t.start, timeZone) : t.end != null ? toDay(t.end, timeZone) : NaN;
    const own1 = t.end != null ? toDay(t.end, timeZone) : own0;
    const dated = below.filter((b) => Number.isFinite(b.start));
    row.start = Number.isFinite(own0) ? own0 : Math.min(...dated.map((b) => b.start));
    row.end = Number.isFinite(own1) ? Math.max(own1, row.start) : Math.max(...dated.map((b) => b.end));
    if (t.milestone) row.end = row.start;
    if (t.baseline) row.baseline = { start: toDay(t.baseline.start, timeZone), end: toDay(t.baseline.end, timeZone) };
    if (t.progress == null && dated.length) {
      const leaves = dated.filter((b) => !b.task.milestone);
      const span = leaves.reduce((s, b) => s + (b.end - b.start + 1), 0);
      row.progress = span ? leaves.reduce((s, b) => s + b.progress * (b.end - b.start + 1), 0) / span : 0;
    }
    return row;
  };
  roots.forEach((t, i) => walk(t, 0, String(i + 1), []));
  return out.filter((r) => Number.isFinite(r.start) && Number.isFinite(r.end));
}

export type GanttChartProps = Omit<React.ComponentProps<"div">, "children"> & {
  tasks: GanttTask[];
  /** Names the chart for screen readers. */
  label: string;
  /** How much time a pixel covers: a column per day, per week or per month. */
  scale?: GanttScale;
  /** Ids of collapsed groups (controlled). */
  collapsed?: string[];
  defaultCollapsed?: string[];
  onCollapsedChange?: (collapsed: string[]) => void;
  /** Where the today line sits. Defaults to the current date; null hides it. */
  today?: GanttDate | null;
  /** Fix the visible range instead of fitting it to the tasks. */
  from?: GanttDate;
  to?: GanttDate;
  /** IANA zone the dates are read in. */
  timeZone?: string;
  locale?: string;
  /** Days of the week shaded as non-working, 0 for Sunday. */
  weekend?: number[];
  /** The first day of a week column, 0 for Sunday. */
  weekStartsOn?: number;
  /** Width of the pinned task column in pixels. Narrow containers get a slimmer one. */
  taskColumnWidth?: number;
  /** Caps the height; the header stays pinned while the rows scroll. */
  maxHeight?: number;
  /** Bars and names become pressable. */
  onTaskClick?: (task: GanttTask) => void;
  loading?: boolean;
  emptyLabel?: string;
  /** Draw the bars in the first time the chart scrolls into view. */
  animated?: boolean;
};

const WEEKEND = [0, 6];
const ROW = 32;
const HEAD = 44;
const DAY_WIDTH: Record<GanttScale, number> = { day: 28, week: 14, month: 5 };

export function GanttChart({
  tasks,
  label,
  scale = "week",
  collapsed: collapsedProp,
  defaultCollapsed = [],
  onCollapsedChange,
  today: todayProp,
  from,
  to,
  timeZone = "UTC",
  locale: localeProp,
  weekend = WEEKEND,
  weekStartsOn = 1,
  taskColumnWidth,
  maxHeight,
  onTaskClick,
  loading = false,
  emptyLabel = "No tasks scheduled",
  animated = true,
  className,
  ...rest
}: GanttChartProps) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement | null>(null);
  const [measure, width] = useWidth();
  const inView = useInView(root, { once: true, amount: 0.2 });
  const drawn = !animated || inView;
  const [collapsed, setCollapsed] = useControllableState({ value: collapsedProp, defaultValue: defaultCollapsed, onChange: onCollapsedChange });
  const [active, setActive] = useState<string | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [rover, setRover] = useState<string | null>(null);
  const tooltipId = useId();

  // The clock is only read on the client, so the server and the first paint agree.
  const nowDay = useSyncExternalStore(noop, () => toDay(Date.now(), timeZone), () => null);
  const today = todayProp === null ? null : todayProp !== undefined ? toDay(todayProp, timeZone) : nowDay;

  const all = useMemo(() => buildGanttRows(tasks, timeZone), [tasks, timeZone]);
  const byId = useMemo(() => new Map(all.map((r) => [r.task.id, r])), [all]);
  const rows = useMemo(() => all.filter((r) => !r.path.some((id) => collapsed.includes(id))), [all, collapsed]);

  // Late means unfinished past its end date, or finishing after its baseline. The larger slip is the one reported.
  const lateDays = (r: GanttRow) => {
    if (r.group) return 0;
    const overdue = today != null && r.progress < 1 && r.end < today ? today - r.end : 0;
    const slip = r.baseline ? r.end - r.baseline.end : 0;
    return Math.max(overdue, slip, 0);
  };

  const narrow = width > 0 && width < 520;
  const colW = taskColumnWidth ?? (narrow ? 132 : 236);
  const dayW = DAY_WIDTH[scale];
  const fromDay = from != null ? toDay(from, timeZone) : null;
  const toDayN = to != null ? toDay(to, timeZone) : null;

  const geo = useMemo(() => {
    const starts = all.flatMap((r) => [r.start, ...(r.baseline ? [r.baseline.start] : [])]);
    const ends = all.flatMap((r) => [r.end, ...(r.baseline ? [r.baseline.end] : [])]);
    const anchor = today ?? 0;
    let d0 = fromDay ?? (starts.length ? Math.min(...starts) : anchor) - (scale === "day" ? 1 : scale === "week" ? 3 : 7);
    let d1 = (toDayN ?? (ends.length ? Math.max(...ends) : anchor + 28) + Math.ceil(96 / dayW)) + 1;
    if (fromDay == null) d0 = scale === "month" ? monthStart(d0) : d0 - ((weekday(d0) - weekStartsOn + 7) % 7);
    // Never leave a blank strip to the right of the last day when the container is wide.
    d1 = Math.max(d1, d0 + Math.ceil(Math.max(0, width - colW + 24) / dayW));
    const days = d1 - d0;
    const x = (day: number) => (day - d0) * dayW;

    const monthFmt = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" });
    const monthShort = new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" });
    const monthTiny = new Intl.DateTimeFormat(locale, { month: "short", year: "2-digit", timeZone: "UTC" });
    type Cell = { key: number; x: number; w: number; text: string; dim?: boolean; now?: boolean };
    const top: Cell[] = [];
    const bottom: Cell[] = [];
    const lines: number[] = [];
    const shade: { x: number; w: number }[] = [];

    if (scale === "month") {
      for (let y0 = Date.UTC(new Date(d0 * DAY).getUTCFullYear(), 0, 1) / DAY; y0 < d1; ) {
        const y1 = Date.UTC(new Date(y0 * DAY).getUTCFullYear() + 1, 0, 1) / DAY;
        const a = Math.max(y0, d0);
        top.push({ key: y0, x: x(a), w: (Math.min(y1, d1) - a) * dayW, text: String(new Date(y0 * DAY).getUTCFullYear()) });
        y0 = y1;
      }
    }
    for (let m0 = monthStart(d0); m0 < d1; m0 = monthStart(m0, 1)) {
      const m1 = monthStart(m0, 1);
      const a = Math.max(m0, d0);
      const w = (Math.min(m1, d1) - a) * dayW;
      if (scale === "month") {
        bottom.push({ key: m0, x: x(a), w, text: w >= 34 ? monthShort.format(m0 * DAY) : "", now: today != null && today >= m0 && today < m1 });
        if (m0 > d0) lines.push(x(m0));
      } else top.push({ key: m0, x: x(a), w, text: w >= 110 ? monthFmt.format(m0 * DAY) : w >= 52 ? monthTiny.format(m0 * DAY) : "" });
    }
    if (scale !== "month") {
      for (let d = d0; d < d1; d++) {
        const wd = weekday(d);
        const off = weekend.includes(wd);
        if (off) {
          const last = shade[shade.length - 1];
          if (last && Math.abs(last.x + last.w - x(d)) < 0.01) last.w += dayW;
          else shade.push({ x: x(d), w: dayW });
        }
        if (scale === "day") {
          bottom.push({ key: d, x: x(d), w: dayW, text: String(new Date(d * DAY).getUTCDate()), dim: off, now: d === today });
          if (d > d0) lines.push(x(d));
        } else if (wd === weekStartsOn) {
          bottom.push({ key: d, x: x(d), w: Math.min(7, d1 - d) * dayW, text: String(new Date(d * DAY).getUTCDate()), now: today != null && today >= d && today < d + 7 });
          if (d > d0) lines.push(x(d));
        }
      }
    }
    return { d0, d1, days, x, top, bottom, lines, shade, chartW: days * dayW };
  }, [all, today, fromDay, toDayN, scale, dayW, weekStartsOn, weekend, width, colW, locale]);
  const { x, chartW } = geo;

  const index = useMemo(() => new Map(rows.map((r, i) => [r.task.id, i])), [rows]);
  const box = (r: GanttRow) => {
    if (r.task.milestone) return { left: x(r.start) + dayW / 2 - 7, width: 14 };
    return { left: x(r.start), width: Math.max(6, (r.end - r.start + 1) * dayW) };
  };

  // Dependencies: orthogonal hairlines from the end of one task into the start of the next.
  // A task hidden inside a collapsed group hands its links to that group's row.
  const links = useMemo(() => {
    const shown = (id: string) => {
      const r = byId.get(id);
      if (!r) return null;
      const hiddenBy = r.path.find((p) => collapsed.includes(p));
      return hiddenBy ? (byId.get(hiddenBy) ?? null) : r;
    };
    const edge = (r: GanttRow, end: boolean) => {
      if (r.task.milestone) return x(r.start) + dayW / 2 + (end ? 7 : -7);
      return end ? x(r.start) + Math.max(6, (r.end - r.start + 1) * dayW) : x(r.start);
    };
    const out: { key: string; from: string; to: string; d: string; head: string }[] = [];
    const seen = new Set<string>();
    for (const r of all) {
      for (const dep of r.task.dependsOn ?? []) {
        const a = shown(dep);
        const b = shown(r.task.id);
        if (!a || !b || a === b) continue;
        const key = `${a.task.id}>${b.task.id}`;
        const ia = index.get(a.task.id);
        const ib = index.get(b.task.id);
        if (seen.has(key) || ia == null || ib == null) continue;
        seen.add(key);
        const x1 = edge(a, true);
        const x2 = edge(b, false);
        const y1 = ia * ROW + 15.5;
        const y2 = ib * ROW + 15.5;
        const f = (n: number) => (Math.round(n) + 0.5).toFixed(1);
        const d =
          x2 - x1 >= 12
            ? `M${x1.toFixed(1)} ${y1}H${f(x1 + 6)}V${y2}H${(x2 - 1).toFixed(1)}`
            : `M${x1.toFixed(1)} ${y1}H${f(x1 + 6)}V${f(ib > ia ? (ia + 1) * ROW - 0.5 : ia * ROW - 0.5)}H${f(x2 - 9)}V${y2}H${(x2 - 1).toFixed(1)}`;
        out.push({ key, from: a.task.id, to: b.task.id, d, head: `M${x2.toFixed(1)} ${y2}l-4.5 -3v6z` });
      }
    }
    return out;
  }, [all, byId, collapsed, index, x, dayW]);

  const dateFmt = useMemo(() => new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }), [locale]);
  const longFmt = useMemo(() => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }), [locale]);
  const pctFmt = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 }), [locale]);
  const span = (a: number, b: number, f = dateFmt) => (a === b ? f.format(a * DAY) : `${f.format(a * DAY)} – ${f.format(b * DAY)}`);
  const daysText = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
  const depNames = (r: GanttRow) => (r.task.dependsOn ?? []).map((id) => byId.get(id)?.task.name).filter(Boolean) as string[];

  const describe = (r: GanttRow) => {
    const late = lateDays(r);
    const parts = [`${r.code} ${r.task.name}`];
    if (r.task.milestone) parts.push(`milestone, ${longFmt.format(r.start * DAY)}`, r.progress >= 1 ? "reached" : "not reached");
    else parts.push(r.group ? (collapsed.includes(r.task.id) ? "group, collapsed" : "group, expanded") : "task", `${span(r.start, r.end, longFmt)}, ${daysText(r.end - r.start + 1)}`, `${pctFmt.format(r.progress)} complete`);
    if (late) parts.push(`late by ${daysText(late)}`);
    if (r.baseline) parts.push(`baseline ${span(r.baseline.start, r.baseline.end, longFmt)}`);
    const deps = depNames(r);
    if (deps.length) parts.push(`depends on ${deps.join(", ")}`);
    return parts.join(", ");
  };

  const toggle = (id: string) => setCollapsed(collapsed.includes(id) ? collapsed.filter((c) => c !== id) : [...collapsed, id]);

  // One tooltip for the chart, outside the scroller so the pinned header never clips it.
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const up = useMotionValue(0);
  const tipShift = useTransform(up, (v) => (v ? "-100%" : "0%"));
  const showing = useRef(false);
  const place = (el: Element, pointerX: number | null, instant: boolean) => {
    const host = root.current;
    if (!host) return;
    const R = host.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const wide = Math.min(264, R.width - 16);
    const anchor = pointerX != null ? pointerX - R.left + 10 : Math.max(r.left - R.left, colW + 8);
    const nx = Math.max(8, Math.min(anchor, R.width - wide - 8));
    const below = r.bottom - R.top + 8;
    const flip = below + 150 > R.height && r.top - R.top > 150;
    const ny = flip ? r.top - R.top - 8 : below;
    up.set(flip ? 1 : 0);
    if (instant || !showing.current || reduce) {
      tx.jump(nx);
      ty.jump(ny);
    } else {
      animate(tx, nx, spring.follow);
      animate(ty, ny, spring.follow);
    }
    showing.current = true;
  };
  const hide = () => {
    showing.current = false;
    setActive(null);
    setPinned(false);
  };

  // A tap pins the tooltip on touch; the next tap outside the chart lets it go.
  useEffect(() => {
    if (!pinned) return;
    const off = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) {
        showing.current = false;
        setActive(null);
        setPinned(false);
      }
    };
    document.addEventListener("pointerdown", off);
    return () => document.removeEventListener("pointerdown", off);
  }, [pinned]);

  // Keep today in view when the chart first lays out and whenever the scale changes.
  const todayX = today != null && today >= geo.d0 && today < geo.d1 ? x(today) + dayW / 2 : null;
  useEffect(() => {
    const el = scroller.current;
    if (!el || todayX == null || !width) return;
    const view = el.clientWidth - colW;
    if (todayX > el.scrollLeft + view - 40 || todayX < el.scrollLeft) el.scrollLeft = Math.max(0, todayX - view * 0.35);
  }, [todayX, colW, width]);

  const focusTask = (id: string) => scroller.current?.querySelector<HTMLElement>(`[data-task="${CSS.escape(id)}"]`)?.focus();
  const onKey = (e: React.KeyboardEvent) => {
    const el = (e.target as Element).closest<HTMLElement>("[data-task]");
    const id = el?.dataset.task;
    const r = id ? byId.get(id) : null;
    const i = id ? index.get(id) : undefined;
    if (!r || i == null) return;
    let to: string | undefined;
    if (e.key === "ArrowDown") to = rows[Math.min(rows.length - 1, i + 1)].task.id;
    else if (e.key === "ArrowUp") to = rows[Math.max(0, i - 1)].task.id;
    else if (e.key === "Home") to = rows[0].task.id;
    else if (e.key === "End") to = rows[rows.length - 1].task.id;
    else if (e.key === "ArrowRight") {
      if (r.group && collapsed.includes(r.task.id)) toggle(r.task.id);
      else if (r.group) to = rows[i + 1]?.task.id;
      else return;
    } else if (e.key === "ArrowLeft") {
      if (r.group && !collapsed.includes(r.task.id)) toggle(r.task.id);
      else if (r.path.length) to = r.path[r.path.length - 1];
      else return;
    } else if (e.key === "Enter" || e.key === " ") {
      if (r.group) toggle(r.task.id);
      else if (onTaskClick) onTaskClick(r.task);
      else return;
    } else if (e.key === "Escape") {
      hide();
      return;
    } else return;
    e.preventDefault();
    if (to) focusTask(to);
  };

  const empty = !loading && all.length === 0;
  const skeleton = loading && all.length === 0;
  const tabbable = rover && index.has(rover) ? rover : rows[0]?.task.id;
  const tip = active ? byId.get(active) : null;
  const bodyH = (skeleton ? 6 : rows.length) * ROW;
  const related = (id: string) => active != null && links.some((l) => (l.from === active && l.to === id) || (l.to === active && l.from === id));

  return (
    <div
      ref={root}
      data-slot="gantt-chart"
      data-scale={scale}
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      aria-busy={loading || undefined}
      className={cn("relative w-full min-w-0 rounded-lg border border-line bg-raised text-fg", className)}
      {...rest}
    >
      <div
        ref={(node) => {
          scroller.current = node;
          measure(node);
        }}
        role="group"
        aria-label={label}
        aria-roledescription="Gantt chart"
        className="relative overflow-auto overscroll-x-contain rounded-[inherit] bg-inherit"
        style={{ maxHeight, scrollPaddingLeft: colW + 16, scrollPaddingTop: HEAD + 8, scrollPaddingRight: 16 }}
        onScroll={() => {
          if (!active) return;
          // Scrolling with the pointer lets the tooltip go; a keyboard move keeps it on the focused bar.
          const el = document.activeElement;
          if (keyboard && el && scroller.current?.contains(el)) place(el, null, true);
          else if (!keyboard) hide();
        }}
      >
        <div className="bg-inherit" style={{ width: colW + chartW, minWidth: "100%" }}>
          {/* Header: the corner and the time scale, pinned to the top. */}
          <div className="sticky top-0 z-[3] flex border-b border-line bg-inherit" style={{ height: HEAD }}>
            <div className="sticky left-0 z-[1] flex shrink-0 items-end border-r border-line bg-inherit px-3 pb-1.5" style={{ width: colW }}>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-fg-4">Task</span>
            </div>
            <div aria-hidden className="relative shrink-0 select-none" style={{ width: chartW }}>
              {geo.top.map((c) => (
                <div key={c.key} className="absolute top-0 flex h-[22px] items-center border-l border-line first:border-l-0" style={{ left: c.x, width: c.w }}>
                  {/* The month name rides along while its month is on screen. */}
                  <span className="sticky whitespace-nowrap px-2 text-[11px] font-medium text-fg-2" style={{ left: colW }}>
                    {c.text}
                  </span>
                </div>
              ))}
              {geo.bottom.map((c) => (
                <div
                  key={c.key}
                  className={cn("absolute top-[22px] flex h-[22px] items-center border-t border-line text-[10.5px] tabular", scale === "week" ? "justify-start pl-1.5" : "justify-center", c.now ? "font-medium text-fg" : c.dim ? "text-fg-4" : "text-fg-3")}
                  style={{ left: c.x, width: c.w }}
                >
                  {c.text}
                </div>
              ))}
              {todayX != null && <span className="absolute bottom-0 h-1.5 w-px bg-signal" style={{ left: Math.round(todayX) }} />}
            </div>
          </div>

          <div className="flex bg-inherit">
            {/* The pinned task column. Names are read from the bars and the table, so the text here is presentational. */}
            <div className="sticky left-0 z-[2] shrink-0 border-r border-line bg-inherit" style={{ width: colW }}>
              {skeleton
                ? Array.from({ length: 6 }, (_, i) => (
                    <div key={i} className="flex items-center px-3" style={{ height: ROW }}>
                      <span className="h-2.5 animate-pulse-soft rounded-sm bg-fg/[0.07] motion-reduce:animate-none" style={{ width: `${[62, 48, 70, 40, 56, 44][i]}%` }} />
                    </div>
                  ))
                : rows.map((r) => {
                    const open = !collapsed.includes(r.task.id);
                    const late = lateDays(r) > 0;
                    return (
                      <div
                        key={r.task.id}
                        data-active={active === r.task.id || undefined}
                        className={cn("group/row flex items-center gap-1 pr-2.5 text-[12.5px]", onTaskClick && !r.group && "cursor-pointer")}
                        style={{ height: ROW, paddingLeft: 6 + r.depth * (narrow ? 8 : 14) }}
                        onClick={() => !r.group && onTaskClick?.(r.task)}
                      >
                        {r.group ? (
                          <button
                            type="button"
                            tabIndex={-1}
                            aria-expanded={open}
                            aria-label={`${open ? "Collapse" : "Expand"} ${r.task.name}`}
                            onClick={() => toggle(r.task.id)}
                            className="relative grid size-4 shrink-0 place-items-center rounded-sm text-fg-3 outline-none transition-[background-color,color,scale] duration-150 before:absolute before:-inset-2 before:content-[''] hover:bg-hover hover:text-fg active:scale-[0.92]"
                          >
                            <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("transition-transform duration-150 ease-out motion-reduce:transition-none", open && "rotate-90")}>
                              <path d="m6 3.5 4.5 4.5L6 12.5" />
                            </svg>
                          </button>
                        ) : (
                          <span aria-hidden className="w-4 shrink-0" />
                        )}
                        <span aria-hidden className="flex min-w-0 flex-1 items-baseline gap-1.5">
                          {!narrow && <span className="shrink-0 font-mono text-[10.5px] text-fg-4 tabular">{r.code}</span>}
                          <span className={cn("truncate transition-colors duration-150 group-data-active/row:text-fg", r.group ? "font-medium text-fg" : "text-fg-2")}>{r.task.name}</span>
                        </span>
                        {!r.task.milestone && (
                          <span aria-hidden className={cn("shrink-0 font-mono text-[10.5px] tabular", late ? "text-danger" : "text-fg-3")}>
                            {pctFmt.format(r.progress)}
                          </span>
                        )}
                      </div>
                    );
                  })}
            </div>

            <div
              className={cn("relative shrink-0 transition-opacity duration-200", loading && all.length > 0 && "opacity-50")}
              style={{ width: chartW, height: Math.max(bodyH, empty ? 144 : 0) }}
              onKeyDown={onKey}
              onPointerMove={(e) => {
                if (e.pointerType !== "mouse") return;
                const el = (e.target as Element).closest<HTMLElement>("[data-task]");
                if (!el) {
                  if (active && !keyboard) hide();
                  return;
                }
                setKeyboard(false);
                place(el, e.clientX, false);
                if (el.dataset.task !== active) setActive(el.dataset.task ?? null);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse" && !keyboard) hide();
              }}
              onPointerDown={(e) => {
                if (e.pointerType === "mouse") return;
                const el = (e.target as Element).closest<HTMLElement>("[data-task]");
                if (!el) return hide();
                setKeyboard(false);
                place(el, e.clientX, true);
                setActive(el.dataset.task ?? null);
                setPinned(true);
              }}
              onClick={(e) => {
                const id = (e.target as Element).closest<HTMLElement>("[data-task]")?.dataset.task;
                const r = id ? byId.get(id) : null;
                if (r && !r.group) onTaskClick?.(r.task);
              }}
              onFocus={(e) => {
                const el = (e.target as Element).closest<HTMLElement>("[data-task]");
                if (!el?.dataset.task) return;
                setRover(el.dataset.task);
                if (!el.matches(":focus-visible")) return;
                setKeyboard(true);
                place(el, null, true);
                setActive(el.dataset.task);
              }}
              onBlur={() => {
                if (keyboard) {
                  setKeyboard(false);
                  hide();
                }
              }}
            >
              <svg aria-hidden width={chartW} height={Math.max(bodyH, empty ? 144 : 0)} className="pointer-events-none absolute inset-0 block">
                {geo.shade.map((s) => (
                  <rect key={s.x} x={s.x} y={0} width={s.w} height="100%" className="fill-fg/[0.035]" />
                ))}
                {geo.lines.map((lx) => (
                  <line key={lx} x1={lx + 0.5} x2={lx + 0.5} y1={0} y2="100%" className="stroke-line" strokeWidth={1} strokeOpacity={scale === "day" ? 0.6 : 1} />
                ))}
                {!empty &&
                  Array.from({ length: Math.max(0, (skeleton ? 6 : rows.length) - 1) }, (_, i) => (
                    <line key={i} x1={0} x2="100%" y1={(i + 1) * ROW - 0.5} y2={(i + 1) * ROW - 0.5} className="stroke-line" strokeWidth={1} strokeOpacity={0.55} />
                  ))}
                <g className={cn("transition-opacity duration-200 motion-reduce:transition-none", drawn ? "opacity-100 delay-200" : "opacity-0")}>
                  {links.map((l) => {
                    const on = active != null && (l.from === active || l.to === active);
                    return (
                      <g key={l.key} className={cn("transition-[opacity,color] duration-150", on ? "text-fg" : "text-fg-4", active != null && !on && "opacity-40")}>
                        <path d={l.d} fill="none" stroke="currentColor" strokeWidth={1} />
                        <path d={l.head} fill="currentColor" />
                      </g>
                    );
                  })}
                </g>
              </svg>

              {todayX != null && !empty && <span aria-hidden className="pointer-events-none absolute inset-y-0 w-px bg-signal" style={{ left: Math.round(todayX) }} />}

              {skeleton &&
                Array.from({ length: 6 }, (_, i) => (
                  <span key={i} aria-hidden className="absolute h-3.5 animate-pulse-soft rounded-[3px] bg-fg/[0.07] motion-reduce:animate-none" style={{ top: i * ROW + 9, left: 24 + i * 46, width: [120, 84, 150, 70, 110, 60][i] }} />
                ))}

              {rows.map((r, i) => {
                const b = box(r);
                const late = lateDays(r);
                const on = active === r.task.id;
                const dim = active != null && !on && !related(r.task.id);
                const reveal = cn(
                  "absolute inset-0 transition-[clip-path] duration-300 ease-out-expo motion-reduce:transition-none",
                  drawn ? "[clip-path:inset(-8px)]" : "[clip-path:inset(-8px_100%_-8px_-8px)]",
                );
                return (
                  <div key={r.task.id}>
                    {r.baseline && !r.group && (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute h-[3px] rounded-full bg-fg/25"
                        style={{ top: i * ROW + 25, left: x(r.baseline.start), width: Math.max(4, (r.baseline.end - r.baseline.start + 1) * dayW) }}
                      />
                    )}
                    <div
                      data-task={r.task.id}
                      data-late={late > 0 || undefined}
                      data-kind={r.task.milestone ? "milestone" : r.group ? "group" : "task"}
                      role={onTaskClick && !r.group ? "button" : "img"}
                      tabIndex={r.task.id === tabbable ? 0 : -1}
                      aria-label={describe(r)}
                      aria-describedby={on ? tooltipId : undefined}
                      className={cn(
                        "absolute rounded-[3px] outline-none transition-opacity duration-150 before:absolute before:-inset-x-1 before:-inset-y-2 before:content-['']",
                        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-[3px] focus-visible:outline-fg-2",
                        onTaskClick && !r.group && "cursor-pointer",
                        dim && "opacity-45",
                      )}
                      style={{ top: i * ROW + 9, height: 14, left: b.left, width: b.width }}
                    >
                      <span className={reveal} style={{ transitionDelay: drawn && !reduce ? `${Math.min(i, 8) * 20}ms` : undefined }}>
                        {r.task.milestone ? (
                          <span
                            className={cn(
                              "absolute left-1/2 top-1/2 size-[10px] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[1.5px] border-[1.5px]",
                              late ? "border-danger" : "border-fg",
                              r.progress >= 1 ? (late ? "bg-danger" : "bg-fg") : "bg-raised",
                            )}
                          />
                        ) : r.group ? (
                          // A summary bar: a thin rule with a tooth at each end, filled as far as its children have got.
                          <span className="absolute inset-x-0 top-[3px] h-2 overflow-hidden bg-fg/30 [clip-path:polygon(0_0,100%_0,100%_100%,calc(100%-5px)_50%,5px_50%,0_100%)]">
                            <span className="absolute inset-y-0 left-0 bg-fg" style={{ width: `${Math.min(1, Math.max(0, r.progress)) * 100}%` }} />
                          </span>
                        ) : (
                          <span className={cn("absolute inset-0 overflow-hidden rounded-[3px]", late ? "bg-danger/25" : "bg-fg/20")}>
                            <span className={cn("absolute inset-y-0 left-0", late ? "bg-danger" : "bg-fg/80")} style={{ width: `${Math.min(1, Math.max(0, r.progress)) * 100}%` }} />
                          </span>
                        )}
                      </span>
                      {(late > 0 || r.task.milestone) && (
                        <span
                          aria-hidden
                          className={cn("pointer-events-none absolute left-full top-1/2 ml-3 -translate-y-1/2 whitespace-nowrap text-[11px] leading-none transition-opacity duration-200 motion-reduce:transition-none", drawn ? "opacity-100 delay-200" : "opacity-0")}
                        >
                          {r.task.milestone && <span className="text-fg-3 tabular">{dateFmt.format(r.start * DAY)}</span>}
                          {late > 0 && <span className={cn("font-medium text-danger tabular", r.task.milestone && "ml-1.5")}>Late {late}d</span>}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {empty && (
                <div role="status" className="sticky grid h-36 place-items-center text-[12.5px] text-fg-3" style={{ left: colW, width: Math.max(0, width - colW) }}>
                  {emptyLabel}
                </div>
              )}
              {skeleton && <span className="sr-only">Loading schedule</span>}
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {tip && (
          <motion.div
            key="tip"
            id={tooltipId}
            role="tooltip"
            className="pointer-events-none absolute left-0 top-0 z-(--z-tooltip)"
            style={{ x: tx, y: ty }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.08 } }}
            transition={{ duration: 0.12, ease: ease.out }}
          >
            <motion.div style={{ y: tipShift }}>
              <div className="w-max min-w-[176px] max-w-[min(264px,calc(100vw-48px))] rounded-lg border border-line-2 bg-raised px-2.5 py-2 text-[12px] shadow-pop">
                <div className="flex items-baseline gap-2">
                  <span className="min-w-0 flex-1 truncate font-medium text-fg">{tip.task.name}</span>
                  <span className="shrink-0 font-mono text-[10.5px] text-fg-3 tabular">{tip.code}</span>
                </div>
                <div className="mt-1.5 flex flex-col gap-1">
                  <div className="flex items-center gap-3 whitespace-nowrap">
                    <span className="flex-1 text-fg-2">{tip.task.milestone ? "Date" : "Dates"}</span>
                    <span className="text-fg tabular">
                      {span(tip.start, tip.end)}
                      {!tip.task.milestone && <span className="text-fg-3"> · {tip.end - tip.start + 1}d</span>}
                    </span>
                  </div>
                  {tip.baseline && (
                    <div className="flex items-center gap-3 whitespace-nowrap">
                      <span className="flex flex-1 items-center gap-1.5 text-fg-2">
                        <span aria-hidden className="h-[3px] w-2.5 rounded-full bg-fg/25" />
                        Baseline
                      </span>
                      <span className="text-fg-2 tabular">{span(tip.baseline.start, tip.baseline.end)}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-3 whitespace-nowrap">
                    <span className="flex-1 text-fg-2">{tip.task.milestone ? "Status" : "Progress"}</span>
                    <span className="text-fg tabular">{tip.task.milestone ? (tip.progress >= 1 ? "Reached" : "Not reached") : pctFmt.format(tip.progress)}</span>
                  </div>
                  {tip.task.owner && (
                    <div className="flex items-center gap-3 whitespace-nowrap">
                      <span className="flex-1 text-fg-2">Owner</span>
                      <span className="text-fg">{tip.task.owner}</span>
                    </div>
                  )}
                </div>
                {lateDays(tip) > 0 && (
                  <div className="mt-1.5 flex items-center gap-1.5 border-t border-line pt-1.5 font-medium text-danger">
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <circle cx="8" cy="8" r="5.75" />
                      <path d="M8 4.75V8l2.25 1.5" />
                    </svg>
                    Late by {daysText(lateDays(tip))}
                  </div>
                )}
                {depNames(tip).length > 0 && <div className="mt-1.5 border-t border-line pt-1.5 leading-4 text-fg-3">After {depNames(tip).join(", ")}</div>}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The same schedule for people who can't see the bars. */}
      {all.length > 0 && (
        <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">WBS</th>
              <th scope="col">Task</th>
              <th scope="col">Start</th>
              <th scope="col">Finish</th>
              <th scope="col">Duration</th>
              <th scope="col">Progress</th>
              <th scope="col">Status</th>
              <th scope="col">Depends on</th>
            </tr>
          </thead>
          <tbody>
            {all.map((r) => (
              <tr key={r.task.id}>
                <td>{r.code}</td>
                <th scope="row">{r.task.name}</th>
                <td>{longFmt.format(r.start * DAY)}</td>
                <td>{longFmt.format(r.end * DAY)}</td>
                <td>{r.task.milestone ? "Milestone" : daysText(r.end - r.start + 1)}</td>
                <td>{pctFmt.format(r.progress)}</td>
                <td>{lateDays(r) ? `Late by ${daysText(lateDays(r))}` : r.progress >= 1 ? "Complete" : "On schedule"}</td>
                <td>{depNames(r).join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
