"use client";
import { motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useState } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";

export type ClassificationTone = "neutral" | "success" | "info" | "warning" | "danger";
/** How the bar is drawn. Tiers differ by treatment as well as tone, so color never carries the level alone. */
export type ClassificationTreatment = "tint" | "solid" | "hatched";

export type ClassificationLevel = {
  /** The full marking, as it reads on the bar. */
  label: string;
  /** The short form used by portion marks: "C" renders as "(C)". */
  mark: string;
  tone: ClassificationTone;
  treatment?: ClassificationTreatment;
};

/** Lowest sensitivity first. The order is the ranking `highestLevel` uses. */
export type ClassificationLevels = Record<string, ClassificationLevel>;

// Generic tiers so the part works out of the box. They are placeholders, not
// any organization's official scheme: pass your own map through `levels`.
export const defaultLevels = {
  open: { label: "Open", mark: "O", tone: "success", treatment: "tint" },
  internal: { label: "Internal", mark: "I", tone: "neutral", treatment: "tint" },
  controlled: { label: "Controlled", mark: "C", tone: "info", treatment: "solid" },
  restricted: { label: "Restricted", mark: "R", tone: "warning", treatment: "solid" },
  "highly-restricted": { label: "Highly restricted", mark: "HR", tone: "danger", treatment: "hatched" },
} satisfies ClassificationLevels;

const LevelsCtx = createContext<ClassificationLevels>(defaultLevels);

/** The most sensitive of the given keys, by the order of the map. Unknown keys are ignored. */
export function highestLevel(keys: readonly string[], levels: ClassificationLevels = defaultLevels): string | undefined {
  const order = Object.keys(levels);
  let best = -1;
  for (const key of keys) best = Math.max(best, order.indexOf(key));
  return best < 0 ? undefined : order[best];
}

// A key the map doesn't know is never guessed at: it is shown as written, hatched, so it gets noticed.
function resolve(levels: ClassificationLevels, key: string): ClassificationLevel & { known: boolean } {
  const found = levels[key];
  return found ? { treatment: "solid", ...found, known: true } : { label: key, mark: key, tone: "neutral", treatment: "hatched", known: false };
}

const tint: Record<ClassificationTone, string> = {
  neutral: "border-line-2 bg-hover text-fg-2",
  success: "border-success/35 bg-success-soft text-success",
  info: "border-info/35 bg-info-soft text-info",
  warning: "border-warning/40 bg-warning-soft text-warning",
  danger: "border-danger/40 bg-danger-soft text-danger",
};
const solid: Record<ClassificationTone, string> = {
  neutral: "border-fg bg-fg text-frame",
  success: "border-success bg-success text-frame",
  info: "border-info bg-info text-frame",
  warning: "border-warning bg-warning text-frame",
  danger: "border-danger bg-danger text-frame",
};
const ink: Record<ClassificationTone, string> = {
  neutral: "text-fg-2",
  success: "text-success",
  info: "text-info",
  warning: "text-warning",
  danger: "text-danger",
};

// Diagonal rules drawn in the bar's own text color, so the hatch follows the theme and prints.
const HATCH = "repeating-linear-gradient(135deg, currentColor 0 1.5px, transparent 1.5px 6px)";

export type ClassificationBannerProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** A key of `levels`. Supplied by the product from the data on screen; the bar never infers it. */
  level: string;
  /** Caveats and dissemination controls, appended after the level with the separator. */
  caveats?: readonly string[];
  /** The marking scheme. Defaults to the nearest ClassificationFrame's, else the generic tiers. */
  levels?: ClassificationLevels;
  /** Which edge this bar sits on. Sets the border side, the landmark name and the sticky edge. */
  position?: "top" | "bottom";
  /** `static` flows with the page, `sticky` holds the edge of its scroll container, `fixed` pins to the viewport. */
  placement?: "static" | "sticky" | "fixed";
  separator?: string;
  /** Landmark name. The level is read from the bar's own text. */
  label?: string;
  /** Builds the assertive announcement when the level or caveats change. */
  changeAnnouncement?: (marking: string) => string;
};

/**
 * The marking bar. A named landmark, 22px, never dismissible. It holds still
 * except for one short flash when the marking changes under the person.
 */
export function ClassificationBanner({
  level,
  caveats,
  levels: levelsProp,
  position = "top",
  placement = "static",
  separator = "//",
  label,
  changeAnnouncement = (marking) => `Marking changed to ${marking}`,
  className,
  ...rest
}: ClassificationBannerProps) {
  const inherited = useContext(LevelsCtx);
  const reduce = useReducedMotion();
  const def = resolve(levelsProp ?? inherited, level);
  const parts = [def.label, ...(caveats ?? [])];
  const marking = parts.join(` ${separator} `);

  // Count changes after mount: the count keys the flash and gates the announcement, so neither runs on first paint.
  const [seen, setSeen] = useState(marking);
  const [changes, setChanges] = useState(0);
  if (marking !== seen) {
    setSeen(marking);
    setChanges((n) => n + 1);
  }

  const filled = def.treatment !== "tint";
  return (
    <div
      role="region"
      aria-label={label ?? (position === "top" ? "Classification marking" : "Classification marking, end of page")}
      data-level={level}
      data-tone={def.tone}
      data-treatment={def.treatment}
      data-position={position}
      data-unknown={def.known ? undefined : ""}
      className={cn(
        "@container relative isolate flex h-[22px] w-full shrink-0 select-none items-center justify-center overflow-hidden",
        "font-mono text-[10.5px] font-medium uppercase leading-none tracking-[0.1em]",
        position === "top" ? "border-b" : "border-t",
        placement === "sticky" && cn("sticky z-(--z-sticky)", position === "top" ? "top-0" : "bottom-0"),
        placement === "fixed" && cn("fixed inset-x-0 z-(--z-sticky)", position === "top" ? "top-0" : "bottom-0"),
        // On paper the bar keeps its fill and repeats at the edge of every sheet.
        "[print-color-adjust:exact] [-webkit-print-color-adjust:exact] print:fixed print:inset-x-0",
        position === "top" ? "print:top-0" : "print:bottom-0",
        filled ? solid[def.tone] : tint[def.tone],
        className,
      )}
      {...rest}
    >
      {def.treatment === "hatched" && (
        <>
          <span aria-hidden style={{ backgroundImage: HATCH }} className="absolute inset-y-0 left-0 -z-10 w-[18%] min-w-6 opacity-45" />
          <span aria-hidden style={{ backgroundImage: HATCH }} className="absolute inset-y-0 right-0 -z-10 w-[18%] min-w-6 opacity-45" />
        </>
      )}
      {/* The words sit on a plate of the bar's own fill, so the hatch never runs behind them. A long marking
          tightens in a narrow container before it is ever cut, and the full text stays in the title. */}
      <span title={marking} className="relative min-w-0 max-w-full truncate bg-inherit px-3 leading-[20px] @max-[420px]:text-[9.5px] @max-[420px]:tracking-[0.02em]">
        {parts.map((part, i) => (
          <span key={i}>
            {i > 0 && (
              <>
                <span aria-hidden className="px-[0.6em] opacity-60">
                  {separator}
                </span>
                <span className="sr-only">, </span>
              </>
            )}
            {part}
          </span>
        ))}
      </span>
      {changes > 0 && (
        // The single emphasis: a wash of the bar's own ink that fades out once. Opacity only.
        <motion.span
          key={changes}
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-current print:hidden"
          initial={{ opacity: filled ? 0.5 : 0.28 }}
          animate={{ opacity: [filled ? 0.5 : 0.28, filled ? 0.5 : 0.28, 0] }}
          transition={{ duration: reduce ? 0.3 : 0.8, times: [0, 0.2, 1], ease: ease.outQuart }}
        />
      )}
      <span role="alert" aria-live="assertive" aria-atomic className="sr-only">
        {changes > 0 ? changeAnnouncement(marking) : ""}
      </span>
    </div>
  );
}

export type ClassificationFrameProps = React.ComponentProps<"div"> &
  Pick<ClassificationBannerProps, "level" | "caveats" | "levels" | "separator" | "changeAnnouncement"> & {
    /** `sticky` keeps both bars on the edges while the content scrolls inside the frame. */
    placement?: "static" | "sticky" | "fixed";
    /** Class for the element that wraps the children between the bars. */
    contentClassName?: string;
  };

/** Matching bars above and below its children, and the marking scheme for every PortionMark inside. */
export function ClassificationFrame({
  level,
  caveats,
  levels: levelsProp,
  separator,
  changeAnnouncement,
  placement = "static",
  contentClassName,
  className,
  children,
  ...rest
}: ClassificationFrameProps) {
  const inherited = useContext(LevelsCtx);
  const levels = levelsProp ?? inherited;
  const shared = { level, caveats, levels, separator, placement };
  return (
    <LevelsCtx.Provider value={levels}>
      <div data-level={level} className={cn("relative flex min-h-0 flex-col", className)} {...rest}>
        <ClassificationBanner position="top" changeAnnouncement={changeAnnouncement} {...shared} />
        <div className={cn("min-h-0 flex-1", contentClassName)}>{children}</div>
        {/* Only the top bar announces a change, so it is not read out twice. */}
        <ClassificationBanner position="bottom" changeAnnouncement={() => ""} {...shared} />
      </div>
    </LevelsCtx.Provider>
  );
}

export type PortionMarkProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** A key of `levels`. */
  level: string;
  /** Short caveats appended inside the brackets: "(C//NX)". */
  caveats?: readonly string[];
  levels?: ClassificationLevels;
  /** `text` reads as part of the sentence; `chip` is a bordered tag for a field label or table cell. */
  variant?: "text" | "chip";
  separator?: string;
};

/** The inline marking in front of a paragraph, field or cell. Reads out the full level name. */
export function PortionMark({ level, caveats, levels: levelsProp, variant = "text", separator = "//", className, ...rest }: PortionMarkProps) {
  const inherited = useContext(LevelsCtx);
  const def = resolve(levelsProp ?? inherited, level);
  const short = [def.mark, ...(caveats ?? [])].join(separator);
  const spoken = [def.label, ...(caveats ?? [])].join(", ");
  return (
    <span
      data-level={level}
      data-tone={def.tone}
      data-variant={variant}
      title={spoken}
      className={cn(
        "whitespace-nowrap font-mono font-medium uppercase tracking-[0.04em] [print-color-adjust:exact]",
        variant === "chip"
          ? cn("inline-flex h-[18px] items-center rounded-sm border px-1 align-[1px] text-[10.5px] leading-none", tint[def.tone])
          : cn("text-[0.86em]", ink[def.tone]),
        className,
      )}
      {...rest}
    >
      <span aria-hidden>{variant === "chip" ? short : `(${short})`}</span>
      <span className="sr-only">{spoken}: </span>
    </span>
  );
}
