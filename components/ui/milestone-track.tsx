"use client";
import { Popover } from "@base-ui/react/popover";
import { useInView } from "motion/react";
import { Children, createContext, isValidElement, use, useRef, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";

const noop = () => () => {};
function useLocale(locale?: string) {
  const detected = useSyncExternalStore(noop, () => Intl.DateTimeFormat().resolvedOptions().locale, () => "en-US");
  return locale ?? detected;
}

/* -------------------------------------------------------------------------------------------------
 * MilestoneTrack: where a program, case or application stands. Read-mostly, unlike a form stepper:
 * the phases carry dates and a status, and nobody navigates by pressing them.
 * -----------------------------------------------------------------------------------------------*/

export type MilestoneStatus = "complete" | "current" | "upcoming" | "blocked" | "skipped";
type Orientation = "auto" | "horizontal" | "vertical";

type Ctx = {
  statuses: MilestoneStatus[];
  /** The furthest milestone the work has reached: the connector fills up to it. */
  reached: number;
  /** The milestone announced as the current step. */
  current: number;
  drawn: boolean;
  locale: string;
  timeZone: string;
};
const TrackContext = createContext<Ctx | null>(null);
const IndexContext = createContext(0);

export type MilestoneTrackProps = Omit<React.ComponentProps<"ol">, "onChange"> & {
  /** Index of the current milestone. Earlier ones read as complete, later ones as upcoming, unless a milestone sets its own status. */
  value?: number;
  /** auto lays out in a row and stacks when its own width drops under 26rem. */
  orientation?: Orientation;
  locale?: string;
  /** IANA zone the dates are shown in. */
  timeZone?: string;
  /** Run the connector out to the current phase the first time the track scrolls into view. */
  animated?: boolean;
};

export function MilestoneTrack({ value, orientation = "auto", locale: localeProp, timeZone = "UTC", animated = true, className, children, ref, ...rest }: MilestoneTrackProps) {
  const locale = useLocale(localeProp);
  const node = useRef<HTMLOListElement | null>(null);
  const inView = useInView(node, { once: true, amount: 0.5 });
  const items = Children.toArray(children).filter(isValidElement<MilestoneProps>);
  const statuses = items.map((m, i): MilestoneStatus => m.props.status ?? (value == null ? "upcoming" : i < value ? "complete" : i === value ? "current" : "upcoming"));
  const drawn = !animated || inView;
  const reached = statuses.reduce((at, s, i) => (s === "complete" || s === "current" || s === "blocked" ? i : at), -1);
  const now = statuses.indexOf("current");
  const ctx: Ctx = { statuses, reached, current: now >= 0 ? now : statuses.indexOf("blocked"), drawn, locale, timeZone };

  return (
    <TrackContext value={ctx}>
      <ol
        ref={(el) => {
          node.current = el;
          if (typeof ref === "function") ref(el);
          else if (ref) ref.current = el;
        }}
        aria-label={rest["aria-label"] ?? "Progress"}
        data-slot="milestone-track"
        data-orientation={orientation}
        className={cn("group/track flex w-full min-w-0 flex-wrap items-start text-fg", orientation === "auto" && "@container", className)}
        {...rest}
      >
        {items.map((m, i) => (
          <IndexContext key={m.key ?? i} value={i}>
            {m}
          </IndexContext>
        ))}
      </ol>
    </TrackContext>
  );
}

/* -------------------------------------------------------------------------------------------------
 * A milestone
 * -----------------------------------------------------------------------------------------------*/

export type MilestoneProps = Omit<React.ComponentProps<"li">, "title"> & {
  title: React.ReactNode;
  /** Overrides the status derived from the track's value. Blocked and skipped are always set here. */
  status?: MilestoneStatus;
  /** When it happened, or when it is due. */
  date?: Date | number | string;
  /** A word before the date: "Due", "Est.", "Target". */
  dateLabel?: string;
  /** One quiet line under the date: who holds it, what it is waiting on. */
  description?: React.ReactNode;
  /** Detail shown in a popover when the milestone is pressed. Without it the milestone is plain text. */
  children?: React.ReactNode;
  /** Popover state, when there is detail. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
};

const statusWord: Record<MilestoneStatus, string> = { complete: "Completed", current: "In progress", upcoming: "Upcoming", blocked: "Blocked", skipped: "Skipped" };

// Every layout rule is written twice: once for a narrow container (auto) and once for a forced
// vertical track, so the stacked layout needs no measuring and never flashes on load.
const V = {
  item: "@max-[26rem]:basis-full @max-[26rem]:flex-row @max-[26rem]:gap-3 @max-[26rem]:pr-0 @max-[26rem]:pb-5 @max-[26rem]:last:pb-0 group-data-[orientation=vertical]/track:basis-full group-data-[orientation=vertical]/track:flex-row group-data-[orientation=vertical]/track:gap-3 group-data-[orientation=vertical]/track:pr-0 group-data-[orientation=vertical]/track:pb-5 group-data-[orientation=vertical]/track:last:pb-0",
  body: "@max-[26rem]:flex-row @max-[26rem]:gap-3 group-data-[orientation=vertical]/track:flex-row group-data-[orientation=vertical]/track:gap-3",
  rail: "@max-[26rem]:top-[26px] @max-[26rem]:bottom-[6px] @max-[26rem]:left-[9.5px] @max-[26rem]:right-auto @max-[26rem]:h-auto @max-[26rem]:w-px group-data-[orientation=vertical]/track:top-[26px] group-data-[orientation=vertical]/track:bottom-[6px] group-data-[orientation=vertical]/track:left-[9.5px] group-data-[orientation=vertical]/track:right-auto group-data-[orientation=vertical]/track:h-auto group-data-[orientation=vertical]/track:w-px",
  empty: "scale-x-0 @max-[26rem]:scale-x-100 @max-[26rem]:scale-y-0 group-data-[orientation=vertical]/track:scale-x-100 group-data-[orientation=vertical]/track:scale-y-0",
  text: "@max-[26rem]:pt-px group-data-[orientation=vertical]/track:pt-px",
};

export function Milestone({ title, status: statusProp, date, dateLabel, description, children, open, defaultOpen, onOpenChange, className, ...rest }: MilestoneProps) {
  const ctx = use(TrackContext);
  const index = use(IndexContext);
  if (!ctx) throw new Error("Milestone must be inside a MilestoneTrack");
  const { statuses, reached, current, drawn, locale, timeZone } = ctx;
  const status = statuses[index] ?? statusProp ?? "upcoming";
  const last = index === statuses.length - 1;
  const filled = index < reached;

  const when = date == null ? null : date instanceof Date ? date : new Date(date);
  const dateText = when ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone }).format(when) : null;

  const body = (
    <>
      <Marker status={status} />
      <span className={cn("flex min-w-0 max-w-full flex-col gap-0.5 text-left", V.text)}>
        <span className="flex min-w-0 items-center gap-1">
          <span
            className={cn(
              "truncate text-[13px] font-medium leading-[18px] tracking-[-0.01em]",
              status === "upcoming" ? "text-fg-3" : status === "skipped" ? "text-fg-4 line-through decoration-fg-4/60" : "text-fg",
            )}
          >
            <span className="sr-only">
              Step {index + 1} of {statuses.length}:{" "}
            </span>
            {title}
          </span>
          {children != null && (
            <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 text-fg-4 transition-[color,rotate] duration-150 group-hover/ms:text-fg-2 group-data-popup-open/ms:rotate-180 motion-reduce:transition-none">
              <path d="m4.5 6.25 3.5 3.5 3.5-3.5" />
            </svg>
          )}
        </span>
        {/* Blocked and skipped say so in words; the rest are told to screen readers only, since the marker and dates already show it. */}
        {status === "blocked" || status === "skipped" ? (
          <span className={cn("text-[11.5px] font-medium leading-4", status === "blocked" ? "text-danger" : "text-fg-3")}>{statusWord[status]}</span>
        ) : (
          <span className="sr-only">, {statusWord[status]}</span>
        )}
        {dateText && when && (
          <span className={cn("font-mono text-[11px] leading-4 tabular", status === "skipped" ? "text-fg-4" : "text-fg-3")}>
            {dateLabel && <span className="font-sans">{dateLabel} </span>}
            <time dateTime={Number.isNaN(when.getTime()) ? undefined : when.toISOString()}>{dateText}</time>
          </span>
        )}
        {description && <span className="line-clamp-2 text-[12px] leading-4 text-fg-3">{description}</span>}
      </span>
    </>
  );

  const bodyClass = cn("group/ms relative flex min-w-0 max-w-full flex-col items-start gap-2 rounded-lg text-left", V.body);

  return (
    <li
      aria-current={index === current ? "step" : undefined}
      data-status={status}
      className={cn("relative flex min-w-0 flex-1 flex-col pr-4 last:flex-none last:pr-0", V.item, className)}
      {...rest}
    >
      {children != null ? (
        <Popover.Root open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
          <Popover.Trigger
            className={cn(
              bodyClass,
              "cursor-pointer outline-none transition-[scale] duration-100 ease-out active:scale-[0.98]",
              "before:absolute before:-inset-1.5 before:rounded-lg before:transition-colors before:duration-150 before:content-[''] hover:before:bg-hover data-popup-open:before:bg-hover",
              "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-[6px] focus-visible:outline-fg-3",
            )}
          >
            <span className={cn("relative flex min-w-0 max-w-full flex-col items-start gap-2", V.body)}>{body}</span>
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Positioner side="bottom" align="start" sideOffset={12} collisionPadding={8} className="z-(--z-popover)">
              <Popover.Popup
                className={cn(
                  "flex w-[min(280px,var(--available-width))] flex-col gap-2 rounded-xl border border-line-2 bg-raised p-3 text-[12.5px] leading-[18px] text-fg-2 shadow-pop outline-none",
                  "origin-[var(--transform-origin)] transition-[opacity,scale] duration-150 ease-out-expo",
                  "data-starting-style:scale-[0.96] data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-100",
                  "data-instant:transition-none motion-reduce:data-starting-style:scale-100",
                )}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <Popover.Title className="min-w-0 truncate text-[13px] font-medium tracking-[-0.01em] text-fg">{title}</Popover.Title>
                  <span className={cn("shrink-0 font-mono text-[10.5px] uppercase tracking-[0.08em]", status === "blocked" ? "text-danger" : "text-fg-3")}>{statusWord[status]}</span>
                </div>
                {children}
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      ) : (
        <div className={bodyClass}>{body}</div>
      )}

      {/* The connector: a hairline to the next marker, filled once the work has passed along it. */}
      {!last && (
        <span aria-hidden className={cn("pointer-events-none absolute left-[26px] right-[6px] top-[9.5px] h-px overflow-hidden rounded-full bg-line-2", V.rail)}>
          <span
            className={cn("absolute inset-0 origin-top-left bg-fg transition-[scale] duration-200 ease-out motion-reduce:transition-none", !(filled && drawn) && V.empty)}
            style={{ transitionDelay: filled && drawn ? `${Math.min(index, 4) * 60}ms` : undefined }}
          />
        </span>
      )}
    </li>
  );
}

// One shape per status, so the track reads without color: a filled tick, a ringed dot,
// an open circle, a diamond with a mark, and a dashed circle struck through.
function Marker({ status }: { status: MilestoneStatus }) {
  return (
    <span aria-hidden data-status={status} className="relative z-[1] grid size-5 shrink-0 place-items-center">
      {status === "complete" && (
        <span className="grid size-5 place-items-center rounded-full bg-fg text-frame">
          <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
          </svg>
        </span>
      )}
      {status === "current" && (
        <span className="grid size-5 place-items-center rounded-full border-[1.5px] border-fg bg-raised ring-4 ring-fg/[0.07]">
          <span className="size-2 rounded-full bg-signal" />
        </span>
      )}
      {status === "upcoming" && <span className="size-5 rounded-full border-[1.5px] border-line-2 bg-raised" />}
      {status === "blocked" && (
        <>
          <span className="size-[15px] rotate-45 rounded-[3px] border-[1.5px] border-danger bg-danger-soft" />
          <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="absolute text-danger">
            <path d="M8 3.5v5.5" />
            <circle cx="8" cy="12.5" r=".7" fill="currentColor" />
          </svg>
        </>
      )}
      {status === "skipped" && (
        <span className="grid size-5 place-items-center rounded-full border-[1.5px] border-dashed border-fg-4 bg-raised text-fg-4">
          <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 12 12 4" />
          </svg>
        </span>
      )}
    </span>
  );
}
