"use client";
import { Menu } from "@base-ui/react/menu";
import { Toolbar } from "@base-ui/react/toolbar";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { Loader, MoreH, X } from "@/lib/icons";
import { ease, spring } from "@/lib/motion";

/* -------------------------------------------------------------------------------------------------
 * Overflow plumbing
 *
 * Every action stays mounted in the bar. When the bar can't fit them, the trailing
 * ordinary actions are hidden and describe themselves to a small store; the More menu
 * draws rows from those descriptions and runs the hidden action, so a pending
 * action keeps its state wherever it was started from.
 * -----------------------------------------------------------------------------------------------*/

type Entry = { label: React.ReactNode; icon?: React.ReactNode; disabled?: boolean; busy: boolean; run: () => void };

function createStore() {
  const entries = new Map<string, Entry>();
  const listeners = new Set<() => void>();
  let version = 0;
  const emit = () => {
    version++;
    listeners.forEach((l) => l());
  };
  return {
    set: (id: string, entry: Entry) => (entries.set(id, entry), emit()),
    remove: (id: string) => (entries.delete(id), emit()),
    get: (id: string) => entries.get(id),
    version: () => version,
    subscribe: (l: () => void) => (listeners.add(l), () => void listeners.delete(l)),
  };
}

type Ctx = {
  /** Ids of the actions currently in the More menu, in order. */
  hidden: string[];
  /** The action the More button follows in the DOM, so tab and arrow order match what is drawn. */
  moreAfter: string | null;
  moreLabel: string;
  store: ReturnType<typeof createStore>;
  dismiss: () => void;
};
const ActionBarCtx = createContext<Ctx | null>(null);

function useActionBar() {
  const ctx = useContext(ActionBarCtx);
  if (!ctx) throw new Error("ActionBar parts must be used inside <ActionBar>");
  return ctx;
}

const MORE_WIDTH = 28;

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/

export type ActionBarProps = Omit<Toolbar.Root.Props, "className"> & {
  className?: string;
  /** Whether the bar is showing. Usually `selected.length > 0`. */
  open: boolean;
  /** Called by Clear and by Escape. Clear the selection here. */
  onDismiss?: () => void;
  /** Fixed to the viewport (default), or absolute inside the nearest positioned ancestor. */
  position?: "fixed" | "absolute";
  /** Escape dismisses the bar unless a menu, dialog or text field has the key. */
  dismissOnEscape?: boolean;
  /** Accessible name of the overflow button. */
  moreLabel?: string;
};

/**
 * The floating bar for acting on a selection. A toolbar: one tab stop, arrow keys
 * between actions. It rises from the bottom edge of its container and leaves faster.
 */
export function ActionBar({ open, onDismiss, position = "fixed", dismissOnEscape = true, moreLabel = "More actions", className, children, ...rest }: ActionBarProps) {
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });

  useEffect(() => {
    if (!open || !dismissOnEscape) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      // Escape belongs to whatever is open on top, or to the field being typed in.
      if (target?.closest?.("[role=menu],[role=dialog],[role=alertdialog],[role=listbox],input,textarea,select,[contenteditable=true]")) return;
      dismiss.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, dismissOnEscape]);

  return (
    <div
      data-position={position}
      className={cn(
        "@container pointer-events-none inset-x-0 bottom-0 z-(--z-sticky) flex justify-center px-2.5",
        position === "fixed" ? "fixed pb-[max(10px,env(safe-area-inset-bottom))]" : "absolute pb-2.5",
      )}
    >
      {/* A bar that is already open on first render is simply there: no entrance, and nothing for hydration to disagree about. */}
      <AnimatePresence initial={false}>
        {open && (
          <Bar key="bar" moreLabel={moreLabel} onDismiss={() => dismiss.current?.()} className={className} {...rest}>
            {children}
          </Bar>
        )}
      </AnimatePresence>
    </div>
  );
}

function Bar({ moreLabel, onDismiss, className, children, ...rest }: Omit<Toolbar.Root.Props, "className"> & { className?: string; moreLabel: string; onDismiss: () => void }) {
  const reduce = useReducedMotion();
  const barRef = useRef<HTMLDivElement>(null);
  const [store] = useState(createStore);
  const [fit, setFit] = useState<{ hidden: string[]; moreAfter: string | null }>({ hidden: [], moreAfter: null });
  const widths = useRef(new WeakMap<Element, number>());
  const signature = useRef("");

  // Runs after every render: the actions may have changed, and a new observer reports once on observe.
  useEffect(() => {
    const bar = barRef.current;
    const wrap = bar?.parentElement;
    if (!bar || !wrap) return;
    const measure = () => {
      const items = (Array.from(bar.children) as HTMLElement[]).filter((el) => !el.hasAttribute("data-action-bar-more"));
      // offsetWidth ignores the entrance scale; a hidden action keeps the width it last had.
      for (const el of items) if (el.offsetWidth > 0) widths.current.set(el, el.offsetWidth);
      const w = (el: Element) => widths.current.get(el) ?? 0;
      const bs = getComputedStyle(bar);
      const ws = getComputedStyle(wrap);
      const gap = parseFloat(bs.columnGap) || 0;
      const chrome = parseFloat(bs.paddingLeft) + parseFloat(bs.paddingRight) + parseFloat(bs.borderLeftWidth) + parseFloat(bs.borderRightWidth);
      const available = wrap.clientWidth - parseFloat(ws.paddingLeft) - parseFloat(ws.paddingRight) - chrome;
      const movable = items.filter((el) => el.dataset.actionBarMovable != null);
      const fixed = items.filter((el) => el.dataset.actionBarMovable == null).reduce((sum, el) => sum + w(el), 0);
      const need = (k: number) => {
        const more = k < movable.length ? 1 : 0;
        const count = items.length - (movable.length - k) + more;
        return fixed + movable.slice(0, k).reduce((sum, el) => sum + w(el), 0) + more * MORE_WIDTH + gap * Math.max(0, count - 1);
      };
      let keep = movable.length;
      while (keep > 0 && need(keep) > available + 0.5) keep--;
      const idOf = (el?: HTMLElement) => el?.dataset.actionBarId ?? null;
      const hidden = movable.slice(keep).map((el) => idOf(el)!);
      const next = { hidden, moreAfter: hidden.length ? idOf(movable[Math.max(0, keep - 1)]) : null };
      const sig = JSON.stringify(next);
      if (sig === signature.current) return;
      signature.current = sig;
      setFit(next);
    };
    const ro = new ResizeObserver(measure);
    ro.observe(wrap);
    for (const el of Array.from(bar.children)) ro.observe(el);
    return () => ro.disconnect();
  });

  return (
    <ActionBarCtx.Provider value={{ ...fit, moreLabel, store, dismiss: onDismiss }}>
      <Toolbar.Root
        ref={barRef}
        render={
          <motion.div
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, y: 10, scale: 0.98, transition: { duration: 0.12, ease: ease.in } }}
            transition={reduce ? { duration: 0.15 } : spring.snappy}
          />
        }
        className={cn(
          "pointer-events-auto flex h-10 max-w-full origin-bottom items-center gap-0.5 rounded-xl border border-line-2 bg-raised px-1 shadow-pop",
          className,
        )}
        {...rest}
      >
        {children}
      </Toolbar.Root>
    </ActionBarCtx.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Count
 * -----------------------------------------------------------------------------------------------*/

export type ActionBarCountProps = Omit<React.ComponentProps<"div">, "children"> & {
  count: number;
  /** What is selected: { one: "order", other: "orders" }. */
  noun?: { one: string; other: string };
  /** Shown instead of the count when every matching row is selected, not just the loaded ones: "All 1,284". */
  allLabel?: string;
};

/** "3 orders selected". The number rolls up when the selection grows and down when it shrinks; the words hold still. */
export function ActionBarCount({ count, noun, allLabel, className, ...rest }: ActionBarCountProps) {
  const reduce = useReducedMotion();
  // Direction comes from comparing with the last count rendered.
  const [last, setLast] = useState({ count, dir: 1 });
  if (last.count !== count) setLast({ count, dir: count > last.count ? 1 : -1 });
  const dir = last.dir;
  const text = allLabel ?? new Intl.NumberFormat("en-US").format(count);
  const words = `${noun ? (count === 1 ? noun.one : noun.other) + " " : ""}selected`;
  const variants = {
    enter: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, y: d * 9 }),
    center: { opacity: 1, y: 0 },
    exit: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, y: d * -9 }),
  };

  return (
    <div className={cn("flex shrink-0 items-center gap-1 whitespace-nowrap ps-2 pe-1.5 text-[12.5px] leading-5", className)} {...rest}>
      <span aria-hidden className="grid overflow-hidden font-medium text-fg tabular">
        <AnimatePresence initial={false} custom={dir}>
          <motion.span
            key={text}
            custom={dir}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: reduce ? 0.12 : 0.18, ease: ease.out }}
            className="col-start-1 row-start-1 text-end"
          >
            {text}
          </motion.span>
        </AnimatePresence>
      </span>
      <span aria-hidden className="text-fg-2">{words}</span>
      <span role="status" aria-live="polite" className="sr-only">
        {text} {words}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Action
 * -----------------------------------------------------------------------------------------------*/

const buttonClass = cn(
  "group/action relative inline-flex h-7 shrink-0 cursor-default select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[12.5px] font-medium outline-none",
  "touch-manipulation [-webkit-tap-highlight-color:transparent]",
  "transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.97] active:duration-75",
  "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
  "data-disabled:pointer-events-none data-disabled:text-fg-4 [&_svg]:size-3.5 [&_svg]:shrink-0",
  // Draws at 28px; on touch the target is the full height of the bar and then some.
  "before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] pointer-fine:before:hidden",
);

export type ActionBarActionProps = Omit<Toolbar.Button.Props, "className" | "onClick"> & {
  className?: string;
  /** Runs the action. Return a promise and the button holds a spinner at the same width until it settles. */
  onAction?: () => void | Promise<unknown>;
  icon?: React.ReactNode;
  /** Danger actions are never moved into the More menu and keep their own color; set them apart with a separator. */
  variant?: "default" | "danger";
  /** Its name in the More menu, when the children aren't plain text. */
  label?: string;
};

export function ActionBarAction({ onAction, icon, variant = "default", label, disabled, className, children, ...rest }: ActionBarActionProps) {
  const { hidden, moreAfter, store } = useActionBar();
  const id = useId();
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  const action = useRef(onAction);
  useEffect(() => {
    action.current = onAction;
  });
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const run = async () => {
    if (busy) return;
    const result = action.current?.();
    if (result && typeof (result as Promise<unknown>).then === "function") {
      setBusy(true);
      try {
        await result;
      } catch {
        // The caller reports its own failures; the button only stops spinning.
      } finally {
        if (alive.current) setBusy(false);
      }
    }
  };

  const movable = variant === "default";
  useEffect(() => {
    if (movable) store.set(id, { label: label ?? children, icon, disabled, busy, run });
  });
  useEffect(() => () => store.remove(id), [store, id]);
  const overflowed = hidden.includes(id);

  return (
    <>
      <Toolbar.Button
        data-action-bar-id={id}
        data-action-bar-movable={movable ? "" : undefined}
        data-variant={variant}
        aria-busy={busy || undefined}
        hidden={overflowed}
        // A tucked-away action leaves the arrow-key order until it fits again.
        disabled={disabled || overflowed}
        focusableWhenDisabled={!overflowed}
        onClick={run}
        className={cn(
          buttonClass,
          variant === "danger" ? "text-danger hover:bg-danger-soft" : "text-fg hover:bg-hover",
          busy && "pointer-events-none",
          overflowed && "hidden",
          className,
        )}
        {...rest}
      >
        <span className={cn("inline-flex items-center gap-1.5 transition-opacity duration-150", busy && "opacity-0")}>
          {icon}
          {/* A pinned action gives up its label before it gives up its place. */}
          <span className={cn(!movable && icon != null && "@max-[24rem]:sr-only")}>{children}</span>
        </span>
        {busy && (
          <span aria-hidden className="absolute inset-0 grid place-items-center">
            <Loader className="motion-safe:animate-spin" />
          </span>
        )}
      </Toolbar.Button>
      {moreAfter === id && <MoreMenu />}
    </>
  );
}

function MoreMenu() {
  const { hidden, moreLabel, store } = useActionBar();
  useSyncExternalStore(store.subscribe, store.version, store.version);
  const entries = hidden.map((id) => [id, store.get(id)] as const).filter((pair): pair is readonly [string, Entry] => !!pair[1]);
  const busy = entries.some(([, e]) => e.busy);

  return (
    <Menu.Root>
      <Toolbar.Button
        render={<Menu.Trigger />}
        data-action-bar-more=""
        aria-label={moreLabel}
        aria-busy={busy || undefined}
        className={cn(buttonClass, "w-7 px-0 text-fg hover:bg-hover active:scale-[0.94] data-popup-open:bg-hover starting:opacity-0 transition-[background-color,color,scale,opacity]")}
      >
        {busy ? <Loader className="motion-safe:animate-spin" /> : <MoreH />}
      </Toolbar.Button>
      <Menu.Portal>
        <Menu.Positioner side="top" align="center" sideOffset={10} collisionPadding={8} className="z-(--z-dropdown) outline-none">
          <Menu.Popup
            className={cn(
              "max-h-(--available-height) min-w-44 max-w-[min(18rem,var(--available-width))] overflow-y-auto overscroll-contain rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none [scrollbar-width:none]",
              "origin-(--transform-origin) transition-[opacity,scale,translate] duration-180 ease-out-expo",
              "data-starting-style:scale-96 data-starting-style:opacity-0 data-[side=top]:data-starting-style:translate-y-1 data-[side=bottom]:data-starting-style:-translate-y-1",
              "data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-120",
              "data-instant:duration-0 motion-reduce:scale-100 motion-reduce:translate-none",
            )}
          >
            {entries.map(([id, entry]) => (
              <Menu.Item
                key={id}
                disabled={entry.disabled || entry.busy}
                onClick={() => entry.run()}
                className="group/item flex min-h-8 cursor-default select-none items-center gap-2.5 rounded-lg px-2 text-[13px] leading-[18px] outline-none transition-colors duration-100 data-highlighted:bg-fg/[0.06] data-disabled:text-fg-4 pointer-coarse:min-h-10"
              >
                <span aria-hidden className="grid size-4 shrink-0 place-items-center text-fg-3 group-data-highlighted/item:text-fg-2 [&_svg]:size-4">
                  {entry.icon}
                </span>
                <span className="min-w-0 flex-1 truncate">{entry.label}</span>
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Separator and close
 * -----------------------------------------------------------------------------------------------*/

export type ActionBarSeparatorProps = Omit<Toolbar.Separator.Props, "className"> & { className?: string };

export function ActionBarSeparator({ className, ...rest }: ActionBarSeparatorProps) {
  return <Toolbar.Separator className={cn("mx-1 h-4 w-px shrink-0 bg-line-2", className)} {...rest} />;
}

export type ActionBarCloseProps = Omit<Toolbar.Button.Props, "className"> & {
  className?: string;
  /** Accessible name when only the icon shows. */
  label?: string;
};

/** Dismisses the bar. With children it is a text button ("Clear"); without, a cross. The Esc hint hides on touch and in tight bars. */
export function ActionBarClose({ label = "Clear selection", className, children, onClick, ...rest }: ActionBarCloseProps) {
  const { dismiss } = useActionBar();
  return (
    <Toolbar.Button
      aria-label={children == null ? label : undefined}
      aria-keyshortcuts="Escape"
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented) dismiss();
      }}
      className={cn(buttonClass, "text-fg-2 hover:bg-hover hover:text-fg", children == null && "w-7 px-0 active:scale-[0.94]", className)}
      {...rest}
    >
      {children ?? <X />}
      {children != null && (
        <kbd aria-hidden className="inline-flex h-[18px] items-center rounded-[3px] border border-line-2 bg-frame px-1 font-mono text-[10.5px] leading-none text-fg-3 pointer-coarse:hidden @max-[30rem]:hidden">
          Esc
        </kbd>
      )}
    </Toolbar.Button>
  );
}
