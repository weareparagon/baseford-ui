"use client";
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion } from "motion/react";
import type { MotionValue } from "motion/react";
import { Children, createContext, Fragment, isValidElement, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Grip } from "@/lib/icons";
import { spring } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Spans and columns
 * -----------------------------------------------------------------------------------------------*/

/**
 * A value per breakpoint of the grid's own width, not the viewport's:
 * `base` below 480px, `md` from 480px, `lg` from 840px. Missing steps inherit the one below.
 */
export type DashboardGridResponsive = number | { base?: number; md?: number; lg?: number };
type Steps = { base: number; md: number; lg: number };

function steps(value: DashboardGridResponsive | undefined, fallback: Steps): Steps {
  if (value === undefined) return fallback;
  if (typeof value === "number") return { base: value, md: value, lg: value };
  const base = value.base ?? fallback.base;
  const md = value.md ?? value.base ?? fallback.md;
  const lg = value.lg ?? value.md ?? value.base ?? fallback.lg;
  return { base, md, lg };
}

const DEFAULT_COLUMNS: Steps = { base: 2, md: 4, lg: 6 };
const ONE: Steps = { base: 1, md: 1, lg: 1 };

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/

type Node = { el: HTMLDivElement; x: MotionValue<number>; y: MotionValue<number> };
type Active = { id: string; mode: "keyboard" | "pointer"; from: string[] };

type GridContext = {
  order: string[];
  columns: Steps;
  editing: boolean;
  active: Active | null;
  pressed: string | null;
  reduce: boolean;
  hintId: string;
  register: (id: string, node: Node | null) => void;
  pointerDown: (id: string, e: React.PointerEvent<HTMLDivElement>) => void;
  pointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  pointerUp: (e: React.PointerEvent<HTMLDivElement>, canceled: boolean) => void;
  lift: (id: string, label: string) => void;
  step: (id: string, label: string, key: string) => void;
  drop: (id: string, label: string) => void;
  cancel: (id: string, label: string) => void;
};

const GridCtx = createContext<GridContext | null>(null);

/* -------------------------------------------------------------------------------------------------
 * DashboardGrid
 * -----------------------------------------------------------------------------------------------*/

export type DashboardGridProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** Columns at each width of the grid itself. */
  columns?: DashboardGridResponsive;
  /** Height of one row in px. An item with rowSpan 2 is two rows plus the gap. */
  rowHeight?: number;
  /** Gap between panels in px. */
  gap?: number;
  /** Edit mode: panels can be picked up and reordered by pointer or keyboard. */
  editing?: boolean;
  /** The order, as item values. Controlled. */
  order?: string[];
  /** The starting order when uncontrolled. Defaults to the order the children are written in. */
  defaultOrder?: string[];
  /** Called on every swap, while dragging and on each arrow press. */
  onOrderChange?: (order: string[]) => void;
  /** Called once when a drag or keyboard move is dropped somewhere new. The place to save. */
  onOrderCommitted?: (order: string[]) => void;
  /** DashboardGridItem elements, each with a unique value. */
  children: React.ReactNode;
};

/** A grid of panels whose spans follow the grid's own width, with an edit mode for reordering them. */
export function DashboardGrid({
  columns,
  rowHeight = 88,
  gap = 8,
  editing = false,
  order: orderProp,
  defaultOrder,
  onOrderChange,
  onOrderCommitted,
  className,
  style,
  children,
  ...rest
}: DashboardGridProps) {
  const items = Children.toArray(children).filter((c) => isValidElement<DashboardGridItemProps>(c));
  const childIds = items.map((c) => c.props.value);
  const [stored, setStored] = useControllableState({ value: orderProp, defaultValue: defaultOrder ?? childIds, onChange: onOrderChange });

  // Children added later join the end; removed ones drop out.
  const order = [...stored.filter((id) => childIds.includes(id)), ...childIds.filter((id) => !stored.includes(id))];
  const byId = new Map(items.map((c) => [c.props.value, c]));
  const orderKey = order.join("\n");
  const cols = steps(columns, DEFAULT_COLUMNS);

  const reduce = !!useReducedMotion();
  const hintId = useId();
  const [active, setActive] = useState<Active | null>(null);
  const [pressed, setPressed] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const grid = useRef<HTMLDivElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, Node>());
  // Where every panel sat just before the order changed, so each can spring from there.
  const before = useRef<Map<string, { left: number; top: number }> | null>(null);
  const live = useRef(order);
  const drag = useRef<{ id: string; pointer: number; sx: number; sy: number; bx: number; by: number; started: boolean; last: string | null; from: string[] } | null>(null);

  useEffect(() => {
    live.current = order;
  });

  const at = (ids: string[], id: string) => `position ${ids.indexOf(id) + 1} of ${ids.length}`;
  const labelOf = (id: string) => byId.get(id)?.props.label ?? id;

  const apply = (next: string[]) => {
    const snap = new Map<string, { left: number; top: number }>();
    nodes.current.forEach((n, id) => snap.set(id, { left: n.el.offsetLeft, top: n.el.offsetTop }));
    before.current = snap;
    live.current = next;
    setStored(next);
  };

  const moveTo = (id: string, index: number) => {
    const current = live.current;
    const from = current.indexOf(id);
    const to = Math.max(0, Math.min(current.length - 1, index));
    if (from < 0 || from === to) return null;
    const next = [...current];
    next.splice(to, 0, next.splice(from, 1)[0]);
    apply(next);
    return next;
  };

  // FLIP without layout projection: offsetLeft/Top ignore transforms, so the difference between
  // the old and new slot is exact even mid-flight. Neighbors spring home from it; the panel under
  // the pointer absorbs it so it never jumps away from the hand.
  useLayoutEffect(() => {
    const prev = before.current;
    before.current = null;
    if (prev) {
      nodes.current.forEach((n, id) => {
        const p = prev.get(id);
        if (!p) return;
        const dx = p.left - n.el.offsetLeft;
        const dy = p.top - n.el.offsetTop;
        if (!dx && !dy) return;
        const d = drag.current;
        if (d?.id === id && d.started) {
          d.bx += dx;
          d.by += dy;
          n.x.set(n.x.get() + dx);
          n.y.set(n.y.get() + dy);
        } else if (!reduce) {
          const t = active?.mode === "keyboard" ? spring.snappy : spring.soft;
          n.x.set(n.x.get() + dx);
          n.y.set(n.y.get() + dy);
          animate(n.x, 0, t);
          animate(n.y, 0, t);
        }
      });
    }
    // The dashed slot marks where the panel in the air will land.
    const s = slot.current;
    const held = active?.mode === "pointer" ? nodes.current.get(active.id) : undefined;
    if (s) {
      if (held) {
        s.style.left = `${held.el.offsetLeft}px`;
        s.style.top = `${held.el.offsetTop}px`;
        s.style.width = `${held.el.offsetWidth}px`;
        s.style.height = `${held.el.offsetHeight}px`;
      }
      s.toggleAttribute("data-show", !!held);
    }
  }, [orderKey, active, reduce]);

  const settle = (id: string) => {
    const n = nodes.current.get(id);
    if (!n) return;
    if (reduce) {
      n.x.set(0);
      n.y.set(0);
    } else {
      animate(n.x, 0, spring.soft);
      animate(n.y, 0, spring.soft);
    }
  };

  const endDrag = (canceled: boolean) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setPressed(null);
    if (!d.started) return;
    const label = labelOf(d.id);
    if (canceled) {
      apply(d.from);
      setMessage(`Move canceled. ${label} is back at ${at(d.from, d.id)}.`);
    } else {
      setMessage(`${label} dropped, ${at(live.current, d.id)}.`);
      if (d.from.join() !== live.current.join()) onOrderCommitted?.(live.current);
    }
    settle(d.id);
    setActive(null);
  };

  // Escape during a pointer drag puts everything back.
  const dragging = active?.mode === "pointer";
  useEffect(() => {
    if (!dragging) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      endDrag(true);
    };
    const body = document.body.style;
    const prev = { cursor: body.cursor, userSelect: body.userSelect };
    body.cursor = "grabbing";
    body.userSelect = "none";
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      body.cursor = prev.cursor;
      body.userSelect = prev.userSelect;
    };
  });

  const ctx: GridContext = {
    order,
    columns: cols,
    editing,
    active,
    pressed,
    reduce,
    hintId,
    register(id, node) {
      if (node) nodes.current.set(id, node);
      else nodes.current.delete(id);
    },
    pointerDown(id, e) {
      drag.current = { id, pointer: e.pointerId, sx: e.clientX, sy: e.clientY, bx: 0, by: 0, started: false, last: null, from: live.current };
      e.currentTarget.setPointerCapture(e.pointerId);
      setPressed(id);
    },
    pointerMove(e) {
      const d = drag.current;
      const n = d && nodes.current.get(d.id);
      if (!d || !n || e.pointerId !== d.pointer) return;
      const dx = e.clientX - d.sx;
      const dy = e.clientY - d.sy;
      if (!d.started) {
        // A few pixels of slack, so a click on a panel is never a drag.
        if (Math.hypot(dx, dy) < 4) return;
        d.started = true;
        setActive({ id: d.id, mode: "pointer", from: d.from });
      }
      n.x.set(dx + d.bx);
      n.y.set(dy + d.by);

      const box = grid.current?.getBoundingClientRect();
      if (!box) return;
      const px = e.clientX - box.left;
      const py = e.clientY - box.top;
      let hit: string | null = null;
      nodes.current.forEach((o, id) => {
        if (id === d.id || byId.get(id)?.props.locked) return;
        const { offsetLeft: l, offsetTop: t, offsetWidth: w, offsetHeight: h } = o.el;
        if (px >= l && px <= l + w && py >= t && py <= t + h) hit = id;
      });
      // After trading places the pointer is often still over the same neighbor;
      // it has to leave that panel before it can trade with it again.
      if (!hit) d.last = null;
      else if (hit !== d.last) {
        d.last = hit;
        moveTo(d.id, live.current.indexOf(hit));
      }
    },
    pointerUp(e, canceled) {
      if (drag.current?.pointer !== e.pointerId) return;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      endDrag(canceled);
    },
    lift(id, label) {
      setActive({ id, mode: "keyboard", from: order });
      setMessage(`${label} lifted, ${at(order, id)}. Arrow keys move it, Space drops it, Escape cancels.`);
    },
    step(id, label, key) {
      const index = order.indexOf(id);
      let to = index;
      if (key === "ArrowLeft") to = index - 1;
      else if (key === "ArrowRight") to = index + 1;
      else if (key === "Home") to = 0;
      else if (key === "End") to = order.length - 1;
      else {
        // Up and down go to the nearest panel in the row above or below that shares a column.
        const me = nodes.current.get(id)?.el;
        if (!me) return;
        const up = key === "ArrowUp";
        let best: { id: string; gap: number; side: number } | null = null;
        nodes.current.forEach((o, other) => {
          if (other === id) return;
          const el = o.el;
          const overlaps = el.offsetLeft < me.offsetLeft + me.offsetWidth && el.offsetLeft + el.offsetWidth > me.offsetLeft;
          const gapY = up ? me.offsetTop - (el.offsetTop + el.offsetHeight) : el.offsetTop - (me.offsetTop + me.offsetHeight);
          if (!overlaps || gapY < -1) return;
          const side = Math.abs(el.offsetLeft - me.offsetLeft);
          if (!best || gapY < best.gap || (gapY === best.gap && side < best.side)) best = { id: other, gap: gapY, side };
        });
        if (!best) return;
        to = order.indexOf((best as { id: string }).id);
      }
      const next = moveTo(id, to);
      if (!next) return;
      setMessage(`${label}, ${at(next, id)}.`);
      // Alt+arrow moves without lifting, so it commits straight away.
      if (active?.id !== id) onOrderCommitted?.(next);
    },
    drop(id, label) {
      if (active?.id !== id || active.mode !== "keyboard") return;
      setActive(null);
      setMessage(`${label} dropped, ${at(order, id)}.`);
      if (active.from.join() !== order.join()) onOrderCommitted?.(order);
    },
    cancel(id, label) {
      if (active?.id !== id || active.mode !== "keyboard") return;
      apply(active.from);
      setActive(null);
      setMessage(`Move canceled. ${label} is back at ${at(active.from, id)}.`);
    },
  };

  return (
    <GridCtx.Provider value={ctx}>
      <div
        data-editing={editing ? "" : undefined}
        data-dragging={active ? "" : undefined}
        className={cn("@container min-w-0", className)}
        style={
          {
            "--dg-cols-base": cols.base,
            "--dg-cols-md": cols.md,
            "--dg-cols-lg": cols.lg,
            "--dg-row": `${rowHeight}px`,
            "--dg-gap": `${gap}px`,
            ...style,
          } as React.CSSProperties
        }
        {...rest}
      >
        <div
          ref={grid}
          className={cn(
            // Dense flow: a small panel backfills the gap a wide one leaves, so the grid never shows holes.
            "relative grid grid-flow-row-dense auto-rows-(--dg-row) gap-(--dg-gap)",
            "grid-cols-[repeat(var(--dg-cols),minmax(0,1fr))] [--dg-cols:var(--dg-cols-base)]",
            "@min-[480px]:[--dg-cols:var(--dg-cols-md)] @min-[840px]:[--dg-cols:var(--dg-cols-lg)]",
          )}
        >
          <div
            ref={slot}
            aria-hidden
            className="pointer-events-none absolute rounded-xl border border-dashed border-line-2 bg-fg/[0.03] opacity-0 transition-opacity duration-100 data-show:opacity-100"
          />
          {/* Keyed by value, so unkeyed children still keep their identity as they move. */}
          {order.map((id) => (
            <Fragment key={id}>{byId.get(id)}</Fragment>
          ))}
        </div>
        <span id={hintId} className="sr-only">
          Press Space to lift, the arrow keys to move, Space again to drop and Escape to cancel. Alt with an arrow key moves without lifting.
        </span>
        <span role="status" aria-live="polite" className="sr-only">
          {message}
        </span>
      </div>
    </GridCtx.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * DashboardGridItem
 * -----------------------------------------------------------------------------------------------*/

export type DashboardGridItemProps = Omit<
  React.ComponentProps<"div">,
  "children" | "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"
> & {
  /** Unique within the grid. */
  value: string;
  /** Plain-text name, used for the handle's label and the announcements. */
  label: string;
  /** Columns to span at each grid width. Clamped to the columns available. */
  colSpan?: DashboardGridResponsive;
  /** Rows to span at each grid width. */
  rowSpan?: DashboardGridResponsive;
  /** Stays where it is in edit mode. Other panels still flow around it. */
  locked?: boolean;
  children?: React.ReactNode;
};

const interactive = "button, a, input, select, textarea, [role=button], [role=slider], [contenteditable]";

export function DashboardGridItem({ value, label, colSpan, rowSpan, locked = false, className, style, children, ...rest }: DashboardGridItemProps) {
  const grid = useContext(GridCtx);
  if (!grid) throw new Error("DashboardGridItem must be used inside DashboardGrid");
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const handle = useRef<HTMLButtonElement>(null);
  const { register } = grid;

  const span = steps(colSpan, ONE);
  const rows = steps(rowSpan, ONE);
  const movable = grid.editing && !locked;
  const mode = grid.active?.id === value ? grid.active.mode : null;
  const lifted = mode !== null || grid.pressed === value;

  // React moves the focused node when it reorders, which can drop focus. Put it back.
  useLayoutEffect(() => {
    if (mode === "keyboard" && document.activeElement !== handle.current) handle.current?.focus({ preventScroll: true });
  });

  return (
    <motion.div
      ref={(el: HTMLDivElement | null) => {
        register(value, el ? { el, x, y } : null);
        return () => register(value, null);
      }}
      data-editing={grid.editing ? "" : undefined}
      data-lifted={lifted ? "" : undefined}
      data-dragging={mode === "pointer" ? "" : undefined}
      data-locked={locked ? "" : undefined}
      animate={{ scale: lifted && !grid.reduce ? 1.02 : 1 }}
      transition={grid.reduce ? { duration: 0 } : spring.snappy}
      onPointerDown={(e) => {
        if (!movable || e.button !== 0) return;
        const target = e.target as HTMLElement;
        const onHandle = !!target.closest("[data-dashboard-handle]");
        // A mouse can pick a panel up anywhere; touch uses the grip so the page can still scroll.
        if (!onHandle && (e.pointerType !== "mouse" || target.closest(interactive))) return;
        grid.pointerDown(value, e);
      }}
      onPointerMove={grid.pointerMove}
      onPointerUp={(e) => grid.pointerUp(e, false)}
      onPointerCancel={(e) => grid.pointerUp(e, true)}
      style={
        {
          x,
          y,
          "--dg-cs-base": Math.min(span.base, grid.columns.base),
          "--dg-cs-md": Math.min(span.md, grid.columns.md),
          "--dg-cs-lg": Math.min(span.lg, grid.columns.lg),
          "--dg-rs-base": rows.base,
          "--dg-rs-md": rows.md,
          "--dg-rs-lg": rows.lg,
          ...style,
        } as React.ComponentProps<typeof motion.div>["style"]
      }
      className={cn(
        "group/panel relative z-0 min-w-0 rounded-xl border border-line bg-raised text-fg",
        "[grid-column:span_var(--dg-cs)] [grid-row:span_var(--dg-rs)] [--dg-cs:var(--dg-cs-base)] [--dg-rs:var(--dg-rs-base)]",
        "@min-[480px]:[--dg-cs:var(--dg-cs-md)] @min-[480px]:[--dg-rs:var(--dg-rs-md)]",
        "@min-[840px]:[--dg-cs:var(--dg-cs-lg)] @min-[840px]:[--dg-rs:var(--dg-rs-lg)]",
        // z-index steps down over the settle, so a dropped panel stays above its neighbors until it lands.
        "transition-[border-color,box-shadow,z-index] duration-200 ease-out-quart",
        movable && "pointer-fine:cursor-grab pointer-fine:select-none hover:border-line-2",
        lifted && "z-10 border-line-2 shadow-pop pointer-fine:cursor-grabbing",
        className,
      )}
      {...rest}
    >
      {children}
      <AnimatePresence initial={false}>
        {movable && (
          <motion.button
            key="handle"
            ref={handle}
            type="button"
            data-dashboard-handle=""
            aria-label={`Reorder ${label}`}
            aria-describedby={grid.hintId}
            aria-pressed={mode === "keyboard"}
            initial={grid.reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={grid.reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9, transition: { duration: 0.08 } }}
            transition={grid.reduce ? { duration: 0.12 } : spring.pop}
            onKeyDown={(e) => {
              const held = mode === "keyboard";
              const arrow = e.key.startsWith("Arrow");
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                if (held) grid.drop(value, label);
                else grid.lift(value, label);
              } else if ((arrow && (held || e.altKey)) || (held && (e.key === "Home" || e.key === "End"))) {
                e.preventDefault();
                grid.step(value, label, e.key);
              } else if (held && e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                grid.cancel(value, label);
              }
            }}
            onBlur={(e) => {
              // Blur caused by the reorder itself is refocused above; a real Tab away drops the panel.
              const node = e.currentTarget;
              window.setTimeout(() => {
                if (document.activeElement !== node) grid.drop(value, label);
              }, 0);
            }}
            className={cn(
              "absolute right-1.5 top-1.5 z-1 grid size-6 touch-none select-none place-items-center rounded-md border border-line-2 bg-raised text-fg-3 shadow-[var(--shadow)] outline-none",
              "cursor-grab transition-colors duration-150 hover:text-fg active:cursor-grabbing aria-pressed:bg-hover aria-pressed:text-fg",
              "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
              // A 44px target on touch without enlarging the drawing.
              "before:absolute before:-inset-2.5 before:content-[''] pointer-fine:before:hidden",
            )}
          >
            <Grip size={14} />
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
