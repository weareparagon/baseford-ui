"use client";
import { Tooltip } from "@base-ui/react/tooltip";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";

export type SeverityTone = "danger" | "warning" | "info" | "success" | "neutral" | "muted";
export type SeverityShape = "octagon" | "square" | "triangle" | "diamond" | "circle" | "ring";
export type SeverityLevelDef = { label: string; tone: SeverityTone; shape: SeverityShape };
/** Levels in order, most severe first. The order decides what counts as an escalation. */
export type SeverityScale = { name: string; levels: Record<string, SeverityLevelDef> };

// One vocabulary for the whole product: a tone is never shown without its shape and its word.
// The barred octagon and the square mean stop, the triangle means look, the diamond means note, the circle
// means fine and the hollow ring means nothing is being reported.
export const severityScales = {
  severity: {
    name: "Severity",
    levels: {
      critical: { label: "Critical", tone: "danger", shape: "octagon" },
      high: { label: "High", tone: "warning", shape: "triangle" },
      medium: { label: "Medium", tone: "info", shape: "diamond" },
      low: { label: "Low", tone: "neutral", shape: "circle" },
      info: { label: "Info", tone: "muted", shape: "ring" },
    },
  },
  priority: {
    name: "Priority",
    levels: {
      p1: { label: "P1", tone: "danger", shape: "octagon" },
      p2: { label: "P2", tone: "warning", shape: "triangle" },
      p3: { label: "P3", tone: "info", shape: "diamond" },
      p4: { label: "P4", tone: "neutral", shape: "circle" },
    },
  },
  precedence: {
    name: "Precedence",
    levels: {
      flash: { label: "Flash", tone: "danger", shape: "octagon" },
      immediate: { label: "Immediate", tone: "warning", shape: "triangle" },
      priority: { label: "Priority", tone: "info", shape: "diamond" },
      routine: { label: "Routine", tone: "neutral", shape: "circle" },
    },
  },
  condition: {
    name: "Condition",
    levels: {
      critical: { label: "Critical", tone: "danger", shape: "octagon" },
      fault: { label: "Fault", tone: "danger", shape: "square" },
      caution: { label: "Caution", tone: "warning", shape: "triangle" },
      advisory: { label: "Advisory", tone: "info", shape: "diamond" },
      normal: { label: "Normal", tone: "success", shape: "circle" },
      offline: { label: "Offline", tone: "muted", shape: "ring" },
    },
  },
} satisfies Record<string, SeverityScale>;

export type SeverityScaleName = keyof typeof severityScales;
export type SeverityLevel = { [K in SeverityScaleName]: keyof (typeof severityScales)[K]["levels"] }[SeverityScaleName];

const unknown: SeverityLevelDef = { label: "Unknown", tone: "muted", shape: "ring" };

/** Looks a level up in a named or custom scale. An unknown level reads as a hollow ring, never as "fine". */
export function resolveSeverity(level: string, scale: SeverityScaleName | SeverityScale = "severity") {
  const s: SeverityScale = typeof scale === "string" ? severityScales[scale] : scale;
  const keys = Object.keys(s.levels);
  const rank = keys.indexOf(level);
  return { scale: s, keys, rank, def: rank < 0 ? { ...unknown, label: level || unknown.label } : s.levels[level] };
}

const text: Record<SeverityTone, string> = {
  danger: "text-danger",
  warning: "text-warning",
  info: "text-info",
  success: "text-success",
  neutral: "text-fg-2",
  muted: "text-fg-4",
};

/* -------------------------------------------------------------------------------------------------
 * Glyph
 * -----------------------------------------------------------------------------------------------*/

const shapes: Record<SeverityShape, React.ReactNode> = {
  octagon: <path fillRule="evenodd" d="M3.9.9h4.2l3 3v4.2l-3 3H3.9l-3-3V3.9zM3.25 5.1v1.8h5.5V5.1z" fill="currentColor" />,
  square: <rect x="1.5" y="1.5" width="9" height="9" rx="1" fill="currentColor" />,
  triangle: <path d="M6 1.5 11 10.25H1z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />,
  diamond: <path d="M6 .75 11.25 6 6 11.25.75 6z" fill="currentColor" />,
  circle: <circle cx="6" cy="6" r="4.75" fill="currentColor" />,
  ring: <circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" strokeWidth="1.6" />,
};

export type SeverityGlyphProps = Omit<React.ComponentProps<"svg">, "children"> & {
  /** A level from the scale. Its shape and tone are looked up for you. */
  level?: SeverityLevel | (string & {});
  scale?: SeverityScaleName | SeverityScale;
  /** Or draw a shape directly, for legends and custom rows. */
  shape?: SeverityShape;
  tone?: SeverityTone | "current";
  /** Edge length in px. */
  size?: number;
  /** Spoken name. Leave empty when a visible word sits beside the glyph. */
  label?: string;
};

/** The shape on its own, for table cells, alarm rows, legends and map markers. */
export function SeverityGlyph({ level, scale, shape, tone, size = 12, label, className, ...rest }: SeverityGlyphProps) {
  const def = level != null ? resolveSeverity(level, scale).def : undefined;
  const s = shape ?? def?.shape ?? "ring";
  const t = tone ?? def?.tone ?? "current";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 12 12"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable={false}
      data-shape={s}
      data-tone={t}
      className={cn("shrink-0", t !== "current" && text[t], className)}
      {...rest}
    >
      {shapes[s]}
    </svg>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Badge
 * -----------------------------------------------------------------------------------------------*/

export type SeverityVariant = "solid" | "soft" | "outline" | "glyph";

const fills: Record<Exclude<SeverityVariant, "glyph">, Record<SeverityTone, string>> = {
  // Text on solid fills is chosen per theme: the pale dark-theme fills take the frame color,
  // while light-theme green and amber are too pale for it and take the foreground.
  solid: {
    danger: "bg-danger text-frame",
    warning: "bg-warning text-frame in-data-[theme=light]:text-fg",
    info: "bg-info text-frame",
    success: "bg-success text-frame in-data-[theme=light]:text-fg",
    neutral: "bg-fg-2 text-frame",
    muted: "bg-fg/[0.12] text-fg-2",
  },
  soft: {
    danger: "bg-danger-soft text-danger",
    warning: "bg-warning-soft text-warning",
    info: "bg-info-soft text-info",
    success: "bg-success-soft text-success",
    neutral: "bg-fg/[0.07] text-fg-2",
    muted: "bg-fg/[0.04] text-fg-3",
  },
  outline: {
    danger: "border-danger/40 text-danger",
    warning: "border-warning/40 text-warning",
    info: "border-info/40 text-info",
    success: "border-success/40 text-success",
    neutral: "border-line-2 text-fg-2",
    muted: "border-line text-fg-3",
  },
};

export type SeverityBadgeProps = Omit<React.ComponentProps<"span">, "children"> & {
  level: SeverityLevel | (string & {});
  /** A built-in scale by name, or your own ordered levels. */
  scale?: SeverityScaleName | SeverityScale;
  variant?: SeverityVariant;
  size?: "sm" | "md";
  /** Replace the word without changing the shape or tone, e.g. "Sev 1". */
  label?: string;
  /** Keep the badge as wide as the longest word in the scale, so a column lines up and a change never shifts the row. */
  fixed?: boolean;
  /** Extra detail on hover ("Raised from High at 14:02Z"). Glyph-only badges always show their word on hover. */
  tooltip?: string;
};

/**
 * Priority and severity in one badge. Each level has its own shape, tone and word; when the
 * level changes the glyph and the word swap in place, and an escalation rings once.
 */
export function SeverityBadge({ level, scale = "severity", variant = "soft", size = "md", label, fixed = true, tooltip, className, ...rest }: SeverityBadgeProps) {
  const reduce = useReducedMotion();
  const { scale: s, keys, rank, def } = resolveSeverity(level, scale);
  const word = label ?? def.label;
  const glyphOnly = variant === "glyph";
  const px = size === "sm" ? 10 : 12;

  // A lower rank is more severe. Count escalations so each one replays the ring exactly once.
  const [seen, setSeen] = useState({ rank, rings: 0 });
  if (seen.rank !== rank) setSeen({ rank, rings: rank >= 0 && seen.rank >= 0 && rank < seen.rank ? seen.rings + 1 : seen.rings });

  const swapIn = { duration: reduce ? 0.1 : 0.16, ease: ease.out };
  const swapOut = { duration: 0.08 };
  const name = `${s.name}: ${word}${tooltip ? `, ${tooltip}` : ""}`;

  const glyph = (
    <span aria-hidden className={cn("relative grid shrink-0 place-items-center", glyphOnly && text[def.tone])} style={{ width: px, height: px }}>
      <AnimatePresence initial={false}>
        <motion.span
          key={def.shape + def.tone}
          className="absolute inset-0 grid place-items-center"
          initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1, transition: swapIn }}
          exit={{ opacity: 0, transition: swapOut }}
        >
          <SeverityGlyph shape={def.shape} size={px} />
        </motion.span>
      </AnimatePresence>
      {!reduce && seen.rings > 0 && (
        // One ring leaves the glyph when the level gets worse. It plays once and is gone.
        <motion.span
          key={seen.rings}
          className="pointer-events-none absolute inset-0 rounded-full border border-current"
          initial={{ opacity: 0.7, scale: 1 }}
          animate={{ opacity: 0, scale: 2.6 }}
          transition={{ duration: 0.6, ease: ease.out }}
        />
      )}
    </span>
  );

  const root = (
    <span
      data-slot="severity-badge"
      data-level={level}
      data-tone={def.tone}
      data-shape={def.shape}
      data-variant={variant}
      data-size={size}
      role={glyphOnly ? "img" : undefined}
      aria-label={glyphOnly ? name : undefined}
      className={cn(
        "relative inline-flex shrink-0 select-none items-center whitespace-nowrap align-middle font-medium leading-none tracking-[0.005em]",
        "transition-[background-color,border-color,color] duration-150 ease-out",
        glyphOnly
          ? cn("justify-center", size === "sm" ? "size-[18px]" : "size-5")
          : cn("border", variant !== "outline" && "border-transparent", fills[variant][def.tone], size === "sm" ? "h-[18px] gap-1 rounded-[3px] px-1.5 text-[11px]" : "h-5 gap-1.5 rounded-md px-1.5 text-[11.5px]"),
        className,
      )}
      {...rest}
    >
      {glyph}
      {!glyphOnly && (
        <>
          <span className="sr-only">{s.name}: </span>
          {/* Every word in the scale shares one cell, so the box is as wide as the longest. */}
          <span className="inline-grid">
            {fixed &&
              keys.map((k) => (
                <span key={k} aria-hidden className="invisible col-start-1 row-start-1">
                  {s.levels[k].label}
                </span>
              ))}
            <AnimatePresence initial={false} mode={fixed ? "sync" : "popLayout"}>
              <motion.span
                key={word}
                className="col-start-1 row-start-1 tabular"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0, transition: swapIn }}
                exit={{ opacity: 0, transition: swapOut }}
              >
                {word}
              </motion.span>
            </AnimatePresence>
          </span>
          {tooltip && <span className="sr-only">, {tooltip}</span>}
        </>
      )}
    </span>
  );

  if (!glyphOnly && !tooltip) return root;
  return (
    <Tooltip.Root>
      <Tooltip.Trigger delay={300} render={root} />
      <Tooltip.Portal>
        <Tooltip.Positioner side="top" sideOffset={6} className="z-(--z-tooltip)">
          <Tooltip.Popup
            className={cn(
              "flex max-w-64 items-center gap-1.5 rounded-md border border-line-2 bg-raised px-2 py-1 text-[12px] text-fg-2 shadow-pop",
              "origin-(--transform-origin) transition-[opacity,scale] duration-100 ease-out-expo",
              "data-starting-style:scale-[0.98] data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-75 data-instant:transition-none",
            )}
          >
            <SeverityGlyph shape={def.shape} tone={def.tone} size={10} />
            <span className="font-medium text-fg">{word}</span>
            {tooltip && (
              <>
                <span aria-hidden className="text-fg-4">·</span>
                <span className="min-w-0 truncate">{tooltip}</span>
              </>
            )}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
