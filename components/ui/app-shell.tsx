"use client";
import { createContext, use, useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { useControllableState } from "@/lib/use-controllable-state";

const ring = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";
const FOCUSABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";

type AppShellContextValue = {
  /** Whether the sidebar is showing, docked or as a sheet. */
  open: boolean;
  /** True while the shell is narrow enough that the sidebar lies over the page. */
  overlay: boolean;
  /** True while the docked sidebar is folded down to its icon rail. Always false as a sheet. */
  collapsed: boolean;
  /** Whether the sidebar is at its full width: what the trigger reports and toggles. */
  expanded: boolean;
  collapsible: "offcanvas" | "icon";
  setOpen: (open: boolean) => void;
  toggle: () => void;
  sidebarId: string;
  mainId: string;
  shortcut: string | false;
  setSidebarEl: (el: HTMLElement | null) => void;
};

const AppShellContext = createContext<AppShellContextValue | null>(null);

/** The shell's sidebar state, for a trigger or a menu item you build yourself. */
export function useAppShell() {
  const ctx = use(AppShellContext);
  if (!ctx) throw new Error("useAppShell must be used inside <AppShell>");
  return ctx;
}

/* -------------------------------------------------------------------------------------------------
 * AppShell
 * -----------------------------------------------------------------------------------------------*/

export type AppShellProps = React.ComponentProps<"div"> & {
  /** Whether the docked sidebar is showing. Controlled. */
  sidebarOpen?: boolean;
  defaultSidebarOpen?: boolean;
  /** Called when the docked sidebar is shown or hidden. Save it to keep the choice across visits. */
  onSidebarOpenChange?: (open: boolean) => void;
  /** Width of the sidebar in px. */
  sidebarWidth?: number;
  /** What hiding the docked sidebar does: slide it away entirely, or fold it down to a rail of icons. */
  collapsible?: "offcanvas" | "icon";
  /** Width of the icon rail in px. */
  railWidth?: number;
  /** Shell width, in px, under which the sidebar stops pushing the page and becomes a sheet over it. */
  overlayBelow?: number;
  /** Whether the sidebar runs beside the header and footer ("full") or between them ("body"). */
  sidebarSpan?: "body" | "full";
  /** Toggles the sidebar with ⌘ or Ctrl held. False listens for nothing. */
  shortcut?: string | false;
  /** Text of the link that jumps past the header and sidebar. */
  skipLabel?: string;
};

/**
 * The frame of a product: a header, a sidebar, the page and a footer on one grid. It fills its
 * parent, so give that a height (`h-dvh` for a whole app). The page region is the only thing
 * that scrolls.
 */
export function AppShell({
  sidebarOpen,
  defaultSidebarOpen = true,
  onSidebarOpenChange,
  sidebarWidth = 232,
  collapsible = "offcanvas",
  railWidth = 48,
  overlayBelow = 640,
  sidebarSpan = "body",
  shortcut = "b",
  skipLabel = "Skip to content",
  className,
  style,
  children,
  ref,
  ...rest
}: AppShellProps) {
  const [docked, setDocked] = useControllableState({ value: sidebarOpen, defaultValue: defaultSidebarOpen, onChange: onSidebarOpenChange });
  // The sheet has its own state: it always starts closed, and closing it never hides the docked sidebar.
  const [sheet, setSheet] = useState(false);
  // null until the shell has been measured.
  const [overlay, setOverlay] = useState<boolean | null>(null);
  // A change made from the keyboard lands on the same frame.
  const [instant, setInstant] = useState(false);
  const [rootEl, setRootEl] = useState<HTMLDivElement | null>(null);
  const [sidebarEl, setSidebarEl] = useState<HTMLElement | null>(null);
  const uid = useId();
  const sidebarId = `${uid}sidebar`;
  const mainId = `${uid}main`;

  useEffect(() => {
    if (!rootEl) return;
    const ro = new ResizeObserver(([entry]) => {
      const next = entry.contentRect.width < overlayBelow;
      setOverlay(next);
      if (!next) setSheet(false);
    });
    ro.observe(rootEl);
    return () => ro.disconnect();
  }, [rootEl, overlayBelow]);

  const isOverlay = overlay === true;
  const sheetOpen = isOverlay && sheet;
  const expanded = isOverlay ? sheet : docked;
  const collapsed = !isOverlay && collapsible === "icon" && !docked;
  // A rail is still a sidebar on screen; only an offcanvas sidebar or a closed sheet is gone.
  const open = expanded || collapsed;
  const column = isOverlay ? 0 : docked ? sidebarWidth : collapsed ? railWidth : 0;

  const change = useCallback(
    (next: boolean, fromKeyboard = false) => {
      setInstant(fromKeyboard);
      if (isOverlay) setSheet(next);
      else setDocked(next);
    },
    [isOverlay, setDocked],
  );

  const latest = useRef({ expanded, change });
  useEffect(() => {
    latest.current = { expanded, change };
  });

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== shortcut.toLowerCase() || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      // In an editor the same chord belongs to the text.
      if ((e.target as HTMLElement | null)?.closest("[contenteditable]:not([contenteditable='false'])")) return;
      e.preventDefault();
      latest.current.change(!latest.current.expanded, true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shortcut]);

  // As a sheet the sidebar is modal: focus goes in when it opens and back to whatever opened it when it closes.
  useEffect(() => {
    if (!sheetOpen || !sidebarEl) return;
    const opener = document.activeElement as HTMLElement | null;
    (sidebarEl.querySelector<HTMLElement>(FOCUSABLE) ?? sidebarEl).focus({ preventScroll: true });
    return () => {
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, [sheetOpen, sidebarEl]);

  const ctx = useMemo<AppShellContextValue>(
    () => ({ open, overlay: isOverlay, collapsed, expanded, collapsible, setOpen: (next) => change(next), toggle: () => change(!expanded), sidebarId, mainId, shortcut, setSidebarEl }),
    [open, isOverlay, collapsed, expanded, collapsible, change, sidebarId, mainId, shortcut],
  );

  return (
    <AppShellContext value={ctx}>
      <div
        ref={(node) => {
          setRootEl(node);
          if (typeof ref === "function") return ref(node);
          if (ref) ref.current = node;
        }}
        data-sidebar={expanded ? "open" : "closed"}
        data-collapsed={collapsed || undefined}
        data-overlay={isOverlay || undefined}
        data-unmeasured={overlay === null || undefined}
        data-instant={instant || undefined}
        className={cn("group/appshell @container/appshell relative isolate h-full w-full min-w-0 overflow-hidden bg-frame text-fg", className)}
        style={{ "--appshell-sidebar": `${sidebarWidth}px`, "--appshell-docked": `${column}px`, ...style } as React.CSSProperties}
        {...rest}
      >
        <a
          href={`#${mainId}`}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(mainId)?.focus();
          }}
          className={cn(
            "absolute left-2 top-2 z-(--z-popover) flex h-7 -translate-y-12 items-center rounded-md border border-line-2 bg-raised px-2.5 text-[12.5px] font-medium text-fg no-underline shadow-pop",
            "transition-[translate] duration-150 ease-out-expo focus-visible:translate-y-0 motion-reduce:transition-none",
            ring,
          )}
        >
          {skipLabel}
        </a>
        <div
          className={cn(
            "grid h-full min-h-0 grid-cols-[var(--appshell-col)_minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] [--appshell-col:var(--appshell-docked)]",
            // Before the first measure a narrow shell already has no docked column, so a phone never paints one.
            "group-data-unmeasured/appshell:@max-[640px]/appshell:[--appshell-col:0px]",
            sidebarSpan === "full"
              ? "[grid-template-areas:'sidebar_header'_'sidebar_main'_'sidebar_footer']"
              : "[grid-template-areas:'header_header'_'sidebar_main'_'footer_footer']",
            "transition-[grid-template-columns] duration-200 ease-out-expo group-data-[sidebar=closed]/appshell:duration-150",
            "group-data-instant/appshell:transition-none motion-reduce:transition-none",
          )}
        >
          {children}
        </div>
        {/* The sheet's backdrop. Always mounted so it can fade both ways. */}
        <div
          aria-hidden
          onClick={() => change(false)}
          className={cn(
            "absolute inset-0 z-(--z-overlay) bg-overlay transition-opacity duration-200 ease-out-quart",
            "group-data-instant/appshell:transition-none motion-reduce:transition-none",
            sheetOpen ? "opacity-100" : "pointer-events-none opacity-0",
          )}
        />
      </div>
    </AppShellContext>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Regions
 * -----------------------------------------------------------------------------------------------*/

/** True while the sheet is open and everything beside it should be out of reach. */
function useBlocked() {
  const { expanded, overlay } = useAppShell();
  return expanded && overlay;
}

export type AppShellHeaderProps = React.ComponentProps<"div">;

/** The row across the top. A slot: put your top bar in it. */
export function AppShellHeader({ className, ...rest }: AppShellHeaderProps) {
  return <div inert={useBlocked()} className={cn("min-w-0 [grid-area:header]", className)} {...rest} />;
}

export type AppShellSidebarProps = React.ComponentProps<"aside">;

/**
 * The navigation column. Docked, it pushes the page; in a narrow shell it becomes a modal sheet
 * over it. Its content keeps its full width while the edge travels, so labels never rewrap.
 *
 * Folded to a rail it carries `data-collapsed`, and it is the `sidebar` group: hide a label with
 * `group-data-collapsed/sidebar:sr-only` and it stays in the accessibility tree.
 */
export function AppShellSidebar({ "aria-label": label = "Sidebar", className, children, ref, onKeyDown, onClick, ...rest }: AppShellSidebarProps) {
  const { open, overlay, collapsed, expanded, collapsible, setOpen, sidebarId, setSidebarEl } = useAppShell();
  const sheetOpen = overlay && expanded;
  const rail = collapsible === "icon" && !overlay;

  return (
    <aside
      ref={(node) => {
        setSidebarEl(node);
        if (typeof ref === "function") return ref(node);
        if (ref) ref.current = node;
      }}
      id={sidebarId}
      role={overlay ? "dialog" : undefined}
      aria-modal={overlay ? true : undefined}
      aria-label={label}
      tabIndex={-1}
      inert={!open}
      data-state={open ? "open" : "closed"}
      data-collapsed={collapsed || undefined}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (!sheetOpen || e.defaultPrevented) return;
        if (e.key === "Escape") {
          e.preventDefault();
          return setOpen(false);
        }
        if (e.key !== "Tab") return;
        // The sheet holds Tab: the page beside it is inert, the rest of the document is not.
        const items = [...e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => !el.closest("[inert]"));
        const first = items[0];
        const last = items[items.length - 1];
        if (!first) return e.preventDefault();
        if (e.shiftKey && (document.activeElement === first || document.activeElement === e.currentTarget)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }}
      onClick={(e) => {
        onClick?.(e);
        // Following a link is why the sheet was opened; it gets out of the way of the page it leads to.
        if (sheetOpen && (e.target as HTMLElement).closest("a[href]")) setOpen(false);
      }}
      className={cn(
        "group/sidebar min-h-0 overflow-hidden outline-none [grid-area:sidebar]",
        // As a rail the column is narrower than the content inside it, so the hairline has to sit on the column.
        rail && "border-r border-line",
        "group-data-overlay/appshell:absolute group-data-overlay/appshell:inset-y-0 group-data-overlay/appshell:left-0 group-data-overlay/appshell:z-(--z-dialog)",
        "group-data-overlay/appshell:w-[min(var(--appshell-sidebar),calc(100%-48px))] group-data-overlay/appshell:transition-[translate] group-data-overlay/appshell:duration-300 group-data-overlay/appshell:ease-drawer",
        "group-data-overlay/appshell:data-[state=closed]:-translate-x-full group-data-overlay/appshell:data-[state=closed]:duration-200 group-data-overlay/appshell:data-[state=open]:shadow-pop",
        "group-data-unmeasured/appshell:@max-[640px]/appshell:hidden",
        "group-data-instant/appshell:transition-none motion-reduce:transition-none",
      )}
      {...rest}
    >
      <div
        className={cn(
          "flex h-full w-(--appshell-sidebar) flex-col overflow-y-auto overscroll-contain bg-frame [scrollbar-width:thin] group-data-overlay/appshell:w-full",
          !rail && "border-r border-line",
          className,
        )}
      >
        {children}
      </div>
    </aside>
  );
}

export type AppShellMainProps = React.ComponentProps<"main">;

/** The page. The one region that scrolls, and where the skip link lands. */
export function AppShellMain({ className, ...rest }: AppShellMainProps) {
  const { mainId } = useAppShell();
  return (
    <main
      id={mainId}
      tabIndex={-1}
      inert={useBlocked()}
      className={cn("relative min-h-0 min-w-0 overflow-y-auto overscroll-contain outline-none [grid-area:main]", className)}
      {...rest}
    />
  );
}

export type AppShellFooterProps = React.ComponentProps<"div">;

/** The row along the bottom. A slot: a status bar, a save bar. */
export function AppShellFooter({ className, ...rest }: AppShellFooterProps) {
  return <div inert={useBlocked()} className={cn("min-w-0 [grid-area:footer]", className)} {...rest} />;
}

/* -------------------------------------------------------------------------------------------------
 * Trigger
 * -----------------------------------------------------------------------------------------------*/

const noop = () => () => {};
const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform);
const notApple = () => false;

export type AppShellSidebarTriggerProps = React.ComponentProps<"button"> & {
  /** Accessible name. The pressed state says whether the sidebar is showing. */
  label?: string;
};

/** The button that shows and hides the sidebar. Its icon is a small picture of the shell: the pane fills while the sidebar is open. */
export function AppShellSidebarTrigger({ label = "Sidebar", className, children, onClick, ...rest }: AppShellSidebarTriggerProps) {
  const { expanded: open, toggle, sidebarId, shortcut } = useAppShell();
  const apple = useSyncExternalStore(noop, isApple, notApple);
  const keys = shortcut ? `${apple ? "⌘" : "Ctrl "}${shortcut.toUpperCase()}` : null;

  return (
    <button
      type="button"
      aria-label={children ? undefined : label}
      aria-expanded={open}
      aria-controls={sidebarId}
      aria-keyshortcuts={shortcut ? `Meta+${shortcut.toUpperCase()} Control+${shortcut.toUpperCase()}` : undefined}
      title={keys ? `${label} (${keys})` : undefined}
      data-state={open ? "open" : "closed"}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) toggle();
      }}
      className={cn(
        "group/trigger relative inline-flex h-7 min-w-7 shrink-0 select-none items-center justify-center gap-1.5 rounded-md px-1.5 text-[12.5px] font-medium leading-none text-fg-3",
        "transition-[background-color,color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.94] active:duration-75 aria-expanded:text-fg-2",
        "pointer-coarse:before:absolute pointer-coarse:before:-inset-2 pointer-coarse:before:content-['']",
        ring,
        "focus-visible:-outline-offset-1",
        className,
      )}
      {...rest}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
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
      {children}
    </button>
  );
}
