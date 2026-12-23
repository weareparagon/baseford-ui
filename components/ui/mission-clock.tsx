"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";

type DateInput = Date | string | number;
const toTime = (d: DateInput | null | undefined) => (d == null ? NaN : d instanceof Date ? d.getTime() : typeof d === "number" ? d : Date.parse(d));
const p2 = (n: number) => String(n).padStart(2, "0");

/* -------------------------------------------------------------------------------------------------
 * One ticking source
 * -----------------------------------------------------------------------------------------------*/

// Every clock on the page reads this one timer. It fires just after each wall-clock second, so
// all zones turn over together, and it stops while the tab is hidden and re-reads the time on return.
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

/** The current time in ms, updated on each second boundary. null on the server and during hydration. */
export function useNow() {
  return useSyncExternalStore(
    subscribe,
    () => clock.now || null,
    () => null,
  );
}

/* -------------------------------------------------------------------------------------------------
 * Time in a zone
 * -----------------------------------------------------------------------------------------------*/

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const formatters = new Map<string, Intl.DateTimeFormat | null>();
function formatter(timeZone: string) {
  if (!formatters.has(timeZone)) {
    let f: Intl.DateTimeFormat | null = null;
    try {
      f = new Intl.DateTimeFormat("en-US", { timeZone: timeZone === "local" ? undefined : timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" });
    } catch {
      // An unknown zone name: the caller sees dashes rather than someone else's time.
    }
    formatters.set(timeZone, f);
  }
  return formatters.get(timeZone) ?? null;
}

export type ZoneTime = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  weekday: number;
  /** 1 to 366. */
  dayOfYear: number;
  /** Minutes east of UTC. */
  offset: number;
};

/** Wall-clock fields for an instant in an IANA zone, "UTC" or "local". null for a zone the browser does not know. */
export function zoneTime(at: number, timeZone = "local"): ZoneTime | null {
  const f = formatter(timeZone);
  if (!f || !Number.isFinite(at)) return null;
  const v: Record<string, number> = {};
  for (const part of f.formatToParts(at)) if (part.type !== "literal") v[part.type] = Number(part.value);
  const wall = Date.UTC(v.year, v.month - 1, v.day, v.hour, v.minute, v.second);
  return {
    year: v.year,
    month: v.month,
    day: v.day,
    hour: v.hour,
    minute: v.minute,
    second: v.second,
    weekday: new Date(wall).getUTCDay(),
    dayOfYear: Math.round((Date.UTC(v.year, v.month - 1, v.day) - Date.UTC(v.year, 0, 0)) / 86400000),
    offset: Math.round((wall - Math.floor(at / 1000) * 1000) / 60000),
  };
}

/** Z for UTC, A to M east (no J), N to Y west. Zones off the hour have no letter and take J, "local". */
export function militaryZoneLetter(offsetMinutes: number) {
  if (offsetMinutes % 60 !== 0) return "J";
  const h = offsetMinutes / 60;
  if (h === 0) return "Z";
  if (h > 0 && h <= 12) return "ABCDEFGHIKLM"[h - 1];
  if (h < 0 && h >= -12) return "NOPQRSTUVWXY"[-h - 1];
  return "J";
}

/** A date-time group: day, hour, minute, zone letter, month, two-digit year. 241530ZNOV26. */
export function formatDtg(t: ZoneTime, letter = militaryZoneLetter(t.offset)) {
  return `${p2(t.day)}${p2(t.hour)}${p2(t.minute)}${letter}${MONTHS[t.month - 1]}${p2(t.year % 100)}`;
}

function formatOffset(minutes: number) {
  if (minutes === 0) return "UTC";
  const a = Math.abs(minutes);
  return `UTC${minutes < 0 ? "−" : "+"}${Math.floor(a / 60)}${a % 60 ? `:${p2(a % 60)}` : ""}`;
}

/* -------------------------------------------------------------------------------------------------
 * Digits
 * -----------------------------------------------------------------------------------------------*/

// Each character has its own one-character cell. Only a digit that changed moves, over a few
// pixels and about a tenth of a second; the rest of the readout is still.
function Roll({ text, reduce, down = false }: { text: string; reduce: boolean; down?: boolean }) {
  const from = down ? "-45%" : "45%";
  const to = down ? "45%" : "-45%";
  return (
    <span aria-hidden className="inline-flex whitespace-pre">
      {text.split("").map((ch, i) => (
        <span key={text.length - i} className="relative inline-grid w-[1ch] justify-items-center overflow-clip">
          <AnimatePresence initial={false}>
            <motion.span
              key={ch}
              className="col-start-1 row-start-1"
              initial={reduce ? false : { y: from, opacity: 0 }}
              animate={{ y: 0, opacity: 1, transition: { duration: 0.11, ease: ease.out } }}
              exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { y: to, opacity: 0, transition: { duration: 0.09 } }}
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

/* -------------------------------------------------------------------------------------------------
 * MissionClock
 * -----------------------------------------------------------------------------------------------*/

type Size = "sm" | "md" | "lg";
const SizeContext = createContext<Size>("md");
const digits: Record<Size, string> = { sm: "text-[15px]", md: "text-[18px] sm:text-[22px]", lg: "text-[24px] sm:text-[32px]" };

export type MissionClockProps = React.ComponentProps<"div"> & {
  size?: Size;
  /** Accessible name for the strip. */
  label?: string;
};

/** The strip. Put ClockZone and EventTimer parts inside; they share one timer and turn over together. */
export function MissionClock({ size = "md", label = "Clocks", className, children, ...rest }: MissionClockProps) {
  return (
    <SizeContext.Provider value={size}>
      <div role="group" aria-label={label} data-slot="mission-clock" data-size={size} className={cn("overflow-hidden", className)} {...rest}>
        {/* Each part draws a rule on its left; the negative margin tucks the first rule of every row out of sight, so wrapped rows stay clean. */}
        <div className={cn("flex flex-wrap", size === "sm" ? "-ml-[13px] gap-y-2.5" : "-ml-[17px] gap-y-3")}>{children}</div>
      </div>
    </SizeContext.Provider>
  );
}

const cell = (size: Size) => cn("flex min-w-0 flex-col border-l border-line", size === "sm" ? "gap-0.5 px-3" : "gap-1 px-4");
const caption = "font-mono text-2xs uppercase tracking-[0.08em]";

export type ClockZoneProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What the room calls it: Local, Zulu, Plant 2. */
  label: string;
  /** An IANA zone ("Europe/Oslo"), "UTC", or "local" for the viewer's own. */
  timeZone?: string;
  showSeconds?: boolean;
  /** The line under the time: weekday and date, an ordinal date with the day of the year, a date-time group, or nothing. */
  date?: "date" | "julian" | "dtg" | "none";
  /** Show the offset from UTC beside the label. */
  showOffset?: boolean;
  /** Override the date-time group's zone letter, e.g. "J" for a local net. */
  zoneLetter?: string;
};

const blank = { date: "––– –– –––", julian: "––––-–––", dtg: "––––––––––––", none: "" };

export function ClockZone({ label, timeZone = "local", showSeconds = true, date = "date", showOffset = true, zoneLetter, className, ...rest }: ClockZoneProps) {
  const size = useContext(SizeContext);
  const reduce = !!useReducedMotion();
  const now = useNow();
  const t = now == null ? null : zoneTime(now, timeZone);

  // Before the client has a clock the same number of dashes stands in, in the same mono cells,
  // so the markup hydrates cleanly and nothing changes width when the time arrives.
  const hm = t ? `${p2(t.hour)}:${p2(t.minute)}` : "––:––";
  const ss = t ? `:${p2(t.second)}` : ":––";
  const line = !t
    ? blank[date]
    : date === "dtg"
      ? formatDtg(t, zoneLetter)
      : date === "julian"
        ? `${t.year}-${String(t.dayOfYear).padStart(3, "0")}`
        : date === "date"
          ? `${DAYS[t.weekday]} ${p2(t.day)} ${MONTHS[t.month - 1]}`
          : "";

  return (
    <div role="group" aria-label={label} data-slot="clock-zone" data-state={t ? "running" : "pending"} className={cn(cell(size), className)} {...rest}>
      <div className="flex items-baseline justify-between gap-3">
        <span className={cn(caption, "truncate text-fg-3")}>{label}</span>
        {showOffset && <span className={cn(caption, "shrink-0 tracking-normal text-fg-4", !t && "invisible")}>{t ? formatOffset(t.offset) : "UTC+0"}</span>}
      </div>
      <time
        dateTime={t ? `${t.year}-${p2(t.month)}-${p2(t.day)}T${p2(t.hour)}:${p2(t.minute)}` : undefined}
        className={cn("flex items-baseline font-mono font-medium leading-none tracking-[-0.02em] tabular", digits[size], t ? "text-fg" : "text-fg-4")}
      >
        <Roll text={hm} reduce={reduce} />
        {showSeconds && (
          <span className={t ? "text-fg-3" : undefined}>
            <Roll text={ss} reduce={reduce} />
          </span>
        )}
        {/* Read to the minute: a screen reader should not meet a different second on every pass. */}
        <span className="sr-only">{t ? `${p2(t.hour)}:${p2(t.minute)}, ${DAYS[t.weekday]} ${t.day} ${MONTHS[t.month - 1]}, day ${t.dayOfYear}` : "Loading"}</span>
      </time>
      {date !== "none" && (
        <span aria-hidden className={cn("whitespace-pre font-mono text-[11px] leading-none tabular", t ? "text-fg-3" : "text-fg-4")}>
          {line}
        </span>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * EventTimer
 * -----------------------------------------------------------------------------------------------*/

/** Whole seconds from T-0: negative before, zero for the first second after, positive from then on. */
export function eventSeconds(now: number, zero: number) {
  return Math.floor((now - zero) / 1000);
}

/** "T−00:02:10", "T+01:14:09". Hours keep counting past 99. */
export function formatEventTime(seconds: number, prefix = "T") {
  const a = Math.abs(seconds);
  return `${prefix}${seconds < 0 ? "−" : "+"}${p2(Math.floor(a / 3600))}:${p2(Math.floor((a % 3600) / 60))}:${p2(a % 60)}`;
}

export type EventTimerProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** T-0: the moment being counted to, then from. */
  to: DateInput;
  label?: string;
  /** The letter before the sign: T, L, H, E. */
  prefix?: string;
  /** A hold was called at this instant. The count freezes there until the prop is cleared. */
  heldAt?: DateInput | null;
  /** Called once when the count reaches zero while mounted. */
  onZero?: () => void;
};

export function EventTimer({ to, label = "Event", prefix = "T", heldAt, onZero, className, ...rest }: EventTimerProps) {
  const size = useContext(SizeContext);
  const reduce = !!useReducedMotion();
  const now = useNow();
  const zero = toTime(to);
  const hold = toTime(heldAt);
  const held = !Number.isNaN(hold);
  const s = now == null || Number.isNaN(zero) ? null : eventSeconds(held ? hold : now, zero);
  const state = s == null ? "pending" : held ? "hold" : s < 0 ? "before" : "after";
  const text = s == null ? `${prefix}−––:––:––` : formatEventTime(s, prefix);
  const z = Number.isNaN(zero) ? null : zoneTime(zero, "UTC");

  const root = useRef<HTMLDivElement>(null);
  const last = useRef(state);
  const [message, setMessage] = useState("");
  // Crossing zero is the one moment worth marking: a single wash, and one sentence for screen readers.
  useEffect(() => {
    const prev = last.current;
    last.current = state;
    if (prev === state || prev === "pending") return;
    let said = "";
    if (prev === "before" && state === "after") {
      onZero?.();
      root.current?.animate([{ backgroundColor: "var(--hover)" }, { backgroundColor: "var(--hover)", offset: 0.4 }, {}], { duration: reduce ? 500 : 900, easing: "ease-out" });
      said = `${label}: ${prefix} zero`;
    } else if (state === "hold") said = `${label}: hold`;
    else if (prev === "hold") said = `${label}: count resumed`;
    const t = window.setTimeout(() => setMessage(said), 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  const a = s == null ? 0 : Math.abs(s);
  const words = `${prefix} ${s != null && s < 0 ? "minus" : "plus"} ${Math.floor(a / 3600)} hours ${Math.floor((a % 3600) / 60)} minutes`;

  return (
    <div ref={root} data-slot="event-timer" data-state={state} className={cn(cell(size), className)} {...rest}>
      <div className="flex items-baseline justify-between gap-3">
        <span className={cn(caption, "truncate text-fg-3")}>{label}</span>
        {/* The hold flag keeps its cell whether or not a hold is on. Bars and a word, not color alone. */}
        <span className={cn(caption, "inline-flex shrink-0 items-center gap-1 text-warning transition-opacity duration-150", !held && "invisible opacity-0")}>
          <svg width="8" height="8" viewBox="0 0 12 12" aria-hidden focusable={false}>
            <path d="M3.5 1.5v9M8.5 1.5v9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          Hold
        </span>
      </div>
      <div role="timer" aria-label={label} className={cn("flex items-baseline font-mono font-medium leading-none tracking-[-0.02em] tabular", digits[size], s == null ? "text-fg-4" : held ? "text-fg-3" : "text-fg")}>
        <Roll text={text} reduce={reduce} down={s != null && s < 0} />
        <span className="sr-only">{s == null ? "Loading" : `${words}${held ? ", holding" : ""}`}</span>
      </div>
      {/* T-0 is fixed and in Zulu, so it renders the same on the server and the client. */}
      <span aria-hidden className="whitespace-pre font-mono text-[11px] leading-none text-fg-3 tabular">
        {z ? `${prefix}-0 ${formatDtg(z, "Z")}` : `${prefix}-0 not set`}
      </span>
      <span role="status" aria-live="polite" className="sr-only">
        {message}
      </span>
    </div>
  );
}
