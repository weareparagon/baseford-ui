"use client";
import { Popover } from "@base-ui/react/popover";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { useCopy } from "@/components/ui/copy-button";
import { cn } from "@/lib/cn";
import { Check, Copy, Eye, EyeOff, Loader, X } from "@/lib/icons";
import { ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/** What the product receives every time the value is read, to write to its audit log. */
export type RedactedAccess = {
  purpose: "reveal" | "copy";
  /** The reason picked from `reasons`, when one is required. */
  reason?: string;
  /** ISO 8601, UTC. */
  at: string;
};

type Status = "masked" | "loading" | "revealed" | "denied";

export type RedactedValueProps = Omit<React.ComponentProps<"span">, "children" | "onCopy"> & {
  /** What the value is, for the control names: "Benefits ID". */
  label: string;
  /** What shows while hidden: a full mask or a partial, e.g. "•••-••-4471". Same length as the value keeps the width still. */
  masked: string;
  /** How a screen reader hears the mask: "ending in 4471". */
  maskedLabel?: string;
  /** The real value, if the client already holds it. Leave it out and return it from `onReveal` to fetch on demand. */
  value?: string;
  /** Fires on every reveal and copy. Return the value (or a promise of it); a rejection reads as access denied. */
  onReveal?: (access: RedactedAccess) => string | void | Promise<string | void>;
  revealed?: boolean;
  defaultRevealed?: boolean;
  onRevealedChange?: (revealed: boolean) => void;
  /** Show only while the button is held down. */
  hold?: boolean;
  /** Milliseconds until it hides itself. 0 keeps it until hidden by hand or by leaving the window. */
  timeout?: number;
  /** Reasons to choose from before the value is released. Omit for no prompt. */
  reasons?: readonly string[];
  /** Heading of the reason prompt. */
  reasonTitle?: string;
  /** A line under the reasons saying what gets recorded. */
  reasonNote?: React.ReactNode;
  /** Copying is its own permission, and works while the value stays masked. */
  copyable?: boolean;
  size?: "sm" | "md";
  /** Container for the reason prompt. */
  container?: Popover.Portal.Props["container"];
};

const iconButton = cn(
  "relative grid shrink-0 place-items-center rounded-md text-fg-3 outline-none",
  "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
  "transition-[background-color,color,scale] duration-150 ease-out-quart hover:bg-hover hover:text-fg active:scale-[0.92] active:duration-75",
  "aria-pressed:text-fg aria-busy:pointer-events-none",
  // 24–28px drawn, 44px on touch.
  "before:absolute before:-inset-2 before:content-[''] pointer-fine:before:hidden",
);

/**
 * A sensitive value that stays masked until someone asks for it, tells the
 * product each time it is read, and hides itself again. The real value is not
 * in the page while masked.
 */
export function RedactedValue({
  label,
  masked,
  maskedLabel = "hidden",
  value,
  onReveal,
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange,
  hold = false,
  timeout = 15000,
  reasons,
  reasonTitle = "Reason for access",
  reasonNote = "Recorded with your name and the time.",
  copyable = false,
  size = "md",
  container,
  className,
  ...rest
}: RedactedValueProps) {
  const reduce = useReducedMotion();
  const titleId = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const revealRef = useRef<HTMLButtonElement>(null);
  const copyRef = useRef<HTMLButtonElement>(null);
  const holding = useRef(false);
  const asked = useRef<RedactedAccess["purpose"]>("reveal");
  const deniedTimer = useRef<number>(undefined);

  const [revealed, setRevealed] = useControllableState({ value: revealedProp, defaultValue: defaultRevealed, onChange: onRevealedChange });
  // A fetched value is kept only while it is on screen.
  const [fetched, setFetched] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [denied, setDenied] = useState(false);
  const [asking, setAsking] = useState<RedactedAccess["purpose"] | null>(null);
  const [reason, setReason] = useState<string | undefined>(undefined);
  const copier = useCopy({ timeout: 1600 });

  const secret = fetched ?? value ?? null;
  const showing = revealed && secret != null;
  const status: Status = busy ? "loading" : denied ? "denied" : showing ? "revealed" : "masked";
  const needsReason = !!reasons?.length;

  const hide = useCallback(() => {
    holding.current = false;
    setRevealed(false);
    setFetched(null);
  }, [setRevealed]);

  /** Tells the product, then resolves with the value. Throws when there is none to give. */
  const read = async (purpose: RedactedAccess["purpose"], why?: string) => {
    const result = await onReveal?.({ purpose, reason: why, at: new Date().toISOString() });
    const text = typeof result === "string" ? result : value;
    if (text == null) throw new Error("No value was released");
    return text;
  };

  const refuse = () => {
    setDenied(true);
    window.clearTimeout(deniedTimer.current);
    deniedTimer.current = window.setTimeout(() => setDenied(false), 2400);
  };
  useEffect(() => () => window.clearTimeout(deniedTimer.current), []);

  const reveal = async (why?: string) => {
    setDenied(false);
    setBusy(true);
    try {
      const text = await read("reveal", why);
      // Let go before it arrived: nothing is shown.
      if (hold && !holding.current) return;
      setFetched(value == null ? text : null);
      setRevealed(true);
    } catch {
      refuse();
    } finally {
      setBusy(false);
    }
  };

  const copy = (why?: string) => copier.copy(() => read("copy", why));

  const choose = (why: string) => {
    const purpose = asking;
    asked.current = purpose ?? "reveal";
    setReason(why);
    setAsking(null);
    if (purpose === "copy") void copy(why);
    else void reveal(why);
  };

  // Hide on a timer, and the moment the window is no longer in front of the person.
  useEffect(() => {
    if (!showing) return;
    const timer = !hold && timeout > 0 ? window.setTimeout(hide, timeout) : undefined;
    const gone = () => document.visibilityState === "hidden" && hide();
    window.addEventListener("blur", hide);
    document.addEventListener("visibilitychange", gone);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("blur", hide);
      document.removeEventListener("visibilitychange", gone);
    };
  }, [showing, hold, timeout, hide]);

  const press = () => {
    if (busy) return;
    if (showing) return hide();
    if (needsReason) return setAsking((a) => (a === "reveal" ? null : "reveal"));
    void reveal();
  };
  const holdStart = () => {
    if (busy || holding.current) return;
    holding.current = true;
    void reveal(reason);
  };
  const holdEnd = () => {
    if (holding.current) hide();
  };
  // A reason has to be given once before press-and-hold can work; after that, hold reuses it.
  const holdable = hold && (!needsReason || reason !== undefined);

  const sm = size === "sm";
  const text = showing ? secret : masked;
  const chars = Math.max(masked.length, text.length);
  const revealName = showing ? `Hide ${label}` : holdable ? `Hold to show ${label}` : `Show ${label}`;

  return (
    <span
      ref={rootRef}
      data-state={status}
      data-size={size}
      className={cn("relative inline-flex max-w-full items-center align-middle", sm ? "gap-0.5" : "gap-1", className)}
      {...rest}
    >
      <span
        className={cn(
          "relative inline-flex items-center overflow-hidden rounded-md font-mono tabular transition-[background-color,color] duration-150 ease-out-quart",
          sm ? "h-6 px-1.5 text-[12px]" : "h-7 px-2 text-[13px]",
          status === "revealed" ? "bg-hover text-fg" : status === "denied" ? "bg-danger-soft text-danger" : "text-fg-2",
        )}
      >
        {/* Fixed in ch, so masked and revealed occupy the same box. */}
        <span aria-hidden={!showing || undefined} style={{ minWidth: `${chars}ch` }} className={cn("whitespace-nowrap", !showing && "select-none tracking-[0.02em]")}>
          {text}
        </span>
        {!showing && (
          <span className="sr-only">
            {label}: {maskedLabel}
          </span>
        )}
        {status === "revealed" && !hold && timeout > 0 && !reduce && (
          // Drains over the timeout, so the hide never comes as a surprise.
          <motion.span
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-px origin-left bg-fg-3"
            initial={{ scaleX: 1 }}
            animate={{ scaleX: 0 }}
            transition={{ duration: timeout / 1000, ease: "linear" }}
          />
        )}
      </span>

      <button
        ref={revealRef}
        type="button"
        aria-label={revealName}
        aria-pressed={holdable ? undefined : showing}
        aria-busy={busy || undefined}
        aria-haspopup={needsReason && !showing && !holdable ? "dialog" : undefined}
        aria-expanded={needsReason && !showing && !holdable ? asking === "reveal" : undefined}
        title={revealName}
        className={cn(iconButton, sm ? "size-6" : "size-7", holdable && "touch-none select-none")}
        {...(holdable
          ? {
              onPointerDown: (e) => {
                if (e.button !== 0) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                holdStart();
              },
              onPointerUp: holdEnd,
              onPointerCancel: holdEnd,
              onLostPointerCapture: holdEnd,
              onKeyDown: (e) => (e.key === " " || e.key === "Enter") && !e.repeat && holdStart(),
              onKeyUp: (e) => (e.key === " " || e.key === "Enter") && holdEnd(),
              onBlur: holdEnd,
              onContextMenu: (e) => e.preventDefault(),
            }
          : { onClick: press })}
      >
        {busy ? <Loader size={14} className="animate-spin-slow" /> : denied ? <X size={14} className="text-danger" /> : showing ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>

      {copyable && (
        <button
          ref={copyRef}
          type="button"
          aria-label={`Copy ${label}`}
          title={`Copy ${label}`}
          data-state={copier.state}
          aria-haspopup={needsReason && reason === undefined ? "dialog" : undefined}
          aria-expanded={needsReason && reason === undefined ? asking === "copy" : undefined}
          onClick={() => {
            // Copying is an access too: it asks for the reason if none has been given yet.
            if (needsReason && reason === undefined) return setAsking((a) => (a === "copy" ? null : "copy"));
            void copy(reason);
          }}
          className={cn(iconButton, sm ? "size-6" : "size-7", copier.state === "failed" && "text-danger hover:text-danger")}
        >
          {copier.state === "copied" ? (
            <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="text-success">
              <motion.path d="M3.5 8.5 6.5 11.5 12.5 4.5" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.26, ease: ease.out }} />
            </svg>
          ) : copier.state === "failed" ? (
            <X size={14} />
          ) : (
            <Copy size={14} />
          )}
        </button>
      )}

      <span role="status" className="sr-only">
        {status === "revealed"
          ? `${label} shown${!hold && timeout > 0 ? `. Hides in ${Math.round(timeout / 1000)} seconds` : ""}`
          : status === "denied"
            ? `${label} is not available to you`
            : copier.state === "copied"
              ? `${label} copied`
              : copier.state === "failed"
                ? `Couldn’t copy ${label}`
                : ""}
      </span>

      {needsReason && (
        <Popover.Root
          open={asking !== null}
          onOpenChange={(next, details) => {
            if (next) return;
            // The two buttons toggle the prompt themselves; an outside press on them is not a second close.
            const target = details.event?.target;
            if (details.reason === "outside-press" && target instanceof Node && rootRef.current?.contains(target)) return details.cancel();
            asked.current = asking ?? "reveal";
            setAsking(null);
          }}
        >
          <Popover.Portal container={container}>
            <Popover.Positioner anchor={rootRef} side="bottom" align="end" sideOffset={6} collisionPadding={8} className="z-(--z-popover)">
              <Popover.Popup
                aria-labelledby={titleId}
                finalFocus={() => (asked.current === "copy" ? copyRef.current : revealRef.current)}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                  e.preventDefault();
                  const items = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>("[data-reason]"));
                  const i = items.indexOf(document.activeElement as HTMLButtonElement);
                  items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
                }}
                className={cn(
                  "w-[min(264px,var(--available-width))] origin-(--transform-origin) rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none",
                  "transition-[opacity,scale] duration-150 ease-out-expo data-ending-style:duration-100",
                  "data-starting-style:scale-[0.96] data-starting-style:opacity-0 data-ending-style:scale-[0.98] data-ending-style:opacity-0",
                  "motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
                )}
              >
                <Popover.Title id={titleId} className="px-2 pb-1 pt-1.5 text-[11.5px] font-medium leading-4 text-fg-3">
                  {reasonTitle}
                </Popover.Title>
                <ul className="flex flex-col">
                  {reasons.map((r) => (
                    <li key={r}>
                      <button
                        type="button"
                        data-reason=""
                        onClick={() => choose(r)}
                        className={cn(
                          "flex min-h-8 w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[13px] leading-[18px] text-fg outline-none",
                          "transition-colors duration-100 hover:bg-hover focus-visible:bg-hover max-sm:min-h-10",
                        )}
                      >
                        {r}
                        {r === reason && <Check size={14} className="shrink-0 text-fg-3" />}
                      </button>
                    </li>
                  ))}
                </ul>
                {reasonNote != null && <p className="mt-1 border-t border-line px-2 pb-1 pt-2 text-[11.5px] leading-4 text-fg-3">{reasonNote}</p>}
              </Popover.Popup>
            </Popover.Positioner>
          </Popover.Portal>
        </Popover.Root>
      )}
    </span>
  );
}

export type RedactedTextProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** The passage. Not rendered at all while redacted, so it cannot be selected, searched or read from the DOM. */
  children?: React.ReactNode;
  /** Set false once the person is cleared to read it. */
  redacted?: boolean;
  /** Width of the bar in characters. Deliberately not taken from the text, so the bar does not give its length away. */
  length?: number;
  /** A short basis code printed on the bar, e.g. "PRV" or an exemption number. */
  code?: string;
  /** How a screen reader hears the bar. */
  label?: string;
};

/** A redaction bar for running text. Wraps across lines like the words it replaces, and prints solid. */
export function RedactedText({ children, redacted = true, length = 10, code, label, className, ...rest }: RedactedTextProps) {
  if (!redacted)
    return (
      <span data-state="released" className={cn("underline decoration-fg-4 decoration-dotted underline-offset-[3px]", className)} {...rest}>
        {children}
      </span>
    );
  // Figure spaces don't break on their own, so a zero-width break every six lets a long bar wrap like the words it replaces.
  const fill = Math.max(2, length - (code ? code.length : 0));
  const blank = Array.from({ length: Math.ceil(fill / 6) }, (_, i) => "\u2007".repeat(Math.min(6, fill - i * 6))).join("\u200b");
  return (
    <span
      data-state="redacted"
      className={cn(
        "relative select-none whitespace-pre-wrap rounded-[1px] bg-fg/85 box-decoration-clone px-[0.4em] py-px font-mono text-[0.82em] font-medium uppercase tracking-[0.04em] text-frame",
        "[print-color-adjust:exact] [-webkit-print-color-adjust:exact]",
        className,
      )}
      {...rest}
    >
      <span aria-hidden>
        {code}
        {blank}
      </span>
      <span className="sr-only">{label ?? (code ? `Redacted, ${code}` : "Redacted")}</span>
    </span>
  );
}
