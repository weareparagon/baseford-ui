"use client";
import { createContext, use, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ChevronDown, ChevronLeft, ChevronRight } from "@/lib/icons";
import { useControllableState } from "@/lib/use-controllable-state";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

type Side = "start" | "end";
type PaneInfo = { open: boolean; folded: boolean; id: string; toggle: () => void };

// What the panes tell the rest of the shell about themselves. A plain store rather than state:
// a pane owns its own open and size, and only a trigger elsewhere in the shell needs to listen.
function createPaneStore() {
  let panes: Partial<Record<Side, PaneInfo>> = {};
  const listeners = new Set<() => void>();
  return {
    get: () => panes,
    set(side: Side, info: PaneInfo | undefined) {
      panes = { ...panes, [side]: info };
      listeners.forEach((l) => l());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}

type ConsoleShellContextValue = {
  rootEl: HTMLDivElement | null;
  /** The shell's width in px, or null before it has been measured. */
  width: number | null;
  panes: ReturnType<typeof createPaneStore>;
  minMainWidth: number;
  /** Whether the dock's body is showing. Its header always is. */
  dockOpen: boolean;
  setDockOpen: (open: boolean) => void;
  toggleDock: () => void;
  dockHeight: number;
  min: number;
  max: number;
  reset: number;
  /** Paints a height without rendering, for the drag. */
  paint: (px: number) => void;
  commit: (px: number) => void;
  dragging: boolean;
  setDragging: (dragging: boolean) => void;
  bodyId: string;
  shortcut: string | false;
};

const ConsoleShellContext = createContext<ConsoleShellContextValue | null>(null);

function useCtx(part: string) {
  const ctx = use(ConsoleShellContext);
  if (!ctx) throw new Error(`<${part}> must be inside <ConsoleShell>`);
  return ctx;
}

/** The dock's state, for a toolbar button or a menu item of your own. */
export function useConsoleShell() {
  const { dockOpen, setDockOpen, toggleDock, dockHeight } = useCtx("useConsoleShell");
  return { dockOpen, setDockOpen, toggleDock, dockHeight };
}

/* -------------------------------------------------------------------------------------------------
 * ConsoleShell
 * -----------------------------------------------------------------------------------------------*/

export type ConsoleShellProps = React.ComponentProps<"div"> & {
  /** Whether the dock's body is showing. Controlled. */
  dockOpen?: boolean;
  defaultDockOpen?: boolean;
  onDockOpenChange?: (open: boolean) => void;
  /** Height of the dock's body in px. Controlled. */
  dockHeight?: number;
  defaultDockHeight?: number;
  /** Called when a drag is released or a key resizes the dock, not on every pointer move. */
  onDockHeightChange?: (height: number) => void;
  minDockHeight?: number;
  maxDockHeight?: number;
  /** The workspace never gets shorter than this; it lowers the dock's maximum in a short shell. */
  minMainHeight?: number;
  /** The workspace never gets narrower than this while a side pane is being resized. */
  minMainWidth?: number;
  /** Shows and hides the dock with ⌘ or Ctrl held. False listens for nothing. */
  shortcut?: string | false;
  /** Moves focus to the next region, or the previous one with Shift. False listens for nothing. */
  regionKey?: string | false;
};

/**
 * The frame of an operations console: a bar, a tool rail, the workspace, a dock under it and a
 * status strip, none of which scroll as a page. It fills its parent, so give that a height.
 */
export function ConsoleShell({
  dockOpen,
  defaultDockOpen = true,
  onDockOpenChange,
  dockHeight,
  defaultDockHeight = 168,
  onDockHeightChange,
  minDockHeight = 96,
  maxDockHeight = 480,
  minMainHeight = 120,
  minMainWidth = 240,
  shortcut = "j",
  regionKey = "F6",
  className,
  style,
  children,
  ref,
  ...rest
}: ConsoleShellProps) {
  const [open, setOpen] = useControllableState({ value: dockOpen, defaultValue: defaultDockOpen, onChange: onDockOpenChange });
  const [size, setSize] = useControllableState({ value: dockHeight, defaultValue: defaultDockHeight, onChange: onDockHeightChange });
  // How tall the dock could be before the workspace reaches its minimum. Unknown until measured.
  const [room, setRoom] = useState(maxDockHeight);
  // A change made from the keyboard lands on the same frame.
  const [instant, setInstant] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [rootEl, setRootEl] = useState<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [panes] = useState(createPaneStore);
  const bodyId = `${useId()}dock`;

  useEffect(() => {
    if (!rootEl) return;
    const measure = () => {
      const main = rootEl.querySelector<HTMLElement>("[data-console-main]");
      const body = rootEl.querySelector<HTMLElement>("[data-console-dock-body]");
      // The two share one column, so their sum is the same whether the dock is open, closed or halfway.
      if (main && body) setRoom(Math.round(main.offsetHeight + body.offsetHeight - minMainHeight));
    };
    const ro = new ResizeObserver(([entry]) => {
      setWidth(Math.round(entry.contentRect.width));
      measure();
    });
    ro.observe(rootEl);
    return () => ro.disconnect();
  }, [rootEl, minMainHeight]);

  const max = Math.max(minDockHeight, Math.min(maxDockHeight, room));
  const height = clamp(size, minDockHeight, max);

  const paint = useCallback(
    (px: number) => {
      rootEl?.style.setProperty("--console-dock", `${px}px`);
      rootEl?.style.setProperty("--console-dock-full", `${Math.max(px, 0)}px`);
    },
    [rootEl],
  );

  const change = useCallback(
    (next: boolean, fromKeyboard = false) => {
      setInstant(fromKeyboard);
      setOpen(next);
    },
    [setOpen],
  );

  const latest = useRef({ open, change });
  useEffect(() => {
    latest.current = { open, change };
  });

  useEffect(() => {
    if (!rootEl || (!shortcut && !regionKey)) return;
    const onKey = (e: KeyboardEvent) => {
      // Only when focus is in the console, or nowhere: another shell or dialog on the page keeps its own keys.
      const active = document.activeElement;
      if (active && active !== document.body && !rootEl.contains(active)) return;

      if (regionKey && e.key === regionKey && !e.altKey && !e.metaKey && !e.ctrlKey) {
        const regions = [...rootEl.querySelectorAll<HTMLElement>("[data-console-region]")].filter((el) => !el.closest("[inert]"));
        if (regions.length === 0) return;
        const at = regions.findIndex((r) => r.contains(active));
        const to = at < 0 ? (e.shiftKey ? regions.length - 1 : 0) : (at + (e.shiftKey ? -1 : 1) + regions.length) % regions.length;
        e.preventDefault();
        regions[to].focus();
        return;
      }

      if (shortcut && e.key.toLowerCase() === shortcut.toLowerCase() && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        latest.current.change(!latest.current.open, true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [rootEl, shortcut, regionKey]);

  const ctx = useMemo<ConsoleShellContextValue>(
    () => ({
      rootEl,
      width,
      panes,
      minMainWidth,
      dockOpen: open,
      setDockOpen: (next) => change(next),
      toggleDock: () => change(!open),
      dockHeight: height,
      min: minDockHeight,
      max,
      reset: clamp(defaultDockHeight, minDockHeight, max),
      paint,
      commit: (px) => {
        const to = clamp(Math.round(px), minDockHeight, max);
        // The drag painted the style directly; put the settled value there too in case it equals the last render's.
        paint(to);
        setSize(to);
      },
      dragging,
      setDragging,
      bodyId,
      shortcut,
    }),
    [rootEl, width, panes, minMainWidth, open, change, height, minDockHeight, max, defaultDockHeight, paint, setSize, dragging, bodyId, shortcut],
  );

  return (
    <ConsoleShellContext value={ctx}>
      <div
        ref={(node) => {
          setRootEl(node);
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        data-dock={open ? "open" : "closed"}
        data-instant={instant || undefined}
        data-dragging={dragging || undefined}
        data-unmeasured={width === null || undefined}
        className={cn(
          "group/console @container/console relative isolate grid h-full w-full min-w-0 overflow-hidden bg-frame text-fg",
          // Rail, start pane, workspace, end pane. A column with nothing in it is zero wide.
          "grid-cols-[auto_auto_minmax(0,1fr)_auto] grid-rows-[auto_minmax(0,1fr)_auto_auto]",
          "[grid-template-areas:'bar_bar_bar_bar'_'rail_start_main_end'_'rail_start_dock_end'_'status_status_status_status']",
          dragging && "cursor-row-resize select-none",
          className,
        )}
        style={{ "--console-dock": `${open ? height : 0}px`, "--console-dock-full": `${height}px`, ...style } as React.CSSProperties}
        {...rest}
      >
        {children}
      </div>
    </ConsoleShellContext>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Regions
 * -----------------------------------------------------------------------------------------------*/

// A region is a stop for the region key. When it takes focus it draws a frame and a tag with
// its name, so the operator sees where the keyboard now is before pressing Tab to go inside. Each
// region puts the tag where it covers least. The frame is an element above the content, not an
// outline, so a sticky header or a full-bleed map inside the region cannot paint over it.
const region = cn(
  "relative outline-none focus-visible:z-10",
  "before:pointer-events-none before:absolute before:inset-0 before:z-10 before:hidden before:border before:border-fg-3 before:content-[''] focus-visible:before:block",
  "after:pointer-events-none after:absolute after:z-10 after:hidden after:h-4 after:whitespace-nowrap after:rounded-sm after:bg-fg after:px-1",
  "after:font-mono after:text-[10px] after:font-medium after:uppercase after:leading-4 after:tracking-[0.08em] after:text-frame after:content-[attr(aria-label)] focus-visible:after:block",
);

export type ConsoleShellBarProps = React.ComponentProps<"div">;

/** The row across the top. A slot: put your top bar in it. */
export function ConsoleShellBar({ "aria-label": label = "Header", className, ...rest }: ConsoleShellBarProps) {
  return <div data-console-region="" role="region" aria-label={label} tabIndex={-1} className={cn(region, "min-w-0 after:left-1/2 after:top-1 after:-translate-x-1/2 [grid-area:bar]", className)} {...rest} />;
}

export type ConsoleShellRailProps = React.ComponentProps<"div">;

/** The narrow column of tools down the left edge. It runs beside both the workspace and the dock. */
export function ConsoleShellRail({ "aria-label": label = "Tools", className, ...rest }: ConsoleShellRailProps) {
  return (
    <div
      data-console-region=""
      role="region"
      aria-label={label}
      tabIndex={-1}
      className={cn(region, "after:bottom-1 after:left-1 flex min-h-0 w-11 flex-col items-center gap-1 border-r border-line py-2 [grid-area:rail]", className)}
      {...rest}
    />
  );
}

export type ConsoleShellMainProps = React.ComponentProps<"main">;

/** The workspace: the map, the table, the trend. It scrolls on its own if its content is taller. */
export function ConsoleShellMain({ "aria-label": label = "Workspace", className, children, ...rest }: ConsoleShellMainProps) {
  return (
    <main data-console-region="" data-console-main="" aria-label={label} tabIndex={-1} className={cn(region, "min-h-0 min-w-0 overflow-hidden after:right-1 after:top-1 [grid-area:main]")} {...rest}>
      {/* The scroller is inside, so the region's frame and tag stay put while the content moves. */}
      <div className={cn("h-full overflow-auto overscroll-contain [scrollbar-width:thin]", className)}>{children}</div>
    </main>
  );
}

export type ConsoleShellStatusProps = React.ComponentProps<"div">;

/** The strip along the bottom. A slot: put your status bar in it. */
export function ConsoleShellStatus({ "aria-label": label = "Status", className, ...rest }: ConsoleShellStatusProps) {
  return <div data-console-region="" role="region" aria-label={label} tabIndex={-1} className={cn(region, "min-w-0 after:left-1/2 after:top-1 after:-translate-x-1/2 [grid-area:status]", className)} {...rest} />;
}

/* -------------------------------------------------------------------------------------------------
 * Dock
 * -----------------------------------------------------------------------------------------------*/

export type ConsoleShellDockProps = React.ComponentProps<"section"> & {
  /** Accessible name of the divider that resizes the dock. */
  resizeLabel?: string;
};

/** The panel under the workspace: events, alarms, a log. Its header stays when the body is folded away. */
export function ConsoleShellDock({ "aria-label": label = "Events", resizeLabel = "Resize dock", className, children, ...rest }: ConsoleShellDockProps) {
  const { dockOpen } = useCtx("ConsoleShellDock");
  return (
    <section
      data-console-region=""
      aria-label={label}
      tabIndex={-1}
      data-state={dockOpen ? "open" : "closed"}
      className={cn(region, "after:-top-2 after:left-1/2 after:-translate-x-1/2 flex min-w-0 flex-col border-t border-line bg-frame [grid-area:dock]", className)}
      {...rest}
    >
      {dockOpen && <Resizer label={resizeLabel} />}
      {children}
    </section>
  );
}

function Resizer({ label }: { label: string }) {
  const { dockHeight, min, max, reset, paint, commit, dragging, setDragging, setDockOpen, bodyId } = useCtx("ConsoleShellDock");
  const drag = useRef<{ y: number; h: number; live: number } | null>(null);

  const release = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(false);
    // Pulled to under half its minimum, the dock was being put away, not resized. It keeps the height it had.
    if (d.live < min / 2) {
      commit(d.h);
      return setDockOpen(false);
    }
    commit(d.live);
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="horizontal"
      aria-controls={bodyId}
      aria-label={label}
      aria-valuenow={dockHeight}
      aria-valuemin={min}
      aria-valuemax={max}
      data-dragging={dragging || undefined}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = { y: e.clientY, h: dockHeight, live: dockHeight };
        setDragging(true);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        // The edge follows the hand below the minimum, so the pull that folds the dock is visible.
        d.live = Math.min(max, d.h + (d.y - e.clientY));
        paint(Math.max(d.live, 0));
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onDoubleClick={() => commit(reset)}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 64 : 16;
        if (e.key === "ArrowUp") commit(dockHeight + step);
        else if (e.key === "ArrowDown") commit(dockHeight - step);
        else if (e.key === "Home") commit(min);
        else if (e.key === "End") commit(max);
        else if (e.key === "Enter") commit(reset);
        else return;
        e.preventDefault();
      }}
      className={cn(
        "group/resizer absolute inset-x-0 -top-1 z-10 h-2 cursor-row-resize touch-none outline-none pointer-coarse:-top-3 pointer-coarse:h-6",
        // The line itself: a hairline that thickens to 2px while it is hovered, held or focused.
        "after:absolute after:inset-x-0 after:top-[3px] after:h-px after:origin-center after:scale-y-0 after:bg-fg-3 after:transition-[scale,background-color] after:duration-150 after:content-[''] pointer-coarse:after:top-[11px]",
        "hover:after:scale-y-200 focus-visible:after:scale-y-200 focus-visible:after:bg-fg-2 data-dragging:after:scale-y-200 data-dragging:after:bg-fg-2 motion-reduce:after:transition-none",
      )}
    />
  );
}

const noop = () => () => {};
const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform);
const notApple = () => false;

export type ConsoleShellDockHeaderProps = React.ComponentProps<"div"> & {
  /** Accessible name of the button that folds the dock. */
  toggleLabel?: string;
};

/** The dock's 32px title row: your title, counts and filters, then the button that folds the body away. */
export function ConsoleShellDockHeader({ toggleLabel = "Dock", className, children, ...rest }: ConsoleShellDockHeaderProps) {
  const { dockOpen, toggleDock, bodyId, shortcut } = useCtx("ConsoleShellDockHeader");
  const apple = useSyncExternalStore(noop, isApple, notApple);
  const keys = shortcut ? `${apple ? "⌘" : "Ctrl "}${shortcut.toUpperCase()}` : null;

  return (
    <div
      className={cn(
        "flex h-8 shrink-0 items-center gap-2 border-b border-line pl-3 pr-1 text-[12px] text-fg-2 transition-[border-color] duration-150 group-data-[dock=closed]/console:border-transparent",
        className,
      )}
      {...rest}
    >
      {children}
      <button
        type="button"
        aria-label={toggleLabel}
        aria-expanded={dockOpen}
        aria-controls={bodyId}
        aria-keyshortcuts={shortcut ? `Meta+${shortcut.toUpperCase()} Control+${shortcut.toUpperCase()}` : undefined}
        title={keys ? `${toggleLabel} (${keys})` : undefined}
        onClick={toggleDock}
        className={cn(
          "relative ml-auto grid size-6 shrink-0 place-items-center rounded-md text-fg-3 outline-none transition-[background-color,color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.92] active:duration-75",
          "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
          "pointer-coarse:before:absolute pointer-coarse:before:-inset-2.5 pointer-coarse:before:content-['']",
        )}
      >
        <ChevronDown size={14} className="transition-[rotate] duration-150 ease-out-expo group-data-[dock=closed]/console:rotate-180 group-data-instant/console:transition-none motion-reduce:transition-none" />
      </button>
    </div>
  );
}

export type ConsoleShellDockBodyProps = React.ComponentProps<"div">;

/** The dock's content. It keeps its full height while the edge travels, so rows never reflow mid-move. */
export function ConsoleShellDockBody({ className, children, ...rest }: ConsoleShellDockBodyProps) {
  const { dockOpen, bodyId } = useCtx("ConsoleShellDockBody");
  return (
    <div
      id={bodyId}
      data-console-dock-body=""
      inert={!dockOpen}
      className={cn(
        "h-(--console-dock) min-h-0 overflow-hidden transition-[height] duration-200 ease-out-expo group-data-[dock=closed]/console:duration-150",
        "group-data-dragging/console:transition-none group-data-instant/console:transition-none motion-reduce:transition-none",
      )}
    >
      <div className={cn("h-(--console-dock-full) overflow-auto overscroll-contain [scrollbar-width:thin]", className)} {...rest}>
        {children}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Side panes
 * -----------------------------------------------------------------------------------------------*/

type PaneContextValue = {
  side: Side;
  shown: boolean;
  collapsible: boolean;
  id: string;
  shortcut: string | false;
  close: () => void;
};

const PaneContext = createContext<PaneContextValue | null>(null);

export type ConsoleShellPaneProps = Omit<React.ComponentProps<"aside">, "onResize"> & {
  /** Which side of the workspace: a navigator at the start, an inspector at the end. One pane per side. */
  side: Side;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Width in px. Controlled. */
  size?: number;
  defaultSize?: number;
  /** Called when a drag is released or a key resizes the pane, not on every pointer move. */
  onSizeChange?: (size: number) => void;
  minSize?: number;
  maxSize?: number;
  /** Lets the pane be put away: by its header button, its shortcut, or a drag released under half its minimum. */
  collapsible?: boolean;
  /** Shell width, in px, under which the pane folds away on its own. It keeps its open state for when there is room again. */
  foldBelow?: number;
  /** Shows and hides the pane with ⌘ or Ctrl held. Defaults to "[" at the start and "]" at the end. */
  shortcut?: string | false;
  /** Accessible name of the divider that resizes the pane. */
  resizeLabel?: string;
};

/**
 * A pane beside the workspace. It is a region of its own in the region-key cycle, resizes from
 * its inner edge, and remembers its width while it is collapsed or folded away.
 */
export function ConsoleShellPane({
  side,
  open,
  defaultOpen = true,
  onOpenChange,
  size,
  defaultSize = 220,
  onSizeChange,
  minSize = 160,
  maxSize = 360,
  collapsible = true,
  foldBelow = side === "end" ? 760 : 560,
  shortcut = side === "end" ? "]" : "[",
  resizeLabel = "Resize pane",
  "aria-label": label = side === "end" ? "Inspector" : "Navigator",
  className,
  style,
  children,
  ref,
  ...rest
}: ConsoleShellPaneProps) {
  const { rootEl, width: shellWidth, panes, minMainWidth } = useCtx("ConsoleShellPane");
  const [isOpen, setOpen] = useControllableState({ value: open, defaultValue: defaultOpen, onChange: onOpenChange });
  const [stored, setStored] = useControllableState({ value: size, defaultValue: defaultSize, onChange: onSizeChange });
  const [instant, setInstant] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [el, setEl] = useState<HTMLElement | null>(null);
  const id = `${useId()}pane`;

  const folded = shellWidth !== null && shellWidth < foldBelow;
  const shown = isOpen && !folded;
  const width = clamp(stored, minSize, maxSize);

  const change = useCallback(
    (next: boolean, fromKeyboard = false) => {
      setInstant(fromKeyboard);
      setOpen(next);
      // Focus must not be left inside a pane that is going away: hand it to this pane's trigger, or the workspace.
      if (!next && el?.contains(document.activeElement)) {
        (rootEl?.querySelector<HTMLElement>(`[data-console-pane-trigger="${side}"]`) ?? rootEl?.querySelector<HTMLElement>("[data-console-main]"))?.focus();
      }
    },
    [setOpen, el, rootEl, side],
  );

  const latest = useRef({ isOpen, folded, change });
  useEffect(() => {
    latest.current = { isOpen, folded, change };
  });

  useEffect(() => {
    panes.set(side, { open: isOpen, folded, id, toggle: () => latest.current.change(!latest.current.isOpen) });
    return () => panes.set(side, undefined);
  }, [panes, side, isOpen, folded, id]);

  useEffect(() => {
    if (!rootEl || !shortcut || !collapsible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== shortcut || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || latest.current.folded) return;
      const active = document.activeElement;
      if (active && active !== document.body && !rootEl.contains(active)) return;
      e.preventDefault();
      latest.current.change(!latest.current.isOpen, true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [rootEl, shortcut, collapsible]);

  const paint = (px: number) => {
    el?.style.setProperty("--console-pane", `${px}px`);
    el?.style.setProperty("--console-pane-full", `${Math.max(px, minSize)}px`);
  };
  // The widest this pane can be right now without squeezing the workspace under its minimum.
  const room = () => {
    const main = rootEl?.querySelector<HTMLElement>("[data-console-main]");
    return Math.max(minSize, Math.min(maxSize, main && el ? main.offsetWidth + el.offsetWidth - minMainWidth : maxSize));
  };
  const commit = (px: number) => {
    const to = clamp(Math.round(px), minSize, room());
    paint(to);
    setStored(to);
  };

  const drag = useRef<{ x: number; w: number; live: number; max: number } | null>(null);
  const release = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setDragging(false);
    if (collapsible && d.live < minSize / 2) {
      commit(d.w);
      return change(false);
    }
    commit(d.live);
  };
  // Toward the workspace is wider: right for the start pane, left for the end pane, mirrored in RTL.
  const toward = (target: Element) => (side === "start" ? 1 : -1) * (getComputedStyle(target).direction === "rtl" ? -1 : 1);

  const ctx = useMemo<PaneContextValue>(() => ({ side, shown, collapsible, id, shortcut, close: () => change(false) }), [side, shown, collapsible, id, shortcut, change]);

  return (
    <PaneContext value={ctx}>
      <aside
        ref={(node) => {
          setEl(node);
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        id={id}
        data-console-region=""
        aria-label={label}
        tabIndex={-1}
        inert={!shown}
        data-side={side}
        data-state={shown ? "open" : "closed"}
        data-instant={instant || undefined}
        data-dragging={dragging || undefined}
        className={cn(
          region,
          "min-h-0 w-(--console-pane) after:bottom-1 after:left-1/2 after:-translate-x-1/2",
          side === "start" ? "[grid-area:start]" : "[grid-area:end]",
          // Before the first measure a narrow shell already has no panes, so a phone never paints three columns.
          side === "start" ? "group-data-unmeasured/console:@max-[560px]/console:hidden" : "group-data-unmeasured/console:@max-[760px]/console:hidden",
          "transition-[width] duration-200 ease-out-expo data-[state=closed]:duration-150 data-dragging:transition-none data-instant:transition-none motion-reduce:transition-none",
        )}
        style={{ "--console-pane": `${shown ? width : 0}px`, "--console-pane-full": `${width}px`, ...style } as React.CSSProperties}
        {...rest}
      >
        {/* The content keeps its width and its place while the edge travels over it. */}
        <div className={cn("flex h-full w-full overflow-hidden", side === "end" && "justify-end")}>
          <div className={cn("flex h-full w-(--console-pane-full) shrink-0 flex-col bg-frame", side === "start" ? "border-r border-line" : "border-l border-line", className)}>{children}</div>
        </div>
        {shown && (
          <div
            role="separator"
            tabIndex={0}
            aria-orientation="vertical"
            aria-controls={id}
            aria-label={resizeLabel}
            aria-valuenow={width}
            aria-valuemin={minSize}
            aria-valuemax={maxSize}
            data-dragging={dragging || undefined}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, w: width, live: width, max: room() };
              setDragging(true);
            }}
            onPointerMove={(e) => {
              const d = drag.current;
              if (!d) return;
              d.live = Math.min(d.max, d.w + (e.clientX - d.x) * toward(e.currentTarget));
              // Below its minimum only a collapsible pane follows the hand, to show the pull that puts it away.
              paint(Math.max(d.live, collapsible ? 0 : minSize));
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onDoubleClick={() => commit(defaultSize)}
            onKeyDown={(e) => {
              const step = (e.shiftKey ? 64 : 16) * toward(e.currentTarget);
              if (e.key === "ArrowRight") commit(width + step);
              else if (e.key === "ArrowLeft") commit(width - step);
              else if (e.key === "Home") commit(minSize);
              else if (e.key === "End") commit(maxSize);
              else if (e.key === "Enter") commit(defaultSize);
              else return;
              e.preventDefault();
            }}
            className={cn(
              "absolute inset-y-0 z-10 w-2 cursor-col-resize touch-none outline-none pointer-coarse:w-6",
              side === "start" ? "-right-1 pointer-coarse:-right-3" : "-left-1 pointer-coarse:-left-3",
              "after:absolute after:inset-y-0 after:left-1/2 after:w-px after:-translate-x-1/2 after:scale-x-0 after:bg-fg-3 after:transition-[scale,background-color] after:duration-150 after:content-['']",
              "hover:after:scale-x-200 focus-visible:after:scale-x-200 focus-visible:after:bg-fg-2 data-dragging:after:scale-x-200 data-dragging:after:bg-fg-2 motion-reduce:after:transition-none",
            )}
          />
        )}
      </aside>
    </PaneContext>
  );
}

export type ConsoleShellPaneHeaderProps = React.ComponentProps<"div"> & {
  /** Accessible name of the collapse button. */
  collapseLabel?: string;
};

/** A pane's 32px title row: its title, then the button that puts the pane away. */
export function ConsoleShellPaneHeader({ collapseLabel = "Collapse pane", className, children, ...rest }: ConsoleShellPaneHeaderProps) {
  const pane = use(PaneContext);
  if (!pane) throw new Error("<ConsoleShellPaneHeader> must be inside <ConsoleShellPane>");
  const apple = useSyncExternalStore(noop, isApple, notApple);
  const keys = pane.shortcut ? `${apple ? "⌘" : "Ctrl "}${pane.shortcut.toUpperCase()}` : null;
  const Icon = pane.side === "start" ? ChevronLeft : ChevronRight;

  return (
    <div className={cn("flex h-8 shrink-0 items-center gap-2 border-b border-line pl-3 pr-1 text-[12px] font-medium text-fg", className)} {...rest}>
      <div className="min-w-0 flex-1 truncate">{children}</div>
      {pane.collapsible && (
        <button
          type="button"
          aria-label={collapseLabel}
          aria-expanded={pane.shown}
          aria-controls={pane.id}
          aria-keyshortcuts={pane.shortcut ? `Meta+${pane.shortcut} Control+${pane.shortcut}` : undefined}
          title={keys ? `${collapseLabel} (${keys})` : undefined}
          onClick={pane.close}
          className={cn(
            "relative grid size-6 shrink-0 place-items-center rounded-md text-fg-3 outline-none transition-[background-color,color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.92] active:duration-75",
            "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
            "pointer-coarse:before:absolute pointer-coarse:before:-inset-2.5 pointer-coarse:before:content-['']",
          )}
        >
          <Icon size={14} className="rtl:rotate-180" />
        </button>
      )}
    </div>
  );
}

export type ConsoleShellPaneTriggerProps = Omit<React.ComponentProps<"button">, "children"> & {
  side: Side;
  /** Accessible name. The expanded state says whether the pane is showing. */
  label?: string;
};

/**
 * A button for the bar that shows and hides a side pane, and the way back once a pane has been
 * collapsed. Its icon is the shell with that pane filled in. Disabled while the pane is folded away.
 */
export function ConsoleShellPaneTrigger({ side, label = side === "end" ? "Inspector" : "Navigator", className, onClick, ...rest }: ConsoleShellPaneTriggerProps) {
  const { panes } = useCtx("ConsoleShellPaneTrigger");
  const pane = useSyncExternalStore(panes.subscribe, panes.get, panes.get)[side];
  const on = !!pane?.open && !pane.folded;

  return (
    <button
      type="button"
      data-console-pane-trigger={side}
      aria-label={label}
      title={label}
      aria-expanded={on}
      aria-controls={pane?.id}
      disabled={!pane || pane.folded}
      data-state={on ? "open" : "closed"}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) pane?.toggle();
      }}
      className={cn(
        "group/trigger relative grid size-7 shrink-0 place-items-center rounded-md text-fg-3 outline-none transition-[background-color,color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.94] active:duration-75 aria-expanded:text-fg-2",
        "disabled:pointer-events-none disabled:opacity-40",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
        "pointer-coarse:before:absolute pointer-coarse:before:-inset-2 pointer-coarse:before:content-['']",
        className,
      )}
      {...rest}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={cn("shrink-0", side === "end" && "-scale-x-100")}>
        <rect x="2.25" y="2.75" width="11.5" height="10.5" rx="1.75" />
        <path d="M6.25 2.75v10.5" />
        <rect
          x="3.6"
          y="4.1"
          width="1.4"
          height="7.8"
          rx=".5"
          fill="currentColor"
          stroke="none"
          className="origin-top transition-[scale,opacity] duration-150 ease-out-expo [transform-box:fill-box] group-data-[state=closed]/trigger:scale-y-0 group-data-[state=closed]/trigger:opacity-0 motion-reduce:transition-none"
        />
      </svg>
    </button>
  );
}
