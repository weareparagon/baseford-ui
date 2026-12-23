"use client";
import { Menu } from "@base-ui/react/menu";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ChevronRight, Sliders, Undo } from "@/lib/icons";
import { spring } from "@/lib/motion";

/* -------------------------------------------------------------------------------------------------
 * The view model on its own
 * -----------------------------------------------------------------------------------------------*/

type ViewValue = string | number | boolean;

/**
 * Display options as one flat object, compared against its defaults. `changed`
 * counts the keys that differ, so a trigger can say how far the view has drifted
 * and Reset can stay disabled until there is something to undo.
 */
export function useViewOptions<T extends Record<string, ViewValue>>(defaults: T, initial?: Partial<T>) {
  const [view, setView] = useState<T>(() => ({ ...defaults, ...initial }));
  const set = useCallback(<K extends keyof T>(key: K, value: T[K]) => setView((v) => (Object.is(v[key], value) ? v : { ...v, [key]: value })), []);
  const reset = useCallback(() => setView(defaults), [defaults]);
  const changed = useMemo(() => Object.keys(defaults).filter((k) => !Object.is(defaults[k], view[k])).length, [defaults, view]);
  return { view, set, reset, changed, setView };
}

/* -------------------------------------------------------------------------------------------------
 * Root and trigger
 * -----------------------------------------------------------------------------------------------*/

const Changed = createContext(0);

export type ViewMenuProps = Menu.Root.Props & {
  /** How many options differ from the default. Drives the trigger's count and enables Reset. */
  changed?: number | boolean;
};

/** A menu of display options. Toggles and choices keep it open; commands close it. */
export function ViewMenu({ changed = 0, ...rest }: ViewMenuProps) {
  return (
    <Changed.Provider value={Number(changed)}>
      <Menu.Root {...rest} />
    </Changed.Provider>
  );
}

export type ViewMenuTriggerProps = Menu.Trigger.Props & {
  size?: "sm" | "md";
  /** Replaces the sliders icon. Pass null for none. */
  icon?: React.ReactNode;
};

/** "View", with a count beside it once the view differs from its defaults. The count's box is always there, so the button never changes width. */
export function ViewMenuTrigger({ size = "md", icon, className, children = "View", ...rest }: ViewMenuTriggerProps) {
  const changed = useContext(Changed);
  return (
    <Menu.Trigger
      data-size={size}
      data-changed={changed > 0 || undefined}
      className={(state) =>
        cn(
          "group/trigger relative inline-flex shrink-0 select-none items-center justify-center font-medium tracking-[-0.005em] outline-none",
          "touch-manipulation [-webkit-tap-highlight-color:transparent]",
          "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
          "border border-line-2 bg-raised text-fg shadow-[var(--shadow)] hover:border-fg-4 hover:bg-hover data-popup-open:border-fg-4 data-popup-open:bg-hover",
          "transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-[0.97] active:duration-75",
          "data-disabled:pointer-events-none data-disabled:opacity-50",
          "before:absolute before:-inset-1.5 before:content-[''] pointer-fine:before:hidden",
          size === "sm" ? "h-7 gap-1.5 rounded-md ps-2 pe-1.5 text-[12px] [&_svg]:size-3.5" : "h-8 gap-1.5 rounded-lg ps-2.5 pe-2 text-[12.5px] [&_svg]:size-4",
          typeof className === "function" ? className(state) : className,
        )
      }
      {...rest}
    >
      {icon === undefined ? <Sliders className="text-fg-3 transition-colors duration-150 group-hover/trigger:text-fg-2 group-data-popup-open/trigger:text-fg-2" /> : icon}
      {children}
      <span
        aria-hidden
        className={cn(
          "grid h-4 min-w-4 place-items-center rounded-sm px-1 font-mono text-2xs leading-none tabular transition-[background-color,color,opacity] duration-150",
          changed > 0 ? "bg-fg text-frame" : "bg-fg/[0.06] text-fg-4",
        )}
      >
        {changed}
      </span>
      <span className="sr-only">{changed > 0 ? `, ${changed} changed from default` : ", default view"}</span>
    </Menu.Trigger>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Popup and the one highlight that follows the pointer
 * -----------------------------------------------------------------------------------------------*/

const popupClass = cn(
  "group/menu relative isolate max-h-(--available-height) min-w-[max(13.5rem,var(--anchor-width))] max-w-[min(20rem,var(--available-width))]",
  "overflow-y-auto overscroll-contain rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none [scrollbar-width:none]",
  "origin-(--transform-origin) transition-[opacity,scale,translate] duration-180 ease-out-expo",
  "data-starting-style:scale-96 data-starting-style:opacity-0",
  "data-[side=bottom]:data-starting-style:-translate-y-1 data-[side=top]:data-starting-style:translate-y-1",
  "data-[side=right]:data-starting-style:-translate-x-1 data-[side=inline-end]:data-starting-style:-translate-x-1",
  "data-[side=left]:data-starting-style:translate-x-1 data-[side=inline-start]:data-starting-style:translate-x-1",
  "data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-120",
  "data-instant:duration-0 motion-reduce:scale-100 motion-reduce:translate-none",
);

// One highlight for the whole list. It springs after the pointer and jumps for
// arrow keys, on motion values so nothing re-renders while it moves.
function useHighlight(popupRef: React.RefObject<HTMLDivElement | null>) {
  const reduce = useReducedMotion();
  const y = useMotionValue(0);
  const height = useMotionValue(0);
  const opacity = useMotionValue(0);

  useEffect(() => {
    const popup = popupRef.current;
    if (!popup) return;
    let input: "pointer" | "keyboard" = "pointer";
    let shown = false;
    const sync = () => {
      const row = popup.querySelector<HTMLElement>("[data-highlighted]") ?? popup.querySelector<HTMLElement>("[data-popup-open][role=menuitem]");
      if (!row) {
        if (shown) animate(opacity, 0, { duration: 0.12 });
        shown = false;
        return;
      }
      if (!shown || input === "keyboard" || reduce) {
        y.jump(row.offsetTop);
        height.jump(row.offsetHeight);
      } else {
        animate(y, row.offsetTop, spring.follow);
        animate(height, row.offsetHeight, spring.follow);
      }
      animate(opacity, row.hasAttribute("data-disabled") ? 0 : 1, { duration: 0.08 });
      shown = true;
    };
    const onKey = () => (input = "keyboard");
    const onMove = () => (input = "pointer");
    const observer = new MutationObserver(sync);
    observer.observe(popup, { subtree: true, attributes: true, attributeFilter: ["data-highlighted", "data-popup-open"] });
    popup.addEventListener("keydown", onKey, true);
    popup.addEventListener("pointermove", onMove, true);
    sync();
    return () => {
      observer.disconnect();
      popup.removeEventListener("keydown", onKey, true);
      popup.removeEventListener("pointermove", onMove, true);
    };
  }, [popupRef, reduce, y, height, opacity]);

  return { y, height, opacity };
}

function Popup({ className, children, ...rest }: Menu.Popup.Props) {
  const popupRef = useRef<HTMLDivElement | null>(null);
  const style = useHighlight(popupRef);
  return (
    <Menu.Popup ref={popupRef} className={(state) => cn(popupClass, typeof className === "function" ? className(state) : className)} {...rest}>
      <motion.div aria-hidden style={style} className="pointer-events-none absolute inset-x-1 top-0 -z-10 rounded-lg bg-fg/[0.06]" />
      {children}
    </Menu.Popup>
  );
}

export type ViewMenuContentProps = Menu.Popup.Props & {
  side?: Menu.Positioner.Props["side"];
  align?: Menu.Positioner.Props["align"];
  sideOffset?: number;
  /** Where the menu is portaled. Defaults to the body. */
  container?: Menu.Portal.Props["container"];
};

export function ViewMenuContent({ side = "bottom", align = "end", sideOffset = 6, container, ...rest }: ViewMenuContentProps) {
  return (
    <Menu.Portal container={container}>
      <Menu.Positioner side={side} align={align} sideOffset={sideOffset} collisionPadding={8} className="z-(--z-dropdown) outline-none">
        <Popup {...rest} />
      </Menu.Positioner>
    </Menu.Portal>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Rows
 * -----------------------------------------------------------------------------------------------*/

// Every row keeps a 16px lead column, so labels line up whether the row carries a
// tick, a dot, an icon or nothing.
const rowClass = cn(
  "group/item relative flex min-h-8 cursor-default select-none items-center gap-2.5 rounded-lg px-2 text-[13px] leading-[18px] outline-none pointer-coarse:min-h-10",
  "data-disabled:text-fg-4",
);
const leadClass = "grid size-4 shrink-0 place-items-center";

const MODIFIERS = "⌃⌥⇧⌘";
const MODIFIER_NAMES: Record<string, string> = { "⌃": "Control", "⌥": "Alt", "⇧": "Shift", "⌘": "Meta" };
function splitKeys(keys: string) {
  let i = 0;
  while (i < keys.length && MODIFIERS.includes(keys[i])) i++;
  return [keys.slice(0, i), keys.slice(i)] as const;
}
function ariaKeys(keys?: string) {
  if (!keys) return undefined;
  const [mods, key] = splitKeys(keys);
  return [...[...mods].map((m) => MODIFIER_NAMES[m]), key.length === 1 ? key.toUpperCase() : key].join("+");
}

/** Keys at the end of a row; the key sits in its own column so ⌘H and ⇧⌘H line up. Hidden on touch. */
function Keys({ keys }: { keys: string }) {
  const [mods, key] = splitKeys(keys);
  return (
    <kbd aria-hidden className="ms-auto flex shrink-0 items-center ps-6 font-sans text-[12px] leading-none text-fg-3 tabular group-data-highlighted/item:text-fg-2 group-data-disabled/item:text-fg-4 pointer-coarse:hidden">
      <span className="tracking-[0.04em]">{mods}</span>
      <span className="min-w-[1em] text-start">{key}</span>
    </kbd>
  );
}

const textOf = (node: React.ReactNode) => (typeof node === "string" ? node : undefined);

type RowExtras = {
  /** Keys shown at the end of the row, as glyphs: "⇧⌘H". Display only; bind the key yourself. */
  shortcut?: string;
};

export type ViewMenuCheckboxItemProps = Menu.CheckboxItem.Props & RowExtras;

/** Shows or hides something. The menu stays open and the tick draws in. */
export function ViewMenuCheckboxItem({ shortcut, className, children, label, ...rest }: ViewMenuCheckboxItemProps) {
  return (
    <Menu.CheckboxItem
      label={label ?? textOf(children)}
      aria-keyshortcuts={ariaKeys(shortcut)}
      className={(state) => cn(rowClass, typeof className === "function" ? className(state) : className)}
      {...rest}
    >
      <Menu.CheckboxItemIndicator keepMounted className={leadClass}>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path
            d="M3.5 8.5 6.5 11.5 12.5 4.5"
            pathLength={1}
            className="[stroke-dasharray:1] [stroke-dashoffset:1] transition-[stroke-dashoffset] duration-120 ease-out in-data-checked:[stroke-dashoffset:0] in-data-checked:duration-280 in-data-checked:ease-out-expo motion-reduce:transition-none"
          />
        </svg>
      </Menu.CheckboxItemIndicator>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut && <Keys keys={shortcut} />}
    </Menu.CheckboxItem>
  );
}

const RadioDot = createContext<string | null>(null);

export type ViewMenuRadioGroupProps = Menu.RadioGroup.Props;

/** One choice out of several: density, grouping, sort. */
export function ViewMenuRadioGroup(props: ViewMenuRadioGroupProps) {
  const id = useId();
  return (
    <RadioDot.Provider value={id}>
      <Menu.RadioGroup {...props} />
    </RadioDot.Provider>
  );
}

export type ViewMenuRadioItemProps = Menu.RadioItem.Props &
  RowExtras & {
    /** A quiet value at the end of the row, such as the row height a density gives. */
    hint?: React.ReactNode;
  };

/** One option in a group. The dot glides from the old choice to the new one. */
export function ViewMenuRadioItem({ shortcut, hint, className, children, label, ...rest }: ViewMenuRadioItemProps) {
  const dot = useContext(RadioDot);
  const reduce = useReducedMotion();
  return (
    <Menu.RadioItem
      label={label ?? textOf(children)}
      aria-keyshortcuts={ariaKeys(shortcut)}
      className={(state) => cn(rowClass, typeof className === "function" ? className(state) : className)}
      {...rest}
    >
      <Menu.RadioItemIndicator
        keepMounted
        className={leadClass}
        render={(props, state) => (
          <span {...props}>
            {state.checked && (
              <motion.span layoutId={dot ? `view-radio-${dot}` : undefined} transition={reduce ? { duration: 0 } : spring.snappy} className="size-1.5 rounded-full bg-current" />
            )}
          </span>
        )}
      />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint != null && <span className="ms-auto shrink-0 ps-4 font-mono text-[11px] text-fg-3 tabular group-data-highlighted/item:text-fg-2">{hint}</span>}
      {shortcut && <Keys keys={shortcut} />}
    </Menu.RadioItem>
  );
}

export type ViewMenuItemProps = Menu.Item.Props &
  RowExtras & {
    icon?: React.ReactNode;
  };

/** A command, such as "Save as new view". Runs and closes the menu. */
export function ViewMenuItem({ icon, shortcut, className, children, label, ...rest }: ViewMenuItemProps) {
  return (
    <Menu.Item
      label={label ?? textOf(children)}
      aria-keyshortcuts={ariaKeys(shortcut)}
      className={(state) => cn(rowClass, typeof className === "function" ? className(state) : className)}
      {...rest}
    >
      <span aria-hidden className={cn(leadClass, "text-fg-3 transition-colors duration-100 group-data-highlighted/item:text-fg-2 group-data-disabled/item:text-fg-4 [&_svg]:size-4")}>
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {shortcut && <Keys keys={shortcut} />}
    </Menu.Item>
  );
}

export type ViewMenuResetProps = Omit<ViewMenuItemProps, "icon"> & {
  /** Overrides the root's `changed`. Reset is disabled while this is false. */
  changed?: boolean;
};

/** "Reset to default". Disabled until something differs, so it never promises to undo nothing. */
export function ViewMenuReset({ changed, disabled, children = "Reset to default", ...rest }: ViewMenuResetProps) {
  const count = useContext(Changed);
  const dirty = changed ?? count > 0;
  return (
    <ViewMenuItem
      data-view-reset=""
      disabled={disabled ?? !dirty}
      icon={<Undo className="transition-transform duration-200 ease-out-expo group-data-highlighted/item:-rotate-45 motion-reduce:transition-none" />}
      {...rest}
    >
      {children}
    </ViewMenuItem>
  );
}

export type ViewMenuGroupProps = Menu.Group.Props;

export function ViewMenuGroup(props: ViewMenuGroupProps) {
  return <Menu.Group {...props} />;
}

export type ViewMenuLabelProps = Menu.GroupLabel.Props;

/** A section heading. Put it inside a ViewMenuGroup or ViewMenuRadioGroup so it names that group. */
export function ViewMenuLabel({ className, ...rest }: ViewMenuLabelProps) {
  return (
    <Menu.GroupLabel
      className={(state) =>
        cn("select-none ps-[34px] pe-2 pb-1 pt-2 font-mono text-2xs uppercase tracking-[0.08em] text-fg-3", typeof className === "function" ? className(state) : className)
      }
      {...rest}
    />
  );
}

export type ViewMenuSeparatorProps = Menu.Separator.Props;

export function ViewMenuSeparator({ className, ...rest }: ViewMenuSeparatorProps) {
  return <Menu.Separator className={(state) => cn("-mx-1 my-1 h-px bg-line", typeof className === "function" ? className(state) : className)} {...rest} />;
}

/* -------------------------------------------------------------------------------------------------
 * Submenu
 * -----------------------------------------------------------------------------------------------*/

export type ViewMenuSubProps = Menu.SubmenuRoot.Props;

export function ViewMenuSub(props: ViewMenuSubProps) {
  return <Menu.SubmenuRoot {...props} />;
}

export type ViewMenuSubTriggerProps = Menu.SubmenuTrigger.Props & {
  icon?: React.ReactNode;
  /** The submenu's current choice, shown at the end of the row so it reads without opening. */
  value?: React.ReactNode;
};

export function ViewMenuSubTrigger({ icon, value, className, children, label, ...rest }: ViewMenuSubTriggerProps) {
  return (
    <Menu.SubmenuTrigger
      label={label ?? textOf(children)}
      className={(state) => cn(rowClass, typeof className === "function" ? className(state) : className)}
      {...rest}
    >
      <span aria-hidden className={cn(leadClass, "text-fg-3 transition-colors duration-100 group-data-highlighted/item:text-fg-2 [&_svg]:size-4")}>
        {icon}
      </span>
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {value != null && <span className="ms-auto max-w-[9rem] shrink-0 truncate ps-4 text-[12px] text-fg-3 group-data-highlighted/item:text-fg-2">{value}</span>}
      <ChevronRight
        size={14}
        className="-me-0.5 shrink-0 text-fg-3 transition-[translate,color] duration-150 ease-out group-data-highlighted/item:translate-x-0.5 group-data-highlighted/item:text-fg-2 group-data-popup-open/item:translate-x-0.5 motion-reduce:transition-none"
      />
    </Menu.SubmenuTrigger>
  );
}

export type ViewMenuSubContentProps = Menu.Popup.Props & {
  sideOffset?: number;
  alignOffset?: number;
  container?: Menu.Portal.Props["container"];
};

/** The submenu surface. Its first row lines up with the row that opened it. */
export function ViewMenuSubContent({ sideOffset = 6, alignOffset = -5, container, ...rest }: ViewMenuSubContentProps) {
  return (
    <Menu.Portal container={container}>
      <Menu.Positioner side="inline-end" align="start" sideOffset={sideOffset} alignOffset={alignOffset} collisionPadding={8} className="z-(--z-dropdown) outline-none">
        <Popup {...rest} />
      </Menu.Positioner>
    </Menu.Portal>
  );
}
