"use client";
import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useId, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { spring } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

type MobileTabBarContextValue = {
  value: string | null;
  /** `fromKeyboard` moves the indicator on the same frame instead of gliding. */
  select: (value: string, fromKeyboard: boolean) => void;
  indicator: string;
  instant: boolean;
  labels: boolean;
};

const MobileTabBarContext = createContext<MobileTabBarContextValue | null>(null);

function useMobileTabBar(part: string) {
  const ctx = useContext(MobileTabBarContext);
  if (!ctx) throw new Error(`<${part}> must be inside <MobileTabBar>`);
  return ctx;
}

export type MobileTabBarProps = Omit<React.ComponentProps<"nav">, "defaultValue" | "onChange"> & {
  /** The value of the item for the current screen. Pass it from your router. */
  value?: string | null;
  defaultValue?: string | null;
  /** Called when a different destination is pressed. */
  onValueChange?: (value: string | null) => void;
  /** Called when the current destination is pressed again. The place to scroll its screen to the top. */
  onReselect?: (value: string) => void;
  /** Fixed to the viewport, absolute to the nearest positioned ancestor, or in the flow. */
  position?: "fixed" | "absolute" | "static";
  /** Hide the text under the icons. Each item's label is still its accessible name. */
  hideLabels?: boolean;
  /** Names the landmark. */
  label?: string;
};

/** The bottom bar of a phone or rugged-tablet app: three to five destinations and, optionally, one raised action. */
export function MobileTabBar({
  value,
  defaultValue = null,
  onValueChange,
  onReselect,
  position = "fixed",
  hideLabels = false,
  label = "Primary",
  className,
  children,
  ...rest
}: MobileTabBarProps) {
  const [current, setCurrent] = useControllableState<string | null>({ value, defaultValue, onChange: onValueChange });
  const [instant, setInstant] = useState(false);
  const indicator = useId();

  const ctx = useMemo<MobileTabBarContextValue>(
    () => ({
      value: current,
      select(next, fromKeyboard) {
        if (next === current) return onReselect?.(next);
        setInstant(fromKeyboard);
        setCurrent(next);
      },
      indicator,
      instant,
      labels: !hideLabels,
    }),
    [current, setCurrent, onReselect, indicator, instant, hideLabels],
  );

  return (
    <MobileTabBarContext.Provider value={ctx}>
      <nav
        aria-label={label}
        data-position={position}
        className={cn(
          "inset-x-0 bottom-0 z-(--z-sticky) border-t border-line bg-frame text-fg",
          // The home indicator and rounded corners never sit on top of a target.
          "pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]",
          position === "fixed" ? "fixed" : position === "absolute" ? "absolute" : "relative",
          className,
        )}
        {...rest}
      >
        <ul className={cn("mx-auto flex max-w-[560px] items-stretch px-1", hideLabels ? "h-12" : "h-14")}>{children}</ul>
      </nav>
    </MobileTabBarContext.Provider>
  );
}

export type MobileTabBarItemProps = Omit<React.ComponentProps<"a">, "children"> & {
  /** Unique within the bar. Compared with MobileTabBar's value to mark the current screen. */
  value: string;
  /** One or two words. Always the accessible name, shown unless the bar hides labels. */
  label: string;
  /** A 20px icon. */
  icon: React.ReactNode;
  /** Shown instead of `icon` while this is the current destination, e.g. a filled version. */
  activeIcon?: React.ReactNode;
  /** A count on the icon. Hidden at 0, capped at 99+. */
  count?: number;
  /** A bare dot on the icon for "something new" without a number. */
  dot?: boolean;
  /** What the count means, for screen readers: "3 unread". Defaults to "{count} new". */
  badgeLabel?: string;
  /** Your router's link element. The item's props are merged onto it. */
  render?: React.ReactElement;
  disabled?: boolean;
};

/** A destination. A link when it has an href or a `render` element, otherwise a button. */
export function MobileTabBarItem({ value, label, icon, activeIcon, count, dot = false, badgeLabel, render, disabled = false, className, onClick, href, ...rest }: MobileTabBarItemProps) {
  const { value: current, select, indicator, instant, labels } = useMobileTabBar("MobileTabBarItem");
  const reduce = useReducedMotion();
  const active = current === value;
  const isLink = !!href || !!render;
  const shown = count !== undefined && count > 0;

  const element = useRender({
    defaultTagName: isLink ? "a" : "button",
    render: render as useRender.ComponentProps<"a">["render"],
    props: mergeProps<"a">(
      {
        href: disabled ? undefined : href,
        "aria-current": active ? "page" : undefined,
        "aria-disabled": disabled || undefined,
        ...(isLink ? {} : ({ type: "button", disabled } as object)),
        "data-active": active || undefined,
        "data-disabled": disabled || undefined,
        onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
          if (disabled) return e.preventDefault();
          onClick?.(e);
          if (e.defaultPrevented && !isLink) return;
          // Pressing where you already are answers with a small hop: "back to the top".
          const drawing = e.currentTarget.querySelector("[data-tab-icon]");
          if (active && !reduce && drawing) animate(drawing, { y: [0, -3, 0] }, { duration: 0.22, ease: "easeOut" });
          select(value, e.detail === 0);
        },
        className: cn(
          "group/tab relative flex h-full w-full min-w-0 select-none flex-col items-center justify-center gap-1 text-fg-3 no-underline outline-none",
          "touch-manipulation [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]",
          "transition-colors duration-150 hover:text-fg-2 data-active:text-fg",
          "data-disabled:pointer-events-none data-disabled:opacity-40",
          className,
        ),
        children: (
          <>
            {/* One line for the whole bar: it glides to whichever destination is current. */}
            {active && (
              <motion.span
                layoutId={indicator}
                aria-hidden
                className="absolute inset-x-0 -top-px mx-auto h-0.5 w-8 rounded-full bg-signal"
                transition={reduce || instant ? { duration: 0 } : spring.snappy}
              />
            )}
            {/* The focus ring hugs the drawing, not the whole 56px cell. */}
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-1 inset-y-1.5 rounded-lg group-focus-visible/tab:outline-solid group-focus-visible/tab:outline-1 group-focus-visible/tab:outline-fg-3"
            />
            <span
              data-tab-icon=""
              aria-hidden
              className="relative grid size-6 place-items-center transition-[scale] duration-150 ease-out-quart group-active/tab:scale-[0.9] group-active/tab:duration-75 motion-reduce:transition-none [&_svg]:size-5"
            >
              {active && activeIcon ? activeIcon : icon}
              <AnimatePresence initial={false}>
                {(shown || dot) && (
                  <motion.span
                    key="badge"
                    className={cn(
                      "tabular absolute grid place-items-center rounded-full bg-fg font-mono font-medium leading-none text-frame ring-2 ring-frame",
                      shown ? "-right-2.5 -top-1.5 h-4 min-w-4 px-1 text-[10px]" : "-right-0.5 -top-0.5 size-2",
                    )}
                    initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, transition: { duration: 0.1 } }}
                    transition={reduce ? { duration: 0.12 } : spring.pop}
                  >
                    {shown ? (count > 99 ? "99+" : count) : null}
                  </motion.span>
                )}
              </AnimatePresence>
            </span>
            <span className={cn("max-w-full truncate px-1 text-[11px] font-medium leading-3 tracking-[0.005em]", !labels && "sr-only")}>{label}</span>
            {(shown || dot) && <span className="sr-only">, {badgeLabel ?? (shown ? `${count} new` : "new")}</span>}
          </>
        ),
      } as useRender.ElementProps<"a">,
      rest,
    ),
  });

  return <li className="flex min-w-0 flex-1 basis-0">{element}</li>;
}

export type MobileTabBarActionProps = Omit<React.ComponentProps<"button">, "children"> & {
  /** The accessible name, and the text under the button unless the bar hides labels. */
  label: string;
  /** A 20px icon. */
  icon: React.ReactNode;
};

/** The one thing people came to do, raised out of the bar: start an inspection, scan a tag, log a fault. Not a destination. */
export function MobileTabBarAction({ label, icon, className, ...rest }: MobileTabBarActionProps) {
  const { labels } = useMobileTabBar("MobileTabBarAction");
  return (
    <li className="flex min-w-0 flex-1 basis-0">
      <button
        type="button"
        className={cn(
          "group/action relative flex h-full w-full min-w-0 select-none flex-col items-center justify-end gap-1 pb-2 text-fg-2 outline-none",
          "touch-manipulation [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]",
          "disabled:pointer-events-none disabled:opacity-40",
          !labels && "justify-center pb-0",
          className,
        )}
        {...rest}
      >
        <span
          aria-hidden
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-xl bg-fg text-frame shadow-[var(--shadow)] ring-4 ring-frame [&_svg]:size-5",
            "transition-[scale,background-color] duration-150 ease-out-quart group-hover/action:bg-fg/90 group-active/action:scale-[0.94] group-active/action:duration-75",
            "group-focus-visible/action:outline-solid group-focus-visible/action:outline-1 group-focus-visible/action:outline-offset-[3px] group-focus-visible/action:outline-fg-3",
            // Raised: it breaks the bar's top edge so the thumb finds it without looking.
            labels ? "absolute -top-4" : "-mt-5",
          )}
        >
          {icon}
        </span>
        <span className={cn("max-w-full truncate px-1 text-[11px] font-medium leading-3 tracking-[0.005em]", !labels && "sr-only")}>{label}</span>
      </button>
    </li>
  );
}
