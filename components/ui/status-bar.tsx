"use client";
import { mergeProps } from "@base-ui/react/merge-props";
import { Tooltip } from "@base-ui/react/tooltip";
import { useRender } from "@base-ui/react/use-render";
import { animate, useReducedMotion } from "motion/react";
import { createContext, use, useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

type StatusBarContextValue = { announce: (text: string) => void };
const StatusBarContext = createContext<StatusBarContextValue | null>(null);

/* -------------------------------------------------------------------------------------------------
 * StatusBar
 * -----------------------------------------------------------------------------------------------*/

export type StatusBarProps = React.ComponentProps<"div"> & {
  /** Accessible name of the bar. */
  label?: string;
};

/**
 * The 24px strip along the bottom of a console. Items are set in mono with fixed-width
 * numerals, so a count or a clock can change every second without nudging its neighbours.
 */
export function StatusBar({ label = "Status bar", className, children, ...rest }: StatusBarProps) {
  const live = useRef<HTMLSpanElement>(null);
  // One polite live region for the whole bar, written to directly so an announcement never re-renders the items.
  const announce = useCallback((text: string) => {
    if (live.current) live.current.textContent = text;
  }, []);
  const ctx = useMemo(() => ({ announce }), [announce]);

  return (
    <StatusBarContext value={ctx}>
      <Tooltip.Provider delay={400} closeDelay={0}>
        <div
          role="group"
          aria-label={label}
          className={cn(
            // Clipped sideways only: on touch, items reach above the bar to make a 44px target.
            "@container/statusbar tabular flex h-6 w-full min-w-0 shrink-0 select-none items-stretch overflow-x-clip border-t border-line bg-frame font-mono text-[11px] leading-none text-fg-3",
            className,
          )}
          {...rest}
        >
          {children}
          <span ref={live} role="status" aria-live="polite" className="sr-only" />
        </div>
      </Tooltip.Provider>
    </StatusBarContext>
  );
}

/* -------------------------------------------------------------------------------------------------
 * StatusBarItem
 * -----------------------------------------------------------------------------------------------*/

type Tone = "neutral" | "success" | "warning" | "danger" | "info";

const toneText: Record<Tone, string> = {
  neutral: "text-fg-3",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
};

// Each tone has its own shape, so state never rests on color alone.
function ToneMark({ tone }: { tone: Tone }) {
  const common = { width: 8, height: 8, viewBox: "0 0 8 8", "aria-hidden": true } as const;
  if (tone === "success") return <svg {...common}><circle cx="4" cy="4" r="3" fill="currentColor" /></svg>;
  if (tone === "warning") return <svg {...common}><path d="M4 .75 7.5 7h-7z" fill="currentColor" /></svg>;
  if (tone === "danger") return <svg {...common}><path d="M4 .5 7.5 4 4 7.5.5 4z" fill="currentColor" /></svg>;
  if (tone === "info") return <svg {...common}><circle cx="4" cy="4" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.25" /></svg>;
  return <svg {...common}><circle cx="4" cy="4" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.25" strokeDasharray="1.6 1.6" /></svg>;
}

export type StatusBarItemProps = Omit<useRender.ComponentProps<"button">, "children"> & {
  /** A 12px icon before the text. Without one, a tone other than neutral draws its own mark. */
  icon?: React.ReactNode;
  /** Colors the icon or mark only. The text must still say the state in words. */
  tone?: Tone;
  /** What this item is ("Connection", "Environment"). Shown as a tooltip and read before the text. */
  label?: string;
  /** Makes the item a link. Give it `onClick` instead to make it a button. */
  href?: string;
  /** When this changes after mount, the item flashes once and its text is announced politely. */
  watch?: string | number | boolean | null;
  /** Set false for items that change constantly (a clock) so they flash but stay silent. */
  announce?: boolean;
  /** Reserves this many characters of width so changing text never moves the items after it. */
  minChars?: number;
  /** Hidden when the bar is narrower than 520px. */
  secondary?: boolean;
  /** Tooltip side. */
  side?: "top" | "bottom";
  children?: React.ReactNode;
};

/** One segment of the bar: static text, a button when it has `onClick`, or a link when it has `href` or `render`. */
export function StatusBarItem({
  icon,
  tone = "neutral",
  label,
  href,
  watch,
  announce = true,
  minChars,
  secondary = false,
  side = "top",
  render,
  className,
  children,
  onClick,
  ...rest
}: StatusBarItemProps) {
  const bar = use(StatusBarContext);
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const wash = useRef<HTMLSpanElement>(null);
  const seen = useRef(watch);

  const isLink = !!href || !!render;
  const isButton = !isLink && !!onClick;
  const interactive = isLink || isButton;

  useEffect(() => {
    if (Object.is(seen.current, watch)) return;
    seen.current = watch;
    // A single wash that fades out: the eye is told where the change was, and nothing moves.
    const flash = wash.current ? animate(wash.current, { opacity: [1, 0] }, { duration: reduce ? 0.4 : 0.9, ease: ease.out }) : null;
    if (announce) bar?.announce(ref.current?.textContent?.trim() ?? "");
    return () => flash?.stop();
  }, [watch, announce, bar, reduce]);

  const mark = icon ?? (tone !== "neutral" ? <ToneMark tone={tone} /> : null);

  const element = useRender({
    defaultTagName: isLink ? "a" : isButton ? "button" : "span",
    render: render as useRender.ComponentProps<"span">["render"],
    ref,
    props: mergeProps<"span">(
      {
        ...(isLink ? { href } : isButton ? { type: "button" } : {}),
        onClick,
        "data-tone": tone,
        "data-secondary": secondary || undefined,
        className: cn(
          "group/sbi relative inline-flex h-full min-w-0 shrink-0 items-center whitespace-nowrap px-2 text-fg-2 no-underline @max-[520px]/statusbar:px-1.5",
          secondary && "@max-[520px]/statusbar:hidden",
          interactive && [
            "cursor-default outline-none transition-colors duration-100 hover:bg-hover hover:text-fg active:bg-fg/[0.1]",
            "focus-visible:outline-solid focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-fg-3",
            "pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-2.5 pointer-coarse:before:content-['']",
          ].join(" "),
          className,
        ),
        children: (
          <>
            <span ref={wash} aria-hidden className="pointer-events-none absolute inset-0 bg-fg/[0.14] opacity-0" />
            <span
              className={cn("relative inline-flex min-w-0 items-center gap-1.5", interactive && "transition-[scale] duration-100 group-active/sbi:scale-[0.97]")}
              style={minChars ? { minWidth: `${minChars}ch` } : undefined}
            >
              {mark && <span className={cn("grid shrink-0 place-items-center [&_svg]:shrink-0", toneText[tone])}>{mark}</span>}
              {label && <span className="sr-only">{children !== undefined && children !== null ? `${label}: ` : label}</span>}
              {children}
            </span>
          </>
        ),
      } as unknown as useRender.ElementProps<"span">,
      rest as unknown as useRender.ElementProps<"span">,
    ),
  });

  if (!label) return element;

  return (
    <Tooltip.Root>
      <Tooltip.Trigger render={element} />
      <Tooltip.Portal>
        <Tooltip.Positioner side={side} sideOffset={6} collisionPadding={8} className="z-(--z-tooltip)">
          <Tooltip.Popup
            className={cn(
              "rounded-md border border-line-2 bg-raised px-2 py-1 font-sans text-[12px] leading-4 text-fg shadow-pop",
              "origin-(--transform-origin) transition-[opacity,scale] duration-150 ease-out-expo",
              "data-starting-style:scale-96 data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-100",
              "data-instant:transition-none motion-reduce:data-starting-style:scale-100",
            )}
          >
            {label}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Separator and spacer
 * -----------------------------------------------------------------------------------------------*/

export type StatusBarSeparatorProps = React.ComponentProps<"span">;

export function StatusBarSeparator({ className, ...rest }: StatusBarSeparatorProps) {
  return <span role="separator" aria-orientation="vertical" className={cn("my-auto h-3 w-px shrink-0 bg-line-2", className)} {...rest} />;
}

export type StatusBarSpacerProps = React.ComponentProps<"span">;

/** Pushes everything after it to the right edge. */
export function StatusBarSpacer({ className, ...rest }: StatusBarSpacerProps) {
  return <span aria-hidden className={cn("min-w-2 flex-1", className)} {...rest} />;
}

/* -------------------------------------------------------------------------------------------------
 * Clock
 * -----------------------------------------------------------------------------------------------*/

// One ticking store for every clock on the page. It stops while the tab is hidden.
const listeners = new Set<() => void>();
let timer: number | undefined;
const emit = () => listeners.forEach((l) => l());
function start() {
  window.clearTimeout(timer);
  if (document.hidden) return;
  // Re-arm on the second boundary each time, so the clock never drifts or skips a second.
  timer = window.setTimeout(() => {
    emit();
    start();
  }, 1000 - (Date.now() % 1000) + 5);
}
function onVisibility() {
  emit();
  start();
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    document.addEventListener("visibilitychange", onVisibility);
    start();
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    }
  };
}
const now = () => Math.floor(Date.now() / 1000);
const never = () => null;

/** The current time in whole seconds, or null on the server and during hydration. */
export function useClock() {
  return useSyncExternalStore<number | null>(subscribe, now, never);
}

const pad = (n: number) => String(n).padStart(2, "0");

export type StatusBarClockProps = Omit<StatusBarItemProps, "children" | "watch" | "announce" | "onClick" | "href"> & {
  zone?: "zulu" | "local";
  defaultZone?: "zulu" | "local";
  onZoneChange?: (zone: "zulu" | "local") => void;
  /** Show seconds. */
  seconds?: boolean;
};

/** A Zulu clock that switches to local time when pressed. Its width is the same in both, and it never announces a tick. */
export function StatusBarClock({ zone, defaultZone = "zulu", onZoneChange, seconds = true, label, ...rest }: StatusBarClockProps) {
  const [current, setZone] = useControllableState({ value: zone, defaultValue: defaultZone, onChange: onZoneChange });
  const t = useClock();
  const zulu = current === "zulu";

  let hm = "--:--";
  let ss = "--";
  let iso: string | undefined;
  if (t !== null) {
    const d = new Date(t * 1000);
    iso = d.toISOString();
    hm = zulu ? `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}` : `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    ss = pad(zulu ? d.getUTCSeconds() : d.getSeconds());
  }

  return (
    <StatusBarItem
      label={label ?? (zulu ? "Zulu time. Press for local" : "Local time. Press for Zulu")}
      watch={current}
      announce={false}
      onClick={() => setZone(zulu ? "local" : "zulu")}
      {...rest}
    >
      <time dateTime={iso} className="text-fg">
        {hm}
        {/* Seconds are the first thing to go when the bar is tight. */}
        {seconds && <span className="@max-[520px]/statusbar:hidden">:{ss}</span>}
      </time>
      {/* Three characters wide in both zones, so switching does not move the bar. */}
      <span className="-ml-0.5 w-[3ch] text-fg-3">{zulu ? "Z" : "LCL"}</span>
    </StatusBarItem>
  );
}
