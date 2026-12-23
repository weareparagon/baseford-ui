"use client";
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ChevronLeft } from "@/lib/icons";
import { dur, ease, spring } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/

type Ctx = {
  value: string | null;
  stacked: boolean;
  detailOpen: boolean;
  /** True while the last input was a key: moves land on the same frame. */
  instant: boolean;
  select: (value: string) => void;
  back: () => void;
  listId: string;
  width: number;
  min: number;
  max: number;
  reset: number;
  dragging: boolean;
  setDragging: (dragging: boolean) => void;
  commitWidth: (width: number) => void;
  root: React.RefObject<HTMLDivElement | null>;
};

const SplitCtx = createContext<Ctx | null>(null);
const useCtx = (part: string) => {
  const ctx = useContext(SplitCtx);
  if (!ctx) throw new Error(`${part} must be used inside SplitView`);
  return ctx;
};

/** Selection and layout of the nearest SplitView, for rows and toolbars you build yourself. */
export function useSplitView() {
  const { value, stacked, detailOpen, select, back } = useCtx("useSplitView");
  return { value, stacked, detailOpen, select, back };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
// The further past the limit, the less it gives; never more than `limit` px.
const rubber = (over: number, limit: number) => (limit * over * 0.55) / (limit + over * 0.55);

/* -------------------------------------------------------------------------------------------------
 * SplitView
 * -----------------------------------------------------------------------------------------------*/

export type SplitViewProps = Omit<React.ComponentProps<"div">, "defaultValue"> & {
  /** The selected record, or null for none. Controlled. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Stacked layout only: whether the detail is pushed in over the list. Controlled. */
  detailOpen?: boolean;
  defaultDetailOpen?: boolean;
  onDetailOpenChange?: (open: boolean) => void;
  /** Width of the list in px. Controlled; pair with onListWidthChange. */
  listWidth?: number;
  defaultListWidth?: number;
  /** Called when a drag is released or a key resizes the list. The place to persist it. */
  onListWidthChange?: (width: number) => void;
  minListWidth?: number;
  maxListWidth?: number;
  /** The detail never gets narrower than this; it caps how far the divider travels. */
  minDetailWidth?: number;
  /** Below this container width, in px, the panes stack and selecting pushes the detail in. */
  stackBelow?: number;
};

/**
 * Master–detail. Side by side with a divider when there is room; stacked, with the detail
 * pushed over the list, when the container (not the viewport) is narrow.
 */
export function SplitView({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  detailOpen: detailOpenProp,
  defaultDetailOpen = false,
  onDetailOpenChange,
  listWidth,
  defaultListWidth = 280,
  onListWidthChange,
  minListWidth = 200,
  maxListWidth = 420,
  minDetailWidth = 260,
  stackBelow = 520,
  className,
  style,
  onKeyDownCapture,
  onPointerDownCapture,
  children,
  ...rest
}: SplitViewProps) {
  const [value, setValue] = useControllableState<string | null>({ value: valueProp, defaultValue, onChange: onValueChange });
  const [detailOpen, setDetailOpen] = useControllableState({ value: detailOpenProp, defaultValue: defaultDetailOpen, onChange: onDetailOpenChange });
  const [stored, setStored] = useControllableState({ value: listWidth, defaultValue: defaultListWidth, onChange: onListWidthChange });
  const [room, setRoom] = useState<number | null>(null);
  const [instant, setInstant] = useState(false);
  const [dragging, setDragging] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const listId = useId();

  const stacked = room !== null && room < stackBelow;
  const max = Math.max(minListWidth, Math.min(maxListWidth, (room ?? Infinity) - minDetailWidth));
  const width = clamp(stored, minListWidth, max);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let was: boolean | null = null;
    const ro = new ResizeObserver(() => {
      const w = Math.round(el.clientWidth);
      const now = w < stackBelow;
      // Crossing the threshold rearranges the panes; that is a layout change, not a move to watch.
      if (was !== null && was !== now) setInstant(true);
      was = now;
      setRoom(w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [stackBelow]);

  const focusLater = (selector: string) =>
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true }));

  const ctx: Ctx = {
    value,
    stacked,
    detailOpen,
    instant,
    listId,
    width,
    min: minListWidth,
    max,
    reset: clamp(defaultListWidth, minListWidth, max),
    dragging,
    setDragging,
    root,
    select(next) {
      setValue(next);
      setDetailOpen(true);
      // Stacked, the list is about to leave: focus goes with the reader into the record.
      if (stacked) focusLater("[data-split-detail]");
    },
    back() {
      setDetailOpen(false);
      if (stacked) focusLater("[data-split-item][aria-current]");
    },
    commitWidth(next) {
      const w = Math.round(clamp(next, minListWidth, max));
      root.current?.style.setProperty("--split-list", `${w}px`);
      setStored(w);
    },
  };

  return (
    <SplitCtx.Provider value={ctx}>
      <div
        ref={root}
        data-layout={stacked ? "stacked" : "split"}
        data-view={stacked ? (detailOpen ? "detail" : "list") : undefined}
        data-instant={instant ? "" : undefined}
        data-dragging={dragging ? "" : undefined}
        onKeyDownCapture={(e) => {
          setInstant(true);
          onKeyDownCapture?.(e);
        }}
        onPointerDownCapture={(e) => {
          setInstant(false);
          onPointerDownCapture?.(e);
        }}
        style={{ ...style, "--split-list": `${width}px` } as React.CSSProperties}
        className={cn("group/split relative flex size-full min-h-0 min-w-0 overflow-hidden bg-frame text-fg", className)}
        {...rest}
      >
        {children}
      </div>
    </SplitCtx.Provider>
  );
}

// A stacked pane slides on the drawer curve; side by side it does not move at all.
const pane = cn(
  "min-h-0 min-w-0 group-data-[layout=stacked]/split:absolute group-data-[layout=stacked]/split:inset-0",
  "group-data-[layout=stacked]/split:transition-[translate] group-data-[layout=stacked]/split:duration-[280ms] group-data-[layout=stacked]/split:ease-drawer",
  "group-data-instant/split:duration-0! motion-reduce:transition-none",
);

/* -------------------------------------------------------------------------------------------------
 * SplitViewList
 * -----------------------------------------------------------------------------------------------*/

export type SplitViewListProps = React.ComponentProps<"div"> & {
  /** Arrow keys select as they move, like a mail client. Ignored while stacked, where selecting navigates. */
  selectOnFocus?: boolean;
  /** Accessible name of the divider that follows the list. */
  resizeLabel?: string;
};

export function SplitViewList({ selectOnFocus = false, resizeLabel = "Resize list", className, children, onKeyDown, ...rest }: SplitViewListProps) {
  const ctx = useCtx("SplitViewList");
  const { value, stacked, detailOpen, instant, listId, select } = ctx;
  const reduce = useReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const y = useMotionValue(0);
  const x = useMotionValue(0);
  const h = useMotionValue(0);
  const w = useMotionValue(0);
  const opacity = useMotionValue(0);
  const jump = useRef(true);
  useEffect(() => {
    jump.current = instant || !!reduce;
  });

  // One marker for the whole list. It glides to the selected row on a pointer pick and
  // jumps for keys, first paint and anything that only resized the rows.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let first = true;
    const place = (glide: boolean) => {
      const row = el.querySelector<HTMLElement>("[data-split-item][aria-current]");
      if (!row) {
        opacity.set(0);
        first = true;
        return;
      }
      const to = { y: row.offsetTop, x: row.offsetLeft, h: row.offsetHeight, w: row.offsetWidth };
      if (glide && !first && !jump.current) {
        animate(y, to.y, spring.snappy);
        animate(h, to.h, spring.snappy);
      } else {
        y.jump(to.y);
        h.jump(to.h);
      }
      x.jump(to.x);
      w.jump(to.w);
      opacity.set(1);
      first = false;
    };
    place(true);
    const ro = new ResizeObserver(() => place(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [value, y, x, h, w, opacity]);

  // One tab stop for the list: the selected row, or the first.
  useEffect(() => {
    const rows = [...(scroller.current?.querySelectorAll<HTMLElement>("[data-split-item]") ?? [])];
    const stop = rows.find((r) => r.hasAttribute("aria-current")) ?? rows.find((r) => !r.hasAttribute("disabled"));
    for (const r of rows) r.tabIndex = r === stop ? 0 : -1;
  });

  const hidden = stacked && detailOpen;

  return (
    <>
      <div
        ref={scroller}
        id={listId}
        data-split-list=""
        inert={hidden}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.defaultPrevented || !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
          const rows = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-split-item]:not([disabled])")];
          const at = rows.indexOf(document.activeElement as HTMLElement);
          if (at < 0) return;
          const next = e.key === "Home" ? rows[0] : e.key === "End" ? rows[rows.length - 1] : rows[at + (e.key === "ArrowDown" ? 1 : -1)];
          e.preventDefault();
          if (!next) return;
          next.focus();
          if (selectOnFocus && !stacked && next.dataset.value) select(next.dataset.value);
        }}
        className={cn(
          pane,
          "relative shrink-0 overflow-y-auto overscroll-contain [scrollbar-width:thin]",
          "group-data-[layout=split]/split:w-(--split-list)",
          // Drifts a quarter of the way out under the detail, so the way back reads as a pop, not a new page.
          hidden && "-translate-x-1/4",
          className,
        )}
        {...rest}
      >
        <motion.span
          aria-hidden
          style={{ y, x, height: h, width: w, opacity }}
          className="pointer-events-none absolute left-0 top-0 rounded-lg bg-hover before:absolute before:inset-y-2.5 before:left-0 before:w-0.5 before:rounded-full before:bg-signal before:content-['']"
        />
        {children}
      </div>
      {!stacked && <Divider label={resizeLabel} />}
    </>
  );
}

/* -------------------------------------------------------------------------------------------------
 * The divider
 * -----------------------------------------------------------------------------------------------*/

function Divider({ label }: { label: string }) {
  const { width, min, max, reset, listId, dragging, setDragging, commitWidth, root } = useCtx("SplitViewList");
  const reduce = useReducedMotion();
  const drag = useRef<{ x: number; w: number; live: number } | null>(null);
  const write = (px: number) => root.current?.style.setProperty("--split-list", `${px}px`);

  const release = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(false);
    const to = clamp(d.live, min, max);
    // Past a limit it was only stretched: let it spring back before the width is committed.
    if (d.live !== to && !reduce) animate(d.live, to, { ...spring.snappy, onUpdate: write, onComplete: () => commitWidth(to) });
    else commitWidth(to);
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-controls={listId}
      aria-label={label}
      aria-valuenow={width}
      aria-valuemin={min}
      aria-valuemax={max}
      data-dragging={dragging ? "" : undefined}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { x: e.clientX, w: width, live: width };
        setDragging(true);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const dir = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
        const raw = d.w + (e.clientX - d.x) * dir;
        d.live = raw > max ? max + rubber(raw - max, 24) : raw < min ? min - rubber(min - raw, 24) : raw;
        // Straight to the style: the drag never renders React.
        write(d.live);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onDoubleClick={() => commitWidth(reset)}
      onKeyDown={(e) => {
        const dir = getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
        const step = (e.shiftKey ? 64 : 16) * dir;
        let next: number | null = null;
        if (e.key === "ArrowLeft") next = width - step;
        else if (e.key === "ArrowRight") next = width + step;
        else if (e.key === "Home") next = min;
        else if (e.key === "End") next = max;
        else if (e.key === "Enter") next = reset;
        if (next === null) return;
        e.preventDefault();
        commitWidth(next);
      }}
      className={cn(
        "group/divider relative z-[1] w-px flex-none cursor-col-resize touch-none select-none bg-line outline-none",
        "transition-[background-color] duration-150 hover:bg-fg-4 hover:delay-150 focus-visible:bg-fg-3 data-dragging:bg-fg-3 data-dragging:delay-0",
        // The line is 1px; the target is 9px, 21px on touch, centered on it.
        "before:absolute before:inset-y-0 before:-inset-x-1 before:content-[''] pointer-coarse:before:-inset-x-2.5",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute left-1/2 top-1/2 h-6 w-[5px] -translate-x-1/2 -translate-y-1/2 scale-y-50 rounded-full bg-fg-3 opacity-0 ring-2 ring-frame",
          "transition-[opacity,scale,background-color] duration-150 ease-out-expo motion-reduce:transition-opacity",
          "group-hover/divider:scale-y-100 group-hover/divider:opacity-100 group-hover/divider:delay-150",
          "group-focus-visible/divider:scale-y-100 group-focus-visible/divider:opacity-100",
          "group-data-dragging/divider:scale-y-110 group-data-dragging/divider:bg-fg group-data-dragging/divider:opacity-100 group-data-dragging/divider:delay-0",
          "pointer-coarse:scale-y-100 pointer-coarse:opacity-100",
        )}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * SplitViewItem
 * -----------------------------------------------------------------------------------------------*/

export type SplitViewItemProps = Omit<React.ComponentProps<"button">, "value"> & {
  /** The record this row selects. */
  value: string;
};

/** A row in the list. Selecting it shows its record; stacked, it also pushes the detail in. */
export function SplitViewItem({ value, className, onClick, children, ...rest }: SplitViewItemProps) {
  const ctx = useCtx("SplitViewItem");
  const current = ctx.value === value;
  return (
    <button
      type="button"
      data-split-item=""
      data-value={value}
      data-current={current ? "" : undefined}
      aria-current={current ? "true" : undefined}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) ctx.select(value);
      }}
      className={cn(
        "relative flex min-h-11 w-full select-none items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[13px] text-fg outline-none pointer-coarse:min-h-12",
        "touch-manipulation [-webkit-tap-highlight-color:transparent]",
        "transition-[background-color] duration-100 hover:bg-fg/[0.04] data-current:hover:bg-transparent active:bg-fg/[0.07]",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------------------------------
 * SplitViewDetail
 * -----------------------------------------------------------------------------------------------*/

export type SplitViewDetailProps = React.ComponentProps<"div"> & {
  /** Shown while nothing is selected. Usually a SplitViewEmpty. */
  empty?: React.ReactNode;
};

export function SplitViewDetail({ empty, className, children, onKeyDown, "aria-label": label = "Details", ...rest }: SplitViewDetailProps) {
  const { value, stacked, detailOpen, instant, back } = useCtx("SplitViewDetail");
  const reduce = useReducedMotion();
  const hidden = stacked && !detailOpen;
  const still = instant || !!reduce || stacked;

  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={-1}
      data-split-detail=""
      data-empty={value === null ? "" : undefined}
      inert={hidden}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (stacked && e.key === "Escape" && !e.defaultPrevented) {
          e.preventDefault();
          back();
        }
      }}
      className={cn(
        pane,
        "grid flex-1 grid-cols-1 grid-rows-1 bg-frame outline-none",
        hidden && "translate-x-full",
        className,
      )}
      {...rest}
    >
      {/* Side by side, a new record fades over the old one; stacked, the slide already says it changed. */}
      <AnimatePresence initial={false}>
        <motion.div
          key={value ?? "\u0000empty"}
          className="col-start-1 row-start-1 flex min-h-0 min-w-0 flex-col"
          initial={{ opacity: still ? 1 : 0 }}
          animate={{ opacity: 1, transition: { duration: still ? 0 : dur.menu, ease: ease.out, delay: still ? 0 : 0.04 } }}
          exit={{ opacity: 0, pointerEvents: "none", transition: { duration: still ? 0 : dur.press } }}
        >
          {value === null ? empty : children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * SplitViewBack
 * -----------------------------------------------------------------------------------------------*/

export type SplitViewBackProps = React.ComponentProps<"button">;

/** Returns to the list. Renders nothing while the panes sit side by side. */
export function SplitViewBack({ className, children = "Back", onClick, ...rest }: SplitViewBackProps) {
  const { stacked, back } = useCtx("SplitViewBack");
  if (!stacked) return null;
  return (
    <button
      type="button"
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) back();
      }}
      className={cn(
        "group/back relative -ml-1.5 inline-flex h-8 shrink-0 select-none items-center gap-0.5 rounded-lg pl-1 pr-2 text-[13px] font-medium text-fg-2 outline-none",
        "touch-manipulation [-webkit-tap-highlight-color:transparent]",
        "transition-[background-color,color,scale] duration-150 ease-out-quart hover:bg-hover hover:text-fg active:scale-[0.97] active:duration-75",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
        "before:absolute before:-inset-y-1.5 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
        className,
      )}
      {...rest}
    >
      <ChevronLeft className="transition-[translate] duration-150 ease-out-quart group-hover/back:-translate-x-0.5 motion-reduce:transition-none" />
      {children}
    </button>
  );
}

/* -------------------------------------------------------------------------------------------------
 * SplitViewEmpty
 * -----------------------------------------------------------------------------------------------*/

export type SplitViewEmptyProps = Omit<React.ComponentProps<"div">, "title"> & {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
};

/** The nothing-selected state for SplitViewDetail's `empty` slot: one line, one hint, an optional action. */
export function SplitViewEmpty({ icon, title, description, className, children, ...rest }: SplitViewEmptyProps) {
  return (
    <div className={cn("flex flex-1 flex-col items-center justify-center gap-1 p-6 text-center", className)} {...rest}>
      {icon && <span className="mb-2 grid size-9 place-items-center rounded-lg border border-line bg-raised text-fg-3">{icon}</span>}
      <p className="text-[13px] font-medium tracking-[-0.005em] text-fg">{title}</p>
      {description && <p className="max-w-[26ch] text-[12.5px] leading-[1.5] text-fg-3 text-pretty">{description}</p>}
      {children && <div className="mt-3 flex items-center gap-2">{children}</div>}
    </div>
  );
}
