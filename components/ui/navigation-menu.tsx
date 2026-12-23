"use client";
import { NavigationMenu as Base } from "@base-ui/react/navigation-menu";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useId, useRef } from "react";
import { cn } from "@/lib/cn";
import { ArrowRight, ChevronDown } from "@/lib/icons";
import { spring } from "@/lib/motion";

const focusRing = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";

/* -------------------------------------------------------------------------------------------------
 * Root: the bar plus the one popup every panel shares
 * -----------------------------------------------------------------------------------------------*/

export type NavigationMenuProps = Omit<Base.Root.Props, "className"> & {
  className?: string;
  /** How the panel lines up with the trigger that opened it. */
  align?: Base.Positioner.Props["align"];
  /** Gap between the bar and the panel, in px. The gap stays hoverable. */
  sideOffset?: number;
  /** Where the panel is portaled. Defaults to the body. */
  container?: Base.Portal.Props["container"];
};

/**
 * Top-level product navigation. Triggers open on hover-intent, click or the keyboard,
 * and all of them share one panel that resizes and slides to the next section instead
 * of closing and reopening.
 */
export function NavigationMenu({ align = "start", sideOffset = 8, container, className, children, ...rest }: NavigationMenuProps) {
  return (
    <Base.Root className={cn("relative min-w-0 text-fg", className)} {...rest}>
      {children}
      <Base.Portal container={container}>
        <Base.Positioner
          side="bottom"
          align={align}
          sideOffset={sideOffset}
          collisionPadding={8}
          collisionAvoidance={{ side: "none" }}
          className={cn(
            "z-(--z-dropdown) h-(--positioner-height) w-(--positioner-width) max-w-(--available-width)",
            "transition-[top,left,right,bottom] duration-200 ease-out-expo data-instant:transition-none motion-reduce:transition-none",
            // Bridges the gap so the pointer can cross from the bar to the panel.
            "before:absolute before:inset-x-0 before:-top-2.5 before:h-2.5 before:content-['']",
          )}
        >
          <Base.Popup
            className={cn(
              "relative h-(--popup-height) w-(--popup-width) max-w-(--available-width) origin-(--transform-origin) overflow-hidden rounded-xl border border-line-2 bg-raised text-fg shadow-pop outline-none",
              "transition-[opacity,scale,translate,width,height] duration-200 ease-out-expo",
              "data-starting-style:scale-96 data-starting-style:-translate-y-1 data-starting-style:opacity-0",
              "data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-120",
              "motion-reduce:scale-100 motion-reduce:translate-none motion-reduce:transition-[opacity]",
            )}
          >
            <Base.Viewport className="relative h-full w-full overflow-hidden" />
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
}

/* -------------------------------------------------------------------------------------------------
 * List: the row of triggers and the highlight that follows the open one
 * -----------------------------------------------------------------------------------------------*/

export type NavigationMenuListProps = Omit<Base.List.Props, "className"> & { className?: string };

/**
 * The row of top-level items. One highlight glides to whichever trigger is open. When
 * the row is wider than its container it scrolls sideways instead of wrapping.
 */
export function NavigationMenuList({ className, children, ...rest }: NavigationMenuListProps) {
  const reduce = useReducedMotion();
  const scroller = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const width = useMotionValue(0);
  const opacity = useMotionValue(0);

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    let shown = false;
    const sync = () => {
      const open = root.querySelector<HTMLElement>("[data-nav-trigger][data-popup-open]");
      if (!open) {
        if (shown) animate(opacity, 0, { duration: 0.12 });
        shown = false;
        return;
      }
      if (!shown || reduce) {
        x.jump(open.offsetLeft);
        width.jump(open.offsetWidth);
      } else {
        animate(x, open.offsetLeft, spring.snappy);
        animate(width, open.offsetWidth, spring.snappy);
      }
      animate(opacity, 1, { duration: 0.1 });
      shown = true;
      // Keep the open trigger in view when the row is scrolled.
      if (open.offsetLeft < root.scrollLeft || open.offsetLeft + open.offsetWidth > root.scrollLeft + root.clientWidth) {
        root.scrollTo({ left: open.offsetLeft - 8, behavior: reduce ? "auto" : "smooth" });
      }
    };
    const observer = new MutationObserver(sync);
    observer.observe(root, { subtree: true, attributes: true, attributeFilter: ["data-popup-open"] });
    sync();
    return () => observer.disconnect();
  }, [reduce, x, width, opacity]);

  return (
    <div ref={scroller} className="relative -m-1 overflow-x-auto overscroll-x-contain p-1 [scrollbar-width:none]">
      <motion.div aria-hidden style={{ x, width, opacity }} className="pointer-events-none absolute left-0 top-1 h-8 rounded-lg bg-fg/[0.06]" />
      <Base.List className={cn("relative flex w-max items-center gap-0.5", className)} {...rest}>
        {children}
      </Base.List>
    </div>
  );
}

export type NavigationMenuItemProps = Base.Item.Props;

export function NavigationMenuItem(props: NavigationMenuItemProps) {
  return <Base.Item {...props} />;
}

const topClass = cn(
  "group/nav relative inline-flex h-8 shrink-0 cursor-default select-none items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[13px] font-medium tracking-[-0.005em] text-fg-2 no-underline",
  "touch-manipulation [-webkit-tap-highlight-color:transparent]",
  "transition-[background-color,color,scale] duration-150 ease-out hover:text-fg active:scale-[0.97] active:duration-75",
  // Draws at 32px; reaches 44px on touch.
  "before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] pointer-fine:before:hidden",
  focusRing,
);

export type NavigationMenuTriggerProps = Omit<Base.Trigger.Props, "className"> & { className?: string };

/** Opens its panel on hover-intent, click, Enter, Space or the down arrow. */
export function NavigationMenuTrigger({ className, children, ...rest }: NavigationMenuTriggerProps) {
  return (
    <Base.Trigger data-nav-trigger="" className={cn(topClass, "pe-1.5 data-popup-open:text-fg", className)} {...rest}>
      {children}
      <Base.Icon className="text-fg-4 transition-[rotate,color] duration-200 ease-out-expo group-hover/nav:text-fg-3 data-popup-open:rotate-180 data-popup-open:text-fg-2 motion-reduce:transition-[color]">
        <ChevronDown size={14} />
      </Base.Icon>
    </Base.Trigger>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Panels
 * -----------------------------------------------------------------------------------------------*/

const InPanel = createContext(false);

export type NavigationMenuContentProps = Omit<Base.Content.Props, "className"> & { className?: string };

/**
 * One section's panel. Lay groups out side by side; below 640px they stack and the
 * panel takes the width of the screen and scrolls if it must. Moving between sections
 * slides the old panel out toward the side you came from.
 */
export function NavigationMenuContent({ className, children, ...rest }: NavigationMenuContentProps) {
  return (
    <Base.Content
      className={cn(
        "flex h-full w-max max-w-[calc(100vw-16px)] gap-1 p-1.5 max-sm:max-h-(--available-height) max-sm:w-[calc(100vw-16px)] max-sm:flex-col max-sm:overflow-y-auto max-sm:overscroll-contain",
        "transition-[opacity,translate] duration-200 ease-out-expo data-ending-style:opacity-0 data-starting-style:opacity-0",
        "data-starting-style:data-[activation-direction=left]:-translate-x-6 data-starting-style:data-[activation-direction=right]:translate-x-6",
        "data-ending-style:data-[activation-direction=left]:translate-x-6 data-ending-style:data-[activation-direction=right]:-translate-x-6",
        "motion-reduce:translate-none motion-reduce:duration-100",
        className,
      )}
      {...rest}
    >
      <InPanel.Provider value>{children}</InPanel.Provider>
    </Base.Content>
  );
}

export type NavigationMenuGroupProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** A quiet heading for the links below it. */
  label?: React.ReactNode;
};

/** A column of links under one heading. */
export function NavigationMenuGroup({ label, className, children, ...rest }: NavigationMenuGroupProps) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={label != null ? id : undefined} className={cn("flex w-[212px] min-w-0 flex-col max-sm:w-full", className)} {...rest}>
      {label != null && (
        <p id={id} className="select-none px-2 pb-1 pt-1.5 font-mono text-2xs uppercase tracking-[0.08em] text-fg-3">
          {label}
        </p>
      )}
      {children}
    </div>
  );
}

export type NavigationMenuLinkProps = Omit<Base.Link.Props, "className"> & {
  className?: string;
  /** A 16px icon in a small tile. Panel links only. */
  icon?: React.ReactNode;
  /** A second, quieter line. Panel links only. */
  description?: React.ReactNode;
  /** A short value at the end of the row: an open count, a key. */
  meta?: React.ReactNode;
};

/**
 * A link. Inside a panel it is a row with an optional icon and description; directly in
 * the list it looks like a trigger. Set `active` on the current page.
 */
export function NavigationMenuLink({ icon, description, meta, active, closeOnClick = true, className, children, ...rest }: NavigationMenuLinkProps) {
  const inPanel = useContext(InPanel);
  if (!inPanel)
    return (
      <Base.Link
        active={active}
        closeOnClick={closeOnClick}
        className={cn(
          topClass,
          "hover:bg-fg/[0.06] data-active:text-fg",
          // The current section: a short signal bar under the label, plus the stronger text.
          "after:absolute after:inset-x-2.5 after:-bottom-px after:h-0.5 after:rounded-full after:bg-signal after:opacity-0 after:content-[''] data-active:after:opacity-100",
          className,
        )}
        {...rest}
      >
        {children}
      </Base.Link>
    );
  return (
    <Base.Link
      active={active}
      closeOnClick={closeOnClick}
      className={cn(
        "group/link relative flex cursor-default select-none items-start gap-2.5 rounded-lg p-2 text-fg no-underline",
        "transition-[background-color,scale] duration-100 hover:bg-fg/[0.06] focus-visible:bg-fg/[0.06] active:scale-[0.99] data-active:bg-fg/[0.04]",
        "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
        className,
      )}
      {...rest}
    >
      {icon != null && (
        <span aria-hidden className="mt-px grid size-[18px] shrink-0 place-items-center text-fg-3 transition-colors duration-100 group-hover/link:text-fg-2 group-data-active/link:text-signal [&_svg]:size-4">
          {icon}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-2 text-[13px] font-medium leading-5 tracking-[-0.005em]">
          <span className="min-w-0">{children}</span>
        </span>
        {description != null && <span className="line-clamp-2 text-[12px] leading-4 text-fg-3">{description}</span>}
      </span>
      {meta != null && <span className="shrink-0 font-mono text-[11px] leading-5 text-fg-3 tabular">{meta}</span>}
    </Base.Link>
  );
}

export type NavigationMenuFeaturedProps = Omit<Base.Link.Props, "className" | "title"> & {
  className?: string;
  /** A mono label above the title: what kind of thing this is. */
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  /** The call to action at the bottom. */
  action?: React.ReactNode;
};

/** The featured column: one thing worth pointing at right now, as a single large link. */
export function NavigationMenuFeatured({ eyebrow, title, description, action = "Open", closeOnClick = true, className, children, ...rest }: NavigationMenuFeaturedProps) {
  return (
    <Base.Link
      closeOnClick={closeOnClick}
      className={cn(
        "group/feat flex w-[188px] shrink-0 cursor-default select-none flex-col rounded-lg border border-line bg-frame p-3 text-fg no-underline max-sm:w-full",
        "transition-[border-color,scale] duration-150 hover:border-line-2 active:scale-[0.99]",
        "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
        className,
      )}
      {...rest}
    >
      {eyebrow != null && <span className="pb-2 font-mono text-2xs uppercase tracking-[0.08em] text-fg-3">{eyebrow}</span>}
      <span className="text-pretty text-[13px] font-medium leading-[18px] tracking-[-0.01em]">{title}</span>
      {description != null && <span className="pt-1 text-pretty text-[12px] leading-4 text-fg-3">{description}</span>}
      {children}
      <span className="mt-auto flex items-center gap-1 pt-3 text-[12px] font-medium text-fg-2 transition-colors duration-150 group-hover/feat:text-fg">
        {action}
        <ArrowRight size={14} className="transition-transform duration-200 ease-out-expo group-hover/feat:translate-x-0.5 motion-reduce:transition-none" />
      </span>
    </Base.Link>
  );
}
