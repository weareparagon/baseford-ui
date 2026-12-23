"use client";
import { Menu } from "@base-ui/react/menu";
import { Children, createContext, isValidElement, use, useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/cn";
import { MoreH } from "@/lib/icons";
import { useControllableState } from "@/lib/use-controllable-state";

const ring = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";

type PageHeaderContextValue = { condensed: boolean };
const PageHeaderContext = createContext<PageHeaderContextValue>({ condensed: false });

/* -------------------------------------------------------------------------------------------------
 * The condensed state: a sentinel and an IntersectionObserver, no scroll listener
 * -----------------------------------------------------------------------------------------------*/

function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const { overflowY } = getComputedStyle(p);
    if (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") return p === document.documentElement || p === document.body ? null : p;
  }
  return null;
}

/**
 * Reports whether the nearest scroll container has scrolled a sentinel out of view. Put the
 * returned ref on an element at the top of the scrolling content; its height is the threshold.
 */
export function useCondensed({ enabled = true, onChange }: { enabled?: boolean; onChange: (condensed: boolean) => void }) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const report = useRef(onChange);
  useEffect(() => {
    report.current = onChange;
  });

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!enabled || !sentinel) return;
    const io = new IntersectionObserver(([entry]) => report.current(!entry.isIntersecting), { root: scrollParent(sentinel), threshold: 0 });
    io.observe(sentinel);
    return () => io.disconnect();
  }, [enabled]);

  return sentinelRef;
}

/* -------------------------------------------------------------------------------------------------
 * PageHeader
 * -----------------------------------------------------------------------------------------------*/

export type PageHeaderProps = React.ComponentProps<"header"> & {
  /** Pins the header to the top of its scroll container and condenses it once the page has scrolled. */
  sticky?: boolean;
  /** Controls the condensed state yourself. Leave it out and the header follows the scroll position. */
  condensed?: boolean;
  onCondensedChange?: (condensed: boolean) => void;
  /** Pixels of scroll before the header condenses. */
  condenseAfter?: number;
  /** Distance from the top of the scroll container when stuck, for a shell that already has a bar there. */
  offset?: number;
};

/**
 * The top of a page inside a shell. When sticky it keeps the space it had at full height and
 * condenses inside it, so the content below never moves and the scroll position cannot feed back.
 */
export function PageHeader({ sticky = false, condensed, onCondensedChange, condenseAfter = 8, offset = 0, className, children, ...rest }: PageHeaderProps) {
  const [isCondensed, setCondensed] = useControllableState({ value: condensed, defaultValue: false, onChange: onCondensedChange });
  const outer = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const flippedAt = useRef(0);
  const live = sticky && isCondensed;

  const sentinel = useCondensed({
    enabled: sticky && condensed === undefined,
    onChange: (next) => {
      flippedAt.current = performance.now();
      setCondensed(next);
    },
  });

  // The wrapper holds the header's full height as a minimum. Measured only while the header is
  // at rest and expanded, so the number never comes from the middle of a transition.
  useEffect(() => {
    const wrap = outer.current;
    const el = bar.current;
    if (!sticky || !wrap || !el) return;
    const hold = () => {
      if (wrap.hasAttribute("data-condensed") || performance.now() - flippedAt.current < 260) return;
      wrap.style.minHeight = `${el.offsetHeight}px`;
    };
    hold();
    const ro = new ResizeObserver(hold);
    ro.observe(el);
    const settle = window.setTimeout(hold, 300);
    return () => {
      ro.disconnect();
      window.clearTimeout(settle);
    };
  }, [sticky, live]);

  useEffect(() => {
    const wrap = outer.current;
    if (!sticky || !wrap) return;
    return () => {
      wrap.style.minHeight = "";
    };
  }, [sticky]);

  const ctx = useMemo(() => ({ condensed: live }), [live]);

  return (
    <PageHeaderContext value={ctx}>
      {sticky && <div ref={sentinel} aria-hidden className="pointer-events-none w-full shrink-0" style={{ height: condenseAfter, marginBottom: -condenseAfter }} />}
      <div
        ref={outer}
        data-condensed={live || undefined}
        // The wrapper lets clicks through: once condensed, the lower part of it is empty space over the page.
        className={cn("group/ph @container/ph w-full min-w-0", sticky && "pointer-events-none sticky z-(--z-sticky)")}
        style={sticky ? { top: offset } : undefined}
      >
        <header
          ref={bar}
          className={cn(
            "pointer-events-auto flex min-w-0 flex-col border-b border-line bg-frame px-4 pt-3 text-fg",
            "transition-[padding] duration-200 ease-in-out-quart group-data-condensed/ph:pt-1.5 motion-reduce:transition-none",
            className,
          )}
          {...rest}
        >
          {children}
          {/* Bottom padding lives here so a tabs slot can replace it and sit on the hairline. */}
          <span aria-hidden className="block h-3 shrink-0 transition-[height] duration-200 ease-in-out-quart group-has-[[data-page-header-tabs]]/ph:hidden group-data-condensed/ph:h-1.5 motion-reduce:transition-none" />
        </header>
      </div>
    </PageHeaderContext>
  );
}

/** A row that folds to nothing while the header is condensed, and leaves the tab order with it. */
function Fold({ keep = false, className, children }: { keep?: boolean; className?: string; children: React.ReactNode }) {
  const { condensed } = use(PageHeaderContext);
  const off = condensed && !keep;
  return (
    <div
      inert={off}
      className={cn(
        "grid min-w-0 transition-[grid-template-rows,opacity] duration-200 ease-in-out-quart motion-reduce:transition-none",
        off ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
      )}
    >
      {/* Clipped on the block axis only, with a margin, so focus rings inside are not cut. */}
      <div className={cn("min-h-0 min-w-0 overflow-y-clip [overflow-clip-margin:3px]", off && "[overflow-clip-margin:0px]", className)}>{children}</div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Rows
 * -----------------------------------------------------------------------------------------------*/

export type PageHeaderBreadcrumbsProps = React.ComponentProps<"div"> & {
  /** Keep this row while condensed. */
  keep?: boolean;
};

/** A slot for your breadcrumb trail, above the title. */
export function PageHeaderBreadcrumbs({ keep, className, children, ...rest }: PageHeaderBreadcrumbsProps) {
  return (
    <Fold keep={keep}>
      <div className={cn("flex min-w-0 items-center pb-1.5 text-[12px] leading-5 text-fg-3", className)} {...rest}>
        {children}
      </div>
    </Fold>
  );
}

export type PageHeaderHeadingProps = React.ComponentProps<"div">;

/** The row that never leaves: the title on the left, the actions on the right. */
export function PageHeaderHeading({ className, ...rest }: PageHeaderHeadingProps) {
  return <div className={cn("flex min-h-7 min-w-0 items-start justify-between gap-3", className)} {...rest} />;
}

export type PageHeaderTitleProps = Omit<React.ComponentProps<"h1">, "title"> & {
  /** Heading level. The page title is the h1 unless the shell already has one. */
  level?: 1 | 2 | 3;
  /** A record number set in mono before the title: a work order, a case, a permit. */
  identifier?: React.ReactNode;
  /** A status badge after the title. */
  status?: React.ReactNode;
};

/** The page's name. It wraps at full size and truncates to one line when condensed. */
export function PageHeaderTitle({ level = 1, identifier, status, className, children, ...rest }: PageHeaderTitleProps) {
  const Tag = `h${level}` as "h1";
  return (
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2.5 gap-y-1 py-0.5 group-data-condensed/ph:flex-nowrap">
      {/* Condensed in a narrow header there is one line and little of it: the name outranks its number and badge. */}
      {identifier && <span className="tabular shrink-0 font-mono text-[11.5px] leading-6 text-fg-3 group-data-condensed/ph:@max-[560px]/ph:hidden">{identifier}</span>}
      <Tag
        className={cn(
          "min-w-0 text-balance text-[17px] font-medium leading-6 tracking-[-0.015em] text-fg",
          "transition-[font-size] duration-200 ease-in-out-quart motion-reduce:transition-none",
          "group-data-condensed/ph:truncate group-data-condensed/ph:text-[13.5px]",
          className,
        )}
        {...rest}
      >
        {children}
      </Tag>
      {status && <span className="flex shrink-0 items-center group-data-condensed/ph:@max-[560px]/ph:hidden">{status}</span>}
    </div>
  );
}

export type PageHeaderDescriptionProps = React.ComponentProps<"p"> & { keep?: boolean };

export function PageHeaderDescription({ keep, className, ...rest }: PageHeaderDescriptionProps) {
  return (
    <Fold keep={keep}>
      <p className={cn("max-w-[68ch] text-pretty pt-1 text-[12.5px] leading-[19px] text-fg-3", className)} {...rest} />
    </Fold>
  );
}

export type PageHeaderMetaProps = React.ComponentProps<"dl"> & { keep?: boolean };

/** Owner, updated, due: a wrapping row of label and value pairs. */
export function PageHeaderMeta({ keep, className, ...rest }: PageHeaderMetaProps) {
  return (
    <Fold keep={keep}>
      <dl className={cn("flex min-w-0 flex-wrap gap-x-5 gap-y-1 pt-2.5 text-[12px] leading-[18px]", className)} {...rest} />
    </Fold>
  );
}

export type PageHeaderMetaItemProps = Omit<React.ComponentProps<"div">, "label"> & {
  label: React.ReactNode;
  icon?: React.ReactNode;
};

export function PageHeaderMetaItem({ label, icon, className, children, ...rest }: PageHeaderMetaItemProps) {
  return (
    <div className={cn("flex min-w-0 items-center gap-1.5", className)} {...rest}>
      {icon && (
        <span aria-hidden className="grid shrink-0 place-items-center text-fg-4 [&_svg]:size-3.5">
          {icon}
        </span>
      )}
      <dt className="shrink-0 text-fg-4">{label}</dt>
      <dd className="tabular min-w-0 truncate text-fg-2">{children}</dd>
    </div>
  );
}

export type PageHeaderTabsProps = React.ComponentProps<"div">;

/** A slot for a tab list under the header. It sits on the header's hairline and stays when condensed. */
export function PageHeaderTabs({ className, ...rest }: PageHeaderTabsProps) {
  return (
    <div
      data-page-header-tabs=""
      className={cn("-mx-2 -mb-px mt-2 min-w-0 transition-[margin] duration-200 ease-in-out-quart group-data-condensed/ph:mt-0.5 motion-reduce:transition-none", className)}
      {...rest}
    />
  );
}

/* -------------------------------------------------------------------------------------------------
 * Actions
 * -----------------------------------------------------------------------------------------------*/

const ActionPlace = createContext<"bar" | "menu">("bar");

export type PageHeaderActionsProps = React.ComponentProps<"div"> & {
  /** Accessible name of the overflow button. */
  moreLabel?: string;
};

/**
 * The page's actions. Its direct children must be PageHeaderAction parts:
 * under 560px of header width the secondary ones move into one overflow menu and the primary stays.
 */
export function PageHeaderActions({ moreLabel = "More actions", className, children, ...rest }: PageHeaderActionsProps) {
  const folds = Children.toArray(children).some((c) => isValidElement<PageHeaderActionProps>(c) && (c.props.variant ?? "secondary") !== "primary");

  return (
    <div className={cn("flex shrink-0 items-center gap-1.5", className)} {...rest}>
      {folds && (
        <Menu.Root>
          <Menu.Trigger
            aria-label={moreLabel}
            className={cn(
              "relative hidden size-7 shrink-0 place-items-center rounded-md border border-line-2 bg-raised text-fg-2 @max-[560px]/ph:grid",
              "transition-[background-color,border-color,color,scale] duration-150 hover:border-fg-4 hover:bg-hover hover:text-fg active:scale-[0.95] active:duration-75 data-popup-open:bg-hover data-popup-open:text-fg",
              "pointer-coarse:before:absolute pointer-coarse:before:-inset-2 pointer-coarse:before:content-['']",
              ring,
            )}
          >
            <MoreH />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={8} className="z-(--z-dropdown)">
              <Menu.Popup
                className={cn(
                  "min-w-44 max-w-(--available-width) rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none",
                  "origin-(--transform-origin) transition-[opacity,scale,translate] duration-150 ease-out-expo",
                  "data-starting-style:-translate-y-1 data-starting-style:scale-96 data-starting-style:opacity-0",
                  "data-ending-style:opacity-0 data-ending-style:duration-100 data-instant:transition-none",
                  "motion-reduce:data-starting-style:translate-y-0 motion-reduce:data-starting-style:scale-100",
                )}
              >
                <ActionPlace value="menu">{children}</ActionPlace>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}
      <ActionPlace value="bar">{children}</ActionPlace>
    </div>
  );
}

export type PageHeaderActionProps = Omit<React.ComponentProps<"button">, "children"> & {
  /** One primary per page. Secondary and danger actions fold into the overflow when space is short. */
  variant?: "primary" | "secondary" | "danger";
  /** A 14px icon before the label. */
  icon?: React.ReactNode;
  children: React.ReactNode;
};

export function PageHeaderAction({ variant = "secondary", icon, className, children, onClick, disabled, ...rest }: PageHeaderActionProps) {
  const place = use(ActionPlace);

  if (place === "menu") {
    if (variant === "primary") return null;
    return (
      <Menu.Item
        disabled={disabled}
        onClick={(e) => onClick?.(e as unknown as React.MouseEvent<HTMLButtonElement>)}
        className={cn(
          "flex h-8 cursor-default select-none items-center gap-2 rounded-lg px-2.5 text-[13px] leading-none outline-none pointer-coarse:h-10",
          "data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-3.5 [&_svg]:shrink-0",
          // One color set per variant: cn only joins, so two text colors would be left to stylesheet order.
          variant === "danger" ? "text-danger data-highlighted:bg-danger-soft" : "text-fg-2 data-highlighted:bg-hover data-highlighted:text-fg",
        )}
      >
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
      </Menu.Item>
    );
  }

  return (
    <button
      type="button"
      data-variant={variant}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "relative inline-flex h-7 shrink-0 select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-[12.5px] font-medium leading-none tracking-[-0.005em]",
        "transition-[background-color,border-color,color,scale] duration-150 active:scale-[0.97] active:duration-75 disabled:pointer-events-none disabled:opacity-50",
        "pointer-coarse:before:absolute pointer-coarse:before:-inset-2 pointer-coarse:before:content-[''] [&_svg]:size-3.5 [&_svg]:shrink-0",
        variant === "primary" && "bg-fg text-frame hover:bg-fg/90",
        variant !== "primary" && "border border-line-2 bg-raised @max-[560px]/ph:hidden",
        variant === "secondary" && "text-fg hover:border-fg-4 hover:bg-hover",
        variant === "danger" && "text-danger hover:border-danger/40 hover:bg-danger-soft",
        ring,
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}
