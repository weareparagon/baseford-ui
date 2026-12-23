"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { dur, ease } from "@/lib/motion";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

export type ApprovalState = "pending" | "current" | "approved" | "returned" | "rejected" | "skipped" | "delegated";
export type ApprovalDecision = "approved" | "returned" | "rejected";

export type ApprovalStepData = {
  id: string;
  /** The function signing off: "Quality", "Configuration control". Used in "waiting on …". */
  label: string;
  /** A named approver. Leave it out when a group signs. */
  approver?: string;
  /** A role or group where some of its members must sign: "any 1 of 3". */
  group?: { name: string; required: number; of: number };
  state: ApprovalState;
  decidedAt?: Date | string | number;
  /** Who decided, when it isn't the named approver: a group member or a delegate. */
  decidedBy?: string;
  /** With state "delegated": who it now waits on. */
  delegatedTo?: string;
  comment?: string;
  /** The person looking at this may decide it. Only read while the step is current. */
  canDecide?: boolean;
};

/** One step, or several that run in parallel and must all finish before the chain moves on. */
export type ApprovalStage = ApprovalStepData | ApprovalStepData[];

const asList = (stage: ApprovalStage) => (Array.isArray(stage) ? stage : [stage]);
const isOpen = (s: ApprovalState) => s === "current" || s === "delegated";
const isDone = (s: ApprovalState) => s === "approved" || s === "skipped";

function stageState(steps: ApprovalStepData[]): ApprovalState {
  const has = (s: ApprovalState) => steps.some((x) => x.state === s);
  if (has("rejected")) return "rejected";
  if (has("returned")) return "returned";
  if (has("current")) return "current";
  if (has("delegated")) return "delegated";
  if (steps.every((x) => x.state === "skipped")) return "skipped";
  if (steps.every((x) => isDone(x.state))) return "approved";
  return "pending";
}

export type ApprovalSummary = {
  done: number;
  total: number;
  status: "complete" | "waiting" | "returned" | "rejected" | "not-started";
  /** Labels of the steps the chain is waiting on, or the step that returned or rejected it. */
  on: string[];
  /** The one line: "2 of 4 · waiting on Quality". */
  text: string;
};

/** Where a chain stands, for a table cell, a badge or a notification. */
export function summarizeApproval(stages: readonly ApprovalStage[]): ApprovalSummary {
  const lists = stages.map(asList);
  const states = lists.map(stageState);
  const total = lists.length;
  const done = states.filter(isDone).length;
  const labels = (pick: (s: ApprovalStepData) => boolean) => lists.flatMap((l) => l.filter(pick).map((s) => s.label));
  const count = `${done} of ${total}`;
  if (states.includes("rejected")) {
    const on = labels((s) => s.state === "rejected");
    return { done, total, status: "rejected", on, text: `${count} · rejected by ${on.join(", ")}` };
  }
  if (states.includes("returned")) {
    const on = labels((s) => s.state === "returned");
    return { done, total, status: "returned", on, text: `${count} · returned by ${on.join(", ")}` };
  }
  if (total > 0 && done === total) return { done, total, status: "complete", on: [], text: `${count} · approved` };
  const on = labels((s) => isOpen(s.state));
  if (on.length) return { done, total, status: "waiting", on, text: `${count} · waiting on ${on.join(", ")}` };
  return { done, total, status: "not-started", on: [], text: `${count} · not started` };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// Zulu by default: the same string on the server, on every client and in every time zone.
const zulu = (d: Date) => `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS[d.getUTCMonth()]} ${d.toISOString().slice(11, 16)}Z`;
const toDate = (d: Date | string | number) => (d instanceof Date ? d : new Date(d));

const stateWord: Record<ApprovalState, string> = {
  pending: "Not started",
  current: "Waiting",
  approved: "Approved",
  returned: "Returned",
  rejected: "Rejected",
  skipped: "Skipped",
  delegated: "Delegated",
};
const stateTone: Record<ApprovalState, string> = {
  pending: "text-fg-4",
  current: "text-fg",
  approved: "text-success",
  returned: "text-warning",
  rejected: "text-danger",
  skipped: "text-fg-4",
  delegated: "text-fg-2",
};

const focusRing = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";

/* ------------------------------------------------------------------ */
/* The optimistic model                                                */
/* ------------------------------------------------------------------ */

type Failure = { id: string; decision: ApprovalDecision; comment: string };

export type UseApprovalChainOptions = {
  stages: ApprovalStage[];
  /** Record the decision. Return a promise; if it rejects, the step goes back to waiting with the comment intact. */
  onDecide?: (step: ApprovalStepData, decision: ApprovalDecision, comment: string) => void | Promise<void>;
  /** Shown as "by …" on a decision made here, until the server's version arrives. */
  viewer?: string;
};

/**
 * Decisions land on screen at once and are undone if recording them fails. An
 * optimistic decision only covers a step the props still call current, so the
 * moment the server's version of the chain arrives, it wins.
 */
export function useApprovalChain({ stages, onDecide, viewer }: UseApprovalChainOptions) {
  const [optimistic, setOptimistic] = useState<Record<string, Partial<ApprovalStepData>>>({});
  const [saving, setSaving] = useState<string[]>([]);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const resolved = useMemo(() => {
    const patchFor = (step: ApprovalStepData) => (step.state === "current" ? optimistic[step.id] : undefined);
    const touched = stages.some((stage) => asList(stage).some((step) => patchFor(step)));
    const lists = stages.map((stage) =>
      asList(stage).map((step) => {
        const patch = patchFor(step);
        return patch ? { ...step, ...patch } : step;
      }),
    );
    // An approval that finishes its stage hands the chain to the next one without waiting for the server.
    const states = lists.map(stageState);
    if (touched && !states.some((s) => isOpen(s) || s === "rejected" || s === "returned")) {
      const next = states.indexOf("pending");
      if (next >= 0) lists[next] = lists[next].map((s) => (s.state === "pending" ? { ...s, state: "current" as const } : s));
    }
    return lists;
  }, [stages, optimistic]);

  const drop = (id: string) =>
    setOptimistic((o) => {
      const next = { ...o };
      delete next[id];
      return next;
    });

  const decide = async (step: ApprovalStepData, decision: ApprovalDecision, comment: string) => {
    setFailure(null);
    setOptimistic((o) => ({ ...o, [step.id]: { state: decision, decidedAt: new Date(), decidedBy: viewer, comment: comment || undefined } }));
    setSaving((s) => [...s, step.id]);
    setAnnouncement(`${step.label}: ${stateWord[decision].toLowerCase()}`);
    try {
      await onDecide?.(step, decision, comment);
    } catch {
      drop(step.id);
      setFailure({ id: step.id, decision, comment });
      setAnnouncement(`${step.label}: the decision could not be recorded and was undone`);
    } finally {
      setSaving((s) => s.filter((id) => id !== step.id));
    }
  };

  return { stages: resolved, summary: summarizeApproval(resolved), decide, saving, failure, announcement, decidedHere: Object.keys(optimistic) };
}

/* ------------------------------------------------------------------ */
/* ApprovalChain                                                       */
/* ------------------------------------------------------------------ */

export type ApprovalChainProps = Omit<React.ComponentProps<"div">, "children"> &
  UseApprovalChainOptions & {
    /** "compact" is the one-line form for a table cell. */
    variant?: "full" | "compact";
    /** Names the list for assistive tech, e.g. "Sign-offs for ECO-2291". */
    label?: string;
    /** Formats decision times. Defaults to day, month and Zulu time. */
    formatTime?: (date: Date) => string;
    /** Decisions that need a comment before they can be sent. */
    requireComment?: ApprovalDecision[];
  };

export function ApprovalChain({ stages: stagesProp, onDecide, viewer, variant = "full", label = "Approval chain", formatTime = zulu, requireComment, className, ...rest }: ApprovalChainProps) {
  const chain = useApprovalChain({ stages: stagesProp, onDecide, viewer });

  if (variant === "compact") return <ApprovalChainSummary stages={chain.stages} className={className} {...rest} />;

  return (
    <div data-status={chain.summary.status} className={cn("@container min-w-0", className)} {...rest}>
      <ol aria-label={label} className="flex flex-col">
        {chain.stages.map((steps, i) => {
          const state = stageState(steps);
          const last = i === chain.stages.length - 1;
          const parallel = steps.length > 1;
          const body = (step: ApprovalStepData) => (
            <ApprovalStep
              key={step.id}
              step={step}
              marker={parallel}
              saving={chain.saving.includes(step.id)}
              fresh={chain.decidedHere.includes(step.id)}
              formatTime={formatTime}
              actions={
                step.state === "current" && step.canDecide ? (
                  <ApprovalActions
                    key={chain.failure?.id === step.id ? "retry" : "fresh"}
                    onDecide={(decision, comment) => chain.decide(step, decision, comment)}
                    requireComment={requireComment}
                    defaultDecision={chain.failure?.id === step.id ? chain.failure.decision : undefined}
                    defaultComment={chain.failure?.id === step.id ? chain.failure.comment : undefined}
                    error={chain.failure?.id === step.id ? "Couldn’t record your decision, so nothing changed. Check the connection and send it again." : undefined}
                  />
                ) : null
              }
            />
          );
          return (
            <li key={steps.map((s) => s.id).join("+")} data-state={state} aria-current={isOpen(state) ? "step" : undefined} className={cn("relative grid grid-cols-[20px_minmax(0,1fr)] gap-x-3", !last && "pb-5")}>
              <span className="relative flex justify-center">
                <Node state={state} draw={steps.some((s) => chain.decidedHere.includes(s.id))} />
                {!last && (
                  // The track is always there; the fill runs down it when this stage completes.
                  <span aria-hidden className="absolute -bottom-5 top-[23px] w-px bg-line-2">
                    <span
                      data-filled={isDone(state) || undefined}
                      className="absolute inset-0 origin-top scale-y-0 bg-fg-2 transition-[scale] duration-200 ease-out-expo data-filled:scale-y-100 motion-reduce:transition-none"
                    />
                  </span>
                )}
              </span>
              {parallel ? (
                <div className="min-w-0">
                  <p className="flex h-5 items-center font-mono text-2xs uppercase tracking-[0.08em] text-fg-3">
                    In parallel · all {steps.length} required
                  </p>
                  <ul className="mt-1.5 grid grid-cols-2 gap-2 @max-[20rem]:grid-cols-1">
                    {steps.map((step) => (
                      <li key={step.id} className="min-w-0 rounded-lg border border-line bg-raised px-2.5 py-2">
                        {body(step)}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                body(steps[0])
              )}
            </li>
          );
        })}
      </ol>
      <span role="status" aria-live="polite" className="sr-only">
        {chain.announcement}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ApprovalStep                                                        */
/* ------------------------------------------------------------------ */

export type ApprovalStepProps = Omit<React.ComponentProps<"div">, "children"> & {
  step: ApprovalStepData;
  /** Draw the state glyph beside the label, for steps that don't sit on the rail. */
  marker?: boolean;
  /** The decision is on screen but not yet recorded. */
  saving?: boolean;
  /** The state was just set by the viewer: the tick draws instead of simply being there. */
  fresh?: boolean;
  formatTime?: (date: Date) => string;
  /** Rendered under the step: usually ApprovalActions while it is the viewer's turn. */
  actions?: React.ReactNode;
};

export function ApprovalStep({ step, marker = false, saving = false, fresh = false, formatTime = zulu, actions, className, ...rest }: ApprovalStepProps) {
  const who = step.approver ?? (step.group ? `Any ${step.group.required} of ${step.group.of} · ${step.group.name}` : undefined);
  const decided = step.state === "approved" || step.state === "returned" || step.state === "rejected";
  return (
    <div data-state={step.state} className={cn("min-w-0", className)} {...rest}>
      <div className="flex min-h-5 items-start gap-2">
        {marker && (
          <span className="flex h-5 items-center">
            <Node state={step.state} small draw={fresh} />
          </span>
        )}
        <span className={cn("min-w-0 flex-1 text-[13px] font-medium leading-5", step.state === "pending" || step.state === "skipped" ? "text-fg-2" : "text-fg")}>{step.label}</span>
        {/* On the rail the word sits opposite the label; in a parallel card it leads the line below, so the label never truncates. */}
        {!marker && <span className={cn("shrink-0 text-[12px] leading-5", stateTone[step.state])}>{stateWord[step.state]}</span>}
      </div>
      {who && (
        <p className="text-[12.5px] leading-[18px] text-fg-3">
          {who}
          {step.state === "delegated" && step.delegatedTo && <span className="text-fg-2"> → {step.delegatedTo}</span>}
        </p>
      )}
      {(marker || (decided && (step.decidedAt != null || step.decidedBy))) && (
        <p className="text-[12px] leading-[18px] text-fg-3 tabular">
          {marker && (
            <span className={stateTone[step.state]}>
              {stateWord[step.state]}
              {decided && (step.decidedAt != null || step.decidedBy) ? " · " : ""}
            </span>
          )}
          {decided && step.decidedBy && step.decidedBy !== step.approver && <>by {step.decidedBy} · </>}
          {decided && step.decidedAt != null && <time dateTime={toDate(step.decidedAt).toISOString()}>{formatTime(toDate(step.decidedAt))}</time>}
          {saving && <span className="text-fg-4"> · recording</span>}
        </p>
      )}
      {step.comment && (
        <blockquote className="mt-1.5 border-l border-line-2 pl-2.5 text-[12.5px] leading-[18px] text-pretty text-fg-2">{step.comment}</blockquote>
      )}
      {actions}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ApprovalActions                                                     */
/* ------------------------------------------------------------------ */

export type ApprovalActionsProps = Omit<React.ComponentProps<"div">, "children"> & {
  onDecide: (decision: ApprovalDecision, comment: string) => void;
  /** Decisions that open the comment field and won't send without one. */
  requireComment?: ApprovalDecision[];
  /** Start with the comment field open on this decision, e.g. after a failed send. */
  defaultDecision?: ApprovalDecision;
  defaultComment?: string;
  /** What went wrong last time, shown above the buttons and announced. */
  error?: React.ReactNode;
  disabled?: boolean;
  labels?: Partial<Record<ApprovalDecision, string>>;
};

const confirmWord: Record<ApprovalDecision, string> = { approved: "Approve", returned: "Return for changes", rejected: "Reject" };
const reasonWord: Record<ApprovalDecision, string> = { approved: "Comment", returned: "What needs to change", rejected: "Reason for rejecting" };

export function ApprovalActions({ onDecide, requireComment = ["returned", "rejected"], defaultDecision, defaultComment = "", error, disabled = false, labels, className, ...rest }: ApprovalActionsProps) {
  const needs = (d: ApprovalDecision) => requireComment.includes(d);
  const [mode, setMode] = useState<ApprovalDecision | null>(defaultDecision && needs(defaultDecision) ? defaultDecision : null);
  const [comment, setComment] = useState(defaultComment);
  const [invalid, setInvalid] = useState(false);
  const reduce = useReducedMotion();
  const field = useRef<HTMLTextAreaElement>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const uid = useId();
  const name = { approved: "Approve", returned: "Return", rejected: "Reject", ...labels };

  const pick = (d: ApprovalDecision, el: HTMLButtonElement) => {
    if (!needs(d)) return onDecide(d, "");
    opener.current = el;
    setInvalid(false);
    setMode(mode === d ? null : d);
  };
  const cancel = () => {
    setMode(null);
    setInvalid(false);
    opener.current?.focus();
  };
  const send = () => {
    if (!mode) return;
    if (!comment.trim()) {
      setInvalid(true);
      field.current?.focus();
      return;
    }
    onDecide(mode, comment.trim());
  };

  // The field takes focus when it opens, so the reason can be typed straight away.
  useEffect(() => {
    if (mode && opener.current) field.current?.focus({ preventScroll: true });
  }, [mode]);

  return (
    <div data-mode={mode ?? "idle"} className={cn("mt-2.5 min-w-0", className)} {...rest}>
      {error && (
        <p role="alert" className="mb-2 flex items-start gap-1.5 text-[12px] leading-[18px] text-danger">
          <svg width={14} height={14} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" aria-hidden className="mt-0.5 shrink-0">
            <circle cx="8" cy="8" r="5.75" />
            <path d="M8 5v3.5" />
            <circle cx="8" cy="10.9" r=".6" fill="currentColor" stroke="none" />
          </svg>
          <span className="min-w-0 text-pretty">{error}</span>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-1.5">
        <button type="button" disabled={disabled} onClick={(e) => pick("approved", e.currentTarget)} className={cn(button, "bg-fg text-frame hover:bg-fg/90")}>
          {name.approved}
        </button>
        {(["returned", "rejected"] as const).map((d) => (
          <button
            key={d}
            type="button"
            disabled={disabled}
            aria-expanded={needs(d) ? mode === d : undefined}
            aria-controls={needs(d) && mode === d ? `${uid}-panel` : undefined}
            onClick={(e) => pick(d, e.currentTarget)}
            className={cn(
              button,
              "border border-line-2 bg-raised shadow-[var(--shadow)] hover:border-fg-4 hover:bg-hover aria-expanded:border-fg-3 aria-expanded:bg-hover",
              d === "rejected" ? "text-danger" : "text-fg",
            )}
          >
            {name[d]}
          </button>
        ))}
      </div>
      <AnimatePresence initial={false}>
        {mode && (
          <motion.div
            key="panel"
            id={`${uid}-panel`}
            initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0.08 } } : { height: 0, opacity: 0, transition: { duration: dur.menu, ease: ease.out } }}
            transition={{ duration: dur.indicator, ease: ease.out }}
            // Room for the focus halo, which the clip would otherwise cut.
            className="-mx-1 overflow-hidden px-1"
          >
            <form
              noValidate
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  cancel();
                } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  send();
                }
              }}
              className="flex flex-col gap-1.5 pb-1 pt-2.5"
            >
              <label htmlFor={`${uid}-comment`} className="text-[12px] text-fg-2">
                {reasonWord[mode]} <span className="text-fg-4">(required)</span>
              </label>
              <textarea
                ref={field}
                id={`${uid}-comment`}
                rows={2}
                required
                value={comment}
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? `${uid}-error` : undefined}
                onChange={(e) => {
                  setComment(e.target.value);
                  if (invalid && e.target.value.trim()) setInvalid(false);
                }}
                className={cn(
                  "min-h-[56px] w-full resize-y rounded-lg border bg-raised px-2.5 py-1.5 text-base leading-5 text-fg outline-none placeholder:text-fg-4 sm:text-[13px]",
                  "transition-[border-color,box-shadow] duration-150 focus:ring-2",
                  invalid ? "border-danger focus:ring-danger/15" : "border-line-2 focus:border-fg-4 focus:ring-fg/10",
                )}
              />
              {invalid && (
                <p id={`${uid}-error`} className="text-[12px] leading-4 text-danger">
                  {mode === "returned" ? "Say what needs to change before returning it." : "Give a reason before rejecting it."}
                </p>
              )}
              <div className="flex items-center justify-end gap-1.5 pt-0.5">
                <button type="button" onClick={cancel} className={cn(button, "text-fg-2 hover:bg-hover hover:text-fg")}>
                  Cancel
                </button>
                <button type="submit" className={cn(button, mode === "rejected" ? "bg-danger text-frame hover:bg-danger/90" : "bg-fg text-frame hover:bg-fg/90")}>
                  {confirmWord[mode]}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const button = cn(
  "relative inline-flex h-7 shrink-0 select-none items-center justify-center rounded-md px-2.5 text-[12.5px] font-medium",
  "transition-[background-color,border-color,color,scale] duration-150 active:scale-[0.97] active:duration-75",
  "disabled:pointer-events-none disabled:opacity-50",
  "before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
  focusRing,
);

/* ------------------------------------------------------------------ */
/* ApprovalChainSummary                                                */
/* ------------------------------------------------------------------ */

export type ApprovalChainSummaryProps = Omit<React.ComponentProps<"div">, "children"> & { stages: ApprovalStage[] };

/** The chain on one line: a pip per stage and "2 of 4 · waiting on Quality". */
export function ApprovalChainSummary({ stages, className, ...rest }: ApprovalChainSummaryProps) {
  const summary = summarizeApproval(stages);
  const states = stages.map((s) => stageState(asList(s)));
  return (
    <div data-status={summary.status} className={cn("flex min-w-0 items-center gap-2 text-[12.5px] leading-5", className)} {...rest}>
      <span aria-hidden className="flex shrink-0 items-center gap-0.5">
        {states.map((s, i) => (
          <span
            key={i}
            className={cn(
              "h-1.5 w-2.5 rounded-[1px] transition-colors duration-150",
              isDone(s) ? "bg-fg-2" : s === "rejected" ? "bg-danger" : s === "returned" ? "bg-warning" : isOpen(s) ? "bg-signal" : "bg-line-2",
            )}
          />
        ))}
      </span>
      <span className="min-w-0 truncate text-fg-2">
        <span className="text-fg tabular">
          {summary.done} of {summary.total}
        </span>
        <span className={cn(summary.status === "rejected" ? "text-danger" : summary.status === "returned" ? "text-warning" : summary.status === "complete" ? "text-success" : "text-fg-3")}>
          {summary.text.slice(`${summary.done} of ${summary.total}`.length)}
        </span>
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* The node                                                            */
/* ------------------------------------------------------------------ */

/** One shape per state, so the chain reads without color: tick, ring, turn-back, cross, dashes, hand-off. */
function Node({ state, small = false, draw = false }: { state: ApprovalState; small?: boolean; draw?: boolean }) {
  return (
    <span
      aria-hidden
      data-state={state}
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full border transition-[background-color,border-color,color] duration-150",
        small ? "size-4" : "size-5",
        state === "approved" && "border-fg bg-fg text-frame",
        state === "current" && "border-signal bg-signal-soft",
        state === "pending" && "border-line-2 bg-frame",
        state === "skipped" && "border-dashed border-fg-4 bg-frame text-fg-4",
        state === "delegated" && "border-fg-3 bg-frame text-fg-2",
        state === "returned" && "border-warning bg-warning-soft text-warning",
        state === "rejected" && "border-danger bg-danger-soft text-danger",
      )}
    >
      {state === "current" && <span className={cn("rounded-full bg-signal", small ? "size-1.5" : "size-2")} />}
      {state !== "current" && state !== "pending" && (
        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={small ? 1.9 : 1.7} strokeLinecap="round" strokeLinejoin="round" className={small ? "size-3" : "size-3.5"}>
          {state === "approved" && (
            // A tick the viewer just caused draws itself; ticks that were already there are simply there.
            <path d="M4 8.4 6.9 11.2 12 5" pathLength={1} strokeDasharray={1} className={cn("[stroke-dashoffset:0]", draw && "transition-[stroke-dashoffset] duration-200 ease-out-expo starting:[stroke-dashoffset:1] motion-reduce:transition-none")} />
          )}
          {state === "returned" && <path d="M6 5.25h3.75a2.75 2.75 0 0 1 0 5.5H7M6 5.25l2-2M6 5.25l2 2" />}
          {state === "rejected" && <path d="m5 5 6 6M11 5l-6 6" />}
          {state === "skipped" && <path d="m4.5 5 3 3-3 3M8.5 5l3 3-3 3" />}
          {state === "delegated" && <path d="M5 11 11 5M6.5 5H11v4.5" />}
        </svg>
      )}
    </span>
  );
}
