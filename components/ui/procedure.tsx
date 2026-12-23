"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";
import NumberFlow from "@/lib/number";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Model
 * -----------------------------------------------------------------------------------------------*/

export type ProcedureCalloutKind = "warning" | "caution" | "note";

export type ProcedureStepInput =
  /** Do it, then confirm. */
  | { type: "confirm"; label?: string }
  /** Record a measurement. Outside `min`–`max` it is flagged and needs a note. */
  | { type: "reading"; label: string; unit: string; min?: number; max?: number; precision?: number }
  /** Pass, fail or not applicable. A fail needs a note. */
  | { type: "check"; label?: string };

export type ProcedureStepDef = {
  id: string;
  /** The instruction, written as an action. */
  title: string;
  detail?: string;
  /** Warnings and cautions must be acknowledged before the step's input unlocks; notes are only shown. */
  callouts?: { kind: ProcedureCalloutKind; text: string }[];
  /** Defaults to a confirmation. */
  input?: ProcedureStepInput;
  /** Allows "Skip with reason". Steps that cannot be skipped never show the option. */
  skippable?: boolean;
};

export type ProcedureResult = "pass" | "fail" | "na";

export type ProcedureRecord = {
  status: "done" | "skipped";
  result?: ProcedureResult;
  value?: number;
  outOfTolerance?: boolean;
  /** The note on a fail or an out-of-tolerance reading, or the reason for a skip. */
  note?: string;
  initials: string;
  /** Epoch milliseconds. */
  at: number;
};
export type ProcedureRecords = Record<string, ProcedureRecord>;

export type ProcedureException = { step: ProcedureStepDef; index: number; record: ProcedureRecord; kind: "failed" | "out-of-tolerance" | "skipped" };

const outside = (input: ProcedureStepInput | undefined, value: number) =>
  input?.type === "reading" && ((input.min != null && value < input.min) || (input.max != null && value > input.max));

export type UseProcedureOptions = {
  steps: ProcedureStepDef[];
  /** Who is signing each step. */
  initials: string;
  records?: ProcedureRecords;
  defaultRecords?: ProcedureRecords;
  onRecordsChange?: (records: ProcedureRecords) => void;
  held?: boolean;
  defaultHeld?: boolean;
  onHeldChange?: (held: boolean) => void;
};

/**
 * The procedure's rules without its markup: strict order, one current step, stamped records,
 * hold and resume, and the list of exceptions. `complete` and `skip` refuse anything out of turn.
 */
export function useProcedure({ steps, initials, records: recordsProp, defaultRecords, onRecordsChange, held: heldProp, defaultHeld = false, onHeldChange }: UseProcedureOptions) {
  const [records, setRecords] = useControllableState<ProcedureRecords>({ value: recordsProp, defaultValue: defaultRecords ?? {}, onChange: onRecordsChange });
  const [held, setHeld] = useControllableState<boolean>({ value: heldProp, defaultValue: defaultHeld, onChange: onHeldChange });

  const firstOpen = steps.findIndex((s) => !records[s.id]);
  const currentIndex = firstOpen === -1 ? steps.length : firstOpen;
  const finished = currentIndex === steps.length;
  const exceptions = useMemo(() => {
    const list: ProcedureException[] = [];
    steps.forEach((step, index) => {
      const record = records[step.id];
      if (!record) return;
      if (record.status === "skipped") list.push({ step, index, record, kind: "skipped" });
      else if (record.result === "fail") list.push({ step, index, record, kind: "failed" });
      else if (record.outOfTolerance) list.push({ step, index, record, kind: "out-of-tolerance" });
    });
    return list;
  }, [steps, records]);

  const stamp = (id: string, record: Omit<ProcedureRecord, "initials" | "at">) => {
    if (held || steps[currentIndex]?.id !== id) return false;
    setRecords({ ...records, [id]: { ...record, initials, at: Date.now() } });
    return true;
  };

  return {
    steps,
    records,
    held,
    currentIndex,
    current: steps[currentIndex] as ProcedureStepDef | undefined,
    finished,
    exceptions,
    /** Signs the current step. Returns false when it is not that step's turn or the procedure is held. */
    complete: (id: string, entry: { result?: ProcedureResult; value?: number; note?: string } = {}) => {
      const step = steps.find((s) => s.id === id);
      return stamp(id, { status: "done", ...entry, outOfTolerance: entry.value != null && outside(step?.input, entry.value) ? true : undefined });
    },
    skip: (id: string, reason: string) => (steps.find((s) => s.id === id)?.skippable && reason.trim() ? stamp(id, { status: "skipped", note: reason.trim() }) : false),
    hold: () => setHeld(true),
    resume: () => setHeld(false),
  };
}

type Ctx = ReturnType<typeof useProcedure> & { formatTime: (at: number) => string; baseId: string };
const ProcedureContext = createContext<Ctx | null>(null);
const useCtx = () => {
  const ctx = useContext(ProcedureContext);
  if (!ctx) throw new Error("ProcedureStep must be used inside <Procedure>");
  return ctx;
};

/* -------------------------------------------------------------------------------------------------
 * Small parts
 * -----------------------------------------------------------------------------------------------*/

const focusRing = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";
const primaryButton = cn(
  "inline-flex h-8 select-none items-center justify-center rounded-lg bg-fg px-3 text-[12.5px] font-medium text-frame",
  "transition-[background-color,scale,opacity] duration-150 ease-out hover:bg-fg/90 active:scale-[0.97] active:duration-75 disabled:pointer-events-none disabled:opacity-40",
  focusRing,
);
const quietButton = cn(
  "inline-flex h-8 select-none items-center justify-center rounded-lg px-2.5 text-[12.5px] font-medium text-fg-2",
  "transition-[background-color,color,scale,opacity] duration-150 ease-out hover:bg-hover hover:text-fg active:scale-[0.97] active:duration-75 disabled:pointer-events-none disabled:opacity-40",
  focusRing,
);
const textInput = cn(
  "w-full min-w-0 rounded-lg border border-line-2 bg-raised px-2.5 text-base text-fg shadow-[var(--shadow)] outline-none placeholder:text-fg-4 sm:text-[13px]",
  "transition-[border-color,box-shadow] duration-150 ease-out hover:border-fg-4 focus:border-fg-3 focus:ring-3 focus:ring-fg/8",
  "aria-invalid:border-danger/70 aria-invalid:focus:border-danger aria-invalid:focus:ring-danger/15 disabled:cursor-not-allowed disabled:opacity-50",
);

const svg = { width: 14, height: 14, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, className: "shrink-0" };

/* -------------------------------------------------------------------------------------------------
 * Callout
 * -----------------------------------------------------------------------------------------------*/

const calloutStyle: Record<ProcedureCalloutKind, { word: string; box: string; tone: string }> = {
  warning: { word: "Warning", box: "border-danger/50 bg-danger-soft", tone: "text-danger" },
  caution: { word: "Caution", box: "border-warning/50 bg-warning-soft", tone: "text-warning" },
  note: { word: "Note", box: "border-line-2 bg-fg/[0.03]", tone: "text-fg-2" },
};

export type ProcedureCalloutProps = React.ComponentProps<"div"> & {
  /** Warning: risk to people. Caution: risk to equipment. Note: something worth knowing. Each has its own shape and word. */
  kind?: ProcedureCalloutKind;
  /** Pass to ask for an acknowledgement. Without it the callout is only shown. */
  onAcknowledge?: () => void;
  acknowledged?: boolean;
  /** Replaces the word: "Danger", "Advertencia". */
  label?: string;
  disabled?: boolean;
};

export function ProcedureCallout({ kind = "note", onAcknowledge, acknowledged = false, label, disabled, className, children, ...rest }: ProcedureCalloutProps) {
  const style = calloutStyle[kind];
  const reduce = useReducedMotion();
  return (
    <div
      role={kind === "note" ? "note" : "group"}
      aria-label={kind === "note" ? undefined : (label ?? style.word)}
      data-kind={kind}
      data-acknowledged={acknowledged || undefined}
      className={cn("flex min-w-0 flex-col gap-1.5 rounded-lg border px-2.5 py-2 sm:flex-row sm:items-start sm:gap-3", style.box, className)}
      {...rest}
    >
      <div className="flex min-w-0 flex-1 gap-2">
        <span className={cn("mt-[3px]", style.tone)}>
          {kind === "warning" ? (
            <svg {...svg}>
              <path d="M7.1 2.9a1 1 0 0 1 1.8 0l5 9.1a1 1 0 0 1-.9 1.5H3a1 1 0 0 1-.9-1.5z" />
              <path d="M8 6.25v3M8 11.2v.05" />
            </svg>
          ) : kind === "caution" ? (
            <svg {...svg}>
              <path d="M8 1.75 14.25 8 8 14.25 1.75 8z" />
              <path d="M8 5.25v3M8 10.5v.05" />
            </svg>
          ) : (
            <svg {...svg}>
              <circle cx="8" cy="8" r="5.75" />
              <path d="M8 7.25v3.5M8 5.1v.05" />
            </svg>
          )}
        </span>
        <p className="min-w-0 text-pretty text-[12.5px] leading-5 text-fg">
          <strong className={cn("mr-1.5 font-semibold", style.tone)}>{label ?? style.word}</strong>
          {children}
        </p>
      </div>
      {onAcknowledge && (
        <button
          type="button"
          aria-pressed={acknowledged}
          disabled={disabled || acknowledged}
          onClick={onAcknowledge}
          className={cn(
            "relative ml-[22px] inline-flex h-7 shrink-0 select-none items-center gap-1.5 self-start rounded-md border px-2 text-[12px] font-medium sm:ml-0",
            "transition-[background-color,border-color,color,scale] duration-150 ease-out active:scale-[0.97] active:duration-75",
            "before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
            acknowledged ? "border-transparent text-fg-2" : "border-line-2 bg-raised text-fg shadow-[var(--shadow)] hover:border-fg-4 hover:bg-hover disabled:opacity-50",
            focusRing,
          )}
        >
          {acknowledged && (
            <svg {...svg} width={12} height={12}>
              <motion.path d="M3.5 8.5 6.5 11.5 12.5 4.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.2, ease: ease.out }} />
            </svg>
          )}
          {acknowledged ? "Acknowledged" : "Acknowledge"}
        </button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/

export type ProcedureProps = Omit<React.ComponentProps<"section">, "title" | "children"> &
  UseProcedureOptions & {
    title: React.ReactNode;
    /** The document or task-card number, set in mono beside the title. */
    reference?: string;
    /** IANA zone for the stamps. UTC stamps carry a Z. */
    timeZone?: string;
    /** Called once when the last step is signed. */
    onFinish?: (records: ProcedureRecords, exceptions: ProcedureException[]) => void;
    /** Extra content under the final summary: a release signature, a print button. */
    children?: React.ReactNode;
  };

export function Procedure({
  steps,
  initials,
  records: recordsProp,
  defaultRecords,
  onRecordsChange,
  held: heldProp,
  defaultHeld,
  onHeldChange,
  title,
  reference,
  timeZone = "UTC",
  onFinish,
  className,
  children,
  ...rest
}: ProcedureProps) {
  const baseId = useId();
  const reduce = useReducedMotion();
  const rootRef = useRef<HTMLElement>(null);
  const state = useProcedure({ steps, initials, records: recordsProp, defaultRecords, onRecordsChange, held: heldProp, defaultHeld, onHeldChange });
  const { currentIndex, finished, held, exceptions, records } = state;

  const formatTime = useMemo(() => {
    const f = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone });
    return (at: number) => `${f.format(at)}${timeZone === "UTC" ? "Z" : ""}`;
  }, [timeZone]);

  // When a step is signed, focus follows the work: to the next instruction, or to the summary at the end.
  const previous = useRef(currentIndex);
  const finish = useRef(onFinish);
  useEffect(() => {
    finish.current = onFinish;
  });
  useEffect(() => {
    if (previous.current === currentIndex) return;
    previous.current = currentIndex;
    const target = rootRef.current?.querySelector<HTMLElement>(finished ? "[data-procedure-summary]" : "[data-state=current] [data-step-title]");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" });
    if (finished) finish.current?.(records, exceptions);
  }, [currentIndex, finished, reduce, records, exceptions]);

  const done = Math.min(currentIndex, steps.length);

  return (
    <ProcedureContext.Provider value={{ ...state, formatTime, baseId }}>
      <section ref={rootRef} aria-labelledby={`${baseId}-title`} data-held={held || undefined} data-finished={finished || undefined} className={cn("relative flex w-full min-w-0 flex-col text-[13px] text-fg", className)} {...rest}>
        <header className="sticky top-0 z-(--z-sticky) flex flex-col gap-2 border-b border-line bg-frame px-3.5 pb-2.5 pt-3">
          <div className="flex min-w-0 items-start gap-3">
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h2 id={`${baseId}-title`} className="text-pretty text-[14px] font-medium leading-5 tracking-[-0.015em] text-fg">
                {title}
              </h2>
              <p className="flex min-w-0 flex-wrap items-center gap-x-2 text-[12px] leading-4 text-fg-3">
                {reference && <span className="font-mono text-[11.5px] tracking-[0.02em]">{reference}</span>}
                <span className="tabular" aria-live="polite">
                  {finished ? (
                    "Complete"
                  ) : (
                    <>
                      Step <NumberFlow value={currentIndex + 1} /> of {steps.length}
                    </>
                  )}
                </span>
                {held && (
                  <span className="inline-flex items-center gap-1 font-medium text-warning">
                    <svg {...svg} width={12} height={12}>
                      <path d="M5.5 3.5v9M10.5 3.5v9" strokeWidth={2} />
                    </svg>
                    On hold
                  </span>
                )}
              </p>
            </div>
            {!finished && (
              <button type="button" onClick={held ? state.resume : state.hold} aria-pressed={held} className={cn(quietButton, "h-7 shrink-0 border border-line-2 bg-raised px-2 text-[12px] text-fg shadow-[var(--shadow)] hover:border-fg-4")}>
                {/* Both labels share a cell, so the button keeps its width. */}
                <span className="grid">
                  <span className={cn("col-start-1 row-start-1", held && "invisible")}>Hold</span>
                  <span className={cn("col-start-1 row-start-1", !held && "invisible")}>Resume</span>
                </span>
              </button>
            )}
          </div>
          <div
            role="progressbar"
            aria-label="Steps signed"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={done}
            aria-valuetext={`${done} of ${steps.length} steps signed`}
            className="relative h-1 overflow-hidden rounded-full bg-fg/10"
          >
            <span
              className={cn("absolute inset-0 origin-left rounded-full transition-transform duration-200 ease-out-expo motion-reduce:transition-none", held ? "bg-fg-3" : "bg-fg")}
              style={{ transform: `scaleX(${steps.length ? done / steps.length : 0})` }}
            />
          </div>
        </header>

        <ol className="flex flex-col">
          {steps.map((step, index) => (
            <ProcedureStep key={step.id} step={step} index={index} />
          ))}
        </ol>

        {finished && (
          <div data-procedure-summary tabIndex={-1} className="flex flex-col gap-2 border-t border-line px-3.5 py-3 outline-none">
            <h3 className="flex items-center gap-2 text-[13px] font-medium text-fg">
              {exceptions.length ? (
                <span className="text-warning">
                  <svg {...svg}>
                    <path d="M8 1.75 14.25 8 8 14.25 1.75 8z" />
                    <path d="M8 5.25v3M8 10.5v.05" />
                  </svg>
                </span>
              ) : (
                <span className="text-success">
                  <svg {...svg}>
                    <circle cx="8" cy="8" r="5.75" />
                    <path d="m5.5 8.25 1.75 1.75 3.25-3.75" />
                  </svg>
                </span>
              )}
              {exceptions.length ? `Complete with ${exceptions.length} ${exceptions.length === 1 ? "exception" : "exceptions"}` : "Complete, no exceptions"}
            </h3>
            {exceptions.length > 0 && (
              <ul className="flex flex-col gap-1.5">
                {exceptions.map(({ step, index, record, kind }) => (
                  <li key={step.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 text-[12.5px] leading-5">
                    <span className="font-mono text-[12px] tabular text-fg-3">{String(index + 1).padStart(2, "0")}</span>
                    <span className="min-w-0 text-pretty text-fg-2">
                      <span className="font-medium text-fg">{kind === "failed" ? "Failed" : kind === "skipped" ? "Skipped" : "Out of tolerance"}</span>
                      {" · "}
                      {step.title}
                      {record.value != null && step.input?.type === "reading" && ` · ${record.value} ${step.input.unit}`}
                      {record.note && <span className="block text-fg-3">{record.note}</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {children}
          </div>
        )}
      </section>
    </ProcedureContext.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Step
 * -----------------------------------------------------------------------------------------------*/

export type ProcedureStepProps = Omit<React.ComponentProps<"li">, "children"> & {
  step: ProcedureStepDef;
  index: number;
};

const resultWord: Record<ProcedureResult, string> = { pass: "Pass", fail: "Fail", na: "N/A" };

export function ProcedureStep({ step, index, className, ...rest }: ProcedureStepProps) {
  const ctx = useCtx();
  const reduce = useReducedMotion();
  const record = ctx.records[step.id];
  // A record that was already there when the page loaded is simply shown; only a fresh signature animates.
  const [loadedWith] = useState(record);
  const fresh = !!record && record !== loadedWith && !reduce;
  const state = record ? record.status : index === ctx.currentIndex ? "current" : "locked";
  const exception = record && (record.status === "skipped" || record.result === "fail" || record.outOfTolerance);
  const titleId = `${ctx.baseId}-${step.id}`;
  const input = step.input ?? { type: "confirm" as const };
  const summary = !record
    ? null
    : record.status === "skipped"
      ? "Skipped"
      : input.type === "reading" && record.value != null
        ? `${record.value.toFixed(input.precision ?? 1)} ${input.unit}`
        : record.result
          ? resultWord[record.result]
          : null;

  return (
    <li
      data-state={state}
      data-exception={exception || undefined}
      aria-current={state === "current" ? "step" : undefined}
      className={cn("relative flex min-w-0 gap-3 border-t border-line px-3.5 first:border-t-0", state === "current" ? "py-3" : "py-2", className)}
      {...rest}
    >
      {/* The marker: a number while open, a drawn tick once signed, its own shape for a skip or a failure. */}
      <span
        aria-hidden
        className={cn(
          "mt-px grid size-5 shrink-0 place-items-center rounded-md font-mono text-[11px] tabular transition-colors duration-150",
          state === "current" && "border border-signal text-signal",
          state === "locked" && "border border-line text-fg-4",
          state === "done" && (exception ? "bg-danger-soft text-danger" : "bg-fg/[0.08] text-fg-2"),
          state === "skipped" && "border border-dashed border-line-2 text-fg-3",
        )}
      >
        {state === "done" ? (
          exception ? (
            <svg {...svg} width={12} height={12}>
              <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" />
            </svg>
          ) : (
            <svg {...svg} width={12} height={12}>
              <motion.path d="M3.5 8.5 6.5 11.5 12.5 4.5" initial={fresh ? { pathLength: 0 } : false} animate={{ pathLength: 1 }} transition={{ duration: 0.22, ease: ease.out }} />
            </svg>
          )
        ) : state === "skipped" ? (
          <svg {...svg} width={12} height={12}>
            <path d="M4 4.5 8 8l-4 3.5M9 4.5 13 8l-4 3.5" />
          </svg>
        ) : (
          index + 1
        )}
      </span>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
          <h3
            id={titleId}
            data-step-title
            tabIndex={-1}
            className={cn(
              "min-w-0 flex-1 basis-full text-[13px] leading-5 outline-none sm:basis-0",
              state === "current" ? "text-pretty font-medium text-fg" : state === "locked" ? "truncate text-fg-3" : "truncate text-fg-2",
            )}
          >
            <span className="sr-only">
              Step {index + 1}
              {state === "locked" ? ", locked" : state === "current" ? ", current" : ""}:{" "}
            </span>
            {step.title}
          </h3>
          {record && (
            <motion.p
              initial={fresh ? { opacity: 0 } : false}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15 }}
              className="flex shrink-0 items-baseline gap-2 whitespace-nowrap text-[12px] leading-5"
            >
              {summary && (
                <span className={cn("font-medium tabular", exception ? (record.status === "skipped" ? "text-fg-2" : "text-danger") : "text-fg-2")}>
                  {summary}
                  {record.outOfTolerance && <span className="font-normal"> · out of tolerance</span>}
                </span>
              )}
              <span className="font-mono text-[11.5px] tabular text-fg-3">
                <span className="sr-only">signed by </span>
                {record.initials} {ctx.formatTime(record.at)}
              </span>
            </motion.p>
          )}
        </div>
        {record?.note && <p className="text-pretty text-[12px] leading-[18px] text-fg-3">{record.note}</p>}

        <AnimatePresence initial={false}>
          {state === "current" && (
            <motion.div
              key="body"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0, transition: { duration: reduce ? 0 : 0.12, ease: ease.out } }}
              transition={reduce ? { duration: 0 } : { duration: 0.18, ease: ease.out }}
              className="overflow-hidden"
            >
              <StepBody step={step} input={input} titleId={titleId} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </li>
  );
}

function StepBody({ step, input, titleId }: { step: ProcedureStepDef; input: ProcedureStepInput; titleId: string }) {
  const ctx = useCtx();
  const formId = useId();
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const readingRef = useRef<HTMLInputElement>(null);
  const [acks, setAcks] = useState<Record<number, boolean>>({});
  const [reading, setReading] = useState("");
  const [result, setResult] = useState<ProcedureResult | null>(null);
  const [note, setNote] = useState("");
  const [skipping, setSkipping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const callouts = step.callouts ?? [];
  const pending = callouts.some((c, i) => c.kind !== "note" && !acks[i]);
  const locked = ctx.held || pending;
  const value = reading.trim() === "" ? null : Number(reading.replace(",", "."));
  const badNumber = value != null && Number.isNaN(value);
  const out = input.type === "reading" && value != null && !badNumber && outside(input, value);
  const needsNote = skipping || out || (input.type === "check" && result === "fail");
  const range =
    input.type !== "reading"
      ? null
      : input.min != null && input.max != null
        ? `${input.min} to ${input.max} ${input.unit}`
        : input.min != null
          ? `at least ${input.min} ${input.unit}`
          : input.max != null
            ? `at most ${input.max} ${input.unit}`
            : null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (needsNote && !note.trim()) {
      setError(skipping ? "Give the reason for skipping this step" : out ? "Add a note explaining the out-of-tolerance reading" : "Add a note describing the failure");
      noteRef.current?.focus();
      return;
    }
    if (skipping) return void ctx.skip(step.id, note);
    if (input.type === "reading") {
      if (value == null || badNumber) {
        setError("Enter the reading as a number");
        readingRef.current?.focus();
        return;
      }
      return void ctx.complete(step.id, { value, note: note.trim() || undefined });
    }
    if (input.type === "check") {
      if (!result) return setError("Choose pass, fail or N/A");
      return void ctx.complete(step.id, { result, note: note.trim() || undefined });
    }
    ctx.complete(step.id);
  };

  const submitLabel = skipping ? "Skip with reason" : input.type === "reading" ? (out ? "Record out of tolerance" : "Record reading") : input.type === "check" ? "Record result" : (input.label ?? "Confirm step");

  return (
    <form onSubmit={submit} noValidate aria-labelledby={titleId} className="flex flex-col gap-2.5 pt-1.5">
      {step.detail && <p className="text-pretty text-[12.5px] leading-5 text-fg-2">{step.detail}</p>}

      {callouts.map((c, i) => (
        <ProcedureCallout
          key={i}
          kind={c.kind}
          acknowledged={!!acks[i]}
          disabled={ctx.held}
          onAcknowledge={c.kind === "note" ? undefined : () => setAcks((a) => ({ ...a, [i]: true }))}
        >
          {c.text}
        </ProcedureCallout>
      ))}

      {/* One fieldset gates everything: nothing can be entered while a warning is unread or the procedure is held. */}
      <fieldset disabled={locked} className="m-0 flex min-w-0 flex-col gap-2.5 border-0 p-0 transition-opacity duration-150 disabled:opacity-60">
        {!skipping && input.type === "reading" && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-reading`} className="text-[12.5px] font-medium text-fg-2">
              {input.label}
            </label>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="relative block w-36">
                <input
                  ref={readingRef}
                  id={`${formId}-reading`}
                  inputMode="decimal"
                  autoComplete="off"
                  value={reading}
                  aria-invalid={out || badNumber || undefined}
                  aria-describedby={`${formId}-range`}
                  onChange={(e) => (setReading(e.target.value), setError(null))}
                  className={cn(textInput, "h-8 pr-10 tabular")}
                />
                <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center text-[12.5px] text-fg-3">{input.unit}</span>
              </span>
              <span id={`${formId}-range`} className={cn("inline-flex items-center gap-1 text-[12px] leading-4", out ? "font-medium text-danger" : "text-fg-3")}>
                {out && (
                  <svg {...svg} width={12} height={12}>
                    <path d="M7.1 2.9a1 1 0 0 1 1.8 0l5 9.1a1 1 0 0 1-.9 1.5H3a1 1 0 0 1-.9-1.5z" />
                    <path d="M8 6.25v3M8 11.2v.05" />
                  </svg>
                )}
                {out ? "Out of tolerance. " : ""}
                {range && `Acceptable ${range}`}
              </span>
            </div>
          </div>
        )}

        {!skipping && input.type === "check" && (
          <div role="radiogroup" aria-label={input.label ?? "Result"} className="flex w-fit rounded-lg border border-line-2 bg-raised p-0.5 shadow-[var(--shadow)]">
            {(["pass", "fail", "na"] as const).map((r) => (
              <label
                key={r}
                className={cn(
                  "relative inline-flex h-7 cursor-pointer select-none items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium text-fg-3",
                  "transition-[background-color,color] duration-150 ease-out hover:text-fg has-checked:bg-hover has-checked:text-fg has-disabled:cursor-not-allowed",
                  "has-focus-visible:outline-solid has-focus-visible:outline-1 has-focus-visible:outline-offset-1 has-focus-visible:outline-fg-3",
                  r === "fail" && "has-checked:bg-danger-soft has-checked:text-danger",
                  "before:absolute before:-inset-y-2 before:inset-x-0 before:content-[''] pointer-fine:before:hidden",
                )}
              >
                <input type="radio" name={`${formId}-result`} value={r} checked={result === r} onChange={() => (setResult(r), setError(null))} className="sr-only" />
                <svg {...svg} width={12} height={12}>
                  {r === "pass" ? <path d="M3.5 8.5 6.5 11.5 12.5 4.5" /> : r === "fail" ? <path d="m4.5 4.5 7 7M11.5 4.5l-7 7" /> : <path d="M4 8h8" />}
                </svg>
                {resultWord[r]}
              </label>
            ))}
          </div>
        )}

        {needsNote && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${formId}-note`} className="text-[12.5px] font-medium text-fg-2">
              {skipping ? "Reason for skipping" : out ? "Note on the reading" : "What failed"}
            </label>
            <textarea
              ref={noteRef}
              id={`${formId}-note`}
              rows={2}
              value={note}
              aria-invalid={(!!error && !note.trim()) || undefined}
              aria-describedby={error ? `${formId}-error` : undefined}
              onChange={(e) => (setNote(e.target.value), setError(null))}
              className={cn(textInput, "resize-none py-1.5 leading-5")}
            />
          </div>
        )}

        <div className="flex min-h-8 flex-wrap items-center gap-x-2 gap-y-1">
          <button type="submit" className={primaryButton}>
            {submitLabel}
          </button>
          {step.skippable && (
            <button type="button" className={quietButton} onClick={() => (setSkipping((s) => !s), setError(null))}>
              {skipping ? "Cancel" : "Skip step"}
            </button>
          )}
          <p id={`${formId}-error`} role="alert" className="min-w-0 text-[12px] leading-4 text-danger">
            {error}
          </p>
          {!error && locked && <p className="min-w-0 text-[12px] leading-4 text-fg-3">{ctx.held ? "On hold. Resume to continue." : "Acknowledge the callouts above to continue."}</p>}
        </div>
      </fieldset>
    </form>
  );
}
