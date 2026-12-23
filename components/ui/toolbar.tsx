"use client";
import { Menu } from "@base-ui/react/menu";
import { Select } from "@base-ui/react/select";
import { Toggle } from "@base-ui/react/toggle";
import { Toolbar as Base } from "@base-ui/react/toolbar";
import { Tooltip } from "@base-ui/react/tooltip";
import { createContext, useContext, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { Check, ChevronDown, MoreH } from "@/lib/icons";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Overflow plumbing
 *
 * Every control stays mounted in the bar, so its state never moves. When the bar is
 * too narrow, trailing units are hidden and each hidden control describes itself to a
 * small store; the More menu draws those descriptions as menu rows that drive the
 * hidden control. Nothing is rendered twice and uncontrolled state survives the trip.
 * -----------------------------------------------------------------------------------------------*/

type Option = { value: string; label: string };

type Entry =
  | { kind: "button"; label: React.ReactNode; icon?: React.ReactNode; shortcut?: string; disabled?: boolean; run: (event: React.MouseEvent<HTMLElement>) => void }
  | { kind: "toggle"; label: React.ReactNode; icon?: React.ReactNode; shortcut?: string; disabled?: boolean; pressed: boolean; toggle: () => void }
  | { kind: "link"; label: React.ReactNode; icon?: React.ReactNode; href?: string; target?: string; rel?: string }
  | { kind: "select"; label: string; value: string; options: Option[]; disabled?: boolean; choose: (value: string) => void };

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

/** One hidden unit: a group (with its label), a lone control, or a separator. */
type Unit = { label?: string; separator?: boolean; ids: string[] };

type Ctx = { size: "sm" | "md"; hidden: Set<string>; store: ReturnType<typeof createStore> };
const ToolbarCtx = createContext<Ctx | null>(null);

function useToolbar() {
  const ctx = useContext(ToolbarCtx);
  if (!ctx) throw new Error("Toolbar parts must be used inside <Toolbar>");
  return ctx;
}

/** Registers a control with the More menu while it is mounted, and says whether it is currently tucked away. */
function useOverflowEntry(entry: Entry) {
  const { hidden, store } = useToolbar();
  const id = useId();
  useEffect(() => {
    store.set(id, entry);
  });
  useEffect(() => () => store.remove(id), [store, id]);
  return { id, overflowed: hidden.has(id) };
}

const MORE_WIDTH = 28;

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/

export type ToolbarProps = Omit<Base.Root.Props, "className"> & {
  className?: string;
  /** Control height: 28px or 32px. */
  size?: "sm" | "md";
  /** A bordered bar, or bare controls to sit in a header you already have. */
  variant?: "surface" | "plain";
  /** Pinned to the far end and never overflowed. The place for the one input. */
  end?: React.ReactNode;
  /** Accessible name of the overflow button. */
  moreLabel?: string;
  /** Milliseconds before the first tooltip. Once one has shown, its neighbors open at once. */
  tooltipDelay?: number;
  /** Called with the number of controls currently in the More menu. */
  onOverflowChange?: (count: number) => void;
};

/**
 * One tab stop; arrow keys move between controls. Children are laid out in order and
 * the trailing ones move into a More menu when the bar is narrower than its content.
 */
export function Toolbar({ size = "sm", variant = "surface", end, moreLabel = "More", tooltipDelay = 500, onOverflowChange, className, children, ...rest }: ToolbarProps) {
  const rowRef = useRef<HTMLDivElement>(null);
  const [store] = useState(createStore);
  const [units, setUnits] = useState<Unit[]>([]);
  const widths = useRef(new WeakMap<Element, number>());
  const signature = useRef("");
  const notify = useRef(onOverflowChange);
  useEffect(() => {
    notify.current = onOverflowChange;
  });

  // Runs after every render: children may have changed, and a new observer reports once on observe.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const measure = () => {
      const all = Array.from(row.children) as HTMLElement[];
      const items = all.filter((el) => !el.hasAttribute("data-toolbar-more") && !el.hasAttribute("data-toolbar-end"));
      const endEl = all.find((el) => el.hasAttribute("data-toolbar-end"));
      const style = getComputedStyle(row);
      const gap = parseFloat(style.columnGap) || 0;
      // A hidden unit measures 0; its last visible width is what it needs to come back.
      for (const el of items) if (el.offsetWidth > 0) widths.current.set(el, el.offsetWidth);
      const w = (el: Element) => widths.current.get(el) ?? 0;
      const available = row.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - (endEl ? endEl.offsetWidth + gap : 0);
      const total = items.reduce((sum, el) => sum + w(el), 0) + gap * Math.max(0, items.length - 1);
      let cut = items.length;
      if (total > available + 0.5) {
        const budget = available - MORE_WIDTH - gap;
        let used = 0;
        cut = 0;
        for (const el of items) {
          const next = used + w(el) + (cut ? gap : 0);
          if (next > budget) break;
          used = next;
          cut++;
        }
        // Never end the visible run on a separator.
        while (cut > 0 && items[cut - 1].hasAttribute("data-toolbar-separator")) cut--;
      }
      const next: Unit[] = items.slice(cut).map((el) => ({
        label: el.dataset.toolbarLabel,
        separator: el.hasAttribute("data-toolbar-separator"),
        ids: [el, ...Array.from(el.querySelectorAll<HTMLElement>("[data-toolbar-id]"))].map((n) => n.dataset.toolbarId).filter((v): v is string => !!v),
      }));
      const sig = JSON.stringify(next);
      if (sig === signature.current) return;
      signature.current = sig;
      setUnits(next);
      notify.current?.(next.reduce((n, u) => n + (u.separator ? 0 : u.ids.length), 0));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(row);
    for (const el of Array.from(row.children)) ro.observe(el);
    return () => ro.disconnect();
  });

  const hidden = new Set(units.flatMap((u) => u.ids));
  const hasOverflow = units.some((u) => !u.separator && u.ids.length > 0);

  return (
    <Tooltip.Provider delay={tooltipDelay} timeout={400}>
      <ToolbarCtx.Provider value={{ size, hidden, store }}>
        <Base.Root
          ref={rowRef}
          data-size={size}
          data-variant={variant}
          className={cn(
            "flex w-full min-w-0 items-center gap-0.5",
            variant === "surface" && "rounded-xl border border-line bg-raised p-1 shadow-[var(--shadow)]",
            className,
          )}
          {...rest}
        >
          {children}
          {hasOverflow && (
            <span data-toolbar-more="" className="flex shrink-0">
              <MoreMenu units={units} label={moreLabel} />
            </span>
          )}
          {end != null && (
            <div data-toolbar-end="" className="ms-auto flex shrink-0 items-center gap-0.5 ps-1">
              {end}
            </div>
          )}
        </Base.Root>
      </ToolbarCtx.Provider>
    </Tooltip.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Shared looks
 * -----------------------------------------------------------------------------------------------*/

const controlClass = (size: "sm" | "md", square: boolean) =>
  cn(
    "group/tb relative inline-flex shrink-0 cursor-default select-none items-center justify-center whitespace-nowrap font-medium tracking-[-0.005em] text-fg-2 outline-none",
    "touch-manipulation [-webkit-tap-highlight-color:transparent]",
    "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
    "transition-[background-color,color,scale] duration-150 ease-out hover:bg-hover hover:text-fg active:scale-[0.97] active:duration-75",
    "data-popup-open:bg-hover data-popup-open:text-fg data-disabled:pointer-events-none data-disabled:text-fg-4",
    "data-overflowed:hidden",
    // Draws at 28–32px; on touch the target reaches 44px.
    "before:absolute before:-inset-x-0.5 before:-inset-y-2 before:content-[''] pointer-fine:before:hidden",
    size === "sm" ? "h-7 gap-1.5 rounded-md text-[12.5px] [&_svg]:size-3.5" : "h-8 gap-1.5 rounded-lg text-[13px] [&_svg]:size-4",
    square ? (size === "sm" ? "w-7 active:scale-[0.94]" : "w-8 active:scale-[0.94]") : size === "sm" ? "px-2" : "px-2.5",
  );

const popupMotion = cn(
  "origin-(--transform-origin) transition-[opacity,scale,translate] duration-180 ease-out-expo",
  "data-starting-style:scale-96 data-starting-style:opacity-0 data-[side=bottom]:data-starting-style:-translate-y-1 data-[side=top]:data-starting-style:translate-y-1",
  "data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-120",
  "data-instant:duration-0 motion-reduce:scale-100 motion-reduce:translate-none",
);
const menuPopupClass = cn(
  "max-h-(--available-height) min-w-48 max-w-[min(18rem,var(--available-width))] overflow-y-auto overscroll-contain rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none [scrollbar-width:none]",
  popupMotion,
);
const menuRowClass =
  "group/item flex min-h-8 cursor-default select-none items-center gap-2.5 rounded-lg px-2 text-[13px] leading-[18px] text-fg no-underline outline-none transition-colors duration-100 data-highlighted:bg-fg/[0.06] data-disabled:text-fg-4 pointer-coarse:min-h-10";
const menuLeadClass = "grid size-4 shrink-0 place-items-center text-fg-3 group-data-highlighted/item:text-fg-2 [&_svg]:size-4";
const menuLabelClass = "select-none px-2 pb-1 pt-2 font-mono text-2xs uppercase tracking-[0.08em] text-fg-3";

function Keys({ keys, className }: { keys: string; className?: string }) {
  return (
    <kbd aria-hidden className={cn("flex shrink-0 items-center gap-0.5 pointer-coarse:hidden", className)}>
      {keys.split(" ").map((k, i) => (
        <span
          key={i}
          className={cn(
            "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[3px] border border-line-2 bg-frame px-1 leading-none text-fg-2",
            /^[⌘⇧⌥⌃↵]$/.test(k) ? "font-sans text-[12px]" : "font-mono text-[10.5px]",
          )}
        >
          {k}
        </span>
      ))}
    </kbd>
  );
}

const KEY_NAMES: Record<string, string> = { "⌘": "Meta", "⇧": "Shift", "⌥": "Alt", "⌃": "Control", "↵": "Enter" };
const ariaKeys = (keys?: string) => keys?.split(" ").map((k) => KEY_NAMES[k] ?? k).join("+");

type TipProps = {
  /** Tooltip text. Also the accessible name when the control shows only an icon. */
  tooltip?: string;
  /** Keys shown in the tooltip and the More menu, space separated: "⌘ P". Display only; bind the key yourself. */
  shortcut?: string;
};

// The first tooltip waits; after that the provider is warm and neighbors appear on the same frame.
function Tip({ tooltip, shortcut, children }: TipProps & { children: React.ReactElement<Record<string, unknown>> }) {
  if (!tooltip) return children;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={children} />
      <Tooltip.Portal>
        <Tooltip.Positioner side="bottom" sideOffset={8} collisionPadding={8} className="z-(--z-tooltip)">
          <Tooltip.Popup
            className={cn(
              "flex min-h-[26px] items-center gap-2 rounded-lg border border-line-2 bg-raised px-2 py-[3px] text-[12px] leading-4 text-fg shadow-pop",
              "origin-(--transform-origin) transition-[opacity,scale,translate] duration-150 ease-out-expo data-ending-style:duration-100",
              "data-starting-style:scale-96 data-starting-style:-translate-y-0.5 data-starting-style:opacity-0 data-ending-style:opacity-0",
              "data-instant:transition-none motion-reduce:scale-100 motion-reduce:translate-none",
            )}
          >
            {tooltip}
            {shortcut && <Keys keys={shortcut} className="-me-0.5" />}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Button
 * -----------------------------------------------------------------------------------------------*/

export type ToolbarButtonProps = Omit<Base.Button.Props, "className"> &
  TipProps & {
    className?: string;
    icon?: React.ReactNode;
    /** Its name in the More menu, when the children aren't plain text. */
    label?: string;
  };

/** A command. With an icon and no children it is square and takes its name from `tooltip`. */
export function ToolbarButton({ icon, tooltip, shortcut, label, className, children, disabled, onClick, ...rest }: ToolbarButtonProps) {
  const { size } = useToolbar();
  const click = useRef(onClick);
  useEffect(() => {
    click.current = onClick;
  });
  const { id, overflowed } = useOverflowEntry({
    kind: "button",
    label: label ?? children ?? tooltip,
    icon,
    shortcut,
    disabled,
    run: (event) => click.current?.(event as Parameters<NonNullable<typeof onClick>>[0]),
  });
  return (
    <Tip tooltip={tooltip} shortcut={shortcut}>
      <Base.Button
        data-toolbar-id={id}
        data-overflowed={overflowed || undefined}
        aria-label={children == null ? (label ?? tooltip) : undefined}
        aria-keyshortcuts={ariaKeys(shortcut)}
        // A tucked-away control leaves the arrow-key order until it comes back.
        disabled={disabled || overflowed}
        focusableWhenDisabled={!overflowed}
        onClick={onClick}
        className={cn(controlClass(size, children == null), className)}
        {...rest}
      >
        {icon}
        {children}
      </Base.Button>
    </Tip>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Toggle
 * -----------------------------------------------------------------------------------------------*/

export type ToolbarToggleProps = Omit<Base.Button.Props, "className" | "onChange"> &
  TipProps & {
    className?: string;
    icon?: React.ReactNode;
    label?: string;
    pressed?: boolean;
    defaultPressed?: boolean;
    onPressedChange?: (pressed: boolean) => void;
  };

/** An on/off control. In the More menu it becomes a checkbox row with the same state. */
export function ToolbarToggle({ icon, tooltip, shortcut, label, pressed: pressedProp, defaultPressed = false, onPressedChange, className, children, disabled, ...rest }: ToolbarToggleProps) {
  const { size } = useToolbar();
  const [pressed, setPressed] = useControllableState({ value: pressedProp, defaultValue: defaultPressed, onChange: onPressedChange });
  const { id, overflowed } = useOverflowEntry({
    kind: "toggle",
    label: label ?? children ?? tooltip,
    icon,
    shortcut,
    disabled,
    pressed,
    toggle: () => setPressed(!pressed),
  });
  return (
    <Tip tooltip={tooltip} shortcut={shortcut}>
      <Base.Button
        render={<Toggle pressed={pressed} onPressedChange={(next) => setPressed(next)} />}
        data-toolbar-id={id}
        data-overflowed={overflowed || undefined}
        aria-label={children == null ? (label ?? tooltip) : undefined}
        aria-keyshortcuts={ariaKeys(shortcut)}
        disabled={disabled || overflowed}
        focusableWhenDisabled={!overflowed}
        className={cn(
          controlClass(size, children == null),
          // Pressed is a filled chip, not a color: it reads in both themes and without hue.
          "data-pressed:bg-fg/[0.1] data-pressed:text-fg",
          className,
        )}
        {...rest}
      >
        {icon}
        {children}
      </Base.Button>
    </Tip>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Link
 * -----------------------------------------------------------------------------------------------*/

export type ToolbarLinkProps = Omit<Base.Link.Props, "className"> & {
  className?: string;
  icon?: React.ReactNode;
  label?: string;
};

/** A link that takes part in arrow-key navigation. Stays an anchor in the More menu. */
export function ToolbarLink({ icon, label, className, children, href, target, rel, ...rest }: ToolbarLinkProps) {
  const { size } = useToolbar();
  const { id, overflowed } = useOverflowEntry({ kind: "link", label: label ?? children, icon, href, target, rel });
  return (
    <Base.Link
      data-toolbar-id={id}
      data-overflowed={overflowed || undefined}
      href={href}
      target={target}
      rel={rel}
      tabIndex={overflowed ? -1 : undefined}
      className={cn(controlClass(size, false), "no-underline underline-offset-4 hover:underline", className)}
      {...rest}
    >
      {icon}
      {children}
    </Base.Link>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Select
 * -----------------------------------------------------------------------------------------------*/

export type ToolbarSelectProps = Omit<Base.Button.Props, "className" | "value" | "defaultValue" | "children"> & {
  className?: string;
  /** Names the select for screen readers and heads its section in the More menu. */
  label: string;
  options: Option[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

/** One choice out of a short list. Sized to its longest option so it never changes width. */
export function ToolbarSelect({ label, options, value: valueProp, defaultValue, onValueChange, className, disabled, ...rest }: ToolbarSelectProps) {
  const { size } = useToolbar();
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue: defaultValue ?? options[0]?.value ?? "", onChange: onValueChange });
  const { id, overflowed } = useOverflowEntry({ kind: "select", label, value, options, disabled, choose: setValue });
  return (
    <Select.Root items={options} value={value} onValueChange={(next) => next != null && setValue(next as string)}>
      <Base.Button
        render={<Select.Trigger />}
        data-toolbar-id={id}
        data-overflowed={overflowed || undefined}
        aria-label={label}
        disabled={disabled || overflowed}
        focusableWhenDisabled={!overflowed}
        className={cn(controlClass(size, false), size === "sm" ? "pe-1.5" : "pe-2", className)}
        {...rest}
      >
        <span className="grid text-start">
          {options.map((o) => (
            <span key={o.value} aria-hidden className="invisible col-start-1 row-start-1">{o.label}</span>
          ))}
          <Select.Value className="col-start-1 row-start-1" />
        </span>
        <Select.Icon className="text-fg-3 transition-transform duration-200 ease-out-expo group-data-popup-open/tb:rotate-180 motion-reduce:transition-none">
          <ChevronDown />
        </Select.Icon>
      </Base.Button>
      <Select.Portal>
        <Select.Positioner alignItemWithTrigger={false} side="bottom" align="start" sideOffset={6} collisionPadding={8} className="z-(--z-dropdown) outline-none">
          <Select.Popup className={cn(menuPopupClass, "min-w-[max(9rem,var(--anchor-width))]")}>
            {options.map((o) => (
              <Select.Item key={o.value} value={o.value} className={menuRowClass}>
                <Select.ItemText className="min-w-0 flex-1 truncate">{o.label}</Select.ItemText>
                <Select.ItemIndicator className="grid size-4 shrink-0 place-items-center text-fg">
                  <Check size={14} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Group, separator, input
 * -----------------------------------------------------------------------------------------------*/

export type ToolbarGroupProps = Omit<Base.Group.Props, "className"> & {
  className?: string;
  /** Names the group for screen readers and heads it in the More menu. */
  label?: string;
};

/** Related controls that overflow together, so a set of toggles is never split across the bar and the menu. */
export function ToolbarGroup({ label, className, ...rest }: ToolbarGroupProps) {
  return (
    <Base.Group
      aria-label={label}
      data-toolbar-label={label}
      className={cn("flex shrink-0 items-center gap-0.5 has-[[data-overflowed]]:hidden", className)}
      {...rest}
    />
  );
}

export type ToolbarSeparatorProps = Omit<Base.Separator.Props, "className"> & { className?: string };

export function ToolbarSeparator({ className, ...rest }: ToolbarSeparatorProps) {
  const { hidden } = useToolbar();
  const id = useId();
  return (
    <Base.Separator
      data-toolbar-separator=""
      data-toolbar-id={id}
      data-overflowed={hidden.has(id) || undefined}
      className={cn("mx-1 h-4 w-px shrink-0 bg-line-2 data-overflowed:hidden", className)}
      {...rest}
    />
  );
}

export type ToolbarInputProps = Omit<Base.Input.Props, "className"> & {
  className?: string;
  icon?: React.ReactNode;
};

/** A text field in the roving order. Arrow keys move its caret, so use one and put it in the `end` slot. */
export function ToolbarInput({ icon, className, ...rest }: ToolbarInputProps) {
  const { size } = useToolbar();
  return (
    <label
      className={cn(
        "flex min-w-0 items-center gap-1.5 border border-line-2 bg-frame px-2 text-fg-3 transition-[border-color,box-shadow] duration-150",
        "focus-within:border-fg-4 focus-within:ring-2 focus-within:ring-fg/10 has-[[data-disabled]]:opacity-50 [&_svg]:size-3.5 [&_svg]:shrink-0",
        size === "sm" ? "h-7 rounded-md" : "h-8 rounded-lg",
        className,
      )}
    >
      {icon}
      <Base.Input className="h-full w-full min-w-0 bg-transparent text-base text-fg outline-none placeholder:text-fg-4 sm:text-[12.5px]" {...rest} />
    </label>
  );
}

/* -------------------------------------------------------------------------------------------------
 * The More menu
 * -----------------------------------------------------------------------------------------------*/

function MoreMenu({ units, label }: { units: Unit[]; label: string }) {
  const { size, store } = useToolbar();
  // Re-render when any hidden control changes what it says about itself.
  useSyncExternalStore(store.subscribe, store.version, store.version);

  // Drop separators that would lead, trail or double up.
  const shown = units.filter((u, i) => !u.separator || (i > 0 && i < units.length - 1 && !units[i - 1].separator));

  return (
    <Menu.Root>
      <Base.Button
        render={<Menu.Trigger />}
        aria-label={label}
        className={cn(controlClass(size, true), "starting:scale-90 starting:opacity-0 transition-[background-color,color,scale,opacity] motion-reduce:starting:scale-100")}
      >
        <MoreH />
      </Base.Button>
      <Menu.Portal>
        <Menu.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={8} className="z-(--z-dropdown) outline-none">
          <Menu.Popup className={menuPopupClass}>
            {shown.map((unit, i) => {
              if (unit.separator) return <Menu.Separator key={i} className="-mx-1 my-1 h-px bg-line" />;
              const rows = unit.ids.map((id) => {
                const entry = store.get(id);
                return entry ? <MoreRow key={id} entry={entry} /> : null;
              });
              return unit.label ? (
                <Menu.Group key={i}>
                  <Menu.GroupLabel className={menuLabelClass}>{unit.label}</Menu.GroupLabel>
                  {rows}
                </Menu.Group>
              ) : (
                rows
              );
            })}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

function MoreRow({ entry }: { entry: Entry }) {
  const keys = "shortcut" in entry && entry.shortcut ? <Keys keys={entry.shortcut} className="ms-auto ps-4" /> : null;
  if (entry.kind === "button")
    return (
      <Menu.Item disabled={entry.disabled} onClick={(e) => entry.run(e)} className={menuRowClass}>
        <span aria-hidden className={menuLeadClass}>{entry.icon}</span>
        <span className="min-w-0 flex-1 truncate">{entry.label}</span>
        {keys}
      </Menu.Item>
    );
  if (entry.kind === "toggle")
    return (
      <Menu.CheckboxItem disabled={entry.disabled} checked={entry.pressed} onCheckedChange={() => entry.toggle()} className={menuRowClass}>
        <span aria-hidden className={cn(menuLeadClass, "text-fg")}>
          <Menu.CheckboxItemIndicator>
            <Check />
          </Menu.CheckboxItemIndicator>
        </span>
        <span className="min-w-0 flex-1 truncate">{entry.label}</span>
        {keys}
      </Menu.CheckboxItem>
    );
  if (entry.kind === "link")
    return (
      <Menu.LinkItem href={entry.href} target={entry.target} rel={entry.rel} className={menuRowClass}>
        <span aria-hidden className={menuLeadClass}>{entry.icon}</span>
        <span className="min-w-0 flex-1 truncate">{entry.label}</span>
      </Menu.LinkItem>
    );
  return (
    <Menu.Group>
      <Menu.GroupLabel className={menuLabelClass}>{entry.label}</Menu.GroupLabel>
      <Menu.RadioGroup value={entry.value} onValueChange={(v) => entry.choose(v as string)} disabled={entry.disabled}>
        {entry.options.map((o) => (
          <Menu.RadioItem key={o.value} value={o.value} className={menuRowClass}>
            <span aria-hidden className={cn(menuLeadClass, "text-fg")}>
              <Menu.RadioItemIndicator>
                <span className="block size-1.5 rounded-full bg-current" />
              </Menu.RadioItemIndicator>
            </span>
            <span className="min-w-0 flex-1 truncate">{o.label}</span>
          </Menu.RadioItem>
        ))}
      </Menu.RadioGroup>
    </Menu.Group>
  );
}
