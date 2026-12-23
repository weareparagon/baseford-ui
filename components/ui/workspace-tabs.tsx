"use client";
import { Menu } from "@base-ui/react/menu";
import { Tabs as BaseTabs } from "@base-ui/react/tabs";
import { AnimatePresence, motion, Reorder, useIsPresent, useReducedMotion } from "motion/react";
import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Check, ChevronDown, Plus, X } from "@/lib/icons";
import { ease, spring } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/

type Nav = "pointer" | "key";

type WorkspaceContext = {
  active: string | null;
  select: (value: string) => void;
  stored: string[];
  setStored: (order: string[]) => void;
  close: (value: string, label: string) => void;
  move: (value: string, label: string, by: number) => void;
  onNewTab?: () => void;
  nav: Nav;
  reduce: boolean;
  hintId: string;
  indicatorId: string;
};

const Ctx = createContext<WorkspaceContext | null>(null);
const useWorkspace = (part: string) => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error(`${part} must be used inside WorkspaceTabs`);
  return ctx;
};

const FADE = 24;
const tabSelector = "[data-workspace-tab]:not([data-closing])";
const openTabs = (root: HTMLElement | null) => Array.from(root?.querySelectorAll<HTMLElement>(tabSelector) ?? []);

/* -------------------------------------------------------------------------------------------------
 * WorkspaceTabs
 * -----------------------------------------------------------------------------------------------*/

export type WorkspaceTabsProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  /** The open tab. Controlled. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Tab values in order. Controlled; without it the tabs keep their own order as they are dragged. */
  order?: string[];
  defaultOrder?: string[];
  onOrderChange?: (order: string[]) => void;
  /**
   * A tab asked to close: its ×, a middle click, or Delete. Remove it from your list here.
   * Return false to keep it open (unsaved changes, say); nothing else happens then.
   */
  onTabClose?: (value: string) => void | false;
  /** Shows the + button and is called when it is pressed. */
  onNewTab?: () => void;
};

/** Document tabs: closable, reorderable, scrollable, with a menu of everything open. */
export function WorkspaceTabs({
  value,
  defaultValue = null,
  onValueChange,
  order,
  defaultOrder,
  onOrderChange,
  onTabClose,
  onNewTab,
  className,
  children,
  onKeyDownCapture,
  onPointerDownCapture,
  ...rest
}: WorkspaceTabsProps) {
  const [active, setActive] = useControllableState<string | null>({ value, defaultValue, onChange: onValueChange });
  const [stored, setStored] = useControllableState<string[]>({ value: order, defaultValue: defaultOrder ?? [], onChange: onOrderChange });
  const [nav, setNav] = useState<Nav>("pointer");
  const [message, setMessage] = useState("");
  const root = useRef<HTMLDivElement>(null);
  const reduce = !!useReducedMotion();
  const hintId = useId();
  const indicatorId = useId();

  const ctx: WorkspaceContext = {
    active,
    select: setActive,
    stored,
    setStored,
    onNewTab,
    nav,
    reduce,
    hintId,
    indicatorId,
    close(target, label) {
      const tabs = openTabs(root.current);
      const index = tabs.findIndex((t) => t.dataset.value === target);
      // The tab that slides into the gap takes over: the one to the right, or the last one left.
      const neighbor = tabs[index + 1] ?? tabs[index - 1] ?? null;
      const focusInside = !!root.current?.querySelector("[role=tablist]")?.contains(document.activeElement);
      if (onTabClose?.(target) === false) return;
      if (target === active) setActive(neighbor?.dataset.value ?? null);
      // Focus follows the same neighbor; with nothing left it lands on the new-tab button rather than nowhere.
      if (focusInside) (neighbor ?? root.current?.querySelector<HTMLElement>("[data-workspace-new]"))?.focus({ preventScroll: true });
      setMessage(`${label} closed.`);
    },
    move(target, label, by) {
      const values = openTabs(root.current).map((t) => t.dataset.value as string);
      const from = values.indexOf(target);
      const to = Math.max(0, Math.min(values.length - 1, from + by));
      if (from < 0 || from === to) return;
      values.splice(to, 0, values.splice(from, 1)[0]);
      setStored(values);
      setMessage(`${label}, position ${to + 1} of ${values.length}.`);
      // React moves the focused node when it reorders, which can drop focus. Put it back.
      requestAnimationFrame(() => openTabs(root.current).find((t) => t.dataset.value === target)?.focus({ preventScroll: true }));
    },
  };

  return (
    <Ctx.Provider value={ctx}>
      <BaseTabs.Root
        ref={root}
        value={active}
        onValueChange={(next) => setActive(next as string)}
        data-nav={nav}
        // Arrow keys switch tabs on the same frame; only pointer switches glide.
        onKeyDownCapture={(e) => {
          setNav("key");
          onKeyDownCapture?.(e);
        }}
        onPointerDownCapture={(e) => {
          setNav("pointer");
          onPointerDownCapture?.(e);
        }}
        className={cn("group/workspace flex min-w-0 flex-col", className)}
        {...rest}
      >
        {children}
        <span id={hintId} className="sr-only">
          Press Delete to close. Alt with the left or right arrow moves the tab.
        </span>
        <span role="status" aria-live="polite" className="sr-only">
          {message}
        </span>
      </BaseTabs.Root>
    </Ctx.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * WorkspaceTabList
 * -----------------------------------------------------------------------------------------------*/

export type WorkspaceTabListProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** WorkspaceTab elements, each with a unique value. */
  children?: React.ReactNode;
  /** Arrow keys open the tab they land on. Turn off when a panel is expensive to show. */
  activateOnFocus?: boolean;
  /** The menu at the end that lists every open tab. */
  showMenu?: boolean;
  menuLabel?: string;
  newTabLabel?: string;
};

const iconButton = cn(
  "relative grid size-7 shrink-0 place-items-center rounded-md text-fg-3 outline-none",
  "transition-[background-color,color,scale] duration-150 ease-out-quart hover:bg-hover hover:text-fg active:scale-[0.92] active:duration-75",
  "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
  "before:absolute before:-inset-2 before:content-[''] pointer-fine:before:hidden",
);

export function WorkspaceTabList({
  children,
  activateOnFocus = true,
  showMenu = true,
  menuLabel = "All open tabs",
  newTabLabel = "New tab",
  className,
  "aria-label": ariaLabel,
  ...rest
}: WorkspaceTabListProps) {
  const ws = useWorkspace("WorkspaceTabList");
  const scroller = useRef<HTMLDivElement>(null);

  const tabs = Children.toArray(children).filter((c) => isValidElement<WorkspaceTabProps>(c));
  const ids = tabs.map((t) => t.props.value);
  // Tabs opened later join the end; closed ones drop out.
  const order = [...ws.stored.filter((id) => ids.includes(id)), ...ids.filter((id) => !ws.stored.includes(id))];
  const byId = new Map(tabs.map((t) => [t.props.value, t]));

  // Edge fades are written straight to the element, so scrolling never re-renders.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const max = el.scrollWidth - el.clientWidth;
        el.style.setProperty("--fade-start", el.scrollLeft > 1 ? `${FADE}px` : "0px");
        el.style.setProperty("--fade-end", max - el.scrollLeft > 1 ? `${FADE}px` : "0px");
      });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    const mo = new MutationObserver(update);
    mo.observe(el, { childList: true, subtree: true, characterData: true });
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", update);
      ro.disconnect();
      mo.disconnect();
    };
  }, []);

  // Keep the open tab clear of the fades. Sideways only, so the page never moves.
  const { active, nav, reduce } = ws;
  useEffect(() => {
    const el = scroller.current;
    const tab = el && openTabs(el).find((t) => t.dataset.value === active);
    if (!el || !tab || el.scrollWidth <= el.clientWidth) return;
    const reveal = () => {
      const box = el.getBoundingClientRect();
      const item = (tab.parentElement ?? tab).getBoundingClientRect();
      const left = item.left - box.left - FADE;
      const right = item.right - box.right + FADE;
      const delta = left < 0 ? left : right > 0 ? right : 0;
      if (delta) el.scrollTo({ left: el.scrollLeft + delta, behavior: nav === "key" || reduce ? "auto" : "smooth" });
    };
    const frame = requestAnimationFrame(reveal);
    // A tab that just opened is still growing to its width; look again once it has.
    const settled = window.setTimeout(reveal, 220);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settled);
    };
  }, [active, nav, reduce, ids.length]);

  return (
    <div
      className={cn(
        "flex h-9 min-w-0 shrink-0 items-stretch bg-frame shadow-[inset_0_-1px_0_var(--color-line)] pointer-coarse:h-11",
        className,
      )}
      {...rest}
    >
      <BaseTabs.List
        activateOnFocus={activateOnFocus}
        aria-label={ariaLabel}
        render={
          <Reorder.Group
            as="div"
            axis="x"
            ref={scroller}
            layoutScroll
            values={order}
            onReorder={(next: string[]) => ws.setStored(next)}
          />
        }
        className={cn(
          "relative flex min-w-0 items-stretch overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          "[mask-image:linear-gradient(to_right,transparent,var(--fg)_var(--fade-start,0px),var(--fg)_calc(100%-var(--fade-end,0px)),transparent)]",
        )}
      >
        <AnimatePresence initial={false}>
          {order.map((id) => {
            const tab = byId.get(id);
            return tab ? cloneElement(tab, { key: id }) : null;
          })}
        </AnimatePresence>
      </BaseTabs.List>

      {ws.onNewTab && (
        <div className="flex shrink-0 items-center px-1">
          <button type="button" data-workspace-new="" aria-label={newTabLabel} onClick={ws.onNewTab} className={iconButton}>
            <Plus size={14} />
          </button>
        </div>
      )}

      {showMenu && order.length > 0 && (
        <div className="ml-auto flex shrink-0 items-center border-l border-line px-1">
          <Menu.Root>
            <Menu.Trigger aria-label={menuLabel} className={cn(iconButton, "data-popup-open:bg-hover data-popup-open:text-fg")}>
              <ChevronDown size={14} />
            </Menu.Trigger>
            <Menu.Portal>
              <Menu.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={8} className="z-(--z-dropdown) outline-none">
                <Menu.Popup
                  className={cn(
                    "max-h-(--available-height) w-64 max-w-(--available-width) overflow-y-auto overscroll-contain rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none",
                    "origin-(--transform-origin) transition-[opacity,scale,translate] duration-180 ease-out-expo",
                    "data-starting-style:-translate-y-1 data-starting-style:scale-96 data-starting-style:opacity-0",
                    "data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-120",
                    "data-instant:duration-0 motion-reduce:scale-100 motion-reduce:translate-none",
                  )}
                >
                  <Menu.Group>
                    <Menu.GroupLabel className="flex h-7 items-center justify-between px-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-fg-4">
                      Open tabs
                      <span className="tabular">{order.length}</span>
                    </Menu.GroupLabel>
                    <Menu.RadioGroup value={ws.active} onValueChange={(next) => ws.select(next as string)}>
                      {order.map((id) => {
                        const p = byId.get(id)?.props;
                        if (!p) return null;
                        return (
                          <Menu.RadioItem
                            key={id}
                            value={id}
                            label={labelOf(p)}
                            closeOnClick
                            className={cn(
                              "flex min-h-8 cursor-default select-none items-center gap-2.5 rounded-lg px-2 text-[13px] leading-[18px] text-fg-2 outline-none pointer-coarse:min-h-10",
                              "data-highlighted:bg-fg/[0.06] data-highlighted:text-fg data-checked:text-fg [&_svg]:size-3.5",
                            )}
                          >
                            {p.icon && <span aria-hidden className="grid size-4 shrink-0 place-items-center text-fg-4">{p.icon}</span>}
                            <span className="min-w-0 flex-1 truncate">{p.children}</span>
                            {p.dirty && (
                              <>
                                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-fg-2" />
                                <span className="sr-only">, unsaved changes</span>
                              </>
                            )}
                            <span className="grid size-4 shrink-0 place-items-center text-fg">
                              <Menu.RadioItemIndicator>
                                <Check size={14} />
                              </Menu.RadioItemIndicator>
                            </span>
                          </Menu.RadioItem>
                        );
                      })}
                    </Menu.RadioGroup>
                  </Menu.Group>
                </Menu.Popup>
              </Menu.Positioner>
            </Menu.Portal>
          </Menu.Root>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * WorkspaceTab
 * -----------------------------------------------------------------------------------------------*/

export type WorkspaceTabProps = Omit<React.ComponentProps<"button">, "value" | "children"> & {
  /** Unique among the open tabs. */
  value: string;
  /** The title. Long ones truncate; the full text is the tooltip. */
  children?: React.ReactNode;
  /** Plain-text title for announcements and the menu's typeahead when children isn't a string. */
  textValue?: string;
  /** 14px icon before the title. */
  icon?: React.ReactNode;
  /** Unsaved changes: a dot sits where the × is until the tab is hovered or focused. */
  dirty?: boolean;
  /** Set false for a tab that must stay open. */
  closable?: boolean;
};

const labelOf = (p: Pick<WorkspaceTabProps, "textValue" | "children" | "value">) => p.textValue ?? (typeof p.children === "string" ? p.children : p.value);

export function WorkspaceTab({ value, children, textValue, icon, dirty = false, closable = true, disabled, className, onKeyDown, ...rest }: WorkspaceTabProps) {
  const ws = useWorkspace("WorkspaceTab");
  const present = useIsPresent();
  const [dragging, setDragging] = useState(false);
  const label = labelOf({ value, children, textValue });
  const active = ws.active === value;
  const instant = ws.reduce ? { duration: 0 } : undefined;

  return (
    <Reorder.Item
      as="div"
      value={value}
      role="presentation"
      data-active={active ? "" : undefined}
      data-dirty={dirty ? "" : undefined}
      data-dragging={dragging ? "" : undefined}
      dragElastic={0.08}
      onDragStart={() => setDragging(true)}
      onDragEnd={() => setDragging(false)}
      // Tabs grow in and collapse out, so their neighbors slide instead of jumping.
      initial={ws.reduce ? { opacity: 0 } : { width: 0, opacity: 0 }}
      animate={{ width: "auto", opacity: 1 }}
      exit={ws.reduce ? { opacity: 0, transition: { duration: 0 } } : { width: 0, opacity: 0, transition: { duration: 0.14, ease: ease.outQuart } }}
      transition={instant ?? { layout: spring.soft, width: { duration: 0.18, ease: ease.out }, opacity: { duration: 0.12 } }}
      // Middle click closes, like every tab strip people already know.
      onMouseDown={(e) => {
        if (e.button === 1 && closable) e.preventDefault();
      }}
      onAuxClick={(e) => {
        if (e.button === 1 && closable && present) ws.close(value, label);
      }}
      className={cn(
        "group/wtab relative flex max-w-[200px] shrink-0 select-none overflow-hidden border-r border-line text-fg-3",
        "transition-[background-color,color] duration-100 hover:text-fg-2 data-active:bg-raised data-active:text-fg",
        "data-dragging:bg-raised data-dragging:text-fg data-dragging:shadow-pop",
      )}
    >
      {active && (
        <motion.span
          aria-hidden
          layoutId={ws.indicatorId}
          transition={ws.reduce || ws.nav === "key" ? { duration: 0 } : spring.snappy}
          className="pointer-events-none absolute inset-x-0 top-0 z-1 h-0.5 bg-signal"
        />
      )}
      <BaseTabs.Tab
        value={value}
        disabled={disabled || !present}
        data-workspace-tab=""
        data-value={value}
        data-closing={present ? undefined : ""}
        title={label}
        aria-describedby={closable ? ws.hintId : undefined}
        aria-keyshortcuts={closable ? "Delete" : undefined}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (e.defaultPrevented) return;
          if (e.key === "Delete" && closable) {
            e.preventDefault();
            ws.close(value, label);
          } else if (e.altKey && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
            e.preventDefault();
            e.stopPropagation();
            ws.move(value, label, e.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        className={cn(
          "flex min-w-0 flex-1 cursor-default items-center gap-2 whitespace-nowrap ps-3 text-[12.5px] font-medium tracking-[-0.005em] outline-none",
          "touch-manipulation [-webkit-tap-highlight-color:transparent]",
          "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-2 focus-visible:outline-fg-3",
          "data-disabled:text-fg-4",
          closable || dirty ? "pe-8" : "pe-3",
          className,
        )}
        {...rest}
      >
        {icon && (
          <span aria-hidden className="grid shrink-0 place-items-center text-fg-4 transition-colors duration-100 group-data-active/wtab:text-fg-3 [&_svg]:size-3.5">
            {icon}
          </span>
        )}
        <span className="min-w-0 truncate">{children}</span>
        {dirty && <span className="sr-only">, unsaved changes</span>}
      </BaseTabs.Tab>

      {(closable || dirty) && (
        // One fixed 20px box holds both marks: the dirty dot at rest, the × once the tab is hovered,
        // focused or (on touch) open. Keyboard and screen readers close with Delete, so the × stays out of the tab order.
        <button
          type="button"
          tabIndex={-1}
          aria-hidden
          disabled={!closable || !present}
          onMouseDown={(e) => e.preventDefault()}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => ws.close(value, label)}
          className={cn(
            "group/close absolute right-1.5 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded-md text-fg-3 outline-none",
            "transition-[background-color,color,scale] duration-100 enabled:hover:bg-fg/[0.08] enabled:hover:text-fg enabled:active:scale-[0.9]",
            "before:absolute before:-inset-2 before:content-[''] pointer-fine:before:hidden",
          )}
        >
          <span
            className={cn(
              "col-start-1 row-start-1 size-1.5 rounded-full bg-fg-2 transition-[opacity,scale] duration-100 ease-out-quart motion-reduce:transition-none",
              !dirty && "scale-50 opacity-0",
              closable && "group-hover/wtab:scale-50 group-hover/wtab:opacity-0 group-has-focus-visible/wtab:scale-50 group-has-focus-visible/wtab:opacity-0",
              closable && "pointer-coarse:group-data-active/wtab:scale-50 pointer-coarse:group-data-active/wtab:opacity-0",
            )}
          />
          {closable && (
            <X
              size={12}
              className={cn(
                "col-start-1 row-start-1 scale-75 opacity-0 transition-[opacity,scale] duration-100 ease-out-quart motion-reduce:transition-none",
                "group-hover/wtab:scale-100 group-hover/wtab:opacity-100 group-has-focus-visible/wtab:scale-100 group-has-focus-visible/wtab:opacity-100",
                "pointer-coarse:group-data-active/wtab:scale-100 pointer-coarse:group-data-active/wtab:opacity-100",
                // A clean open tab keeps its × in view; a dirty one shows the dot until it is pointed at.
                !dirty && "group-data-active/wtab:scale-100 group-data-active/wtab:opacity-100",
              )}
            />
          )}
        </button>
      )}
    </Reorder.Item>
  );
}

/* -------------------------------------------------------------------------------------------------
 * WorkspaceTabPanel
 * -----------------------------------------------------------------------------------------------*/

export type WorkspaceTabPanelProps = Omit<BaseTabs.Panel.Props, "className"> & { className?: string };

/** The content for one tab. Pass keepMounted to hold on to a form's state while its tab is in the background. */
export function WorkspaceTabPanel({ className, ...rest }: WorkspaceTabPanelProps) {
  return (
    <BaseTabs.Panel
      className={cn(
        "min-h-0 min-w-0 flex-1 outline-none",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-4",
        className,
      )}
      {...rest}
    />
  );
}
