"use client";
import { Menu } from "@base-ui/react/menu";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { Children, createContext, isValidElement, use, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ChevronDown, Search } from "@/lib/icons";
import { spring } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

const ring = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3";
// Controls draw at 28px in a 44px bar; on touch they borrow the bar's full height.
const reach = "pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-2 pointer-coarse:before:content-['']";

/* -------------------------------------------------------------------------------------------------
 * TopBar and brand
 * -----------------------------------------------------------------------------------------------*/

export type TopBarProps = React.ComponentProps<"header">;

/** The application header: a 44px, hairlined row that lays out its brand, nav, search and actions. */
export function TopBar({ className, ...rest }: TopBarProps) {
  return (
    <header
      className={cn("@container/topbar relative flex h-11 w-full min-w-0 shrink-0 items-center gap-1 border-b border-line bg-frame px-2 text-fg", className)}
      {...rest}
    />
  );
}

export type TopBarBrandProps = useRender.ComponentProps<"a">;

/** The product mark and name. A link when it has an `href` or a `render` element, otherwise plain. */
export function TopBarBrand({ render, className, ...rest }: TopBarBrandProps) {
  const isLink = !!rest.href || !!render;
  return useRender({
    defaultTagName: isLink ? "a" : "div",
    render,
    props: mergeProps<"a">(
      {
        className: cn(
          "relative mr-1 flex h-7 shrink-0 select-none items-center gap-2 rounded-md px-1.5 text-[13px] font-medium leading-none tracking-[-0.01em] text-fg no-underline",
          isLink && ["transition-[background-color,scale] duration-150 hover:bg-hover active:scale-[0.97] active:duration-75", ring, reach].join(" "),
          className,
        ),
      },
      rest,
    ),
  });
}

/* -------------------------------------------------------------------------------------------------
 * Nav
 * -----------------------------------------------------------------------------------------------*/

type NavContextValue = { value: string | null; select: (value: string) => void };
const NavContext = createContext<NavContextValue | null>(null);
/** Where an item is being drawn: in the bar, in the invisible row that measures it, or in the More menu. */
const PlaceContext = createContext<"bar" | "ghost" | "menu">("bar");

const GAP = 2;
const itemClass = "relative inline-flex h-7 shrink-0 select-none items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[12.5px] font-medium leading-none tracking-[-0.005em] no-underline [&_svg]:size-3.5 [&_svg]:shrink-0";

export type TopBarNavProps = Omit<React.ComponentProps<"nav">, "defaultValue" | "onChange"> & {
  /** The value of the item for the current section. Pass it from your router. */
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
  /** Label of the button that holds the items that did not fit. */
  moreLabel?: string;
};

/**
 * Primary navigation. Its direct children must be TopBarNavItems: each is measured in an
 * invisible copy of the row, and the ones that do not fit move into a More menu, last first.
 */
export function TopBarNav({ value, defaultValue = null, onValueChange, moreLabel = "More", "aria-label": label = "Primary", className, children, style, ...rest }: TopBarNavProps) {
  const [current, setCurrent] = useControllableState<string | null>({ value, defaultValue, onChange: onValueChange });
  const reduce = useReducedMotion();
  const items = Children.toArray(children).filter(isValidElement) as React.ReactElement<TopBarNavItemProps>[];
  const n = items.length;

  const navRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  // null until the first measure: every item is drawn and the row clips, so the server render is already plausible.
  const [fit, setFit] = useState<{ count: number; total: number } | null>(null);

  useEffect(() => {
    const nav = navRef.current;
    const ghost = ghostRef.current;
    if (!nav || !ghost) return;
    const measure = () => {
      const cells = [...ghost.children] as HTMLElement[];
      const widths = cells.slice(0, n).map((c) => c.getBoundingClientRect().width);
      const more = cells[n]?.getBoundingClientRect().width ?? 0;
      const total = Math.ceil(widths.reduce((sum, w) => sum + w, 0) + GAP * Math.max(0, n - 1));
      const room = nav.clientWidth;
      let count = n;
      if (total > room + 0.5) {
        count = 0;
        let used = more;
        for (const w of widths) {
          if (used + w + GAP > room) break;
          used += w + GAP;
          count++;
        }
      }
      setFit((prev) => (prev && prev.count === count && prev.total === total ? prev : { count, total }));
    };
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    for (const c of ghost.children) ro.observe(c);
    return () => ro.disconnect();
  }, [n]);

  const count = fit ? fit.count : n;
  const folded = items.slice(count);
  const currentIsFolded = folded.some((el) => el.props.value === current);

  // One line for the whole nav. It is a 1px element stretched and moved with transforms, so it never touches layout.
  const x = useMotionValue(0);
  const scaleX = useMotionValue(0);
  const opacity = useMotionValue(0);
  const last = useRef<{ value: string | null; placed: boolean }>({ value: current, placed: false });

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const place = () => {
      const target = row.querySelector<HTMLElement>("[data-topbar-current]");
      if (!target) {
        opacity.set(0);
        last.current = { value: current, placed: false };
        return;
      }
      const inset = 10;
      const left = target.offsetLeft + inset;
      const width = Math.max(8, target.offsetWidth - inset * 2);
      // Glide only when the section changed. Resizes, the first paint and reduced motion land in place.
      const glide = !reduce && last.current.placed && last.current.value !== current;
      if (glide) {
        animate(x, left, spring.snappy);
        animate(scaleX, width, spring.snappy);
      } else {
        x.jump(left);
        scaleX.jump(width);
      }
      opacity.set(1);
      last.current = { value: current, placed: true };
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(row);
    return () => ro.disconnect();
  }, [current, count, currentIsFolded, reduce, x, scaleX, opacity]);

  const ctx = useMemo(() => ({ value: current, select: (v: string) => setCurrent(v) }), [current, setCurrent]);

  return (
    <NavContext value={ctx}>
      <nav
        ref={navRef}
        aria-label={label}
        className={cn("relative h-full min-w-0", className)}
        // As wide as all of its items when there is room, and the first thing to give when there is not.
        style={{ flex: fit ? `0 1 ${fit.total}px` : "0 1 auto", ...style }}
        {...rest}
      >
        <div ref={rowRef} className="relative flex h-full min-w-0 items-center overflow-x-clip" style={{ gap: GAP }}>
          <PlaceContext value="bar">{items.slice(0, count)}</PlaceContext>
          {folded.length > 0 && (
            <Menu.Root>
              <Menu.Trigger
                data-topbar-current={currentIsFolded ? "" : undefined}
                className={cn(
                  itemClass,
                  "gap-1 pr-1.5 text-fg-3 transition-[background-color,color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.97] active:duration-75",
                  "data-popup-open:bg-hover data-popup-open:text-fg data-topbar-current:text-fg",
                  ring,
                  reach,
                )}
              >
                {moreLabel}
                <ChevronDown className="text-fg-4 transition-[rotate] duration-150 ease-out-expo in-data-popup-open:rotate-180 motion-reduce:transition-none" />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner side="bottom" align="start" sideOffset={8} collisionPadding={8} className="z-(--z-dropdown)">
                  <Menu.Popup
                    className={cn(
                      "min-w-44 max-w-(--available-width) rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none",
                      "origin-(--transform-origin) transition-[opacity,scale,translate] duration-150 ease-out-expo",
                      "data-starting-style:-translate-y-1 data-starting-style:scale-96 data-starting-style:opacity-0",
                      "data-ending-style:opacity-0 data-ending-style:duration-100 data-instant:transition-none",
                      "motion-reduce:data-starting-style:translate-y-0 motion-reduce:data-starting-style:scale-100",
                    )}
                  >
                    <PlaceContext value="menu">{folded}</PlaceContext>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          )}
          <motion.span aria-hidden className="pointer-events-none absolute -bottom-px left-0 h-0.5 w-px origin-left bg-signal" style={{ x, scaleX, opacity }} />
        </div>

        <div ref={ghostRef} aria-hidden inert className="pointer-events-none invisible absolute left-0 top-0 flex h-0 w-max overflow-hidden" style={{ gap: GAP }}>
          <PlaceContext value="ghost">{items}</PlaceContext>
          <span className={cn(itemClass, "gap-1 pr-1.5")}>
            {moreLabel}
            <ChevronDown />
          </span>
        </div>
      </nav>
    </NavContext>
  );
}

export type TopBarNavItemProps = Omit<useRender.ComponentProps<"a">, "children"> & {
  /** Identifies the item. It is current when it equals the nav's value. */
  value: string;
  /** A 14px icon before the label. */
  icon?: React.ReactNode;
  disabled?: boolean;
  children: React.ReactNode;
};

/** A link (or a button, without `href` or `render`). The current one carries aria-current="page" and the indicator. */
export function TopBarNavItem({ value, icon, disabled = false, render, className, children, onClick, href, ...rest }: TopBarNavItemProps) {
  const nav = use(NavContext);
  if (!nav) throw new Error("<TopBarNavItem> must be a direct child of <TopBarNav>");
  const place = use(PlaceContext);
  const active = nav.value === value;
  const isLink = !!href || !!render;

  const element = useRender({
    defaultTagName: isLink ? "a" : "button",
    render: render as useRender.ComponentProps<"a">["render"],
    enabled: place === "bar",
    props: mergeProps<"a">(
      {
        href: disabled ? undefined : href,
        "aria-current": active ? "page" : undefined,
        "aria-disabled": disabled || undefined,
        ...(isLink ? {} : ({ type: "button", disabled } as object)),
        "data-topbar-current": active ? "" : undefined,
        onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
          if (disabled) return e.preventDefault();
          onClick?.(e);
          nav.select(value);
        },
        className: cn(
          itemClass,
          "text-fg-3 transition-[background-color,color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.97] active:duration-75",
          "aria-[current=page]:text-fg aria-disabled:pointer-events-none aria-disabled:opacity-50",
          ring,
          reach,
          className,
        ),
        children: (
          <>
            {icon}
            {children}
          </>
        ),
      } as useRender.ElementProps<"a">,
      rest,
    ),
  });

  if (place === "ghost") {
    return (
      <span className={cn(itemClass, className)}>
        {icon}
        {children}
      </span>
    );
  }

  if (place === "menu") {
    const row = cn(
      "relative flex h-8 cursor-default select-none items-center gap-2 rounded-lg pl-2.5 pr-3 text-[13px] leading-none text-fg-2 no-underline outline-none",
      "data-highlighted:bg-hover data-highlighted:text-fg data-disabled:pointer-events-none data-disabled:opacity-50 aria-[current=page]:text-fg",
      "pointer-coarse:h-10 [&_svg]:size-3.5 [&_svg]:shrink-0",
    );
    const inner = (
      <>
        {/* The same mark as the bar, turned on its side. */}
        <span aria-hidden className={cn("absolute inset-y-2 left-0 w-0.5 bg-signal", !active && "hidden")} />
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
      </>
    );
    return isLink ? (
      <Menu.LinkItem
        href={href}
        render={render as Menu.LinkItem.Props["render"]}
        aria-current={active ? "page" : undefined}
        closeOnClick
        onClick={(e) => {
          onClick?.(e as React.MouseEvent<HTMLAnchorElement>);
          nav.select(value);
        }}
        className={row}
      >
        {inner}
      </Menu.LinkItem>
    ) : (
      <Menu.Item
        disabled={disabled}
        aria-current={active ? "page" : undefined}
        onClick={(e) => {
          onClick?.(e as unknown as React.MouseEvent<HTMLAnchorElement>);
          nav.select(value);
        }}
        className={row}
      >
        {inner}
      </Menu.Item>
    );
  }

  return element;
}

/* -------------------------------------------------------------------------------------------------
 * Search
 * -----------------------------------------------------------------------------------------------*/

const noop = () => () => {};
const isApple = () => /Mac|iPhone|iPad/.test(navigator.platform);
const notApple = () => false;

export type TopBarSearchProps = Omit<React.ComponentProps<"button">, "children"> & {
  /** The words in the field, and the button's accessible name. */
  placeholder?: string;
  /** A letter opens search with ⌘ or Ctrl held; a symbol such as "/" opens it alone, unless a field has focus. False listens for nothing. */
  shortcut?: string | false;
  /** Sit in the middle of the bar, or at the end before the actions. */
  align?: "center" | "end";
  /** Called when the trigger is pressed or its shortcut is used. Open your palette here. */
  onOpen?: () => void;
};

/**
 * Not an input: a button dressed as one that opens your search dialog or palette. It shows its
 * shortcut, answers to it, and folds to an icon when the bar is narrower than 640px.
 */
export function TopBarSearch({ placeholder = "Search", shortcut = "k", align = "end", onOpen, onClick, className, ...rest }: TopBarSearchProps) {
  const apple = useSyncExternalStore(noop, isApple, notApple);
  const reduce = useReducedMotion();
  const keys = useRef<HTMLElement>(null);
  // Letters need ⌘ or Ctrl; a symbol such as "/" works on its own.
  const bare = !!shortcut && !/^[a-z0-9]$/i.test(shortcut);
  const open = useRef(onOpen);
  useEffect(() => {
    open.current = onOpen;
  });

  useEffect(() => {
    if (!shortcut) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== shortcut.toLowerCase() || e.altKey) return;
      if (bare) {
        // A bare key such as "/" must never steal a character someone is typing.
        const t = e.target as HTMLElement | null;
        if (e.metaKey || e.ctrlKey || t?.closest("input, textarea, select, [contenteditable]")) return;
      } else if (!(e.metaKey || e.ctrlKey) || e.shiftKey) return;
      e.preventDefault();
      // The key cap dips as the shortcut lands, so the bar visibly heard it even if the palette is slow.
      if (keys.current && !reduce) animate(keys.current, { scale: [0.9, 1] }, { duration: 0.16 });
      open.current?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shortcut, bare, reduce]);

  return (
    <div data-topbar-search="" data-align={align} className={cn("flex min-w-0", align === "center" ? "flex-1 justify-center px-2" : "ml-auto shrink-0")}>
      <button
        type="button"
        aria-label={placeholder}
        aria-keyshortcuts={!shortcut ? undefined : bare ? shortcut : `Meta+${shortcut.toUpperCase()} Control+${shortcut.toUpperCase()}`}
        onClick={(e) => {
          onClick?.(e);
          if (!e.defaultPrevented) onOpen?.();
        }}
        className={cn(
          "group/search relative inline-flex h-7 w-56 min-w-7 max-w-full shrink select-none items-center gap-2 rounded-md border border-line-2 bg-raised pl-2 pr-1 text-left text-[12.5px] leading-none text-fg-3",
          "transition-[background-color,border-color,color,scale] duration-150 hover:border-fg-4 hover:text-fg-2 active:scale-[0.98] active:duration-75",
          "@max-[640px]/topbar:w-7 @max-[640px]/topbar:justify-center @max-[640px]/topbar:border-transparent @max-[640px]/topbar:bg-transparent @max-[640px]/topbar:px-0 @max-[640px]/topbar:hover:bg-hover @max-[640px]/topbar:hover:text-fg",
          ring,
          "focus-visible:outline-offset-2",
          reach,
          className,
        )}
        {...rest}
      >
        <Search size={14} className="shrink-0" />
        <span className="min-w-0 flex-1 truncate @max-[640px]/topbar:hidden">{placeholder}</span>
        {shortcut && (
          <kbd
            ref={keys}
            className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-sm border border-line bg-frame px-1 font-mono text-[10.5px] leading-none text-fg-3 @max-[640px]/topbar:hidden"
          >
            {bare ? shortcut : `${apple ? "⌘" : "Ctrl "}${shortcut.toUpperCase()}`}
          </kbd>
        )}
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Actions
 * -----------------------------------------------------------------------------------------------*/

export type TopBarActionsProps = React.ComponentProps<"div">;

/** The cluster at the far end: notifications, help, the account. It hugs the right edge whatever precedes it. */
export function TopBarActions({ className, ...rest }: TopBarActionsProps) {
  // After a search trigger the search already took the free space; alone, the cluster takes it.
  return <div className={cn("ml-auto flex shrink-0 items-center gap-0.5 [[data-topbar-search]~&]:ml-1", className)} {...rest} />;
}
