"use client";
import { Menu } from "@base-ui/react/menu";
import NumberFlow from "@/lib/number";
import { animate, AnimatePresence, motion, useIsPresent, useMotionValue, useReducedMotion } from "motion/react";
import { Children, createContext, isValidElement, useCallback, useContext, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { Bookmark, Check, ChevronDown, Copy, Pencil, Plus, Trash } from "@/lib/icons";
import { ease, spring } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Context
 * -----------------------------------------------------------------------------------------------*/

type ViewsContext = {
  value: string | null;
  /** The view that holds the tab stop: the current one, or the first when nothing matches. */
  stop: string | null;
  modified: boolean;
  editing: string | null;
  defaultView?: string;
  only: boolean;
  controls?: string;
  activateOnFocus: boolean;
  reduce: boolean;
  saveLabel: string;
  saveAsNewLabel: string;
  resetLabel: string;
  select: (value: string) => void;
  startRename: (value: string) => void;
  endRename: (value: string, from: string, next: string | null, refocus: boolean) => void;
  focusTab: (value?: string) => void;
  announce: (message: string) => void;
  onSave?: (value: string) => void;
  onSaveAsNew?: (value: string) => void;
  onRevert?: (value: string) => void;
  onRename?: (value: string, name: string) => void;
  onDuplicate?: (value: string) => void;
  onDefaultChange?: (value: string) => void;
  onDelete?: (value: string) => void;
};

const Ctx = createContext<ViewsContext | null>(null);

const FADE = 24;
const liveTab = "[data-view]:not([data-exiting]) [role=tab]";

/* -------------------------------------------------------------------------------------------------
 * SavedViews
 * -----------------------------------------------------------------------------------------------*/

export type SavedViewsProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  /** The current view. Controlled. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string) => void;
  /** The live filters differ from what the current view has saved. Shows the dot and the Save / Reset actions. */
  modified?: boolean;
  /** Save the live filters into the current view. */
  onSave?: (value: string) => void;
  /** Offered instead of Save on a locked view. */
  onSaveAsNew?: (value: string) => void;
  /** Put the filters back to what the current view has saved. */
  onRevert?: (value: string) => void;
  /** Shows the pinned "New view" button. */
  onNewView?: () => void;
  /** The view being renamed in place. Controlled; leave it out and double-click, F2 and the menu manage it. */
  editing?: string | null;
  onEditingChange?: (value: string | null) => void;
  onRename?: (value: string, name: string) => void;
  onDuplicate?: (value: string) => void;
  /** The view that opens first. Its menu row reads "Default view". */
  defaultView?: string;
  onDefaultChange?: (value: string) => void;
  onDelete?: (value: string) => void;
  /** Arrow keys apply the view they land on. Off by default: applying a view usually means a query. */
  activateOnFocus?: boolean;
  /** The id of the table or list the views filter; becomes aria-controls on each tab. */
  controls?: string;
  /** Accessible name of the tab list. */
  label?: string;
  saveLabel?: string;
  saveAsNewLabel?: string;
  resetLabel?: string;
  newViewLabel?: string;
  /** SavedView elements, each with a key. */
  children?: React.ReactNode;
};

/** The row of saved views above a table: pick one, see when the filters have drifted from it, save or reset in place. */
export function SavedViews({
  value: valueProp,
  defaultValue = null,
  onValueChange,
  modified = false,
  onSave,
  onSaveAsNew,
  onRevert,
  onNewView,
  editing: editingProp,
  onEditingChange,
  onRename,
  onDuplicate,
  defaultView,
  onDefaultChange,
  onDelete,
  activateOnFocus = false,
  controls,
  label = "Saved views",
  saveLabel = "Save",
  saveAsNewLabel = "Save as new",
  resetLabel = "Reset",
  newViewLabel = "New view",
  className,
  children,
  onKeyDownCapture,
  onPointerDownCapture,
  ...rest
}: SavedViewsProps) {
  const reduce = !!useReducedMotion();
  const [value, setValue] = useControllableState<string | null>({
    value: valueProp,
    defaultValue,
    onChange: (next) => next !== null && onValueChange?.(next),
  });
  const [editing, setEditing] = useControllableState<string | null>({ value: editingProp, defaultValue: null, onChange: onEditingChange });
  const [message, setMessage] = useState("");

  const values = Children.toArray(children).flatMap((c) => (isValidElement<SavedViewProps>(c) ? [c.props.value] : []));
  const stop = value !== null && values.includes(value) ? value : (values[0] ?? null);

  const listRef = useRef<HTMLDivElement>(null);
  const nav = useRef<"pointer" | "key">("pointer");
  const refocus = useRef<string | null>(null);

  const focusTab = useCallback((target?: string) => {
    const list = listRef.current;
    if (!list) return;
    const views = Array.from(list.querySelectorAll<HTMLElement>("[data-view]:not([data-exiting])"));
    const view = (target !== undefined && views.find((v) => v.dataset.value === target)) || views.find((v) => v.hasAttribute("data-active")) || views[0];
    view?.querySelector<HTMLElement>("[role=tab]")?.focus({ preventScroll: true });
  }, []);

  /* The one indicator. It is measured from the current tab and moved with motion values, so a
     glide never re-renders the row. It springs for pointer picks and jumps for the keyboard. */
  const x = useMotionValue(0);
  const width = useMotionValue(0);
  const opacity = useMotionValue(0);
  const placed = useRef(false);
  const glideUntil = useRef(0);

  const place = useCallback(
    (smooth: boolean) => {
      const list = listRef.current;
      const target = list?.querySelector<HTMLElement>("[data-view][data-active]:not([data-exiting]) [data-view-label]");
      if (!list || !target) {
        opacity.set(0);
        placed.current = false;
        return;
      }
      let left = 0;
      for (let node: HTMLElement | null = target; node && node !== list; node = node.offsetParent as HTMLElement | null) left += node.offsetLeft;
      const w = target.offsetWidth;
      const now = performance.now();
      // A resize that lands mid-glide retargets the spring instead of cutting it short.
      const glide = placed.current && (smooth || now < glideUntil.current);
      if (glide) {
        if (smooth) glideUntil.current = now + 260;
        animate(x, left, spring.snappy);
        animate(width, w, spring.snappy);
      } else {
        x.jump(left);
        width.jump(w);
      }
      opacity.set(1);
      placed.current = true;
    },
    [x, width, opacity],
  );

  // Brings the current view, with its Save and Reset, clear of the edge fade. Sideways only.
  const reveal = useCallback((smooth: boolean) => {
    const list = listRef.current;
    const view = list?.querySelector<HTMLElement>("[data-view][data-active]:not([data-exiting])");
    if (!list || !view || list.scrollWidth <= list.clientWidth) return;
    const left = view.offsetLeft - FADE;
    const right = view.offsetLeft + view.offsetWidth + FADE - list.clientWidth;
    const target = list.scrollLeft > left ? left : list.scrollLeft < right ? right : null;
    if (target !== null) list.scrollTo({ left: target, behavior: smooth ? "smooth" : "auto" });
  }, []);

  useEffect(() => {
    const smooth = nav.current === "pointer" && !reduce;
    place(smooth);
    reveal(smooth);
  }, [value, editing, place, reveal, reduce]);

  // Widths change without a render here (a count rolls, a name is typed, a view leaves), so follow them.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    let frame = 0;
    const edges = () => {
      const max = list.scrollWidth - list.clientWidth;
      const start = list.scrollLeft > 1;
      const end = max - list.scrollLeft > 1;
      list.style.setProperty("--fade-start", start ? `${FADE}px` : "0px");
      list.style.setProperty("--fade-end", end ? `${FADE}px` : "0px");
    };
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        edges();
        place(false);
        // A view that grows (its actions arrive, a new one opens) stays in sight as it does.
        reveal(false);
      });
    };
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(edges);
    };
    const ro = new ResizeObserver(update);
    const watch = () => {
      ro.observe(list);
      for (const child of list.children) ro.observe(child);
    };
    watch();
    const mo = new MutationObserver(() => {
      watch();
      update();
    });
    mo.observe(list, { childList: true });
    list.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      mo.disconnect();
      list.removeEventListener("scroll", onScroll);
    };
  }, [place, reveal]);

  // After a rename ends from the keyboard, focus goes back to the tab that was renamed.
  useEffect(() => {
    if (editing !== null || refocus.current === null) return;
    const target = refocus.current;
    refocus.current = null;
    focusTab(target);
  }, [editing, focusTab]);

  const ctx: ViewsContext = {
    value,
    stop,
    modified,
    editing,
    defaultView,
    only: values.length <= 1,
    controls,
    activateOnFocus,
    reduce,
    saveLabel,
    saveAsNewLabel,
    resetLabel,
    select: (next) => setValue(next),
    startRename: (target) => setEditing(target),
    endRename(target, from, next, back) {
      if (back) refocus.current = target;
      if (next && next !== from) {
        onRename?.(target, next);
        setMessage(`Renamed ${from} to ${next}.`);
      }
      setEditing(null);
    },
    focusTab,
    announce: setMessage,
    onSave,
    onSaveAsNew,
    onRevert,
    onRename,
    onDuplicate,
    onDefaultChange,
    onDelete,
  };

  return (
    <Ctx.Provider value={ctx}>
      <div
        data-saved-views=""
        data-modified={modified ? "" : undefined}
        onKeyDownCapture={(e) => {
          nav.current = "key";
          onKeyDownCapture?.(e);
        }}
        onPointerDownCapture={(e) => {
          nav.current = "pointer";
          onPointerDownCapture?.(e);
        }}
        className={cn(
          "@container relative flex min-w-0 items-center",
          // The hairline stays put while the views scroll over it.
          "before:pointer-events-none before:absolute before:inset-x-0 before:bottom-0 before:h-px before:bg-line",
          className,
        )}
        {...rest}
      >
        <div
          ref={listRef}
          role="tablist"
          aria-label={label}
          className={cn(
            "relative flex h-10 min-w-0 flex-1 items-center overflow-x-auto overflow-y-hidden overscroll-x-contain pointer-coarse:h-11",
            "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            "[mask-image:linear-gradient(to_right,transparent,var(--fg)_var(--fade-start,0px),var(--fg)_calc(100%-var(--fade-end,0px)),transparent)]",
          )}
        >
          <AnimatePresence initial={false}>{children}</AnimatePresence>
          <motion.span aria-hidden style={{ x, width, opacity }} className="pointer-events-none absolute bottom-0 left-0 z-1 h-0.5 rounded-full bg-signal" />
        </div>
        {onNewView && (
          <button
            type="button"
            onClick={onNewView}
            className={cn(
              "relative ms-1 inline-flex h-7 shrink-0 select-none items-center gap-1.5 rounded-md px-1.5 text-[12.5px] font-medium text-fg-3 outline-none",
              "transition-[background-color,color,scale] duration-150 ease-out-quart hover:bg-hover hover:text-fg active:scale-[0.97] active:duration-75",
              "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
              "before:absolute before:-inset-2 before:content-[''] pointer-fine:before:hidden",
            )}
          >
            <Plus size={14} />
            <span className="whitespace-nowrap @max-[460px]:sr-only">{newViewLabel}</span>
          </button>
        )}
        <span role="status" aria-live="polite" className="sr-only">
          {message}
        </span>
      </div>
    </Ctx.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * SavedView
 * -----------------------------------------------------------------------------------------------*/

export type SavedViewProps = Omit<React.ComponentProps<"div">, "children" | "onDrag" | "onDragStart" | "onDragEnd" | "onAnimationStart"> & {
  /** Unique within the row. */
  value: string;
  /** The view's name. A string child is the name; pass `name` too when the child is not plain text. */
  children?: React.ReactNode;
  name?: string;
  /** How many records the view holds. Rolls when it changes. */
  count?: number;
  /** A 14px icon before the name. */
  icon?: React.ReactNode;
  /** A built-in view: it cannot be renamed, overwritten or deleted. */
  locked?: boolean;
  disabled?: boolean;
};

const actionClass = cn(
  "relative h-6 shrink-0 select-none whitespace-nowrap rounded-md px-1.5 text-[12px] font-medium outline-none",
  "transition-[background-color,color,scale] duration-150 ease-out-quart hover:bg-hover active:scale-[0.97] active:duration-75",
  "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
  "before:absolute before:inset-x-0 before:-inset-y-2.5 before:content-[''] pointer-fine:before:hidden",
);

const itemClass = cn(
  "flex min-h-8 cursor-default select-none items-center gap-2.5 rounded-lg px-2 text-[13px] leading-[18px] outline-none pointer-coarse:min-h-10",
  "data-highlighted:bg-fg/[0.06] data-disabled:text-fg-3 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-fg-3",
);

export function SavedView({ value, children, name, count, icon, locked = false, disabled = false, className, ...rest }: SavedViewProps) {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("SavedView must be used inside SavedViews");
  const present = useIsPresent();
  const [menuOpen, setMenuOpen] = useState(false);
  // Rename and Delete send focus somewhere better than the menu button.
  const keepFocus = useRef(false);

  const text = name ?? (typeof children === "string" ? children : "");
  const active = ctx.value === value;
  const editing = ctx.editing === value && present;
  const modified = active && ctx.modified;
  const isDefault = ctx.defaultView === value;
  const canRename = !!ctx.onRename && !locked;
  const hasMenu = !!(ctx.onRename || ctx.onDuplicate || ctx.onDefaultChange || ctx.onDelete);
  const showActions = modified && present && !editing && !!(ctx.onRevert || (locked ? ctx.onSaveAsNew : ctx.onSave));
  const { reduce } = ctx;

  const moveFocus = (e: React.KeyboardEvent<HTMLButtonElement>, to: "prev" | "next" | "first" | "last") => {
    const tabs = Array.from(e.currentTarget.closest("[role=tablist]")?.querySelectorAll<HTMLButtonElement>(liveTab) ?? []).filter((t) => !t.disabled);
    const index = tabs.indexOf(e.currentTarget);
    const next = to === "first" ? tabs[0] : to === "last" ? tabs[tabs.length - 1] : tabs[(index + (to === "next" ? 1 : -1) + tabs.length) % tabs.length];
    if (!next) return;
    e.preventDefault();
    next.focus();
    if (ctx.activateOnFocus) next.click();
  };

  // The action buttons unmount once the view is clean again, so focus steps back to the tab first.
  const act = (run: ((value: string) => void) | undefined, said: string) => (e: React.MouseEvent<HTMLButtonElement>) => {
    if (document.activeElement === e.currentTarget) ctx.focusTab(value);
    run?.(value);
    ctx.announce(said);
  };

  return (
    <motion.div
      role="presentation"
      data-view=""
      data-value={value}
      data-active={active ? "" : undefined}
      data-modified={modified ? "" : undefined}
      data-editing={editing ? "" : undefined}
      data-exiting={present ? undefined : ""}
      aria-hidden={present ? undefined : true}
      // A new view opens its width and a deleted one closes it, so the neighbors slide rather than jump.
      initial={reduce ? { opacity: 0 } : { width: 0, opacity: 0 }}
      animate={{ width: "auto", opacity: 1 }}
      exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { width: 0, opacity: 0, transition: { duration: 0.14, ease: ease.inOut } }}
      transition={reduce ? { duration: 0.15 } : { duration: 0.2, ease: ease.out }}
      className={cn("group/view flex h-full shrink-0 items-center overflow-x-clip", !present && "pointer-events-none", className)}
      {...rest}
    >
      {editing ? (
        <RenameField
          initial={text}
          onDone={(next, back) => ctx.endRename(value, text, next, back)}
        />
      ) : (
        <button
          type="button"
          role="tab"
          aria-selected={active}
          aria-controls={ctx.controls}
          aria-keyshortcuts={canRename ? "F2" : undefined}
          tabIndex={ctx.stop === value && present ? 0 : -1}
          disabled={disabled}
          onClick={() => ctx.select(value)}
          onDoubleClick={() => canRename && ctx.startRename(value)}
          onContextMenu={(e) => {
            if (!hasMenu) return;
            e.preventDefault();
            setMenuOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") moveFocus(e, "next");
            else if (e.key === "ArrowLeft") moveFocus(e, "prev");
            else if (e.key === "Home") moveFocus(e, "first");
            else if (e.key === "End") moveFocus(e, "last");
            else if (e.key === "F2" && canRename) {
              e.preventDefault();
              ctx.startRename(value);
            } else if (hasMenu && (e.key === "ContextMenu" || (e.key === "F10" && e.shiftKey))) {
              e.preventDefault();
              setMenuOpen(true);
            }
          }}
          className={cn(
            "group/tab flex h-full shrink-0 select-none items-center ps-2 outline-none",
            hasMenu ? "pe-1" : "pe-2",
            "touch-manipulation [-webkit-tap-highlight-color:transparent]",
            "text-[13px] font-medium tracking-[-0.005em] text-fg-3 transition-colors duration-150 hover:text-fg-2 aria-selected:text-fg",
            "disabled:pointer-events-none disabled:text-fg-4",
          )}
        >
          <span
            data-view-label=""
            className={cn(
              "flex items-center gap-2 whitespace-nowrap rounded-md [&_svg]:size-3.5",
              "transition-[scale] duration-150 ease-out-quart group-active/tab:scale-[0.97] group-active/tab:duration-75",
              "outline-offset-[3px] group-focus-visible/tab:outline-solid group-focus-visible/tab:outline-1 group-focus-visible/tab:outline-fg-3",
            )}
          >
            {icon && <span className="grid shrink-0 place-items-center text-fg-4 transition-colors duration-150 group-aria-selected/tab:text-fg-2">{icon}</span>}
            <span className="relative">
              {children}
              {/* Sits in the gap after the name, so arriving and leaving moves nothing. */}
              <AnimatePresence initial={false}>
                {modified && (
                  <motion.span
                    key="dot"
                    aria-hidden
                    className="absolute -right-[7px] top-px size-[5px] rounded-full bg-fg-2"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0, transition: { duration: 0.1 } }}
                    transition={reduce ? { duration: 0.15 } : spring.pop}
                  />
                )}
              </AnimatePresence>
            </span>
            {modified && <span className="sr-only">, unsaved filter changes</span>}
            {count !== undefined && (
              <>
                <span
                  aria-hidden
                  className={cn(
                    "tabular inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-fg/[0.06] px-1.5 text-[11px] font-medium leading-none text-fg-3",
                    "transition-colors duration-150 group-aria-selected/tab:bg-fg/[0.09] group-aria-selected/tab:text-fg-2",
                  )}
                >
                  <NumberFlow
                    value={count}
                    transformTiming={{ duration: reduce ? 0 : 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}
                    spinTiming={{ duration: reduce ? 0 : 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }}
                    opacityTiming={{ duration: reduce ? 150 : 250, easing: "ease-out" }}
                  />
                </span>
                <span className="sr-only">({count})</span>
              </>
            )}
          </span>
        </button>
      )}

      {hasMenu && !editing && (
        <Menu.Root
          open={menuOpen}
          onOpenChange={(open) => {
            if (open) keepFocus.current = false;
            setMenuOpen(open);
          }}
        >
          <Menu.Trigger
            aria-label={`${text} view options`}
            tabIndex={active && present ? 0 : -1}
            disabled={disabled}
            className={cn(
              "relative me-1 grid h-6 w-5 shrink-0 place-items-center rounded-md text-fg-4 outline-none",
              "transition-[background-color,color,opacity,scale] duration-150 ease-out-quart hover:bg-hover hover:text-fg active:scale-[0.92] active:duration-75",
              "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
              // Always there for the current view; the others show theirs on hover, focus or right-click.
              "opacity-0 focus-visible:opacity-100 group-hover/view:opacity-100 group-data-active/view:opacity-100 data-popup-open:bg-hover data-popup-open:text-fg data-popup-open:opacity-100",
              "pointer-coarse:pointer-events-none pointer-coarse:group-data-active/view:pointer-events-auto",
              "before:absolute before:-inset-x-1 before:-inset-y-2.5 before:content-[''] pointer-fine:before:hidden",
              "disabled:pointer-events-none disabled:opacity-0",
            )}
          >
            <ChevronDown size={14} className="transition-transform duration-200 ease-out-expo in-data-popup-open:rotate-180 motion-reduce:transition-none" />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="bottom" align="start" sideOffset={6} collisionPadding={8} className="z-(--z-dropdown) outline-none">
              <Menu.Popup
                finalFocus={() => !keepFocus.current}
                className={cn(
                  "min-w-[11.5rem] max-w-[min(18rem,var(--available-width))] rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none",
                  "origin-(--transform-origin) transition-[opacity,scale,translate] duration-180 ease-out-expo",
                  "data-starting-style:-translate-y-1 data-starting-style:scale-96 data-starting-style:opacity-0",
                  "data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-120",
                  "data-instant:duration-0 motion-reduce:translate-none motion-reduce:scale-100",
                )}
              >
                {ctx.onRename && (
                  <Menu.Item
                    disabled={locked}
                    className={itemClass}
                    onClick={() => {
                      keepFocus.current = true;
                      ctx.startRename(value);
                    }}
                  >
                    <Pencil />
                    <span className="min-w-0 flex-1 truncate">Rename</span>
                    <kbd aria-hidden className="font-mono text-[11px] text-fg-4">F2</kbd>
                  </Menu.Item>
                )}
                {ctx.onDuplicate && (
                  <Menu.Item
                    className={itemClass}
                    onClick={() => {
                      keepFocus.current = true;
                      ctx.onDuplicate?.(value);
                      ctx.announce(`Duplicated ${text}.`);
                    }}
                  >
                    <Copy />
                    <span className="min-w-0 flex-1 truncate">Duplicate</span>
                  </Menu.Item>
                )}
                {ctx.onDefaultChange && (
                  <Menu.Item
                    disabled={isDefault}
                    className={itemClass}
                    onClick={() => {
                      ctx.onDefaultChange?.(value);
                      ctx.announce(`${text} is now the default view.`);
                    }}
                  >
                    {isDefault ? <Check /> : <Bookmark />}
                    <span className="min-w-0 flex-1 truncate">{isDefault ? "Default view" : "Set as default"}</span>
                  </Menu.Item>
                )}
                {ctx.onDelete && (
                  <>
                    <Menu.Separator className="mx-1 my-1 h-px bg-line" />
                    <Menu.Item
                      disabled={locked || ctx.only}
                      className={cn(itemClass, "text-danger data-highlighted:bg-danger-soft data-disabled:text-fg-3 [&_svg]:text-current")}
                      onClick={() => {
                        keepFocus.current = true;
                        ctx.onDelete?.(value);
                        ctx.announce(`Deleted ${text}.`);
                        // The view that takes over gets the focus this one had.
                        requestAnimationFrame(() => ctx.focusTab());
                      }}
                    >
                      <Trash />
                      <span className="min-w-0 flex-1 truncate">Delete view</span>
                    </Menu.Item>
                  </>
                )}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}

      <AnimatePresence initial={false}>
        {showActions && (
          <motion.div
            key="actions"
            className="flex shrink-0 overflow-x-clip"
            initial={reduce ? { opacity: 0 } : { width: 0, opacity: 0 }}
            animate={{ width: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { width: 0, opacity: 0, transition: { duration: 0.12, ease: ease.inOut } }}
            transition={reduce ? { duration: 0.15 } : { duration: 0.18, ease: ease.out }}
          >
            <div className="flex items-center gap-0.5 pe-2">
              <span aria-hidden className="me-1 h-3.5 w-px shrink-0 bg-line-2" />
              {locked
                ? ctx.onSaveAsNew && (
                    <button type="button" className={cn(actionClass, "text-fg")} onClick={act(ctx.onSaveAsNew, `Saved the filters as a new view.`)}>
                      {ctx.saveAsNewLabel}
                    </button>
                  )
                : ctx.onSave && (
                    <button type="button" className={cn(actionClass, "text-fg")} onClick={act(ctx.onSave, `Saved ${text}.`)}>
                      {ctx.saveLabel}
                    </button>
                  )}
              {ctx.onRevert && (
                <button type="button" className={cn(actionClass, "text-fg-3 hover:text-fg")} onClick={act(ctx.onRevert, `Filters reset to ${text}.`)}>
                  {ctx.resetLabel}
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** The name, editable where it stands. Enter or leaving the field keeps it, Escape puts the old name back. */
function RenameField({ initial, onDone }: { initial: string; onDone: (next: string | null, refocus: boolean) => void }) {
  const [draft, setDraft] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);

  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.select();
  }, []);

  const finish = (keep: boolean, refocus: boolean) => {
    if (done.current) return;
    done.current = true;
    const next = draft.trim();
    onDone(keep && next ? next : null, refocus);
  };

  return (
    // The hidden copy of the text sets the width, so the field is exactly as wide as the name being typed.
    <span data-view-label="" className="relative mx-0.5 grid h-7 min-w-10 items-center">
      <span aria-hidden className="invisible col-start-1 row-start-1 whitespace-pre px-[7px] text-[13px] font-medium tracking-[-0.005em] pointer-coarse:text-base">
        {draft || " "}
      </span>
      <input
        ref={ref}
        value={draft}
        aria-label={`Rename ${initial}`}
        maxLength={48}
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="done"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finish(true, false)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            finish(true, true);
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            finish(false, true);
          }
        }}
        className={cn(
          "absolute inset-0 w-full min-w-0 rounded-md border border-fg-4 bg-raised px-1.5 text-[13px] font-medium tracking-[-0.005em] text-fg outline-none",
          "ring-2 ring-fg/10 selection:bg-fg/15 pointer-coarse:text-base",
        )}
      />
    </span>
  );
}

/* -------------------------------------------------------------------------------------------------
 * useSavedViews
 * -----------------------------------------------------------------------------------------------*/

export type SavedViewRecord<F> = {
  id: string;
  name: string;
  filters: F;
  /** A built-in view that cannot be renamed, overwritten or deleted. */
  locked?: boolean;
};

export type UseSavedViewsOptions<F> = {
  /** The views to start with. At least one. */
  views: SavedViewRecord<F>[];
  /** The view that opens first. Defaults to the first one. */
  defaultView?: string;
  /** How two sets of filters are compared. Defaults to comparing their JSON. */
  isEqual?: (a: F, b: F) => boolean;
  /** Called after every change to the list or the default: the place to persist. */
  onChange?: (state: { views: SavedViewRecord<F>[]; defaultView: string | undefined }) => void;
};

const jsonEqual = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function uniqueName(base: string, taken: string[]) {
  if (!taken.includes(base)) return base;
  let n = 2;
  while (taken.includes(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
}

/**
 * The state behind the row: the views, which one is current, the live filters and whether
 * they have drifted from it. Spread `rootProps` onto SavedViews and map `views` to SavedView.
 */
export function useSavedViews<F>({ views: initial, defaultView: initialDefault, isEqual = jsonEqual, onChange }: UseSavedViewsOptions<F>) {
  const [views, setViews] = useState(initial);
  const [defaultView, setDefaultView] = useState(initialDefault ?? initial[0]?.id);
  const [value, setValue] = useState<string | null>(initialDefault ?? initial[0]?.id ?? null);
  const [filters, setFilters] = useState<F>(() => (initial.find((v) => v.id === initialDefault) ?? initial[0]).filters);
  const [editing, setEditing] = useState<string | null>(null);
  const seq = useRef(0);

  const active = views.find((v) => v.id === value) ?? null;
  const modified = !!active && !isEqual(filters, active.filters);

  const commit = (next: SavedViewRecord<F>[], nextDefault = defaultView) => {
    setViews(next);
    setDefaultView(nextDefault);
    onChange?.({ views: next, defaultView: nextDefault });
  };
  const newId = () => {
    seq.current += 1;
    return `view-${Date.now().toString(36)}-${seq.current}`;
  };
  const names = () => views.map((v) => v.name);

  const select = (id: string) => {
    const view = views.find((v) => v.id === id);
    if (!view) return;
    setValue(id);
    setFilters(view.filters);
  };

  /** Adds a view holding the live filters, selects it and opens its name for editing. */
  const create = (name = "New view") => {
    const view: SavedViewRecord<F> = { id: newId(), name: uniqueName(name, names()), filters };
    commit([...views, view]);
    setValue(view.id);
    setEditing(view.id);
    return view;
  };

  const save = (id = value) => {
    commit(views.map((v) => (v.id === id && !v.locked ? { ...v, filters } : v)));
  };

  const reset = (id = value) => {
    const view = views.find((v) => v.id === id);
    if (view) setFilters(view.filters);
  };

  const rename = (id: string, name: string) => commit(views.map((v) => (v.id === id && !v.locked ? { ...v, name } : v)));

  const duplicate = (id: string) => {
    const index = views.findIndex((v) => v.id === id);
    if (index < 0) return null;
    const source = views[index];
    // A copy of the current view takes the live filters with it, so unsaved changes aren't lost.
    const copy: SavedViewRecord<F> = { id: newId(), name: uniqueName(`${source.name} copy`, names()), filters: id === value ? filters : source.filters };
    commit([...views.slice(0, index + 1), copy, ...views.slice(index + 1)]);
    setValue(copy.id);
    setFilters(copy.filters);
    setEditing(copy.id);
    return copy;
  };

  const setDefault = (id: string) => commit(views, id);

  /** Removes a view and returns it, so the caller can offer an undo. The last view and locked views stay. */
  const remove = (id: string) => {
    const index = views.findIndex((v) => v.id === id);
    const view = views[index];
    if (!view || view.locked || views.length <= 1) return null;
    const next = views.filter((v) => v.id !== id);
    commit(next, defaultView === id ? next[0].id : defaultView);
    if (value === id) {
      const neighbor = next[Math.min(index, next.length - 1)];
      setValue(neighbor.id);
      setFilters(neighbor.filters);
    }
    return view;
  };

  const rootProps = {
    value,
    onValueChange: select,
    modified,
    onSave: (id: string) => save(id),
    onSaveAsNew: () => void create(),
    onRevert: (id: string) => reset(id),
    onNewView: () => void create(),
    editing,
    onEditingChange: setEditing,
    onRename: rename,
    onDuplicate: (id: string) => void duplicate(id),
    defaultView,
    onDefaultChange: setDefault,
    onDelete: (id: string) => void remove(id),
  } satisfies Partial<SavedViewsProps>;

  return { views, value, active, defaultView, filters, setFilters, modified, editing, select, create, save, reset, rename, duplicate, setDefault, remove, rootProps };
}
