"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";

type DateInput = Date | string | number;
const toTime = (d: DateInput | null | undefined) => (d == null ? NaN : d instanceof Date ? d.getTime() : typeof d === "number" ? d : Date.parse(d));

// One second-aligned ticker shared by every timer on the page. It sleeps while the tab is
// hidden and reads the clock again when the tab returns, so nothing drifts.
const clock = { now: 0, timer: 0, listeners: new Set<() => void>() };
function beat() {
  window.clearTimeout(clock.timer);
  clock.now = Date.now();
  clock.listeners.forEach((l) => l());
  if (!document.hidden && clock.listeners.size) clock.timer = window.setTimeout(beat, 1000 - (clock.now % 1000) + 4);
}
function subscribe(listener: () => void) {
  clock.listeners.add(listener);
  if (clock.listeners.size === 1) document.addEventListener("visibilitychange", beat);
  beat();
  return () => {
    clock.listeners.delete(listener);
    if (clock.listeners.size) return;
    window.clearTimeout(clock.timer);
    document.removeEventListener("visibilitychange", beat);
  };
}
const idle = () => () => {};

export type SlaState = "pending" | "on-track" | "at-risk" | "breached" | "held" | "met";
/** A stretch of time that does not count against the clock. Leave `to` open while the hold is still on. */
export type SlaHold = { from: DateInput; to?: DateInput | null; reason?: string };

export const slaLabels: Record<SlaState, string> = {
  pending: "Starting",
  "on-track": "On track",
  "at-risk": "At risk",
  breached: "Breached",
  held: "On hold",
  met: "Met",
};

export type UseSlaOptions = {
  /** When the clock started. */
  startedAt: DateInput;
  /** Seconds allowed. */
  target: number;
  /** Holds: time inside them is not counted. An open hold stops the clock. */
  holds?: SlaHold[];
  /** When the work was done. Freezes the clock and settles it as met or breached. */
  stoppedAt?: DateInput | null;
  /** Seconds left, computed by you (business hours, calendars). Replaces the built-in arithmetic; negative means overdue. */
  remaining?: number;
  /** Seconds left at which it turns at-risk. Defaults to a fifth of the target. */
  atRisk?: number;
};

/** The arithmetic and the state on their own, for rows and tables that draw their own clock. */
export function useSla({ startedAt, target, holds, stoppedAt, remaining: override, atRisk }: UseSlaOptions) {
  const open = holds?.find((h) => h.to == null);
  const stopped = toTime(stoppedAt);
  const frozen = !Number.isNaN(stopped) || (override != null && !open);
  // A stopped or caller-driven clock has nothing to tick for.
  const now = useSyncExternalStore(
    frozen ? idle : subscribe,
    () => (frozen ? 0 : clock.now || null),
    () => (frozen ? 0 : null),
  );

  const start = toTime(startedAt);
  const risk = atRisk ?? target * 0.2;
  let remaining: number | null = null;
  if (override != null) remaining = override;
  else if (now != null && !Number.isNaN(start)) {
    const end = Number.isNaN(stopped) ? now : stopped;
    let held = 0;
    for (const h of holds ?? []) {
      const a = Math.max(start, toTime(h.from));
      const b = Math.min(end, h.to == null ? end : toTime(h.to));
      if (b > a) held += b - a;
    }
    remaining = target - Math.max(0, end - start - held) / 1000;
  }

  const state: SlaState =
    remaining == null
      ? "pending"
      : !Number.isNaN(stopped)
        ? remaining >= 0
          ? "met"
          : "breached"
        : remaining <= 0
          ? "breached"
          : open
            ? "held"
            : remaining <= risk
              ? "at-risk"
              : "on-track";

  return {
    state,
    /** Seconds left; negative once overdue. null before the client has a clock. */
    remaining,
    elapsed: remaining == null ? null : target - remaining,
    /** Share of the target used, 0 to 1. */
    fraction: remaining == null || target <= 0 ? 0 : Math.min(1, Math.max(0, 1 - remaining / target)),
    hold: open ?? null,
    riskFraction: target > 0 ? Math.min(1, Math.max(0, 1 - risk / target)) : 1,
  };
}

/** "04:12:09", or "2d 4h" / "4h 12m" / "12m 05s" in compact. Always the same width for the same magnitude. */
export function formatSlaDuration(seconds: number, format: "clock" | "compact" = "clock") {
  const s = Math.floor(Math.abs(seconds));
  const p = (n: number) => String(n).padStart(2, "0");
  if (format === "clock") return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  if (s >= 86400) return `${Math.floor(s / 86400)}d ${p(Math.floor((s % 86400) / 3600))}h`;
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${p(Math.floor((s % 3600) / 60))}m`;
  return `${Math.floor(s / 60)}m ${p(s % 60)}s`;
}

function spoken(seconds: number) {
  const s = Math.floor(Math.abs(seconds));
  const unit = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d) return h ? `${unit(d, "day")} ${unit(h, "hour")}` : unit(d, "day");
  if (h) return m ? `${unit(h, "hour")} ${unit(m, "minute")}` : unit(h, "hour");
  if (m) return unit(m, "minute");
  return "less than a minute";
}

const tones: Record<SlaState, string> = {
  pending: "text-fg-4",
  "on-track": "text-success",
  "at-risk": "text-warning",
  breached: "text-danger",
  held: "text-fg-3",
  met: "text-success",
};
const fills: Record<SlaState, string> = {
  pending: "bg-fg-4",
  "on-track": "bg-fg-2",
  "at-risk": "bg-warning",
  breached: "bg-danger",
  held: "bg-fg-4",
  met: "bg-success",
};

// Circle on track, triangle at risk, barred octagon breached, two bars on hold, a tick when met.
function Shape({ state }: { state: SlaState }) {
  return (
    <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden focusable={false} className="shrink-0">
      {state === "on-track" ? (
        <circle cx="6" cy="6" r="4.75" fill="currentColor" />
      ) : state === "at-risk" ? (
        <path d="M6 1.5 11 10.25H1z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
      ) : state === "breached" ? (
        <path fillRule="evenodd" d="M3.9.9h4.2l3 3v4.2l-3 3H3.9l-3-3V3.9zM3.25 5.1v1.8h5.5V5.1z" fill="currentColor" />
      ) : state === "held" ? (
        <path d="M3.75 2v8M8.25 2v8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      ) : state === "met" ? (
        <path d="M2 6.5 4.75 9.25 10 3.25" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2.2 2" />
      )}
    </svg>
  );
}

// Each character sits in its own one-character cell. A digit that changes drops in over a few
// pixels; the ones that did not change stay perfectly still.
function Roll({ text, reduce }: { text: string; reduce: boolean }) {
  return (
    <span aria-hidden className="inline-flex whitespace-pre">
      {text.split("").map((ch, i) => (
        <span key={text.length - i} className="relative inline-grid w-[1ch] justify-items-center overflow-clip">
          <AnimatePresence initial={false}>
            <motion.span
              key={ch}
              className="col-start-1 row-start-1"
              initial={reduce ? false : { y: "-45%", opacity: 0 }}
              animate={{ y: 0, opacity: 1, transition: { duration: 0.11, ease: ease.out } }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { y: "45%", opacity: 0, transition: { duration: 0.09 } }}
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

export type SlaTimerProps = Omit<React.ComponentProps<"div">, "children"> &
  UseSlaOptions & {
    /** What is being timed: "Response due", "Decision clock". Also the accessible name. */
    label?: string;
    /** Count down what is left, or count up what has been used. */
    mode?: "remaining" | "elapsed";
    /** HH:MM:SS, "2d 04h", or clock under a day and compact above it. */
    format?: "clock" | "compact" | "auto";
    labels?: Partial<Record<SlaState, string>>;
    size?: "sm" | "md";
    /** Hide the progress track. */
    hideTrack?: boolean;
    onStateChange?: (state: SlaState) => void;
  };

/**
 * A service-level clock: what is left against a target, how much of it is used, and whether
 * it is on track, at risk, held or breached. It flashes once when the state steps and says
 * so once to a screen reader; it never announces seconds.
 */
export function SlaTimer({
  startedAt,
  target,
  holds,
  stoppedAt,
  remaining: override,
  atRisk,
  label,
  mode = "remaining",
  format = "auto",
  labels,
  size = "md",
  hideTrack = false,
  onStateChange,
  className,
  ...rest
}: SlaTimerProps) {
  const reduce = !!useReducedMotion();
  const { state, remaining, elapsed, fraction, hold, riskFraction } = useSla({ startedAt, target, holds, stoppedAt, remaining: override, atRisk });
  const words = { ...slaLabels, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const last = useRef<SlaState>(state);
  const [message, setMessage] = useState("");

  const over = remaining != null && remaining < 0;
  // Remaining counts down to zero and then counts the overrun up, so the worst case is never "00:00:00".
  const shown = remaining == null ? null : mode === "elapsed" ? (elapsed ?? 0) : over ? -remaining : Math.ceil(remaining);
  const fmt = format === "auto" ? (shown != null && shown >= 86400 ? "compact" : "clock") : format;
  const text = shown == null ? (fmt === "clock" ? "––:––:––" : "––h ––m") : formatSlaDuration(shown, fmt);
  const sign = mode === "remaining" && over ? "+" : "";
  const caption = state === "held" ? (hold?.reason ?? "Clock stopped") : mode === "elapsed" ? `of ${formatSlaDuration(target, "compact")}` : over ? "overdue" : state === "met" ? "to spare" : "left";

  // One wash and one sentence per state change. Nothing on mount, nothing per second.
  useEffect(() => {
    const prev = last.current;
    if (prev === state) return;
    last.current = state;
    onStateChange?.(state);
    if (prev === "pending") return;
    const tone = state === "breached" ? "danger" : state === "at-risk" ? "warning" : state === "met" ? "success" : null;
    if (tone && root.current) {
      root.current.getAnimations().forEach((a) => a.id === "sla-flash" && a.cancel());
      root.current.animate([{ backgroundColor: `var(--${tone}-soft)` }, { backgroundColor: `var(--${tone}-soft)`, offset: 0.35 }, {}], { duration: reduce ? 600 : 1100, easing: "ease-out", id: "sla-flash" });
    }
    const about = remaining == null ? "" : remaining < 0 ? `, ${spoken(remaining)} overdue` : `, ${spoken(remaining)} left`;
    const said = `${label ? `${label}: ` : ""}${words[state]}${state === "held" && hold?.reason ? `, ${hold.reason}` : about}`;
    const t = window.setTimeout(() => setMessage(said), 0);
    return () => window.clearTimeout(t);
    // Only a change of state speaks; the other values are read at that moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const sm = size === "sm";
  return (
    <div
      ref={root}
      data-slot="sla-timer"
      data-state={state}
      data-size={size}
      data-mode={mode}
      className={cn("flex min-w-0 flex-col rounded-lg", sm ? "gap-1.5" : "gap-2", className)}
      {...rest}
    >
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          {label && <div className={cn("truncate text-fg-3", sm ? "text-[11.5px]" : "text-[12px]")}>{label}</div>}
          <div role="timer" aria-label={label ?? "Time against target"} className={cn("flex items-baseline gap-1.5", label && "mt-0.5")}>
            <span className={cn("inline-flex font-mono font-medium tracking-[-0.02em] tabular transition-colors duration-200", sm ? "text-[15px]" : "text-[20px]", state === "breached" ? "text-danger" : state === "held" || state === "pending" ? "text-fg-3" : "text-fg")}>
              {sign && <span aria-hidden>{sign}</span>}
              <Roll text={text} reduce={reduce} />
            </span>
            <span aria-hidden className={cn("min-w-0 truncate text-fg-3", sm ? "text-[11px]" : "text-[11.5px]")}>
              {caption}
            </span>
            <span className="sr-only">
              {shown == null ? "Starting" : `${spoken(shown)} ${mode === "elapsed" ? "elapsed" : over ? "overdue" : "left"}`}. {words[state]}
              {state === "held" && hold?.reason ? `, ${hold.reason}` : ""}.
            </span>
          </div>
        </div>

        {/* Every state word shares one cell, right-aligned, so the glyph hugs its word and the readout never moves. */}
        <span className={cn("inline-grid shrink-0 justify-items-end pb-0.5 font-medium transition-colors duration-200", sm ? "text-[11.5px]" : "text-[12px]", tones[state])}>
          {(Object.keys(words) as SlaState[]).map((s) => (
            <span key={s} aria-hidden className="invisible col-start-1 row-start-1 pl-4">
              {words[s]}
            </span>
          ))}
          <AnimatePresence initial={false}>
            <motion.span
              key={state}
              aria-hidden
              className="col-start-1 row-start-1 inline-flex items-center gap-1.5"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, transition: { duration: reduce ? 0.1 : 0.16, ease: ease.out } }}
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
            >
              <Shape state={state} />
              {words[state]}
            </motion.span>
          </AnimatePresence>
        </span>
      </div>

      {!hideTrack && (
        <div aria-hidden className="relative h-[3px]">
          <div className="absolute inset-0 overflow-hidden rounded-full bg-fg/[0.09]">
            {/* Moves once a second and glides between steps; held and stopped clocks do not move at all. */}
            <div
              className={cn("h-full w-full origin-left rounded-full transition-[transform,background-color] duration-1000 ease-linear motion-reduce:transition-none", fills[state])}
              style={{ transform: `scaleX(${state === "breached" ? 1 : fraction})` }}
            />
          </div>
          {/* Where at-risk begins. */}
          {riskFraction > 0 && riskFraction < 1 && <span className="absolute -top-[2px] h-[7px] w-px bg-fg-4" style={{ left: `${riskFraction * 100}%` }} />}
        </div>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {message}
      </span>
    </div>
  );
}
