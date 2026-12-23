"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";

type DateInput = Date | string | number;
const toTime = (d: DateInput | null | undefined) => (d == null ? NaN : d instanceof Date ? d.getTime() : typeof d === "number" ? d : Date.parse(d));

// One second-aligned ticker shared by every freshness label on the page. It sleeps while the
// tab is hidden and reads the clock again the moment the tab comes back.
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
const useClock = () =>
  useSyncExternalStore(
    subscribe,
    () => clock.now || null,
    () => null,
  );

export type FreshnessState = "pending" | "live" | "aging" | "stale" | "offline";

export const freshnessLabels: Record<FreshnessState, string> = {
  pending: "Waiting",
  live: "Live",
  aging: "Aging",
  stale: "Stale",
  offline: "Offline",
};

/** "14s", "3m", "2h 05m", "4d": short enough to tick in a header without drawing the eye. */
export function formatAge(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}m`;
  return `${Math.floor(s / 86400)}d`;
}

function spokenAge(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const unit = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
  if (s < 60) return unit(s, "second");
  if (s < 3600) return unit(Math.floor(s / 60), "minute");
  if (s < 86400) return unit(Math.floor(s / 3600), "hour");
  return unit(Math.floor(s / 86400), "day");
}

export type UseFreshnessOptions = {
  /** Seconds after which data is no longer live. */
  agingAfter?: number;
  /** Seconds after which data should not be trusted. */
  staleAfter?: number;
  /** The source is unreachable. Wins over age. */
  offline?: boolean;
};

/**
 * How old a reading is and what that means. `age` is in whole seconds and null until the
 * client has a clock, so server markup and the first client render agree.
 */
export function useFreshness(updatedAt: DateInput | null | undefined, { agingAfter = 30, staleAfter = 120, offline = false }: UseFreshnessOptions = {}) {
  const now = useClock();
  const at = toTime(updatedAt);
  const age = now == null || Number.isNaN(at) ? null : Math.max(0, Math.floor((now - at) / 1000));
  const state: FreshnessState = offline ? "offline" : age == null ? "pending" : age >= staleAfter ? "stale" : age >= agingAfter ? "aging" : "live";
  return { age, state, now };
}

const tones: Record<FreshnessState, string> = {
  pending: "text-fg-4",
  live: "text-success",
  aging: "text-info",
  stale: "text-warning",
  offline: "text-fg-3",
};

// Circle for live, diamond for aging, triangle for stale, hollow ring for offline: the same
// shapes the rest of the monitoring parts use, so the state reads without color.
function Shape({ state, size = 10 }: { state: FreshnessState; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12" aria-hidden focusable={false} className="shrink-0">
      {state === "live" ? (
        <circle cx="6" cy="6" r="4.75" fill="currentColor" />
      ) : state === "aging" ? (
        <path d="M6 .75 11.25 6 6 11.25.75 6z" fill="currentColor" />
      ) : state === "stale" ? (
        <path d="M6 1.5 11 10.25H1z" fill="currentColor" stroke="currentColor" strokeWidth="1" strokeLinejoin="round" />
      ) : (
        <circle cx="6" cy="6" r="4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray={state === "pending" ? "2.2 2" : undefined} />
      )}
    </svg>
  );
}

/* -------------------------------------------------------------------------------------------------
 * DataFreshness
 * -----------------------------------------------------------------------------------------------*/

export type DataFreshnessProps = Omit<React.ComponentProps<"div">, "children"> &
  UseFreshnessOptions & {
    /** When the data on screen was last fetched. null while the first load is out. */
    updatedAt: DateInput | null | undefined;
    /** Shows the refresh button. Return the promise: the icon spins until it settles and a rejection is reported. */
    onRefresh?: () => unknown | Promise<unknown>;
    /** Seconds between automatic refreshes, counted from the last update. Draws a ring that empties toward the next one. */
    refreshEvery?: number;
    /** The word before the age. */
    prefix?: string;
    labels?: Partial<Record<FreshnessState, string>>;
    /** Hide the state word and keep the shape. The word stays in the accessible text. */
    compact?: boolean;
    size?: "sm" | "md";
    onStateChange?: (state: FreshnessState) => void;
  };

export function DataFreshness({
  updatedAt,
  agingAfter = 30,
  staleAfter = 120,
  offline = false,
  onRefresh,
  refreshEvery,
  prefix = "Updated",
  labels,
  compact = false,
  size = "md",
  onStateChange,
  className,
  ...rest
}: DataFreshnessProps) {
  const reduce = useReducedMotion();
  const { age, state, now } = useFreshness(updatedAt, { agingAfter, staleAfter, offline });
  const words = { ...freshnessLabels, ...labels };
  const [busy, setBusy] = useState(false);
  const [failedAt, setFailedAt] = useState<number | null>(null);
  const [triedAt, setTriedAt] = useState(0);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!onRefresh || busy) return;
    setBusy(true);
    setFailedAt(null);
    setTriedAt(Date.now());
    try {
      await onRefresh();
    } catch {
      if (alive.current) setFailedAt(Date.now());
    } finally {
      if (alive.current) setBusy(false);
    }
  }, [onRefresh, busy]);

  // The failure is said in place of the age for three seconds, then the age returns; the
  // mark on the button stays until a refresh works.
  const failed = failedAt != null;
  const sayFailed = failed && now != null && now - failedAt < 3000;

  // Auto refresh is counted from the last update or the last try, whichever is later, so a
  // failing source (or one that answers without new data) is retried once per interval, not hammered.
  const at = toTime(updatedAt);
  const base = Math.max(Number.isNaN(at) ? 0 : at, triedAt);
  const auto = !!onRefresh && !!refreshEvery && refreshEvery > 0 && !offline && base > 0 && now != null;
  const left = auto ? Math.max(0, refreshEvery - (now - base) / 1000) : null;
  const due = left != null && left <= 0 && !busy;
  useEffect(() => {
    if (due) void refresh();
  }, [due, refresh]);

  const notified = useRef<FreshnessState>(state);
  useEffect(() => {
    if (notified.current === state) return;
    notified.current = state;
    onStateChange?.(state);
  }, [state, onStateChange]);

  const ageText = age == null ? "" : `${formatAge(age)} ago`;
  const line = sayFailed ? "Refresh failed" : state === "pending" && !offline ? "Loading" : age == null ? "No data yet" : `${prefix} ${ageText}`;
  const sm = size === "sm";
  const C = 2 * Math.PI * 9.25;

  return (
    <div
      data-slot="data-freshness"
      data-state={state}
      data-size={size}
      data-busy={busy || undefined}
      data-failed={failed || undefined}
      className={cn("inline-flex items-center whitespace-nowrap text-fg-3", sm ? "h-6 gap-1.5 text-[11.5px]" : "h-7 gap-2 text-[12px]", className)}
      {...rest}
    >
      <span className={cn("inline-flex items-center gap-1.5 font-medium transition-colors duration-200", tones[state])}>
        <span className="relative grid size-2.5 place-items-center">
          <AnimatePresence initial={false}>
            <motion.span
              key={state}
              className="absolute inset-0 grid place-items-center"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1, transition: { duration: reduce ? 0.1 : 0.16, ease: ease.out } }}
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
            >
              <Shape state={state} />
            </motion.span>
          </AnimatePresence>
        </span>
        {compact ? (
          <span className="sr-only">{words[state]}</span>
        ) : (
          // All five words share a cell: the label after it never moves when the state steps.
          <span className="inline-grid">
            {(Object.keys(words) as FreshnessState[]).map((s) => (
              <span key={s} aria-hidden className="invisible col-start-1 row-start-1">
                {words[s]}
              </span>
            ))}
            <AnimatePresence initial={false}>
              <motion.span
                key={state}
                className="col-start-1 row-start-1"
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0, transition: { duration: reduce ? 0.1 : 0.16, ease: ease.out } }}
                exit={{ opacity: 0, transition: { duration: 0.08 } }}
              >
                {words[state]}
              </motion.span>
            </AnimatePresence>
          </span>
        )}
      </span>

      <span aria-hidden className="h-3 w-px bg-line-2" />

      {/* Sized for the widest age it will show, so a tick from 9s to 10s or 59s to 1m moves nothing. */}
      <span className="inline-grid tabular">
        <span aria-hidden className="invisible col-start-1 row-start-1">
          {prefix} 00m ago
        </span>
        <span aria-hidden className="invisible col-start-1 row-start-1">
          Refresh failed
        </span>
        <span aria-hidden className={cn("col-start-1 row-start-1 transition-colors duration-200", sayFailed ? "text-danger" : state === "stale" ? "text-fg-2" : "")}>
          {line}
        </span>
        {/* Screen readers get the minute, not a second counter. */}
        <span className="sr-only">{age == null ? line : `${prefix} ${age < 60 ? "less than a minute" : spokenAge(age)} ago`}</span>
      </span>

      {onRefresh && (
        <button
          type="button"
          aria-label={busy ? "Refreshing" : left != null ? `Refresh now. Next refresh in ${spokenAge(Math.ceil(left))}` : "Refresh now"}
          aria-busy={busy || undefined}
          aria-disabled={busy || undefined}
          onClick={() => void refresh()}
          className={cn(
            "group/refresh relative grid shrink-0 place-items-center rounded-full text-fg-3 outline-none",
            sm ? "size-6" : "size-7",
            "transition-[background-color,color,scale] duration-150 ease-out hover:bg-hover hover:text-fg active:scale-[0.92] active:duration-75",
            "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
            "before:absolute before:-inset-2 before:content-[''] pointer-fine:before:hidden",
            failed && "text-danger hover:text-danger",
          )}
        >
          {left != null && refreshEvery && (
            // The ring empties toward the next automatic refresh. It steps once a second and
            // glides between steps; reduced motion keeps the steps and drops the glide.
            <svg viewBox="0 0 20 20" aria-hidden className="absolute inset-0 size-full -rotate-90">
              <circle cx="10" cy="10" r="9.25" fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" />
              <circle
                cx="10"
                cy="10"
                r="9.25"
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.7"
                strokeWidth="1"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - (busy ? 0 : Math.max(0, left - 1) / refreshEvery))}
                className="transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
              />
            </svg>
          )}
          <svg
            width={sm ? 12 : 14}
            height={sm ? 12 : 14}
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            // Spins only while the promise is out; reduced motion pulses instead of turning.
            className={cn(busy && "animate-spin motion-reduce:animate-pulse-soft")}
          >
            <path d="M13 8a5 5 0 1 1-1.5-3.55M13 2.75V5h-2.25" />
          </svg>
          {failed && !busy && <span aria-hidden className="absolute right-0 top-0 size-1.5 rounded-[1px] bg-danger shadow-[0_0_0_1.5px_var(--frame)]" />}
        </button>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {sayFailed ? `Refresh failed.${age != null ? ` Data is ${spokenAge(age)} old.` : ""}` : state === "stale" ? "Data is stale." : state === "offline" ? "Source offline." : ""}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * StaleOverlay
 * -----------------------------------------------------------------------------------------------*/

export type StaleOverlayProps = React.ComponentProps<"div"> & {
  /** Pass the state from useFreshness; the overlay shows for stale and offline. */
  state?: FreshnessState;
  /** Or drive it yourself. */
  active?: boolean;
  /** What the panel says about itself. Defaults to "Stale data" or "Source offline". */
  label?: React.ReactNode;
  /** A control beside the label, usually a retry button. */
  action?: React.ReactNode;
};

/**
 * Wraps a panel whose numbers can go out of date. When they do, the content dims and a label
 * says so, so nobody acts on a reading that stopped moving. The content stays readable and
 * reachable: old data is still data.
 */
export function StaleOverlay({ state, active, label, action, className, children, ...rest }: StaleOverlayProps) {
  const reduce = useReducedMotion();
  const on = active ?? (state === "stale" || state === "offline");
  const offline = state === "offline";
  return (
    <div data-slot="stale-overlay" data-stale={on || undefined} data-state={state} className={cn("relative", className)} {...rest}>
      <div className={cn("transition-[opacity,filter] duration-300 ease-out", on && "opacity-45 saturate-0")}>{children}</div>
      <AnimatePresence initial={false}>
        {on && (
          <motion.div
            key="label"
            role="note"
            className="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center px-3"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.18, ease: ease.out } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
          >
            <span className="pointer-events-auto inline-flex min-h-7 max-w-full items-center gap-2 rounded-lg border border-line-2 bg-raised py-1 pl-2.5 pr-1 text-[12px] font-medium text-fg shadow-pop">
              <span className={cn("flex", offline ? "text-fg-3" : "text-warning")}>
                <Shape state={offline ? "offline" : "stale"} />
              </span>
              <span className="min-w-0 truncate pr-1.5">{label ?? (offline ? "Source offline" : "Stale data")}</span>
              {action}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
