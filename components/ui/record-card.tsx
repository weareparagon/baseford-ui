"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";
import NumberFlow from "@/lib/number";

export type RecordCardDensity = "compact" | "standard";
export type RecordCardTone = "neutral" | "info" | "success" | "warning" | "danger";
/** The glyph beside the status word. Each tone has its own by default, so the status never rests on color. */
export type RecordCardShape = "ring" | "half" | "check" | "triangle" | "octagon" | "dash";

type Ctx = {
  density: RecordCardDensity;
  href?: string;
  target?: string;
  rel?: string;
  onPress?: (event: React.MouseEvent<HTMLElement>) => void;
  disabled: boolean;
  titleId: string;
};
const RecordCardContext = createContext<Ctx>({ density: "standard", disabled: false, titleId: "" });

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/

export type RecordCardProps = Omit<React.ComponentProps<"article">, "onSelect"> & {
  /** Makes the whole card one link. The title carries it; nested buttons and links still take their own clicks. */
  href?: string;
  target?: string;
  rel?: string;
  /** Makes the whole card one button instead (open a drawer, select a row). Ignored when `href` is set. */
  onPress?: (event: React.MouseEvent<HTMLElement>) => void;
  /** The current or chosen record in a list or board. */
  selected?: boolean;
  /** Dims the card and takes its target and nested controls out of reach. */
  disabled?: boolean;
  /** Draws a skeleton in the card's own layout instead of its children. */
  loading?: boolean;
  /** How many field placeholders the skeleton draws. */
  skeletonFields?: number;
  /** The field layout the skeleton stands in for, so the card keeps its height when the record lands. */
  skeletonLayout?: "stacked" | "rows";
  density?: RecordCardDensity;
  /** A thumbnail, photo or drawing. Sits on top in a vertical card and at the leading edge in a horizontal one. */
  media?: React.ReactNode;
  /** `horizontal` is the list row; `vertical` is the grid or board tile. */
  orientation?: "vertical" | "horizontal";
};

export function RecordCard({
  href,
  target,
  rel,
  onPress,
  selected = false,
  disabled = false,
  loading = false,
  skeletonFields = 4,
  skeletonLayout = "stacked",
  density = "standard",
  media,
  orientation = "vertical",
  className,
  children,
  ...rest
}: RecordCardProps) {
  const titleId = useId();
  const interactive = !disabled && !loading && (href != null || onPress != null);
  const horizontal = orientation === "horizontal";

  return (
    <RecordCardContext.Provider value={{ density, href, target, rel, onPress, disabled, titleId }}>
      <article
        aria-labelledby={loading ? undefined : titleId}
        aria-busy={loading || undefined}
        aria-disabled={disabled || undefined}
        inert={disabled || undefined}
        data-density={density}
        data-orientation={orientation}
        data-selected={selected || undefined}
        data-disabled={disabled || undefined}
        data-loading={loading || undefined}
        data-interactive={interactive || undefined}
        className={cn(
          // `relative` is what the title's stretched hit area fills.
          "group/record relative flex min-w-0 overflow-hidden rounded-xl border border-line bg-raised text-fg",
          "transition-[border-color,background-color,opacity] duration-150 ease-out",
          horizontal ? "flex-row" : "flex-col",
          // The quiet hover: the border steps up once, nothing lifts.
          "data-interactive:hover:border-line-2 data-interactive:has-[[data-record-target]:active]:bg-hover/60",
          // The keyboard ring belongs to the card, because the card is what the title's link covers.
          "has-[[data-record-target]:focus-visible]:outline-solid has-[[data-record-target]:focus-visible]:outline-1 has-[[data-record-target]:focus-visible]:outline-offset-2 has-[[data-record-target]:focus-visible]:outline-fg-3",
          "data-selected:border-fg-3 data-selected:bg-hover/50 data-selected:hover:border-fg-3",
          "data-disabled:opacity-55",
          className,
        )}
        {...rest}
      >
        {media != null && (
          <div
            data-record-media
            className={cn(
              "relative shrink-0 overflow-hidden bg-hover text-fg-4 [&>img]:size-full [&>img]:object-cover [&>svg]:size-full",
              horizontal
                ? cn("self-stretch border-r border-line", density === "compact" ? "w-16" : "w-24")
                : "aspect-[16/7] w-full border-b border-line",
            )}
          >
            {loading ? <Bone className="absolute inset-0 size-full rounded-none" /> : media}
          </div>
        )}
        <div className={cn("flex min-w-0 flex-1 flex-col", density === "compact" ? "gap-2 p-2.5" : "gap-3 p-3.5")}>
          {loading ? <Skeleton fields={skeletonFields} layout={skeletonLayout} density={density} /> : children}
        </div>
        {loading && <span className="sr-only">Loading record</span>}
      </article>
    </RecordCardContext.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Skeleton
 * -----------------------------------------------------------------------------------------------*/

function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn("block rounded-sm bg-fg/[0.08] motion-safe:animate-pulse-soft", className)} />;
}

// Same rows, same heights as a loaded card, so nothing moves when the record arrives.
function Skeleton({ fields, layout, density }: { fields: number; layout: "stacked" | "rows"; density: RecordCardDensity }) {
  const widths = ["w-16", "w-24", "w-12", "w-20", "w-14", "w-[4.5rem]"];
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <div className="flex h-5 items-center justify-between gap-3">
          <Bone className="h-2.5 w-20" />
          <Bone className="h-2.5 w-16" />
        </div>
        <div className={cn("flex items-center", density === "compact" ? "h-[18px]" : "h-5")}>
          <Bone className="h-3 w-3/5" />
        </div>
      </div>
      {layout === "rows" ? (
        <div className={cn("flex flex-col", density === "compact" ? "gap-y-0.5" : "gap-y-1")}>
          {Array.from({ length: fields }, (_, i) => (
            <div key={i} className="flex h-[18px] items-center gap-4">
              <Bone className="h-2 w-20" />
              <Bone className={cn("h-2.5", widths[i % widths.length])} />
            </div>
          ))}
        </div>
      ) : (
        <div className={cn("grid grid-cols-2 gap-x-4", density === "compact" ? "gap-y-1.5" : "gap-y-2.5")}>
          {Array.from({ length: fields }, (_, i) => (
            <div key={i} className="flex flex-col">
              <span className="flex h-4 items-center">
                <Bone className="h-2 w-10" />
              </span>
              <span className="flex h-[18px] items-center">
                <Bone className={cn("h-2.5", widths[i % widths.length])} />
              </span>
            </div>
          ))}
        </div>
      )}
      <div className={cn("mt-auto flex h-5 items-center justify-between border-t border-line", "box-content", density === "compact" ? "pt-2" : "pt-3")}>
        <Bone className="h-2.5 w-24" />
        <Bone className="h-2.5 w-12" />
      </div>
    </>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Status
 * -----------------------------------------------------------------------------------------------*/

const toneText: Record<RecordCardTone, string> = {
  neutral: "text-fg-2",
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
};
const toneShape: Record<RecordCardTone, RecordCardShape> = {
  neutral: "ring",
  info: "half",
  success: "check",
  warning: "triangle",
  danger: "octagon",
};

function ShapeGlyph({ shape }: { shape: RecordCardShape }) {
  const common = { width: 12, height: 12, viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, className: "shrink-0" };
  switch (shape) {
    case "half":
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="4.3" />
          <path d="M6 1.7a4.3 4.3 0 0 1 0 8.6z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "check":
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="5" fill="currentColor" stroke="none" />
          <path d="m3.7 6.2 1.6 1.6 3-3.4" stroke="var(--raised)" />
        </svg>
      );
    case "triangle":
      return (
        <svg {...common}>
          <path d="M6 1.6 11 10.4H1z" fill="currentColor" />
          <path d="M6 5v2.4" stroke="var(--raised)" />
        </svg>
      );
    case "octagon":
      return (
        <svg {...common}>
          <path d="M4 1.2h4L10.8 4v4L8 10.8H4L1.2 8V4z" fill="currentColor" />
          <path d="M4.3 6h3.4" stroke="var(--raised)" />
        </svg>
      );
    case "dash":
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="4.3" strokeDasharray="1.6 2" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="4.3" />
        </svg>
      );
  }
}

export type RecordCardStatusProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** The word. Always shown: the shape and the tone only back it up. */
  label: string;
  tone?: RecordCardTone;
  /** Overrides the tone's own glyph. */
  shape?: RecordCardShape;
};

/** Shape, tone and word. When the label changes the new one fades in inside the same line box. */
export function RecordCardStatus({ label, tone = "neutral", shape, className, ...rest }: RecordCardStatusProps) {
  const reduce = useReducedMotion();
  const glyph = shape ?? toneShape[tone];
  return (
    <span
      data-tone={tone}
      data-shape={glyph}
      className={cn("inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap text-[12px] font-medium leading-none transition-colors duration-150", toneText[tone], className)}
      {...rest}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={`${glyph}:${label}`}
          className="inline-flex items-center gap-1"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.08 } }}
          transition={{ duration: 0.15, ease: ease.out }}
        >
          <ShapeGlyph shape={glyph} />
          {label}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Header
 * -----------------------------------------------------------------------------------------------*/

async function writeText(text: string) {
  if (navigator.clipboard?.writeText && window.isSecureContext) return navigator.clipboard.writeText(text);
  const area = document.createElement("textarea");
  area.value = text;
  area.setAttribute("readonly", "");
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand("copy");
  area.remove();
  if (!ok) throw new Error("The browser refused the copy command");
}

function Identifier({ value, copyable }: { value: string; copyable: boolean }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number>(undefined);
  const reduce = useReducedMotion();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const text = "font-mono text-[11.5px] leading-none tracking-[0.02em] text-fg-3";
  if (!copyable) return <span className={cn("truncate", text)}>{value}</span>;

  const copy = async () => {
    window.clearTimeout(timer.current);
    try {
      await writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
    timer.current = window.setTimeout(() => setState("idle"), 1600);
  };

  return (
    <>
      <button
        type="button"
        data-state={state}
        onClick={copy}
        aria-label={`Copy ${value}`}
        className={cn(
          // Above the stretched target, so the identifier copies instead of opening the record.
          "group/id relative z-[1] -mx-1 inline-flex h-5 min-w-0 items-center gap-1 rounded-sm px-1 outline-none",
          "transition-[background-color,color,scale] duration-150 ease-out hover:bg-hover active:scale-[0.97] active:duration-75",
          "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
          "before:absolute before:-inset-y-3 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
          text,
          "hover:text-fg-2",
        )}
      >
        <span className="truncate">{value}</span>
        {/* The glyph swaps in a fixed 12px box: copy at rest (on hover or focus), a drawn tick once it lands. */}
        <span
          className={cn(
            "relative grid size-3 shrink-0 place-items-center transition-opacity duration-150",
            state === "idle" && "opacity-0 group-hover/id:opacity-100 group-focus-visible/id:opacity-100 pointer-coarse:opacity-60",
          )}
        >
          <AnimatePresence initial={false}>
            <motion.svg
              key={state}
              width="12"
              height="12"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.06 } }}
              transition={{ duration: 0.1 }}
              className={cn("absolute inset-0", state === "copied" && "text-success", state === "failed" && "text-danger")}
            >
              {state === "copied" ? (
                <motion.path d="M3.5 8.5 6.5 11.5 12.5 4.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.2, ease: ease.out }} />
              ) : state === "failed" ? (
                <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
              ) : (
                <>
                  <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.75" />
                  <path d="M10.5 5.5V4.25A1.25 1.25 0 0 0 9.25 3h-5A1.25 1.25 0 0 0 3 4.25v5A1.25 1.25 0 0 0 4.25 10.5H5.5" />
                </>
              )}
            </motion.svg>
          </AnimatePresence>
        </span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {state === "copied" ? `Copied ${value}` : state === "failed" ? "Couldn’t copy" : ""}
      </span>
    </>
  );
}

export type RecordCardHeaderProps = Omit<React.ComponentProps<"div">, "title"> & {
  /** The record's key, set in mono: a work order, a tail number, a case reference. */
  identifier?: string;
  /** Press the identifier to copy it. */
  copyable?: boolean;
  /** The record's name. It becomes the card's link or button when the card has a target. Wraps to two lines, then truncates. */
  title: React.ReactNode;
  /** A `RecordCardStatus`, or anything that reads as one. */
  status?: React.ReactNode;
  /** The overflow: a menu trigger or one or two icon buttons. They stay clickable on their own. */
  actions?: React.ReactNode;
  /** The heading level of the title. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
};

export function RecordCardHeader({ identifier, copyable = true, title, status, actions, headingLevel = 3, className, children, ...rest }: RecordCardHeaderProps) {
  const { density, href, target, rel, onPress, disabled, titleId } = useContext(RecordCardContext);
  const Heading = `h${headingLevel}` as "h3";
  // One pseudo-element stretched over the card makes the title's link the hit area for all of it.
  const stretched = cn(
    "outline-none after:absolute after:inset-0 after:content-['']",
    "underline-offset-[3px] decoration-fg-4 group-hover/record:underline",
  );

  return (
    <div className={cn("flex min-w-0 flex-col", density === "compact" ? "gap-1" : "gap-1.5", className)} {...rest}>
      {/* The heading comes first in the source, so the record's name is read and reached before its controls; the meta row is drawn above it. */}
      <Heading
        id={titleId}
        className={cn(
          "min-w-0 text-pretty font-medium tracking-[-0.015em] text-fg [overflow-wrap:anywhere] line-clamp-2",
          density === "compact" ? "text-[13px] leading-[18px]" : "text-[14px] leading-5",
        )}
      >
        {disabled ? (
          title
        ) : href != null ? (
          <a data-record-target href={href} target={target} rel={rel ?? (target === "_blank" ? "noreferrer" : undefined)} onClick={onPress} className={stretched}>
            {title}
          </a>
        ) : onPress ? (
          <button data-record-target type="button" onClick={onPress} className={cn(stretched, "cursor-pointer text-left")}>
            {title}
          </button>
        ) : (
          title
        )}
      </Heading>
      <div className="-order-1 flex h-5 min-w-0 items-center gap-2">
        <div className="flex min-w-0 flex-1 items-center">{identifier != null && <Identifier value={identifier} copyable={copyable && !disabled} />}</div>
        {status}
        {actions != null && <div className="relative z-[1] -my-1 -mr-1.5 flex shrink-0 items-center">{actions}</div>}
      </div>
      {children != null && <div className="min-w-0 text-[12.5px] leading-[18px] text-fg-3">{children}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Fields
 * -----------------------------------------------------------------------------------------------*/

type FieldsLayout = "stacked" | "rows";
const FieldsContext = createContext<FieldsLayout>("stacked");

export type RecordCardFieldsProps = React.ComponentProps<"dl"> & {
  /** `stacked` puts each label over its value in a grid; `rows` runs label and value on one line with every value starting at the same edge. */
  layout?: FieldsLayout;
  /** Columns of the stacked grid. */
  columns?: 1 | 2 | 3;
};

export function RecordCardFields({ layout = "stacked", columns = 2, className, ...rest }: RecordCardFieldsProps) {
  const { density } = useContext(RecordCardContext);
  return (
    <FieldsContext.Provider value={layout}>
      <dl
        data-layout={layout}
        className={cn(
          "grid min-w-0",
          layout === "rows"
            ? cn("grid-cols-[auto_minmax(0,1fr)] gap-x-4", density === "compact" ? "gap-y-0.5" : "gap-y-1")
            : cn("gap-x-4", density === "compact" ? "gap-y-1.5" : "gap-y-2.5", columns === 1 ? "grid-cols-1" : columns === 3 ? "grid-cols-3" : "grid-cols-2"),
          className,
        )}
        {...rest}
      />
    </FieldsContext.Provider>
  );
}

export type RecordCardFieldProps = Omit<React.ComponentProps<"div">, "children"> & {
  label: React.ReactNode;
  /** The value. Truncates on one line; a string value keeps its full text in the tooltip. */
  children?: React.ReactNode;
  /** Monospace with tabular figures: part numbers, hours, positions. */
  mono?: boolean;
  /** Colors the value for meaning. Pair it with a word or an icon in the value itself. */
  tone?: RecordCardTone;
  /** Shown when there is no value. */
  emptyLabel?: string;
};

export function RecordCardField({ label, children, mono = false, tone = "neutral", emptyLabel = "—", className, ...rest }: RecordCardFieldProps) {
  const layout = useContext(FieldsContext);
  const empty = children == null || children === "";
  const dt = <dt className="truncate text-[11.5px] leading-4 text-fg-3">{label}</dt>;
  const dd = (
    <dd
      title={typeof children === "string" ? children : undefined}
      className={cn(
        "min-w-0 truncate text-[12.5px] leading-[18px]",
        mono && "font-mono text-[12px] tabular",
        empty ? "text-fg-4" : tone === "neutral" ? "text-fg" : toneText[tone],
      )}
    >
      {empty ? emptyLabel : children}
    </dd>
  );
  // In rows, label and value are direct grid children so every value shares one starting edge.
  if (layout === "rows")
    return (
      <div className={cn("col-span-2 grid min-w-0 grid-cols-subgrid items-baseline", className)} {...rest}>
        {dt}
        {dd}
      </div>
    );
  return (
    <div className={cn("flex min-w-0 flex-col", className)} {...rest}>
      {dt}
      {dd}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Footer
 * -----------------------------------------------------------------------------------------------*/

export type RecordCardCount = {
  /** A 14px icon. */
  icon?: React.ReactNode;
  value: number;
  /** What the number counts, for screen readers and the tooltip: "comments", "attachments". */
  label: string;
};

export type RecordCardFooterProps = React.ComponentProps<"div"> & {
  /** Who holds the record. Initials are drawn in a small square; pass `null` for "Unassigned". */
  assignee?: { name: string; initials?: string } | null;
  /** The due date, already formatted. */
  due?: React.ReactNode;
  /** Marks the due date as late: a clock-alert glyph and the word, not just a color. */
  overdue?: boolean;
  counts?: RecordCardCount[];
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function RecordCardFooter({ assignee, due, overdue = false, counts, className, children, ...rest }: RecordCardFooterProps) {
  const { density } = useContext(RecordCardContext);
  return (
    <div
      className={cn("mt-auto flex min-w-0 items-center gap-3 border-t border-line text-[12px] leading-5 text-fg-3", density === "compact" ? "pt-2" : "pt-3", className)}
      {...rest}
    >
      {assignee !== undefined && (
        <span className="flex min-w-0 flex-1 items-center gap-1.5">
          {assignee ? (
            <>
              <span aria-hidden className="grid size-[18px] shrink-0 place-items-center rounded-sm bg-fg/[0.08] font-mono text-[9.5px] font-medium leading-none text-fg-2">
                {assignee.initials ?? initialsOf(assignee.name)}
              </span>
              <span className="truncate text-fg-2">
                <span className="sr-only">Assigned to </span>
                {assignee.name}
              </span>
            </>
          ) : (
            <>
              <span aria-hidden className="size-[18px] shrink-0 rounded-sm border border-dashed border-line-2" />
              <span className="truncate text-fg-4">Unassigned</span>
            </>
          )}
        </span>
      )}
      {children}
      {(due != null || (counts && counts.length > 0)) && (
        <span className={cn("flex shrink-0 items-center gap-3", assignee === undefined && children == null && "flex-1 justify-between")}>
          {due != null && (
            <span data-overdue={overdue || undefined} className={cn("inline-flex items-center gap-1 whitespace-nowrap tabular", overdue && "font-medium text-danger")}>
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
                {overdue ? (
                  <>
                    <path d="M7.1 2.9a1 1 0 0 1 1.8 0l5 9.1a1 1 0 0 1-.9 1.5H3a1 1 0 0 1-.9-1.5z" />
                    <path d="M8 6.25v3M8 11.2v.05" />
                  </>
                ) : (
                  <>
                    <rect x="2.5" y="3.25" width="11" height="10.25" rx="1.75" />
                    <path d="M2.5 6.5h11M5.5 2v2.5M10.5 2v2.5" />
                  </>
                )}
              </svg>
              <span className="sr-only">{overdue ? "Overdue, was due " : "Due "}</span>
              {due}
              {overdue && <span aria-hidden>· late</span>}
            </span>
          )}
          {counts?.map((c) => (
            <span key={c.label} title={`${c.value} ${c.label}`} className="inline-flex items-center gap-1 whitespace-nowrap">
              {c.icon != null && <span aria-hidden className="grid size-3.5 place-items-center [&_svg]:size-full">{c.icon}</span>}
              <NumberFlow value={c.value} aria-hidden className="tabular" />
              <span className="sr-only">
                {c.value} {c.label}
              </span>
            </span>
          ))}
        </span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Action
 * -----------------------------------------------------------------------------------------------*/

export type RecordCardActionProps = Omit<React.ComponentProps<"button">, "aria-label"> & {
  /** The accessible name: the button draws only its icon. */
  label: string;
};

/** A 24px icon button for the header's `actions` slot, with a 44px touch target. */
export function RecordCardAction({ label, className, children, type = "button", ...rest }: RecordCardActionProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "relative grid size-6 shrink-0 place-items-center rounded-md text-fg-3 outline-none",
        "transition-[background-color,color,scale] duration-150 ease-out hover:bg-hover hover:text-fg active:scale-[0.94] active:duration-75 aria-expanded:bg-hover aria-expanded:text-fg",
        "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
        "before:absolute before:-inset-2.5 before:content-[''] pointer-fine:before:hidden",
        "disabled:pointer-events-none disabled:opacity-50",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
