"use client";
import { Drawer } from "@base-ui/react/drawer";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";
import { Children, createContext, isValidElement, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/cn";
import { Check, ChevronLeft, ChevronRight, Loader, Warning, X } from "@/lib/icons";
import { spring } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/

type NavDrawerContextValue = {
  value: string | null;
  select: (value: string) => void;
  path: string[];
  /** `instant` is set when the move came from the keyboard, which never animates. */
  setPath: (path: string[], instant?: boolean) => void;
  instant: boolean;
};

const NavDrawerContext = createContext<NavDrawerContextValue | null>(null);

function useNavDrawer(part: string) {
  const ctx = useContext(NavDrawerContext);
  if (!ctx) throw new Error(`<${part}> must be inside <NavDrawer>`);
  return ctx;
}

const EMPTY: string[] = [];

export type NavDrawerProps = Omit<Drawer.Root.Props, "swipeDirection" | "snapPoints" | "snapPoint" | "defaultSnapPoint" | "onSnapPointChange" | "onOpenChange"> & {
  onOpenChange?: (open: boolean) => void;
  /** The value of the item for the current page. Pass it from your router. */
  value?: string | null;
  defaultValue?: string | null;
  /** Called when an item is pressed, before any navigation its link performs. */
  onValueChange?: (value: string | null) => void;
  /** The sections drilled into, outermost first. Empty is the top level. Controlled. */
  path?: string[];
  defaultPath?: string[];
  onPathChange?: (path: string[]) => void;
  /** Close after an item is chosen. Turn off when choosing doesn't leave the page. */
  closeOnSelect?: boolean;
  /** Return to `defaultPath` once the drawer has finished closing. */
  resetOnClose?: boolean;
};

/** A navigation drawer for phones and tablets: slides from the left, swipes away, drills into sections. */
export function NavDrawer({
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  onOpenChangeComplete,
  value,
  defaultValue = null,
  onValueChange,
  path: pathProp,
  defaultPath = EMPTY,
  onPathChange,
  closeOnSelect = true,
  resetOnClose = true,
  children,
  ...rest
}: NavDrawerProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const [current, setCurrent] = useControllableState<string | null>({ value, defaultValue, onChange: onValueChange });
  const [path, setPathState] = useControllableState({ value: pathProp, defaultValue: defaultPath, onChange: onPathChange });
  const [instant, setInstant] = useState(false);

  const ctx = useMemo<NavDrawerContextValue>(
    () => ({
      value: current,
      select(v) {
        setCurrent(v);
        if (closeOnSelect) setOpen(false);
      },
      path,
      setPath(next, fromKeyboard = false) {
        setInstant(fromKeyboard);
        setPathState(next);
      },
      instant,
    }),
    [current, setCurrent, closeOnSelect, setOpen, path, setPathState, instant],
  );

  return (
    <NavDrawerContext.Provider value={ctx}>
      <Drawer.Root
        swipeDirection="left"
        open={open}
        onOpenChange={(next) => setOpen(next)}
        onOpenChangeComplete={(next) => {
          onOpenChangeComplete?.(next);
          if (!next && resetOnClose) setPathState(defaultPath);
        }}
        {...rest}
      >
        {children}
      </Drawer.Root>
    </NavDrawerContext.Provider>
  );
}

export type NavDrawerTriggerProps = Drawer.Trigger.Props;

/** Opens the drawer. Unstyled: put it on your own menu button with `render`, or style it with className. */
export function NavDrawerTrigger(props: NavDrawerTriggerProps) {
  return <Drawer.Trigger {...props} />;
}

/* -------------------------------------------------------------------------------------------------
 * Content: backdrop and the panel
 * -----------------------------------------------------------------------------------------------*/

export type NavDrawerContentProps = Omit<Drawer.Popup.Props, "className" | "style"> & {
  className?: string;
  style?: React.CSSProperties;
  /** Render into this element instead of document.body. Backdrop and panel become absolute to it. */
  container?: Drawer.Portal.Props["container"];
  /** Panel width in px. It never covers the last 48px of the screen, so there is always somewhere to tap out. */
  width?: number;
};

export function NavDrawerContent({ container, width = 304, className, style, children, ...rest }: NavDrawerContentProps) {
  const contained = container != null;
  return (
    <Drawer.Portal container={container}>
      <Drawer.Backdrop
        className={cn(
          contained ? "absolute" : "fixed",
          "inset-0 z-(--z-overlay) bg-overlay",
          // Tracks the finger: the page comes back as the drawer leaves.
          "opacity-[calc(1-var(--drawer-swipe-progress,0))] transition-opacity duration-300 ease-drawer",
          "data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-200 data-swiping:duration-0",
        )}
      />
      <Drawer.Viewport className={cn(contained ? "absolute" : "fixed", "inset-0 z-(--z-dialog) flex justify-start overflow-hidden")}>
        <Drawer.Popup
          style={{ ...style, "--nav-drawer-width": `${width}px` } as React.CSSProperties}
          className={cn(
            "relative flex h-full w-(--nav-drawer-width) max-w-[calc(100%-3rem)] flex-col border-r border-line-2 bg-raised text-fg shadow-pop outline-none",
            "pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)]",
            // Follows the finger 1:1 while swiped; a fast flick shortens the exit.
            "[transform:translateX(var(--drawer-swipe-movement-x,0px))] transition-[transform,opacity] duration-[320ms] ease-drawer",
            "data-starting-style:[transform:translateX(-100%)] data-ending-style:[transform:translateX(-100%)]",
            "data-ending-style:duration-[calc(var(--drawer-swipe-strength,1)*240ms)] data-swiping:select-none data-swiping:duration-0",
            // Pulled the wrong way, the panel gives a little; this keeps the gap behind it filled.
            "before:absolute before:inset-y-0 before:right-full before:w-16 before:bg-raised before:content-['']",
            "motion-reduce:duration-150 motion-reduce:data-starting-style:[transform:none] motion-reduce:data-ending-style:[transform:none]",
            "motion-reduce:data-starting-style:opacity-0 motion-reduce:data-ending-style:opacity-0",
            className,
          )}
          {...rest}
        >
          {children}
        </Drawer.Popup>
      </Drawer.Viewport>
    </Drawer.Portal>
  );
}

export type NavDrawerHeaderProps = React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
  closeLabel?: string;
};

/** The top of the drawer: the site, depot or app name. Never scrolls. */
export function NavDrawerHeader({ showCloseButton = true, closeLabel = "Close menu", className, children, ...rest }: NavDrawerHeaderProps) {
  return (
    <div className={cn("flex min-h-14 shrink-0 items-center gap-3 border-b border-line py-2 pl-4 pr-2", className)} {...rest}>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      {showCloseButton && (
        <Drawer.Close
          aria-label={closeLabel}
          className={cn(
            "grid size-11 shrink-0 touch-manipulation place-items-center rounded-lg text-fg-3 outline-none [-webkit-tap-highlight-color:transparent]",
            "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-fg-3",
            "transition-[background-color,color,scale] duration-150 ease-out-quart hover:bg-hover hover:text-fg active:scale-[0.94] active:bg-hover active:duration-75",
          )}
        >
          <X size={18} />
        </Drawer.Close>
      )}
    </div>
  );
}

export type NavDrawerTitleProps = Omit<Drawer.Title.Props, "className"> & { className?: string };

/** Names the dialog for assistive tech. */
export function NavDrawerTitle({ className, ...rest }: NavDrawerTitleProps) {
  return <Drawer.Title className={cn("truncate text-[14px] font-medium leading-5 tracking-[-0.015em] text-fg", className)} {...rest} />;
}

export type NavDrawerDescriptionProps = Omit<Drawer.Description.Props, "className"> & { className?: string };

export function NavDrawerDescription({ className, ...rest }: NavDrawerDescriptionProps) {
  return <Drawer.Description className={cn("truncate text-[12px] leading-4 text-fg-3", className)} {...rest} />;
}

/* -------------------------------------------------------------------------------------------------
 * Body: the stack of panes. The top level is always mounted; each open section adds a pane.
 * -----------------------------------------------------------------------------------------------*/

type PaneContextValue = { host: HTMLElement | null; depth: number; label: string };
const PaneContext = createContext<PaneContextValue | null>(null);

const rowSelector = "[data-nav-row]:not([data-disabled])";

export type NavDrawerBodyProps = React.ComponentProps<"nav"> & {
  /** Names the nav landmark, and the back row of first-level sections ("Back to Menu"). */
  label?: string;
};

export function NavDrawerBody({ label = "Menu", className, children, onKeyDown, ...rest }: NavDrawerBodyProps) {
  const { path, setPath } = useNavDrawer("NavDrawerBody");
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const prev = useRef(path);

  // Drilling in makes the old pane inert, which drops focus. Hand it to the new pane's
  // back row; coming back, return it to the section row that was opened.
  useEffect(() => {
    const before = prev.current;
    prev.current = path;
    if (!host || before === path || before.join("/") === path.join("/")) return;
    const pane = host.querySelector<HTMLElement>(`[data-nav-pane][data-depth="${path.length}"]:not([data-leaving])`);
    const opener = path.length < before.length ? before[path.length] : null;
    const target = opener
      ? pane?.querySelector<HTMLElement>(`[data-nav-section="${CSS.escape(opener)}"]`)
      : pane?.querySelector<HTMLElement>("[data-nav-back]") ?? pane?.querySelector<HTMLElement>(rowSelector);
    target?.focus({ preventScroll: true });
  }, [path, host]);

  return (
    <nav
      aria-label={label}
      className={cn("relative flex min-h-0 flex-1 flex-col", className)}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.defaultPrevented || !host) return;
        const pane = host.querySelector<HTMLElement>(`[data-nav-pane][data-depth="${path.length}"]:not([data-leaving])`);
        if (!pane) return;
        const rows = [...pane.querySelectorAll<HTMLElement>(rowSelector)];
        const at = rows.indexOf(document.activeElement as HTMLElement);
        let next: HTMLElement | undefined;
        if (e.key === "ArrowDown") next = rows[Math.min(rows.length - 1, at + 1)];
        else if (e.key === "ArrowUp") next = rows[Math.max(0, at - 1)];
        else if (e.key === "Home") next = rows[0];
        else if (e.key === "End") next = rows[rows.length - 1];
        else if (e.key === "ArrowLeft" && path.length > 0) {
          e.preventDefault();
          setPath(path.slice(0, -1), true);
          return;
        } else if (e.key === "ArrowRight" && at >= 0 && rows[at].hasAttribute("data-nav-section")) {
          e.preventDefault();
          rows[at].click();
          return;
        }
        if (!next) return;
        e.preventDefault();
        next.focus();
      }}
      {...rest}
    >
      <div ref={setHost} className="relative min-h-0 flex-1 overflow-hidden">
        <PaneContext.Provider value={useMemo(() => ({ host, depth: 0, label }), [host, label])}>
          <Pane depth={0}>{children}</Pane>
        </PaneContext.Provider>
      </div>
    </nav>
  );
}

function Pane({ depth, title, back, children }: { depth: number; title?: string; back?: string; children: React.ReactNode }) {
  const { path, setPath, instant } = useNavDrawer("NavDrawerBody");
  const reduce = useReducedMotion();
  const present = useIsPresent();
  const behind = depth < path.length;
  const still = { duration: 0 };

  return (
    <motion.div
      data-nav-pane=""
      data-depth={depth}
      data-leaving={present ? undefined : ""}
      inert={behind || !present}
      // A new pane arrives from the right over the old one, which steps back a quarter
      // of its width and fades, so the direction says "deeper" and the way back is left.
      initial={depth === 0 ? false : reduce ? { opacity: 0 } : { x: "100%" }}
      animate={reduce ? { opacity: behind ? 0 : 1 } : { x: behind ? "-25%" : 0, opacity: behind ? 0 : 1 }}
      exit={reduce ? { opacity: 0 } : { x: "100%" }}
      transition={instant ? still : reduce ? { duration: 0.12 } : spring.soft}
      className="absolute inset-0 flex flex-col gap-0.5 overflow-y-auto overscroll-contain bg-raised p-2 [scrollbar-width:thin]"
    >
      {depth > 0 && (
        <>
          <button
            type="button"
            data-nav-row=""
            data-nav-back=""
            aria-label={`Back to ${back}`}
            onClick={(e) => setPath(path.slice(0, depth - 1), e.detail === 0)}
            className={cn(rowClass, "group/back gap-2 pl-2 text-fg-3")}
          >
            <ChevronLeft size={18} className="shrink-0 transition-transform duration-150 ease-out-quart group-active/back:-translate-x-0.5 motion-reduce:transition-none" />
            <span className="min-w-0 flex-1 truncate">{back}</span>
          </button>
          <h3 className="truncate px-3 pb-1.5 pt-2 font-mono text-[10.5px] uppercase leading-4 tracking-[0.08em] text-fg-4">{title}</h3>
        </>
      )}
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Rows
 * -----------------------------------------------------------------------------------------------*/

// 48px rows: a gloved thumb needs the whole row, not the word in it.
const rowClass = cn(
  "group/row relative flex min-h-12 w-full min-w-0 shrink-0 select-none items-center gap-3 rounded-lg px-3 py-2 text-left text-[14px] leading-5 text-fg-2 no-underline outline-none",
  "touch-manipulation [-webkit-tap-highlight-color:transparent]",
  "transition-[background-color,color,scale] duration-150 ease-out-quart hover:bg-hover hover:text-fg active:scale-[0.985] active:bg-hover active:duration-75",
  "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
  "data-active:bg-hover data-active:font-medium data-active:text-fg",
  "data-disabled:pointer-events-none data-disabled:opacity-50",
);

const iconClass = "grid size-5 shrink-0 place-items-center text-fg-3 transition-colors duration-150 group-hover/row:text-fg-2 group-data-active/row:text-fg [&_svg]:size-[18px]";

function Count({ value }: { value?: number }) {
  if (value === undefined || value <= 0) return null;
  return (
    <span className="tabular inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-fg/[0.07] px-1.5 font-mono text-[11px] leading-none text-fg-2">
      {value > 999 ? "999+" : value}
    </span>
  );
}

export type NavDrawerItemProps = Omit<React.ComponentProps<"a">, "children"> & {
  /** Unique across the drawer. Compared with NavDrawer's value to mark the current page. */
  value: string;
  /** Your router's link element. The row's props are merged onto it. */
  render?: React.ReactElement;
  icon?: React.ReactNode;
  /** Open items behind this destination. Hidden at 0. */
  count?: number;
  /** Anything else at the end of the row: a status word, a lock. */
  trailing?: React.ReactNode;
  disabled?: boolean;
  children: React.ReactNode;
};

/** A destination. A link when it has an href or a `render` element, otherwise a button. */
export function NavDrawerItem({ value, render, icon, count, trailing, disabled = false, className, children, onClick, href, ...rest }: NavDrawerItemProps) {
  const { value: current, select } = useNavDrawer("NavDrawerItem");
  const active = current === value;
  const isLink = !!href || !!render;

  return useRender({
    defaultTagName: isLink ? "a" : "button",
    render: render as useRender.ComponentProps<"a">["render"],
    props: mergeProps<"a">(
      {
        href: disabled ? undefined : href,
        "aria-current": active ? "page" : undefined,
        "aria-disabled": disabled || undefined,
        ...(isLink ? {} : ({ type: "button", disabled } as object)),
        "data-nav-row": "",
        "data-active": active || undefined,
        "data-disabled": disabled || undefined,
        onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
          if (disabled) return e.preventDefault();
          onClick?.(e);
          if (!e.defaultPrevented || isLink) select(value);
        },
        className: cn(rowClass, className),
        children: (
          <>
            {/* Current location: the one place the accent is spent. */}
            {active && <span aria-hidden className="absolute inset-y-3 left-0 w-0.5 rounded-full bg-signal" />}
            {icon && <span aria-hidden className={iconClass}>{icon}</span>}
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{children}</span>
            {trailing && <span className="flex shrink-0 items-center text-[12px] text-fg-3">{trailing}</span>}
            <Count value={count} />
            {count !== undefined && count > 0 && <span className="sr-only">open</span>}
          </>
        ),
      } as useRender.ElementProps<"a">,
      rest,
    ),
  });
}

function holds(children: React.ReactNode, value: string | null): boolean {
  if (value === null) return false;
  let found = false;
  Children.forEach(children, (child) => {
    if (found || !isValidElement<{ value?: unknown; children?: React.ReactNode }>(child)) return;
    if (child.type === NavDrawerItem && child.props.value === value) found = true;
    else if (child.props.children) found = holds(child.props.children, value);
  });
  return found;
}

export type NavDrawerSectionProps = Omit<React.ComponentProps<"button">, "value" | "children"> & {
  /** Unique among its siblings. It is this section's entry in `path`. */
  value: string;
  /** The row's text, the pushed pane's heading, and the back row of sections inside it. */
  label: string;
  icon?: React.ReactNode;
  /** Total open items inside. Hidden at 0. */
  count?: number;
  /** Marks that the current page is somewhere inside. Worked out from the items written inside when omitted. */
  active?: boolean;
  /** The pushed pane: items, groups and further sections. */
  children: React.ReactNode;
};

/** A row that drills into its own pane instead of unfolding in place. */
export function NavDrawerSection({ value, label, icon, count, active, disabled = false, className, children, onClick, ...rest }: NavDrawerSectionProps) {
  const { value: current, path, setPath } = useNavDrawer("NavDrawerSection");
  const pane = useContext(PaneContext);
  if (!pane) throw new Error("<NavDrawerSection> must be inside <NavDrawerBody>");
  const { host, depth, label: parent } = pane;
  const open = path[depth] === value;
  const inside = active ?? holds(children, current);
  const child = useMemo(() => ({ host, depth: depth + 1, label }), [host, depth, label]);

  return (
    <>
      <button
        type="button"
        data-nav-row=""
        data-nav-section={value}
        data-disabled={disabled || undefined}
        disabled={disabled}
        aria-haspopup="true"
        aria-expanded={open}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) setPath([...path.slice(0, depth), value], e.detail === 0);
        }}
        className={cn(rowClass, "pr-2", className)}
        {...rest}
      >
        {icon && <span aria-hidden className={iconClass}>{icon}</span>}
        <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{label}</span>
        {inside && (
          <>
            <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-signal" />
            <span className="sr-only">contains the current page</span>
          </>
        )}
        <Count value={count} />
        <ChevronRight
          size={18}
          className="shrink-0 text-fg-4 transition-[translate,color] duration-150 ease-out-quart group-hover/row:text-fg-3 group-active/row:translate-x-0.5 motion-reduce:transition-none"
        />
      </button>
      {host &&
        createPortal(
          <AnimatePresence initial={false}>
            {open && (
              <PaneContext.Provider key={value} value={child}>
                <Pane depth={depth + 1} title={label} back={parent}>
                  {children}
                </Pane>
              </PaneContext.Provider>
            )}
          </AnimatePresence>,
          host,
        )}
    </>
  );
}

export type NavDrawerGroupProps = React.ComponentProps<"div"> & {
  /** A small heading over the rows. */
  label?: string;
};

/** Rows that belong together, under an optional heading. */
export function NavDrawerGroup({ label, className, children, ...rest }: NavDrawerGroupProps) {
  return (
    <div role="group" aria-label={label} className={cn("flex shrink-0 flex-col gap-0.5 not-first:mt-2", className)} {...rest}>
      {label && <p aria-hidden className="truncate px-3 pb-1 pt-1.5 font-mono text-[10.5px] uppercase leading-4 tracking-[0.08em] text-fg-4">{label}</p>}
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Footer: who is signed in, and whether their work has reached the server
 * -----------------------------------------------------------------------------------------------*/

export type NavDrawerFooterProps = React.ComponentProps<"div">;

/** Pinned under the panes. Never scrolls, and clears the home indicator. */
export function NavDrawerFooter({ className, ...rest }: NavDrawerFooterProps) {
  return <div className={cn("flex shrink-0 flex-col border-t border-line pb-[env(safe-area-inset-bottom)]", className)} {...rest} />;
}

export type NavDrawerUserProps = Omit<React.ComponentProps<"div">, "children"> & {
  name: string;
  /** Role, crew or badge number under the name. */
  detail?: string;
  /** Two letters for the avatar. Defaults to the name's initials. */
  initials?: string;
  /** A control at the end of the row, such as a sign-out button. */
  children?: React.ReactNode;
};

export function NavDrawerUser({ name, detail, initials, className, children, ...rest }: NavDrawerUserProps) {
  const letters = initials ?? name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className={cn("flex min-h-14 items-center gap-3 py-2 pl-4 pr-2", className)} {...rest}>
      <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-fg/[0.08] text-[11px] font-medium text-fg-2">
        {letters}
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[13px] font-medium leading-[18px] text-fg">{name}</span>
        {detail && <span className="truncate text-[12px] leading-4 text-fg-3">{detail}</span>}
      </div>
      {children}
    </div>
  );
}

export type NavDrawerSyncState = "synced" | "syncing" | "offline" | "failed";

export type NavDrawerSyncProps = Omit<React.ComponentProps<"div">, "children"> & {
  state: NavDrawerSyncState;
  /** Overrides the default sentence for the state, e.g. "Synced 14:02Z". */
  label?: string;
  /** Changes waiting to upload. Shown while offline, syncing or failed. */
  pending?: number;
  /** An action at the end, such as a "Retry" button. */
  children?: React.ReactNode;
};

const syncText: Record<NavDrawerSyncState, string> = {
  synced: "All changes synced",
  syncing: "Syncing",
  offline: "Working offline",
  failed: "Sync failed",
};

/** One line of sync state. Every state has its own mark and its own words, so it never rests on color. */
export function NavDrawerSync({ state, label, pending, className, children, ...rest }: NavDrawerSyncProps) {
  const text = label ?? syncText[state];
  const waiting = state !== "synced" && pending ? pending : 0;
  return (
    <div data-state={state} className={cn("flex min-h-11 items-center gap-2.5 border-t border-line py-1.5 pl-4 pr-2 text-[12px] leading-4 text-fg-3", className)} {...rest}>
      <span
        aria-hidden
        className={cn(
          "grid size-4 shrink-0 place-items-center",
          state === "synced" && "text-success",
          state === "offline" && "text-warning",
          state === "failed" && "text-danger",
        )}
      >
        {state === "synced" && <Check size={14} />}
        {state === "syncing" && <Loader size={14} className="animate-spin motion-reduce:animate-none" />}
        {state === "offline" && <OfflineMark />}
        {state === "failed" && <Warning size={14} />}
      </span>
      <span role="status" className="flex min-w-0 flex-1 flex-col">
        <span className="text-fg-2">{text}</span>
        {waiting > 0 && <span className="tabular text-fg-3">{waiting} {waiting === 1 ? "change" : "changes"} pending</span>}
      </span>
      {children}
    </div>
  );
}

// A cloud with a stroke through it, on the library's 16px grid and 1.4 stroke.
function OfflineMark() {
  return (
    <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5.2 5.6A3.5 3.5 0 0 0 4.75 12.5h6.4M7 4.2a3.5 3.5 0 0 1 4.4 2.55 2.9 2.9 0 0 1 1.7 4.6M2.75 2.75l10.5 10.5" />
    </svg>
  );
}
