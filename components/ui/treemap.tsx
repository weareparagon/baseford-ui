"use client";
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ChevronRight } from "@/lib/icons";
import { ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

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

export type TreemapRect = { x: number; y: number; w: number; h: number };

/**
 * Squarified layout: fills the box with one rect per value, area in proportion,
 * keeping every rect as close to square as the row allows. Values must be
 * positive and sorted largest first; rects come back in the same order.
 */
export function squarify(values: number[], x: number, y: number, w: number, h: number): TreemapRect[] {
  const total = values.reduce((s, v) => s + v, 0);
  if (total <= 0 || w <= 0 || h <= 0) return values.map(() => ({ x, y, w: 0, h: 0 }));
  const areas = values.map((v) => (v * w * h) / total);
  const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
  // The worst aspect ratio in a row laid along a side of this length.
  const worst = (row: number[], side: number) => {
    const s = sum(row);
    return Math.max((side * side * Math.max(...row)) / (s * s), (s * s) / (side * side * Math.min(...row)));
  };
  const out: TreemapRect[] = [];
  let i = 0;
  while (i < areas.length) {
    const side = Math.min(w, h);
    const row = [areas[i]];
    let j = i + 1;
    while (j < areas.length && worst([...row, areas[j]], side) <= worst(row, side)) row.push(areas[j++]);
    const s = sum(row);
    if (w >= h) {
      const cw = s / h;
      let cy = y;
      for (const a of row) {
        out.push({ x, y: cy, w: cw, h: a / cw });
        cy += a / cw;
      }
      x += cw;
      w -= cw;
    } else {
      const rh = s / w;
      let cx = x;
      for (const a of row) {
        out.push({ x: cx, y, w: a / rh, h: rh });
        cx += a / rh;
      }
      y += rh;
      h -= rh;
    }
    i = j;
  }
  return out;
}

export type TreemapNode = {
  label: string;
  /** A leaf's size. Ignored on a node with children: a group is the sum of its tiles. */
  value?: number;
  /** One level of grouping: a node with children is a group with a header. */
  children?: TreemapNode[];
  /** Text-color class for this tile, for meaning only, e.g. "text-danger" for stock below its minimum. */
  className?: string;
};

// Each group takes one step of ink; inside a group the larger tiles sit slightly darker.
const inks = [0.3, 0.24, 0.19, 0.15, 0.12];
const HEADER = 20;

type Tile = { id: string; gi: number; group: string | null; label: string; value: number; ink: number; className?: string };

export type TreemapProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Groups with children, or plain leaves. Sorted largest first for you. */
  data: TreemapNode[];
  /** Names the chart for screen readers, and the root of the breadcrumb. */
  label: string;
  /** Plot height in pixels. */
  height?: number;
  /** The zoomed group's label, or null for the whole tree (controlled). */
  zoom?: string | null;
  defaultZoom?: string | null;
  onZoomChange?: (group: string | null) => void;
  formatValue?: (value: number) => string;
  locale?: string;
  loading?: boolean;
  emptyLabel?: string;
  /** Fade the tiles in, largest first, the first time the chart scrolls into view. */
  animated?: boolean;
};

export function Treemap({
  data,
  label,
  height = 300,
  zoom: zoomProp,
  defaultZoom = null,
  onZoomChange,
  formatValue,
  locale: localeProp,
  loading = false,
  emptyLabel = "Nothing to show",
  animated = true,
  className,
  ...rest
}: TreemapProps) {
  const locale = useLocale(localeProp);
  const reduce = useReducedMotion();
  const [measure, width] = useWidth();
  const root = useRef<HTMLDivElement>(null);
  const inView = useInView(root, { once: true, amount: 0.3 });
  const [zoomRaw, setZoom] = useControllableState<string | null>({ value: zoomProp, defaultValue: defaultZoom, onChange: onZoomChange });
  const [hover, setHover] = useState<string | null>(null);
  const [focus, setFocus] = useState<string | null>(null);
  const [rover, setRover] = useState<string | null>(null);
  const tooltipId = useId();
  const hintId = useId();

  const fmt = useMemo(() => {
    const nf = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
    return formatValue ?? ((v: number) => nf.format(v));
  }, [formatValue, locale]);
  const pf = useMemo(() => new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 }), [locale]);

  // Clean, total and sort once per data change. A top-level leaf is a group of one, with no header.
  const tree = useMemo(() => {
    const leaf = (n: TreemapNode) => (Number.isFinite(n.value) && (n.value as number) > 0 ? (n.value as number) : 0);
    const groups = data
      .map((n) => {
        const kids = n.children ? n.children.map((c) => ({ label: c.label, value: leaf(c), className: c.className })).filter((c) => c.value > 0) : [{ label: n.label, value: leaf(n), className: n.className }].filter((c) => c.value > 0);
        kids.sort((a, b) => b.value - a.value);
        return { label: n.label, grouped: !!n.children, kids, total: kids.reduce((s, c) => s + c.value, 0) };
      })
      .filter((g) => g.total > 0)
      .sort((a, b) => b.total - a.total);
    const tiles: Tile[] = groups.flatMap((g, gi) =>
      g.kids.map((c, li) => ({
        id: `${gi}:${li}`,
        gi,
        group: g.grouped ? g.label : null,
        label: c.label,
        value: c.value,
        className: c.className,
        ink: c.className ? 0.34 : inks[Math.min(gi, inks.length - 1)] * (1 - (0.3 * li) / Math.max(1, g.kids.length - 1)),
      })),
    );
    return { groups, tiles, total: groups.reduce((s, g) => s + g.total, 0) };
  }, [data]);
  const { groups, tiles, total } = tree;

  const zi = zoomRaw == null ? -1 : groups.findIndex((g) => g.grouped && g.label === zoomRaw);
  const zoomed = zi >= 0 ? groups[zi] : null;

  // Rects for the overview and, when zoomed, for the open group filling the whole plot.
  const layout = useMemo(() => {
    const rects = new Map<string, TreemapRect>();
    const headers: (TreemapRect | null)[] = [];
    if (width <= 0) return { rects, headers };
    if (zi >= 0) {
      const g = groups[zi];
      squarify(g.kids.map((c) => c.value), 0, 0, width, height).forEach((r, li) => rects.set(`${zi}:${li}`, r));
    }
    squarify(groups.map((g) => g.total), 0, 0, width, height).forEach((gr, gi) => {
      const g = groups[gi];
      const head = g.grouped && gr.w >= 56 && gr.h >= 46;
      headers.push(head ? { x: gr.x, y: gr.y, w: gr.w, h: HEADER } : null);
      const top = head ? HEADER : 0;
      squarify(g.kids.map((c) => c.value), gr.x, gr.y + top, gr.w, gr.h - top).forEach((r, li) => {
        const id = `${gi}:${li}`;
        if (!rects.has(id)) rects.set(id, r);
      });
    });
    return { rects, headers };
  }, [groups, zi, width, height]);

  const empty = !loading && tiles.length === 0;
  const skeleton = loading && tiles.length === 0;
  const shown = !animated || inView;
  const [settled, setSettled] = useState(!animated);
  useEffect(() => {
    if (!shown || settled) return;
    const t = window.setTimeout(() => setSettled(true), 450);
    return () => window.clearTimeout(t);
  }, [shown, settled]);

  const visible = (t: Tile) => zi < 0 || t.gi === zi;
  const live = tiles.filter(visible);
  const tabbable = live.some((t) => t.id === rover) ? rover : live[0]?.id;
  const activeId = hover ?? focus;
  const active = activeId ? live.find((t) => t.id === activeId) : undefined;

  // The tooltip rides the pointer on motion values: no render per mouse move.
  const tx = useMotionValue(0);
  const ty = useMotionValue(0);
  const flip = useMotionValue(0);
  const tipX = useTransform([tx, flip], ([x, f]: number[]) => `calc(${x}px + ${f ? -12 : 12}px - ${f * 100}%)`);
  const place = (x: number, y: number) => {
    tx.set(x);
    ty.set(Math.max(0, Math.min(y, height - 64)));
    flip.set(x > width / 2 ? 1 : 0);
  };

  const focusTile = (id: string) => root.current?.querySelector<HTMLElement>(`[data-tile="${id}"]`)?.focus();
  const open = (t: Tile) => {
    if (t.group && zi < 0) setZoom(t.group);
  };
  const onKey = (e: React.KeyboardEvent, t: Tile) => {
    const dir = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (dir) {
      e.preventDefault();
      const a = layout.rects.get(t.id);
      if (!a) return;
      const [cx, cy] = [a.x + a.w / 2, a.y + a.h / 2];
      // The nearest tile in that direction, preferring ones in line with this one.
      let best: string | null = null;
      let score = Infinity;
      for (const o of live) {
        const r = layout.rects.get(o.id);
        if (!r || o.id === t.id) continue;
        const along = (r.x + r.w / 2 - cx) * dir[0] + (r.y + r.h / 2 - cy) * dir[1];
        const across = Math.abs((r.x + r.w / 2 - cx) * dir[1]) + Math.abs((r.y + r.h / 2 - cy) * dir[0]);
        if (along <= 1) continue;
        const s = along + across * 2;
        if (s < score) [best, score] = [o.id, s];
      }
      if (best) focusTile(best);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      focusTile(live[e.key === "Home" ? 0 : live.length - 1].id);
    } else if ((e.key === "Enter" || e.key === " ") && t.group && zi < 0) {
      e.preventDefault();
      open(t);
    } else if (e.key === "Escape" && zi >= 0) {
      e.preventDefault();
      setZoom(null);
    }
  };

  const viewTotal = zoomed ? zoomed.total : total;
  const move = reduce ? { duration: 0 } : { duration: 0.3, ease: ease.inOut };

  return (
    <div
      ref={root}
      data-slot="treemap"
      data-state={skeleton ? "loading" : empty ? "empty" : loading ? "refreshing" : "ready"}
      data-zoomed={zoomed ? "" : undefined}
      aria-busy={loading || undefined}
      className={cn("flex w-full min-w-0 select-none flex-col gap-2 text-fg", className)}
      {...rest}
    >
      <div className="flex h-7 min-w-0 items-center justify-between gap-3">
        <nav aria-label="Zoom level" className="-ml-1.5 flex min-w-0 items-center text-[12px]">
          <button
            type="button"
            aria-current={zoomed ? undefined : "location"}
            aria-disabled={!zoomed || undefined}
            onClick={() => zoomed && setZoom(null)}
            className={cn(
              "h-7 min-w-0 shrink truncate rounded-md px-1.5 outline-none transition-[background-color,color,scale] duration-150",
              "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
              zoomed ? "text-fg-3 hover:bg-hover hover:text-fg active:scale-[0.97]" : "cursor-default text-fg",
            )}
          >
            {label}
          </button>
          {zoomed && (
            <motion.span
              key={zoomed.label}
              className="flex min-w-0 items-center gap-0.5 text-fg"
              initial={{ opacity: 0, x: reduce ? 0 : -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.15, ease: ease.out }}
            >
              <ChevronRight size={14} className="shrink-0 text-fg-4" />
              <span aria-current="location" className="truncate px-1">
                {zoomed.label}
              </span>
            </motion.span>
          )}
        </nav>
        {!skeleton && !empty && <span className="shrink-0 text-[12px] text-fg-2 tabular">{fmt(viewTotal)}</span>}
      </div>

      <div
        ref={measure}
        role="group"
        aria-label={label}
        aria-roledescription="treemap"
        className={cn("relative w-full transition-opacity duration-200", loading && tiles.length > 0 && "opacity-50")}
        style={{ height }}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse") return;
          const r = e.currentTarget.getBoundingClientRect();
          place(e.clientX - r.left, e.clientY - r.top + 14);
        }}
        onPointerLeave={() => setHover(null)}
      >
        <span id={hintId} className="sr-only">
          Press Enter to zoom into this group.
        </span>

        {skeleton &&
          width > 0 &&
          squarify([34, 22, 16, 12, 9, 7], 0, 0, width, height).map((r, i) => (
            <div key={i} aria-hidden className="absolute motion-safe:animate-pulse-soft" style={{ left: r.x, top: r.y, width: r.w, height: r.h }}>
              <div className="absolute inset-0 mb-px mr-px rounded-[2px] bg-fg/[0.06]" />
            </div>
          ))}
        {(empty || skeleton) && (
          <div className="absolute inset-0 grid place-items-center text-[12.5px] text-fg-3" role={empty ? "status" : undefined}>
            {empty ? emptyLabel : <span className="sr-only">Loading chart</span>}
          </div>
        )}

        {width > 0 &&
          tiles.map((t, order) => {
            const r = layout.rects.get(t.id);
            if (!r) return null;
            const on = visible(t);
            const hot = activeId === t.id;
            const sameGroup = zi < 0 && active && active.gi === t.gi;
            const canZoom = !!t.group && zi < 0;
            return (
              <motion.div
                key={t.id}
                data-tile={t.id}
                tabIndex={!on ? undefined : t.id === tabbable ? 0 : -1}
                role={canZoom ? "button" : "img"}
                aria-hidden={!on || undefined}
                aria-label={`${t.group ? `${t.group}, ` : ""}${t.label}: ${fmt(t.value)}, ${pf.format(t.value / viewTotal)} of ${zoomed ? zoomed.label : "total"}`}
                aria-describedby={canZoom ? hintId : undefined}
                className={cn("absolute left-0 top-0 outline-none", canZoom && "cursor-zoom-in", !on && "pointer-events-none", hot && "z-[1]")}
                initial={false}
                animate={{ x: r.x, y: r.y, width: r.w, height: r.h, opacity: shown && on ? 1 : 0 }}
                transition={{
                  ...move,
                  opacity: reduce ? { duration: 0.12 } : settled ? { duration: on ? 0.2 : 0.1 } : { duration: 0.2, delay: Math.min(order * 0.012, 0.2) },
                }}
                onPointerEnter={(e) => e.pointerType === "mouse" && setHover(t.id)}
                onClick={() => open(t)}
                onFocus={(e) => {
                  setRover(t.id);
                  if (e.currentTarget.matches(":focus-visible")) {
                    setFocus(t.id);
                    place(r.x + Math.min(r.w, 24), r.y + Math.min(r.h, 26));
                  }
                }}
                onBlur={() => setFocus(null)}
                onKeyDown={(e) => onKey(e, t)}
              >
                {/* The fill stops a pixel short on two sides: that is the gap the surface shows through. */}
                <span
                  aria-hidden
                  className={cn("absolute inset-0 mb-px mr-px rounded-[2px] bg-current transition-opacity duration-150", t.className ?? "text-fg")}
                  style={{ opacity: hot ? t.ink + 0.12 : sameGroup ? t.ink + 0.04 : t.ink }}
                />
                {focus === t.id && <span aria-hidden className="absolute inset-0 mb-px mr-px rounded-[2px] border-[1.5px] border-fg" />}
                {r.w >= 46 && r.h >= 22 && (
                  <span aria-hidden className="absolute inset-0 flex flex-col overflow-hidden px-1.5 py-1 leading-[14px]">
                    <span className="truncate text-[11.5px] text-fg">{t.label}</span>
                    {r.h >= 38 && <span className="truncate text-[11px] text-fg-2 tabular">{fmt(t.value)}</span>}
                  </span>
                )}
              </motion.div>
            );
          })}

        {/* Group headers sit in a strip above their tiles; a click anywhere in the group zooms in. */}
        <AnimatePresence initial={false}>
          {zi < 0 &&
            width > 0 &&
            layout.headers.map((h, gi) =>
              h ? (
                <motion.button
                  key={groups[gi].label}
                  type="button"
                  tabIndex={-1}
                  aria-hidden
                  onClick={() => setZoom(groups[gi].label)}
                  className="group/head absolute flex cursor-zoom-in items-center gap-1.5 pb-px pl-1.5 pr-2 text-left text-[11px] outline-none"
                  style={{ left: h.x, top: h.y, width: h.w, height: h.h }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: shown ? 1 : 0 }}
                  exit={{ opacity: 0, transition: { duration: 0.08 } }}
                  transition={{ duration: 0.2, delay: reduce ? 0 : 0.18 }}
                >
                  <span className={cn("min-w-0 truncate font-medium transition-colors duration-150 group-hover/head:text-fg", active?.gi === gi ? "text-fg" : "text-fg-2")}>{groups[gi].label}</span>
                  {h.w >= 110 && <span className="shrink-0 text-fg-3 tabular">{fmt(groups[gi].total)}</span>}
                </motion.button>
              ) : null,
            )}
        </AnimatePresence>

        <AnimatePresence>
          {active && (
            <motion.div
              key="tip"
              id={tooltipId}
              role="tooltip"
              className="pointer-events-none absolute left-0 z-(--z-tooltip)"
              style={{ x: tipX, top: ty }}
              initial={{ opacity: 0, scale: reduce ? 1 : 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.1 } }}
              transition={{ duration: 0.14, ease: ease.out }}
            >
              <div className="min-w-[148px] rounded-lg border border-line-2 bg-raised px-2.5 py-2 shadow-pop">
                <div className="mb-1.5 whitespace-nowrap text-[11.5px] text-fg-2">{active.group ?? label}</div>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 whitespace-nowrap text-[12px]">
                    <span className={cn("size-2 shrink-0 rounded-[2px] bg-current", active.className ?? "text-fg")} style={{ opacity: Math.max(active.ink, 0.25) + 0.15 }} />
                    <span className="flex-1 text-fg-2">{active.label}</span>
                    <span className="pl-3 font-medium text-fg tabular">{fmt(active.value)}</span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 whitespace-nowrap border-t border-line pt-1.5 text-[12px]">
                    <span className="flex-1 text-fg-3">Share of {zoomed ? "group" : "total"}</span>
                    <span className="pl-3 font-medium text-fg tabular">{pf.format(active.value / viewTotal)}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <span role="status" className="sr-only">
        {zoomed ? `Zoomed into ${zoomed.label}, ${zoomed.kids.length} items, ${fmt(zoomed.total)}. Press Escape to zoom out.` : ""}
      </span>
      {tiles.length > 0 && (
        <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">Group</th>
              <th scope="col">Item</th>
              <th scope="col">Value</th>
              <th scope="col">Share of total</th>
            </tr>
          </thead>
          <tbody>
            {tiles.map((t) => (
              <tr key={t.id}>
                <td>{t.group ?? ""}</td>
                <th scope="row">{t.label}</th>
                <td>{fmt(t.value)}</td>
                <td>{pf.format(t.value / total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </div>
  );
}
