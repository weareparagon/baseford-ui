"use client";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { motion, useReducedMotion, useScroll } from "motion/react";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/** What gets recorded when the person acknowledges. */
export type NoticeAcknowledgment = {
  /** ISO 8601, UTC, taken at the press. */
  acknowledgedAt: string;
  /** The notice version that was on screen, when one was given. */
  version?: string;
};

// ---------------------------------------------------------------------------
// useNoticeConsent: remembers the acknowledgment and asks again after N hours
// or when the notice version changes.

export type NoticeStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
  removeItem: (key: string) => void;
};

const EVENT = "bf-notice-consent";
const PENDING = "\u0000pending";

// sessionStorage by default: a new browser session is a new use of the system.
const sessionStore: NoticeStorage = {
  getItem: (key) => {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // Storage is blocked: the acknowledgment holds for this page only.
    }
  },
  removeItem: (key) => {
    try {
      window.sessionStorage.removeItem(key);
    } catch {}
  },
};

function parse(raw: string | null): NoticeAcknowledgment | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as NoticeAcknowledgment;
    return typeof value?.acknowledgedAt === "string" && !Number.isNaN(Date.parse(value.acknowledgedAt)) ? value : null;
  } catch {
    return null;
  }
}

/** Milliseconds until this record stops counting, or 0 when it already has. */
function remaining(record: NoticeAcknowledgment | null, version: string | undefined, maxAgeHours: number | undefined) {
  if (!record || record.version !== version) return 0;
  if (maxAgeHours == null) return Infinity;
  return Math.max(0, Date.parse(record.acknowledgedAt) + maxAgeHours * 3_600_000 - Date.now());
}

export type UseNoticeConsentOptions = {
  /** Storage key. One per notice. */
  storageKey: string;
  /** Change it when the notice text changes and everyone is asked again. */
  version?: string;
  /** Ask again this many hours after the last acknowledgment. Leave out to ask once per stored record. */
  maxAgeHours?: number;
  /** Anything with getItem, setItem and removeItem. Defaults to sessionStorage. */
  storage?: NoticeStorage;
};

/**
 * Whether the notice has to be shown now. `ready` is false until the stored
 * record has been read on the client, so the gate never flashes on load.
 */
export function useNoticeConsent({ storageKey, version, maxAgeHours, storage = sessionStore }: UseNoticeConsentOptions) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      let timer: number | undefined;
      // Wake up at the moment the record lapses, so the gate returns without a reload.
      const arm = () => {
        window.clearTimeout(timer);
        const left = remaining(parse(storage.getItem(storageKey)), version, maxAgeHours);
        if (left > 0 && left < 2 ** 31) timer = window.setTimeout(onChange, left + 50);
      };
      const changed = () => {
        arm();
        onChange();
      };
      arm();
      window.addEventListener("storage", changed);
      window.addEventListener(EVENT, changed);
      return () => {
        window.clearTimeout(timer);
        window.removeEventListener("storage", changed);
        window.removeEventListener(EVENT, changed);
      };
    },
    [storage, storageKey, version, maxAgeHours],
  );
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      const stored = storage.getItem(storageKey);
      return remaining(parse(stored), version, maxAgeHours) > 0 ? stored : null;
    },
    () => PENDING,
  );
  const ready = raw !== PENDING;
  const record = useMemo(() => (ready ? parse(raw) : null), [raw, ready]);

  const acknowledge = useCallback(
    (at: Date = new Date()) => {
      const next: NoticeAcknowledgment = { acknowledgedAt: at.toISOString(), ...(version != null && { version }) };
      storage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
      return next;
    },
    [storage, storageKey, version],
  );
  const reset = useCallback(() => {
    storage.removeItem(storageKey);
    window.dispatchEvent(new Event(EVENT));
  }, [storage, storageKey]);

  return { ready, required: ready && record === null, record, acknowledge, reset };
}

// ---------------------------------------------------------------------------
// The scroll region and its "read to the end" latch.

/** True once the sentinel at the end of the text has been inside the scroll region. Stays true. */
function useReadToEnd(resetKey: unknown) {
  const regionRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLSpanElement>(null);
  const [state, setState] = useState({ key: resetKey, done: false });
  if (state.key !== resetKey) setState({ key: resetKey, done: false });

  useEffect(() => {
    const region = regionRef.current;
    const end = endRef.current;
    if (!region || !end || state.done) return;
    // Rooted in the region, so it fires for wheel, touch, keyboard and a text that simply fits.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setState((s) => ({ ...s, done: true }));
      },
      { root: region, threshold: 1 },
    );
    io.observe(end);
    return () => io.disconnect();
  }, [state.done, state.key]);

  return { regionRef, endRef, read: state.done };
}

type Gate = {
  read: boolean;
  pending: boolean;
  error: string | null;
  acknowledge: () => void;
  /** Pressing the locked button pages the text down instead of doing nothing. */
  nudge: () => void;
};
type TextRefs = { regionRef: React.RefObject<HTMLDivElement | null>; endRef: React.RefObject<HTMLSpanElement | null> };

function useGate({
  version,
  onAcknowledge,
  errorMessage,
  done,
}: {
  version?: string;
  onAcknowledge?: (record: NoticeAcknowledgment) => void | Promise<unknown>;
  errorMessage: string;
  done: (record: NoticeAcknowledgment) => void;
}): { gate: Gate; refs: TextRefs } {
  const { regionRef, endRef, read } = useReadToEnd(version);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const acknowledge = async () => {
    if (!read || pending) return;
    const record: NoticeAcknowledgment = { acknowledgedAt: new Date().toISOString(), ...(version != null && { version }) };
    setError(null);
    const result = onAcknowledge?.(record);
    if (!(result instanceof Promise)) return done(record);
    setPending(true);
    try {
      await result;
      done(record);
    } catch {
      // Not recorded means not acknowledged: stay on the notice and say so.
      setError(errorMessage);
    } finally {
      setPending(false);
    }
  };

  const nudge = () => {
    const region = regionRef.current;
    if (!region) return;
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    region.scrollBy({ top: region.clientHeight * 0.85, behavior: instant ? "auto" : "smooth" });
  };

  return { gate: { read, pending, error, acknowledge: () => void acknowledge(), nudge }, refs: { regionRef, endRef } };
}

function NoticeText({ regionRef, endRef, read, label, className, children }: TextRefs & { read: boolean; label: string; className?: string; children: React.ReactNode }) {
  const { scrollYProgress } = useScroll({ container: regionRef });
  return (
    <div className="relative min-h-0 overflow-hidden rounded-lg border border-line bg-frame">
      <div
        ref={regionRef}
        // Focusable so arrows, Space and Page Down scroll it without a pointer.
        tabIndex={0}
        role="region"
        aria-label={label}
        className={cn(
          "overflow-y-auto overscroll-contain px-3 py-2.5 text-[12.5px] leading-[19px] text-fg-2 outline-none",
          "focus-visible:outline-solid focus-visible:-outline-offset-1 focus-visible:outline-1 focus-visible:outline-fg-3",
          "[&_p+p]:mt-2 [&_strong]:font-medium [&_strong]:text-fg",
          className,
        )}
      >
        {children}
        <span ref={endRef} aria-hidden className="block h-px w-full" />
      </div>
      {/* How far through the text they are; full and still once the end has been reached. */}
      <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-line">
        <motion.span className="block h-full origin-left bg-fg-3" style={{ scaleX: read ? 1 : scrollYProgress }} />
      </span>
    </div>
  );
}

function Hint({ gate, id, lockedHint, readHint }: { gate: Gate; id: string; lockedHint: string; readHint: string }) {
  const reduce = useReducedMotion();
  return (
    <p id={id} role="status" data-state={gate.error ? "error" : gate.read ? "read" : "locked"} className={cn("flex min-w-0 items-center gap-1.5 text-[12px] leading-4", gate.error ? "text-danger" : "text-fg-3")}>
      <span className="grid size-3.5 shrink-0 place-items-center">
        {gate.error ? (
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" aria-hidden>
            <circle cx="8" cy="8" r="5.75" />
            <path d="M8 5v3.5" />
            <circle cx="8" cy="10.9" r=".6" fill="currentColor" stroke="none" />
          </svg>
        ) : gate.read ? (
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="text-success">
            <motion.path d="M3.5 8.5 6.5 11.5 12.5 4.5" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.26, ease: ease.out }} />
          </svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M8 3v10M4 9l4 4 4-4" />
          </svg>
        )}
      </span>
      <span className="min-w-0">{gate.error ?? (gate.read ? readHint : lockedHint)}</span>
    </p>
  );
}

const button = cn(
  "relative inline-flex h-8 shrink-0 select-none items-center justify-center whitespace-nowrap rounded-lg px-2.5 text-[12.5px] font-medium tracking-[-0.005em]",
  "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
  "transition-[background-color,border-color,color,opacity,scale] duration-150 ease-out-quart active:scale-[0.97] active:duration-75",
);
const secondary = "border border-line-2 bg-raised text-fg shadow-[var(--shadow)] hover:border-fg-4 hover:bg-hover";
const primary = "bg-fg text-frame shadow-[var(--shadow)] hover:bg-fg/90 aria-disabled:bg-fg/40 aria-disabled:shadow-none aria-disabled:hover:bg-fg/40 aria-busy:cursor-progress";

function AcknowledgeButton({ gate, hintId, label, pendingLabel, className }: { gate: Gate; hintId: string; label: string; pendingLabel: string; className?: string }) {
  const locked = !gate.read;
  return (
    <button
      type="button"
      // Stays focusable while locked so a keyboard or screen-reader user can reach it and hear why.
      aria-disabled={locked || undefined}
      aria-busy={gate.pending || undefined}
      aria-describedby={hintId}
      data-state={locked ? "locked" : "ready"}
      onClick={locked ? gate.nudge : gate.acknowledge}
      className={cn(button, primary, className)}
    >
      <span className="grid">
        <span aria-hidden className="invisible col-start-1 row-start-1">{label}</span>
        <span aria-hidden className="invisible col-start-1 row-start-1">{pendingLabel}</span>
        <span className="col-start-1 row-start-1">{gate.pending ? pendingLabel : label}</span>
      </span>
    </button>
  );
}

type Shared = {
  /** The notice itself: the organization's own wording, as paragraphs. */
  children: React.ReactNode;
  /** Stored with the acknowledgment. Changing it resets the read-to-end latch. */
  version?: string;
  /** Called with the timestamped record. Return a promise to hold the gate until it is stored; a rejection keeps the notice up. */
  onAcknowledge?: (record: NoticeAcknowledgment) => void | Promise<unknown>;
  acknowledgeLabel?: string;
  pendingLabel?: string;
  /** Under the text while the end has not been reached. */
  lockedHint?: string;
  /** Under the text once it has. */
  readHint?: string;
  /** Shown when onAcknowledge rejects. */
  errorMessage?: string;
};

export type SystemUseNoticeProps = Shared & {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: React.ReactNode;
  /** One line above the text, e.g. which system this is. */
  description?: React.ReactNode;
  /** Shows a decline action. The gate stays up; leave the system from here (sign out, navigate away). */
  onDecline?: () => void;
  declineLabel?: string;
  /** Render inside this element instead of document.body. */
  container?: HTMLElement | null;
  className?: string;
};

/**
 * The notice-and-consent gate. A modal that only closes by acknowledging, and
 * only lets you acknowledge once the whole text has been in view.
 */
export function SystemUseNotice({ open: openProp, defaultOpen = true, onOpenChange, container, ...rest }: SystemUseNoticeProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const contained = container != null;
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next, details) => {
        // No way around it: Escape and outside presses are not answers.
        if (!next) return details.cancel();
        setOpen(next);
      }}
    >
      <AlertDialog.Portal container={container ?? undefined}>
        <AlertDialog.Backdrop
          className={cn(
            contained ? "absolute" : "fixed",
            "inset-0 z-(--z-overlay) bg-overlay transition-opacity duration-200 ease-out-quart",
            "data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-150",
          )}
        />
        <AlertDialog.Viewport
          className={cn(
            contained ? "absolute" : "fixed",
            "inset-0 z-(--z-dialog) flex items-center justify-center p-4",
            "max-sm:items-end max-sm:p-2 max-sm:pb-[max(8px,env(safe-area-inset-bottom))]",
          )}
        >
          <Body {...rest} close={() => setOpen(false)} />
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}

// Lives inside the popup, so every opening starts unread.
function Body({
  children,
  version,
  onAcknowledge,
  onDecline,
  title = "Before you continue",
  description,
  acknowledgeLabel = "I acknowledge",
  pendingLabel = "Recording…",
  declineLabel = "Decline",
  lockedHint = "Scroll to the end to continue",
  readHint = "You have reached the end",
  errorMessage = "Couldn’t record your acknowledgment. Try again.",
  className,
  close,
}: Omit<SystemUseNoticeProps, "open" | "defaultOpen" | "onOpenChange" | "container"> & { close: () => void }) {
  const hintId = useId();
  const { gate, refs } = useGate({ version, onAcknowledge, errorMessage, done: close });
  return (
    <AlertDialog.Popup
      // Focus lands on the text, so the arrow keys read it straight away.
      initialFocus={refs.regionRef}
      data-state={gate.read ? "read" : "locked"}
      className={cn(
        "relative flex max-h-full w-full max-w-[440px] flex-col rounded-2xl border border-line-2 bg-raised p-5 text-fg shadow-pop outline-none",
        "origin-center transition-[opacity,scale,translate] duration-[260ms] ease-out-expo",
        "data-starting-style:translate-y-1.5 data-starting-style:scale-[0.97] data-starting-style:opacity-0",
        "data-ending-style:scale-[0.98] data-ending-style:opacity-0 data-ending-style:duration-[160ms] data-ending-style:ease-out-quart",
        "max-sm:data-starting-style:translate-y-4 max-sm:data-starting-style:scale-100",
        className,
      )}
    >
      <AlertDialog.Title className="text-[15px] font-medium leading-[1.3] tracking-[-0.015em] text-fg text-balance">{title}</AlertDialog.Title>
      {description != null && <AlertDialog.Description className="mt-1 text-[12.5px] leading-[1.5] text-fg-3 text-pretty">{description}</AlertDialog.Description>}
      <div className="mt-3.5 flex min-h-0 flex-col">
        <NoticeText {...refs} read={gate.read} label="Notice text" className="max-h-[min(42dvh,232px)]">
          {children}
        </NoticeText>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
        <Hint gate={gate} id={hintId} lockedHint={lockedHint} readHint={readHint} />
        <div className="ml-auto flex items-center gap-2 max-sm:w-full max-sm:*:h-10 max-sm:*:flex-1">
          {onDecline && (
            <button type="button" onClick={onDecline} disabled={gate.pending} className={cn(button, secondary, "disabled:pointer-events-none disabled:opacity-50")}>
              {declineLabel}
            </button>
          )}
          <AcknowledgeButton gate={gate} hintId={hintId} label={acknowledgeLabel} pendingLabel={pendingLabel} />
        </div>
      </div>
    </AlertDialog.Popup>
  );
}

export type SystemUseNoticeInlineProps = Omit<React.ComponentProps<"section">, "children" | "title"> &
  Shared & {
    title?: React.ReactNode;
    /** The record once acknowledged, or null. Controlled. */
    acknowledgment?: NoticeAcknowledgment | null;
    defaultAcknowledgment?: NoticeAcknowledgment | null;
    onAcknowledgmentChange?: (record: NoticeAcknowledgment | null) => void;
    /** Builds the line shown after acknowledging. Receives the time as HH:MM with a Z. */
    acknowledgedLabel?: (time: string) => string;
  };

/** The same notice as a block on a sign-in page: read it, acknowledge, and it folds to one line. */
export function SystemUseNoticeInline({
  children,
  version,
  onAcknowledge,
  title = "System use notice",
  acknowledgment: valueProp,
  defaultAcknowledgment = null,
  onAcknowledgmentChange,
  acknowledgeLabel = "I acknowledge",
  pendingLabel = "Recording…",
  lockedHint = "Scroll to the end to continue",
  readHint = "You have reached the end",
  errorMessage = "Couldn’t record your acknowledgment. Try again.",
  acknowledgedLabel = (time) => `Acknowledged at ${time}`,
  className,
  ...rest
}: SystemUseNoticeInlineProps) {
  const reduce = useReducedMotion();
  const titleId = useId();
  const hintId = useId();
  const [record, setRecord] = useControllableState<NoticeAcknowledgment | null>({ value: valueProp, defaultValue: defaultAcknowledgment, onChange: onAcknowledgmentChange });
  const { gate, refs } = useGate({ version, onAcknowledge, errorMessage, done: setRecord });

  return (
    <section
      aria-labelledby={titleId}
      data-state={record ? "acknowledged" : gate.read ? "read" : "locked"}
      className={cn("flex w-full min-w-0 flex-col rounded-xl border border-line bg-raised p-3 shadow-[var(--shadow)]", className)}
      {...rest}
    >
      <div className="flex min-h-5 items-center justify-between gap-3">
        <h3 id={titleId} className="text-[12.5px] font-medium leading-5 tracking-[-0.005em] text-fg">
          {title}
        </h3>
        {record && (
          <p role="status" className="flex min-w-0 items-center gap-1.5 text-[12px] leading-5 text-fg-2">
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0 text-success">
              <motion.path d="M3.5 8.5 6.5 11.5 12.5 4.5" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.3, ease: ease.out, delay: 0.08 }} />
            </svg>
            <span className="tabular truncate">{acknowledgedLabel(`${record.acknowledgedAt.slice(11, 16)}Z`)}</span>
          </p>
        )}
      </div>
      {/* Folds away once acknowledged; the text stays reachable by reopening the page's own policy link. */}
      <div data-open={record ? undefined : ""} className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 ease-in-out-quart data-open:grid-rows-[1fr]">
        <div className="min-h-0 overflow-hidden" inert={record ? true : undefined}>
          <div className="flex flex-col gap-2.5 pt-2.5">
            <NoticeText {...refs} read={gate.read} label="Notice text" className="max-h-[104px]">
              {children}
            </NoticeText>
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <Hint gate={gate} id={hintId} lockedHint={lockedHint} readHint={readHint} />
              <AcknowledgeButton gate={gate} hintId={hintId} label={acknowledgeLabel} pendingLabel={pendingLabel} className="ml-auto h-7 rounded-md px-2 text-[12px]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
