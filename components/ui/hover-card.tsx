"use client";
import { PreviewCard } from "@base-ui/react/preview-card";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useRef } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/

type Ctx = { open: boolean; setOpen: (open: boolean) => void };
const HoverCardCtx = createContext<Ctx | null>(null);

export type HoverCardProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
};

/**
 * A preview of the thing a reference points at. Opens after the pointer rests on the
 * trigger or the keyboard focuses it; on touch the first tap opens it and the second
 * follows the link.
 */
export function HoverCard({ open: openProp, defaultOpen = false, onOpenChange, children }: HoverCardProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  return (
    <HoverCardCtx.Provider value={{ open, setOpen }}>
      <PreviewCard.Root open={open} onOpenChange={(next) => setOpen(next)}>
        {children}
      </PreviewCard.Root>
    </HoverCardCtx.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Trigger
 * -----------------------------------------------------------------------------------------------*/

export type HoverCardTriggerProps = Omit<PreviewCard.Trigger.Props, "className"> & {
  className?: string;
  /** `reference` is a dotted underline for running text; `plain` leaves the look to you (a table cell, a chip). */
  variant?: "reference" | "plain";
  /** Milliseconds the pointer must rest before the card opens. */
  delay?: number;
  /** Milliseconds before it closes after the pointer leaves, long enough to travel into the card. */
  closeDelay?: number;
};

export function HoverCardTrigger({ variant = "reference", delay = 350, closeDelay = 200, className, onClick, onPointerDown, ...rest }: HoverCardTriggerProps) {
  const ctx = useContext(HoverCardCtx);
  const touch = useRef(false);
  return (
    <PreviewCard.Trigger
      delay={delay}
      closeDelay={closeDelay}
      data-variant={variant}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        touch.current = e.pointerType === "touch";
      }}
      onClick={(e) => {
        // There is no hover on a touch screen: the first tap shows the card, the next one navigates.
        if (ctx && touch.current && !ctx.open) {
          e.preventDefault();
          ctx.setOpen(true);
          return;
        }
        onClick?.(e);
      }}
      className={cn(
        "rounded-[3px] outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3 [-webkit-tap-highlight-color:transparent]",
        variant === "reference" &&
          "cursor-pointer text-fg underline decoration-fg-4 decoration-dotted decoration-1 underline-offset-[3px] transition-[text-decoration-color] duration-150 hover:decoration-fg-2 data-popup-open:decoration-solid data-popup-open:decoration-fg-2",
        className,
      )}
      {...rest}
    />
  );
}

/* -------------------------------------------------------------------------------------------------
 * Content
 * -----------------------------------------------------------------------------------------------*/

export type HoverCardContentProps = Omit<PreviewCard.Popup.Props, "className"> & {
  className?: string;
  /** Shows a skeleton shaped like the card until the content is ready. */
  loading?: boolean;
  /** How many fact rows the skeleton reserves, so the card doesn't change height when the data lands. */
  skeletonRows?: number;
  /** Whether the skeleton reserves a row for actions. */
  skeletonActions?: boolean;
  side?: PreviewCard.Positioner.Props["side"];
  align?: PreviewCard.Positioner.Props["align"];
  sideOffset?: number;
  /** Where the card is portaled. Defaults to the body. */
  container?: PreviewCard.Portal.Props["container"];
};

/** The card. It grows out of the trigger; while `loading`, it holds the final shape as a skeleton and crossfades when the content arrives. */
export function HoverCardContent({
  loading = false,
  skeletonRows = 3,
  skeletonActions = true,
  side = "bottom",
  align = "start",
  sideOffset = 8,
  container,
  className,
  children,
  ...rest
}: HoverCardContentProps) {
  const reduce = useReducedMotion();
  return (
    <PreviewCard.Portal container={container}>
      <PreviewCard.Positioner side={side} align={align} sideOffset={sideOffset} collisionPadding={8} className="z-(--z-popover) outline-none">
        <PreviewCard.Popup
          data-loading={loading || undefined}
          aria-busy={loading || undefined}
          className={cn(
            "w-[min(18.5rem,var(--available-width))] overflow-hidden rounded-xl border border-line-2 bg-raised text-fg shadow-pop outline-none",
            "origin-(--transform-origin) transition-[opacity,scale,translate] duration-180 ease-out-expo",
            "data-starting-style:scale-96 data-starting-style:opacity-0 data-[side=bottom]:data-starting-style:-translate-y-1 data-[side=top]:data-starting-style:translate-y-1",
            "data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-120",
            "data-instant:duration-0 motion-reduce:scale-100 motion-reduce:translate-none",
            className,
          )}
          {...rest}
        >
          {/* Skeleton and content share one grid cell: the taller sets the height, and they crossfade in place. */}
          <div className="grid">
            <AnimatePresence initial={false}>
              {loading ? (
                <motion.div key="skeleton" className="col-start-1 row-start-1" exit={{ opacity: 0 }} transition={{ duration: 0.1 }}>
                  <HoverCardSkeleton rows={skeletonRows} actions={skeletonActions} />
                </motion.div>
              ) : (
                <motion.div
                  key="content"
                  className="col-start-1 row-start-1 min-w-0"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.16, ease: ease.out }}
                >
                  {children}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </PreviewCard.Popup>
      </PreviewCard.Positioner>
    </PreviewCard.Portal>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Building blocks
 * -----------------------------------------------------------------------------------------------*/

export type HoverCardHeaderProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** The entity's name. */
  title: React.ReactNode;
  /** Its identifier, set in mono: a tail number, a part number, a work order. */
  id?: React.ReactNode;
  /** A mark before the title: an icon tile or an avatar. */
  media?: React.ReactNode;
  /** A status at the far end. Pair any color with a word or shape. */
  status?: React.ReactNode;
};

export function HoverCardHeader({ title, id, media, status, className, children, ...rest }: HoverCardHeaderProps) {
  return (
    <div className={cn("flex items-start gap-2.5 px-3 pt-3 pb-2.5", className)} {...rest}>
      {media != null && <span className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-frame text-fg-2 [&_svg]:size-4">{media}</span>}
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-pretty text-[13px] font-medium leading-[18px] tracking-[-0.01em] text-fg">{title}</p>
        {id != null && <p className="truncate font-mono text-[11.5px] leading-[15px] text-fg-3 tabular">{id}</p>}
        {children}
      </div>
      {status != null && <span className="shrink-0 pt-px">{status}</span>}
    </div>
  );
}

export type HoverCardStatusProps = React.ComponentProps<"span"> & {
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
};

const TONE: Record<NonNullable<HoverCardStatusProps["tone"]>, string> = {
  neutral: "text-fg-2",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
};

/** A word with a shape in front of it. The shape differs by tone, so the state never rests on color. */
export function HoverCardStatus({ tone = "neutral", className, children, ...rest }: HoverCardStatusProps) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-[11.5px] leading-[18px] text-fg-2", className)} {...rest}>
      <svg aria-hidden viewBox="0 0 8 8" className={cn("size-2 shrink-0", TONE[tone])} fill="currentColor">
        {tone === "success" && <circle cx="4" cy="4" r="3.5" />}
        {tone === "warning" && <path d="M4 .5 7.75 7.5H.25z" />}
        {tone === "danger" && <rect x=".75" y=".75" width="6.5" height="6.5" rx="1" />}
        {tone === "info" && <path d="M4 .25 7.75 4 4 7.75.25 4z" />}
        {tone === "neutral" && <circle cx="4" cy="4" r="2.75" fill="none" stroke="currentColor" strokeWidth="1.5" />}
      </svg>
      {children}
    </span>
  );
}

export type HoverCardFactsProps = React.ComponentProps<"dl">;

/** Key facts as a definition list: label on the left, value on the right. */
export function HoverCardFacts({ className, ...rest }: HoverCardFactsProps) {
  return <dl className={cn("border-t border-line px-3 py-1.5 text-[12.5px]", className)} {...rest} />;
}

export type HoverCardFactProps = Omit<React.ComponentProps<"div">, "children"> & {
  label: React.ReactNode;
  /** Set the value in mono with tabular figures: hours, dates, identifiers. */
  mono?: boolean;
  children?: React.ReactNode;
};

export function HoverCardFact({ label, mono, className, children, ...rest }: HoverCardFactProps) {
  return (
    <div className={cn("flex min-h-6 items-baseline justify-between gap-4 py-0.5", className)} {...rest}>
      <dt className="shrink-0 text-fg-3">{label}</dt>
      <dd className={cn("min-w-0 truncate text-end text-fg", mono && "font-mono text-[12px] tabular")}>{children}</dd>
    </div>
  );
}

export type HoverCardActionsProps = React.ComponentProps<"div">;

/** One or two actions along the bottom. Keep them available at the link's destination too: the card is a pointer convenience. */
export function HoverCardActions({ className, ...rest }: HoverCardActionsProps) {
  return <div className={cn("flex items-center gap-1.5 border-t border-line p-1.5", className)} {...rest} />;
}

export type HoverCardActionProps = React.ComponentProps<"button"> & {
  variant?: "secondary" | "ghost";
  /** Render a link instead of a button. */
  href?: string;
};

export function HoverCardAction({ variant = "ghost", href, className, children, ...rest }: HoverCardActionProps) {
  const cls = cn(
    "relative inline-flex h-7 flex-1 cursor-default select-none items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[12px] font-medium no-underline outline-none",
    "transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-[0.97] active:duration-75",
    "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
    "disabled:pointer-events-none disabled:text-fg-4 [&_svg]:size-3.5",
    "before:absolute before:inset-x-0 before:-inset-y-2 before:content-[''] pointer-fine:before:hidden",
    variant === "secondary" ? "border border-line-2 bg-raised text-fg hover:border-fg-4 hover:bg-hover" : "text-fg-2 hover:bg-hover hover:text-fg",
    className,
  );
  if (href != null)
    return (
      <a href={href} className={cls} onClick={rest.onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>}>
        {children}
      </a>
    );
  return (
    <button type="button" className={cls} {...rest}>
      {children}
    </button>
  );
}

export type HoverCardSkeletonProps = React.ComponentProps<"div"> & { rows?: number; actions?: boolean };

const BAR = "rounded-sm bg-fg/[0.07] motion-safe:animate-pulse-soft";
const ROW_WIDTHS = [
  ["w-14", "w-24"],
  ["w-20", "w-16"],
  ["w-16", "w-28"],
  ["w-12", "w-20"],
];

/** The card's shape with nothing in it: same paddings and line boxes as the real parts, so nothing moves when the data lands. */
export function HoverCardSkeleton({ rows = 3, actions = true, className, ...rest }: HoverCardSkeletonProps) {
  return (
    <div aria-hidden className={className} {...rest}>
      <div className="flex items-start gap-2.5 px-3 pt-3 pb-2.5">
        <span className={cn(BAR, "size-8 shrink-0 rounded-md")} />
        <div className="flex-1">
          <span className={cn(BAR, "my-[3px] block h-3 w-32")} />
          <span className={cn(BAR, "my-[2.5px] block h-2.5 w-20")} />
        </div>
      </div>
      <div className="border-t border-line px-3 py-1.5">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex h-6 items-center justify-between">
            <span className={cn(BAR, "h-2.5", ROW_WIDTHS[i % 4][0])} />
            <span className={cn(BAR, "h-2.5", ROW_WIDTHS[i % 4][1])} />
          </div>
        ))}
      </div>
      {actions && (
        <div className="flex gap-1.5 border-t border-line p-1.5">
          <span className={cn(BAR, "h-7 flex-1 rounded-md")} />
          <span className={cn(BAR, "h-7 flex-1 rounded-md")} />
        </div>
      )}
    </div>
  );
}
