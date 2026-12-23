"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useRef, useState } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

export type RestrictedVariant = "unauthorized" | "need-to-know" | "locked" | "export-controlled";
/** idle: nothing asked yet. pending: the request is being sent. submitted: waiting on a decision. denied: refused. */
export type AccessRequestStatus = "idle" | "pending" | "submitted" | "denied";

const copy: Record<RestrictedVariant, { heading: string; description: string }> = {
  unauthorized: { heading: "You don’t have access to this", description: "Your current role does not include it." },
  "need-to-know": { heading: "Access is by request", description: "This is limited to people who need it for their work. Say why you do and the owner will decide." },
  locked: { heading: "Session locked", description: "Locked after a period without activity. Your work is as you left it." },
  "export-controlled": { heading: "Not available from your location", description: "This is subject to transfer controls and can’t be shown where you are signed in." },
};

const button = cn(
  "relative inline-flex h-8 shrink-0 select-none items-center justify-center whitespace-nowrap rounded-lg px-2.5 text-[12.5px] font-medium tracking-[-0.005em]",
  "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
  "transition-[background-color,border-color,color,opacity,scale] duration-150 ease-out-quart active:scale-[0.97] active:duration-75",
  "disabled:pointer-events-none disabled:opacity-50 aria-busy:pointer-events-none max-sm:h-10",
);
const primary = "bg-fg text-frame shadow-[var(--shadow)] hover:bg-fg/90";
const secondary = "border border-line-2 bg-raised text-fg shadow-[var(--shadow)] hover:border-fg-4 hover:bg-hover";

export type RestrictedActionProps = React.ComponentProps<"button"> & { variant?: "primary" | "secondary" };

/** The one next step, when the variant has no built-in one: switch role, go back, contact the owner. */
export function RestrictedAction({ variant = "primary", className, type = "button", ...rest }: RestrictedActionProps) {
  return <button type={type} data-variant={variant} className={cn(button, variant === "primary" ? primary : secondary, className)} {...rest} />;
}

export type RestrictedStateProps = Omit<React.ComponentProps<"section">, "title" | "resource"> & {
  variant?: RestrictedVariant;
  /** What the thing is, without its content: “Work order WO-2231”, “Personnel file”. */
  resource?: React.ReactNode;
  /** Replaces the variant's heading. */
  heading?: React.ReactNode;
  /** Replaces the variant's one-line explanation. */
  description?: React.ReactNode;
  /** The role, group or condition that opens it. */
  requirement?: React.ReactNode;
  /** Who can grant access: a role, an office, a named owner. */
  grantor?: React.ReactNode;
  /** The ID to quote when asking. Shown in mono with a copy button. */
  reference?: string;
  /** need-to-know: where the request stands. Controlled. */
  request?: AccessRequestStatus;
  defaultRequest?: AccessRequestStatus;
  onRequestChange?: (status: AccessRequestStatus) => void;
  /** need-to-know: send the request. Return a promise to show progress; a rejection keeps the text and shows the message. */
  onRequestAccess?: (justification: string) => void | Promise<unknown>;
  /** need-to-know: characters of justification required before it can be sent. */
  minJustification?: number;
  /** need-to-know: when the request went in. Set on send if you don't pass it. */
  requestedAt?: Date | string;
  /** need-to-know: why it was refused. */
  deniedReason?: React.ReactNode;
  /** locked: open your own re-authentication. */
  onUnlock?: () => void;
  unlockLabel?: string;
  /** Extra or replacement actions, usually one RestrictedAction. */
  children?: React.ReactNode;
  /** sm sits inside a panel or over a region; md fills a page. */
  size?: "sm" | "md";
  headingLevel?: 2 | 3 | 4;
};

/**
 * The state for something the person may not see. It says what the thing is,
 * what opens it, who grants that and what to quote, then offers one next step.
 * It never renders the content, so there is nothing to leak.
 */
export function RestrictedState({
  variant = "unauthorized",
  resource,
  heading,
  description,
  requirement,
  grantor,
  reference,
  request: requestProp,
  defaultRequest = "idle",
  onRequestChange,
  onRequestAccess,
  minJustification = 20,
  requestedAt,
  deniedReason,
  onUnlock,
  unlockLabel = "Unlock",
  children,
  size = "md",
  headingLevel = 3,
  className,
  ...rest
}: RestrictedStateProps) {
  const headingId = useId();
  const H = `h${headingLevel}` as const;
  const sm = size === "sm";
  const [request, setRequest] = useControllableState({ value: requestProp, defaultValue: defaultRequest, onChange: onRequestChange });
  const [sentAt, setSentAt] = useState<string | null>(null);
  const asking = variant === "need-to-know";
  const when = requestedAt != null ? new Date(requestedAt).toISOString() : sentAt;

  const rows: [string, React.ReactNode][] = [];
  if (resource != null) rows.push(["Resource", resource]);
  if (requirement != null) rows.push(["Requires", requirement]);
  if (grantor != null) rows.push(["Granted by", grantor]);

  return (
    <section
      aria-labelledby={headingId}
      data-variant={variant}
      data-request={asking ? request : undefined}
      data-size={size}
      className={cn("flex w-full min-w-0 flex-col text-left", sm ? "max-w-[340px] gap-3" : "max-w-[400px] gap-4", className)}
      {...rest}
    >
      <div className={cn("flex items-start", sm ? "gap-2.5" : "gap-3")}>
        <span
          aria-hidden
          className={cn("grid shrink-0 place-items-center border border-line-2 bg-raised text-fg-2 shadow-[var(--shadow)]", sm ? "size-8 rounded-lg" : "size-9 rounded-lg")}
        >
          <Glyph variant={variant} done={asking && request === "submitted"} />
        </span>
        <div className="flex min-w-0 flex-col gap-0.5 pt-px">
          <H id={headingId} className={cn("text-balance font-medium text-fg", sm ? "text-[13px] leading-[18px] tracking-[-0.006em]" : "text-[14.5px] leading-5 tracking-[-0.015em]")}>
            {heading ?? copy[variant].heading}
          </H>
          <p className={cn("text-pretty text-fg-3", sm ? "text-[12px] leading-[17px]" : "text-[12.5px] leading-[19px]")}>{description ?? copy[variant].description}</p>
        </div>
      </div>

      {(rows.length > 0 || reference) && (
        <dl className="divide-y divide-line rounded-lg border border-line bg-raised text-[12.5px]">
          {rows.map(([term, value]) => (
            <div key={term} className="flex min-h-8 items-baseline gap-3 px-2.5 py-1.5">
              <dt className="w-[76px] shrink-0 text-[12px] text-fg-3">{term}</dt>
              <dd className="min-w-0 flex-1 break-words leading-[18px] text-fg">{value}</dd>
            </div>
          ))}
          {reference && (
            <div className="flex min-h-8 items-center gap-3 py-0.5 pl-2.5 pr-1">
              <dt className="w-[76px] shrink-0 text-[12px] text-fg-3">Reference</dt>
              <dd className="flex min-w-0 flex-1 items-center justify-between gap-2">
                <span className="min-w-0 select-all break-all py-1 font-mono text-[12px] leading-[17px] tracking-[0.01em] text-fg">{reference}</span>
                <CopyButton value={reference} iconOnly variant="ghost" size="sm" label="Copy reference" />
              </dd>
            </div>
          )}
        </dl>
      )}

      {asking && (
        <RequestFlow
          status={request}
          setStatus={setRequest}
          onRequestAccess={onRequestAccess}
          min={minJustification}
          when={when}
          stamp={setSentAt}
          grantor={grantor}
          deniedReason={deniedReason}
        />
      )}

      {(children != null || (variant === "locked" && onUnlock)) && (
        <div className="flex flex-wrap items-center gap-2 max-sm:*:flex-1">
          {variant === "locked" && onUnlock && (
            <button type="button" onClick={onUnlock} className={cn(button, primary)}>
              {unlockLabel}
            </button>
          )}
          {children}
        </div>
      )}
    </section>
  );
}

function RequestFlow({
  status,
  setStatus,
  onRequestAccess,
  min,
  when,
  stamp,
  grantor,
  deniedReason,
}: {
  status: AccessRequestStatus;
  setStatus: (s: AccessRequestStatus) => void;
  onRequestAccess?: (justification: string) => void | Promise<unknown>;
  min: number;
  when: string | null;
  stamp: (iso: string) => void;
  grantor?: React.ReactNode;
  deniedReason?: React.ReactNode;
}) {
  const fieldId = useId();
  const hintId = useId();
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const missing = Math.max(0, min - text.trim().length);
  const pending = status === "pending";

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (missing > 0) {
      // Say what is short and put them back in the field, rather than a button that silently does nothing.
      setTouched(true);
      fieldRef.current?.focus();
      return;
    }
    setError(null);
    const result = onRequestAccess?.(text.trim());
    stamp(new Date().toISOString());
    if (!(result instanceof Promise)) return setStatus("submitted");
    setStatus("pending");
    try {
      await result;
      setStatus("submitted");
    } catch {
      setStatus("idle");
      setError("Couldn’t send the request. Your text is still here; try again.");
    }
  };

  if (status === "submitted")
    return (
      <p role="status" className="rounded-lg bg-hover px-2.5 py-2 text-[12.5px] leading-[18px] text-fg-2">
        <span className="font-medium text-fg">Request sent{when ? <span className="tabular"> at {when.slice(11, 16)}Z</span> : null}.</span>{" "}
        {grantor != null ? <>{grantor} will decide. </> : null}You’ll be told here when it changes.
      </p>
    );

  if (status === "denied")
    return (
      <div className="flex flex-col gap-3">
        <p role="status" className="flex gap-2 rounded-lg bg-danger-soft px-2.5 py-2 text-[12.5px] leading-[18px] text-danger">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" aria-hidden className="mt-px shrink-0">
            <circle cx="8" cy="8" r="5.75" />
            <path d="m6 6 4 4M10 6l-4 4" />
          </svg>
          <span>
            <span className="font-medium">Request denied.</span> {deniedReason}
          </span>
        </p>
        <div>
          <button type="button" onClick={() => setStatus("idle")} className={cn(button, secondary)}>
            Request again
          </button>
        </div>
      </div>
    );

  const invalid = touched && missing > 0;
  return (
    <form onSubmit={send} noValidate className="flex flex-col gap-2">
      <label htmlFor={fieldId} className="text-[12.5px] font-medium text-fg">
        Why you need access
      </label>
      <textarea
        ref={fieldRef}
        id={fieldId}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => text && setTouched(true)}
        readOnly={pending}
        rows={3}
        aria-invalid={invalid || undefined}
        aria-describedby={hintId}
        placeholder="The task, and what you need from this record"
        className={cn(
          "min-h-[72px] w-full resize-y rounded-lg border bg-raised px-2.5 py-2 text-base leading-[1.45] text-fg shadow-[var(--shadow)] outline-none placeholder:text-fg-4 sm:text-[13px]",
          "transition-[border-color,box-shadow] duration-150 ease-out-quart focus:ring-3 focus:ring-fg/8 read-only:opacity-60",
          invalid ? "border-danger focus:border-danger" : "border-line-2 hover:border-fg-4 focus:border-fg-3",
        )}
      />
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p id={hintId} role={error ? "alert" : undefined} className={cn("tabular min-w-0 text-[12px] leading-4", error || invalid ? "text-danger" : "text-fg-3")}>
          {error ?? (missing > 0 ? `${missing} more ${missing === 1 ? "character" : "characters"} needed` : "Sent to the owner with your name")}
        </p>
        <button type="submit" aria-busy={pending || undefined} className={cn(button, primary, "ml-auto")}>
          <span className="grid">
            <span aria-hidden className="invisible col-start-1 row-start-1">Request access</span>
            <span aria-hidden className="invisible col-start-1 row-start-1">Sending…</span>
            <span className="col-start-1 row-start-1">{pending ? "Sending…" : "Request access"}</span>
          </span>
        </button>
      </div>
    </form>
  );
}

// One 16px glyph per variant. The lock's shackle draws shut as the state arrives; a sent request ticks.
function Glyph({ variant, done }: { variant: RestrictedVariant; done: boolean }) {
  const reduce = useReducedMotion();
  const draw = (delay: number, duration = 0.3) => ({
    initial: { pathLength: 0 },
    animate: { pathLength: 1 },
    transition: reduce ? { duration: 0 } : { duration, ease: ease.out, delay },
  });
  const props = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (done)
    return (
      <svg {...props} className="text-success">
        <motion.path d="M3.5 8.5 6.5 11.5 12.5 4.5" {...draw(0.05)} />
      </svg>
    );
  if (variant === "export-controlled")
    return (
      <svg {...props}>
        <circle cx="8" cy="8" r="5.75" />
        <path d="M2.25 8h11.5M8 2.25c1.6 1.6 2.4 3.5 2.4 5.75S9.6 12.15 8 13.75C6.4 12.15 5.6 10.25 5.6 8S6.4 3.85 8 2.25z" opacity={0.45} />
        <motion.path d="M3.9 3.9l8.2 8.2" {...draw(0.2)} />
      </svg>
    );
  if (variant === "unauthorized")
    return (
      <svg {...props}>
        <path d="M8 2.25 12.75 4v3.6c0 2.9-1.9 5-4.75 6.15C5.15 12.6 3.25 10.5 3.25 7.6V4z" />
        <motion.path d="m6.4 6.4 3.2 3.2M9.6 6.4 6.4 9.6" {...draw(0.2)} />
      </svg>
    );
  return (
    <svg {...props}>
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
      <motion.path d="M10.5 7V5.25a2.5 2.5 0 0 0-5 0V7" {...draw(0.15, 0.36)} />
      {variant === "need-to-know" && <circle cx="8" cy="10.25" r=".7" fill="currentColor" stroke="none" />}
    </svg>
  );
}

export type RestrictedOverlayProps = Omit<RestrictedStateProps, "size"> & {
  /** While true the children are not rendered at all. A blur can be removed in dev tools; an absent node cannot. */
  restricted: boolean;
  /** Keeps the region's footprint while its content is withheld. */
  minHeight?: number | string;
  /** Class for the wrapper around the region. */
  wrapperClassName?: string;
  /** The state's own action slot, since children here are the protected content. */
  action?: React.ReactNode;
};

/** Covers a region of a page: the restricted state in the content's place, and the content only once allowed. */
export function RestrictedOverlay({ restricted, minHeight = 220, wrapperClassName, action, children, ...state }: RestrictedOverlayProps) {
  const reduce = useReducedMotion();
  return (
    <div data-restricted={restricted || undefined} className={cn("relative min-w-0", wrapperClassName)} style={restricted ? { minHeight } : undefined}>
      <AnimatePresence initial={false} mode="popLayout">
        {restricted ? (
          <motion.div
            key="restricted"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.1 }}
            style={{ minHeight, backgroundImage: "repeating-linear-gradient(135deg, var(--color-line) 0 1px, transparent 1px 7px)" }}
            className="flex items-center justify-center rounded-xl border border-line p-2 sm:p-4"
          >
            <RestrictedState size="sm" className="rounded-xl border border-line-2 bg-frame p-3.5 shadow-pop" {...state}>
              {action}
            </RestrictedState>
          </motion.div>
        ) : (
          <motion.div key="content" initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, ease: ease.out }}>
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
