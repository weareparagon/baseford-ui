"use client";
import { Collapsible } from "@base-ui/react/collapsible";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ChevronRight, X } from "@/lib/icons";
import { dur, ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/

type Ctx = {
  open: boolean;
  overlay: boolean;
  pinned: boolean;
  setPinned: (pinned: boolean) => void;
  close: () => void;
  sections: Record<string, boolean>;
  setSection: (id: string, open: boolean) => void;
};

const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const InspectorCtx = createContext<Ctx | null>(null);
const useInspector = (part: string) => {
  const ctx = useContext(InspectorCtx);
  if (!ctx) throw new Error(`${part} must be used inside InspectorPanel`);
  return ctx;
};

/* -------------------------------------------------------------------------------------------------
 * Section memory: which sections are open, kept across selections and (with a key) across visits
 * -----------------------------------------------------------------------------------------------*/

const MEMORY_EVENT = "inspector-panel:sections";
const subscribeMemory = (notify: () => void) => {
  window.addEventListener(MEMORY_EVENT, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(MEMORY_EVENT, notify);
    window.removeEventListener("storage", notify);
  };
};
const readMemory = (key?: string) => {
  if (!key) return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
};

function useSectionMemory(storageKey?: string) {
  // The stored string is read as an external store, so the server render and the first client render agree.
  const raw = useSyncExternalStore(subscribeMemory, () => readMemory(storageKey), () => null);
  const [local, setLocal] = useState<Record<string, boolean>>({});
  const sections = useMemo(() => {
    let stored: Record<string, boolean> = {};
    try {
      if (raw) stored = JSON.parse(raw) as Record<string, boolean>;
    } catch {
      // A value someone else wrote under the same key: ignore it.
    }
    return { ...stored, ...local };
  }, [raw, local]);

  const setSection = (id: string, open: boolean) => {
    const next = { ...sections, [id]: open };
    setLocal((prev) => ({ ...prev, [id]: open }));
    if (!storageKey) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(MEMORY_EVENT));
    } catch {
      // Private mode or a full quota: the state still holds for this visit.
    }
  };
  return { sections, setSection };
}

/* -------------------------------------------------------------------------------------------------
 * InspectorPanel
 * -----------------------------------------------------------------------------------------------*/

export type InspectorPanelProps = Omit<React.ComponentProps<"aside">, "children"> & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Pinned panels ignore Escape and stay beside the content until the close button is pressed. */
  pinned?: boolean;
  defaultPinned?: boolean;
  onPinnedChange?: (pinned: boolean) => void;
  /** Identity of what is shown, usually the selected row's id. Changing it while open crossfades the content. */
  contentKey?: string | number;
  /** Docked width in px. */
  width?: number;
  /** Below this container width, in px, the panel lies over the content as a sheet instead of pushing it. */
  overlayBelow?: number;
  /** localStorage key for the sections' open state. Without it they are remembered until the page reloads. */
  storageKey?: string;
  /** Where focus goes on close. Defaults to whatever had focus when the panel opened or last changed content. */
  finalFocus?: React.RefObject<HTMLElement | null>;
  children?: React.ReactNode;
};

/**
 * A detail panel that sits beside the content. Put it last inside a `relative flex` row:
 * it measures that row to decide between pushing the content and lying over it.
 */
export function InspectorPanel({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  pinned: pinnedProp,
  defaultPinned = false,
  onPinnedChange,
  contentKey,
  width = 320,
  overlayBelow = 560,
  storageKey,
  finalFocus,
  "aria-label": label = "Details",
  className,
  style,
  children,
  onKeyDown,
  ...rest
}: InspectorPanelProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const [pinned, setPinned] = useControllableState({ value: pinnedProp, defaultValue: defaultPinned, onChange: onPinnedChange });
  const [overlay, setOverlay] = useState(false);
  // Keyboard-driven opens, closes and swaps land on the same frame; pointer ones move.
  const [keyNav, setKeyNav] = useState(false);
  const reduce = useReducedMotion();
  const { sections, setSection } = useSectionMemory(storageKey);

  const panel = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const live = useRef({ open, pinned, overlay });
  useEffect(() => {
    live.current = { open, pinned, overlay };
  });

  // The row that opened it, or the latest row picked while it was open: focus goes back there.
  useEffect(() => {
    if (!open) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body && !panel.current?.contains(active)) opener.current = active;
    if (overlay) panel.current?.focus({ preventScroll: true });
  }, [open, overlay, contentKey]);

  const close = () => {
    const el = panel.current;
    const inside = !!el && (el.contains(document.activeElement) || document.activeElement === document.body);
    setOpen(false);
    if (!inside && !live.current.overlay) return;
    const target = finalFocus?.current ?? opener.current;
    // A frame later: as a sheet, the content beside it is still inert until this render commits.
    requestAnimationFrame(() => {
      if (target?.isConnected) target.focus({ preventScroll: true });
    });
  };
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });

  // Everything is scoped to the row the panel sits in: its width, its Escape key, its input modality.
  useEffect(() => {
    const el = panel.current;
    const host = el?.parentElement;
    if (!el || !host) return;
    const ro = new ResizeObserver(() => setOverlay(host.clientWidth < overlayBelow));
    ro.observe(host);
    const onKey = (e: KeyboardEvent) => {
      setKeyNav(true);
      if (e.key !== "Escape" || e.defaultPrevented || !live.current.open) return;
      if (live.current.pinned && !live.current.overlay) return;
      e.preventDefault();
      closeRef.current();
    };
    const onPointer = () => setKeyNav(false);
    host.addEventListener("keydown", onKey);
    host.addEventListener("pointerdown", onPointer, true);
    return () => {
      ro.disconnect();
      host.removeEventListener("keydown", onKey);
      host.removeEventListener("pointerdown", onPointer, true);
    };
  }, [overlayBelow]);

  // As a sheet it is modal: the content beside it can't be reached until it closes.
  useEffect(() => {
    const el = panel.current;
    const host = el?.parentElement;
    if (!host || !overlay || !open) return;
    // Focus can still land on the page around the row (a click on empty space): Escape closes from there too.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    const others = [...host.children].filter((c) => c !== el && !c.hasAttribute("data-inspector-backdrop") && !c.hasAttribute("inert"));
    for (const c of others) c.setAttribute("inert", "");
    return () => {
      document.removeEventListener("keydown", onKey);
      for (const c of others) c.removeAttribute("inert");
    };
  }, [overlay, open]);

  // Reduced motion is left out of the markup (CSS handles it) so server and client render the same attributes.
  const instant = keyNav || !!reduce;
  const fade = { duration: instant ? 0 : dur.menu, ease: ease.out };

  return (
    <InspectorCtx.Provider value={{ open, overlay, pinned, setPinned, close, sections, setSection }}>
      {overlay && (
        <div
          aria-hidden
          data-inspector-backdrop=""
          data-open={open ? "" : undefined}
          data-instant={keyNav ? "" : undefined}
          onClick={close}
          className={cn(
            "absolute inset-0 z-(--z-overlay) bg-overlay opacity-0 transition-opacity duration-200 ease-out-quart",
            "pointer-events-none data-open:pointer-events-auto data-open:opacity-100 data-instant:duration-0! motion-reduce:transition-none",
          )}
        />
      )}
      <aside
        ref={panel}
        role={overlay ? "dialog" : undefined}
        aria-modal={overlay ? true : undefined}
        aria-label={label}
        tabIndex={-1}
        inert={!open}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          // As a sheet, Tab stays inside it: the row beside it is inert, the rest of the page is not.
          if (!overlay || e.key !== "Tab" || e.defaultPrevented) return;
          const stops = [...e.currentTarget.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => el.offsetParent !== null);
          const first = stops[0];
          const last = stops[stops.length - 1];
          const active = document.activeElement;
          if (!first) e.preventDefault();
          else if (e.shiftKey && (active === first || active === e.currentTarget)) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && active === last) {
            e.preventDefault();
            first.focus();
          }
        }}
        data-state={open ? "open" : "closed"}
        data-mode={overlay ? "overlay" : "docked"}
        data-pinned={pinned ? "" : undefined}
        data-instant={keyNav ? "" : undefined}
        style={{ ...style, "--inspector-width": `${width}px` } as React.CSSProperties}
        className={cn(
          "group/inspector flex shrink-0 justify-start overflow-hidden text-fg outline-none",
          // Hidden only once it has finished leaving; visible from the first frame of arriving, so it can take focus.
          "data-instant:duration-0! data-[state=closed]:invisible",
          // Docked: the width opens and the content beside it gives way. The inside keeps its
          // full width throughout, so nothing in it reflows while the edge travels.
          "data-[mode=docked]:w-(--inspector-width) data-[mode=docked]:max-w-full data-[mode=docked]:bg-frame",
          "data-[mode=docked]:transition-[width] data-[mode=docked]:duration-[220ms] data-[mode=docked]:ease-out-expo",
          "data-[mode=docked]:data-[state=closed]:w-0 data-[mode=docked]:data-[state=closed]:duration-150 data-[mode=docked]:data-[state=closed]:transition-[width,visibility]",
          // Overlay: a sheet from the right edge of the row, on the drawer curve.
          "data-[mode=overlay]:absolute data-[mode=overlay]:inset-y-0 data-[mode=overlay]:right-0 data-[mode=overlay]:z-(--z-dialog)",
          "data-[mode=overlay]:w-[min(var(--inspector-width),calc(100%-40px))] data-[mode=overlay]:border-l data-[mode=overlay]:border-line-2 data-[mode=overlay]:bg-raised data-[mode=overlay]:shadow-pop",
          "data-[mode=overlay]:transition-[translate] data-[mode=overlay]:duration-[280ms] data-[mode=overlay]:ease-drawer",
          "data-[mode=overlay]:data-[state=closed]:translate-x-full data-[mode=overlay]:data-[state=closed]:duration-200 data-[mode=overlay]:data-[state=closed]:transition-[translate,visibility]",
          "motion-reduce:transition-none",
          className,
        )}
        {...rest}
      >
        <div className="grid h-full w-(--inspector-width) max-w-full shrink-0 grid-cols-1 grid-rows-1 group-data-[mode=docked]/inspector:border-l group-data-[mode=docked]/inspector:border-line group-data-[mode=overlay]/inspector:w-full">
          <AnimatePresence initial={false}>
            <motion.div
              key={contentKey ?? "content"}
              className="col-start-1 row-start-1 flex min-h-0 min-w-0 flex-col"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { ...fade, delay: instant ? 0 : 0.04 } }}
              // The outgoing record is already gone to assistive tech and the pointer; it only fades.
              exit={{ opacity: 0, pointerEvents: "none", transition: { duration: instant ? 0 : dur.press } }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
      </aside>
    </InspectorCtx.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * InspectorHeader
 * -----------------------------------------------------------------------------------------------*/

const iconButton = cn(
  "relative grid size-7 shrink-0 place-items-center rounded-md text-fg-3 outline-none",
  "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
  "transition-[background-color,color,scale] duration-150 ease-out-quart hover:bg-hover hover:text-fg active:scale-[0.92] active:duration-75",
  "before:absolute before:-inset-2 before:content-[''] pointer-fine:before:hidden",
);

export type InspectorHeaderProps = React.ComponentProps<"div"> & {
  /** The pin toggle. Hidden while the panel is an overlay, where pinning means nothing. */
  showPinButton?: boolean;
  showCloseButton?: boolean;
  pinLabel?: string;
  unpinLabel?: string;
  closeLabel?: string;
};

export function InspectorHeader({
  showPinButton = true,
  showCloseButton = true,
  pinLabel = "Pin panel open",
  unpinLabel = "Unpin panel",
  closeLabel = "Close panel",
  className,
  children,
  ...rest
}: InspectorHeaderProps) {
  const { overlay, pinned, setPinned, close } = useInspector("InspectorHeader");
  return (
    <div className={cn("flex shrink-0 items-start gap-2 border-b border-line py-3 pl-4 pr-2.5", className)} {...rest}>
      <div className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">{children}</div>
      <div className="flex shrink-0 items-center gap-0.5">
        {showPinButton && !overlay && (
          <button
            type="button"
            aria-pressed={pinned}
            aria-label={pinned ? unpinLabel : pinLabel}
            title={pinned ? unpinLabel : pinLabel}
            data-pinned={pinned ? "" : undefined}
            onClick={() => setPinned(!pinned)}
            className={cn(iconButton, "group/pin data-pinned:bg-hover data-pinned:text-fg")}
          >
            {/* Leans while loose, stands upright and fills once it is pinned. */}
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              className="rotate-45 transition-[rotate] duration-200 ease-out-expo group-data-pinned/pin:rotate-0 motion-reduce:transition-none"
            >
              <path
                d="M5.75 2.5h4.5l-.6 4 1.85 2.25h-7L6.35 6.5z"
                className="fill-transparent transition-[fill] duration-150 group-data-pinned/pin:fill-current"
              />
              <path d="M8 8.75v4.75" />
            </svg>
          </button>
        )}
        {showCloseButton && (
          <button type="button" aria-label={closeLabel} onClick={close} className={iconButton}>
            <X size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * InspectorBody
 * -----------------------------------------------------------------------------------------------*/

export type InspectorBodyProps = React.ComponentProps<"div">;

/** The scrolling middle. Sections stack in it with hairlines between them. */
export function InspectorBody({ className, ...rest }: InspectorBodyProps) {
  return <div className={cn("min-h-0 flex-1 divide-y divide-line overflow-y-auto overscroll-contain [scrollbar-width:thin]", className)} {...rest} />;
}

/* -------------------------------------------------------------------------------------------------
 * InspectorSection
 * -----------------------------------------------------------------------------------------------*/

export type InspectorSectionProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** Names the section in the panel's memory. Sections with the same value share their open state across records. */
  value: string;
  title: React.ReactNode;
  /** Shown at the end of the heading row: a count, a status, a small action. */
  meta?: React.ReactNode;
  /** Open the first time it is seen. After that the panel remembers what the person chose. */
  defaultOpen?: boolean;
  /** A section that can't be folded: no chevron, always open. */
  collapsible?: boolean;
};

export function InspectorSection({ value, title, meta, defaultOpen = true, collapsible = true, className, children, ...rest }: InspectorSectionProps) {
  const { sections, setSection } = useInspector("InspectorSection");
  const headingId = useId();
  const open = !collapsible || (sections[value] ?? defaultOpen);
  const heading = "text-[11px] font-medium uppercase tracking-[0.08em] text-fg-3";

  if (!collapsible)
    return (
      <div role="group" aria-labelledby={headingId} data-section={value} className={cn("px-4 pb-3.5 pt-3", className)} {...rest}>
        <div className="flex h-6 items-center gap-2">
          <span id={headingId} className={cn("min-w-0 flex-1 truncate", heading)}>{title}</span>
          {meta != null && <span className="shrink-0 text-[11.5px] text-fg-4 tabular">{meta}</span>}
        </div>
        <div className="flex flex-col gap-2 pt-2">{children}</div>
      </div>
    );

  return (
    <Collapsible.Root
      open={open}
      onOpenChange={(next) => setSection(value, next)}
      data-section={value}
      className={cn("group/section px-4 py-2", className)}
      {...rest}
    >
      <div className="flex items-center gap-2">
        <Collapsible.Trigger
          className={cn(
            "group/trigger -ml-1.5 flex h-7 min-w-0 flex-1 select-none items-center gap-1 rounded-md pl-0.5 pr-1.5 text-left outline-none",
            "transition-colors duration-150 hover:text-fg focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-fg-3",
            "pointer-coarse:h-11",
            heading,
          )}
        >
          <ChevronRight
            size={14}
            className="shrink-0 text-fg-4 transition-[rotate,color] duration-150 ease-out-expo group-hover/trigger:text-fg-3 group-data-panel-open/trigger:rotate-90 motion-reduce:transition-none"
          />
          <span className="min-w-0 truncate">{title}</span>
        </Collapsible.Trigger>
        {meta != null && <span className="shrink-0 text-[11.5px] text-fg-4 tabular">{meta}</span>}
      </div>
      <Collapsible.Panel
        className={cn(
          "h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-[180ms] ease-out-expo",
          "data-starting-style:h-0 data-starting-style:opacity-0 data-ending-style:h-0 data-ending-style:opacity-0 data-ending-style:duration-[130ms]",
          "motion-reduce:transition-none [&[hidden]]:hidden",
        )}
      >
        <div className="flex flex-col gap-2 pb-2 pt-1.5">{children}</div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

/* -------------------------------------------------------------------------------------------------
 * InspectorField
 * -----------------------------------------------------------------------------------------------*/

export type InspectorFieldProps = Omit<React.ComponentProps<"dl">, "children"> & {
  label: React.ReactNode;
  /** Mono, tabular value: IDs, part numbers, readings, times. */
  mono?: boolean;
  /** Label beside the value, or above it for long text. */
  layout?: "inline" | "stacked";
  children?: React.ReactNode;
};

/** One labelled value. An empty value shows a dash, so the row keeps its place. */
export function InspectorField({ label, mono = false, layout = "inline", className, children, ...rest }: InspectorFieldProps) {
  const empty = children === undefined || children === null || children === "";
  return (
    <dl
      data-layout={layout}
      className={cn(
        "m-0 min-w-0 text-[12.5px] leading-[1.45]",
        layout === "inline" ? "grid grid-cols-[minmax(0,5.75rem)_minmax(0,1fr)] items-baseline gap-x-3" : "flex flex-col gap-1",
        className,
      )}
      {...rest}
    >
      <dt className="truncate text-fg-3">{label}</dt>
      <dd className={cn("m-0 min-w-0 break-words text-fg", mono && "font-mono text-[12px] tabular", empty && "text-fg-4")}>
        {empty ? (
          <>
            <span aria-hidden>—</span>
            <span className="sr-only">Not set</span>
          </>
        ) : (
          children
        )}
      </dd>
    </dl>
  );
}

/* -------------------------------------------------------------------------------------------------
 * InspectorFooter
 * -----------------------------------------------------------------------------------------------*/

export type InspectorFooterProps = React.ComponentProps<"div">;

/** Stays at the bottom while the body scrolls: the record's one or two actions. */
export function InspectorFooter({ className, ...rest }: InspectorFooterProps) {
  return <div className={cn("flex shrink-0 items-center justify-end gap-2 border-t border-line px-4 py-2.5", className)} {...rest} />;
}
