"use client";
import { Checkbox } from "@base-ui/react/checkbox";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

export type AttestationSigner = {
  /** The signed-in person's full name, as it will be recorded. */
  name: string;
  /** Badge, employee or certificate number, recorded beside the name. */
  id?: string;
  /** Used when signing by initials. Derived from the name if left out. */
  initials?: string;
};

export type AttestationItem = {
  id: string;
  /** The statement beside the checkbox. */
  label: React.ReactNode;
  /** A short form for the "still needed" list. Defaults to the label when it is a string. */
  summary?: string;
};

export type AttestationRecord = {
  signedBy: string;
  signerId?: string;
  /** ISO 8601, UTC, taken at the press. */
  signedAt: string;
  /** The ids of the statements that were checked: all of them. */
  items: string[];
  /** How the identity was typed. */
  method: "name" | "initials";
};

export type AttestationGap = { key: string; label: string };

/** Case- and whitespace-tolerant: "  renata   OKAFOR " signs for "Renata Okafor". */
const normalize = (s: string) => s.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();
const initialsOf = (name: string) =>
  name
    .split(/[\s-]+/)
    .map((part) => part.replace(/[^\p{L}]/gu, "")[0] ?? "")
    .join("")
    .toLocaleUpperCase();

export type UseAttestationOptions = {
  items: readonly AttestationItem[];
  signer: AttestationSigner;
  /** Type the full name, or initials. */
  match?: "name" | "initials";
  /** Digits of PIN required as a second factor. 0 or undefined for none. */
  pinLength?: number;
  /** For a custom second factor: whether it has been satisfied. Undefined means there is none. */
  factorSatisfied?: boolean;
};

/** The sign-off logic without the form: what is checked, what was typed, and exactly what is still missing. */
export function useAttestation({ items, signer, match = "name", pinLength = 0, factorSatisfied }: UseAttestationOptions) {
  const [checked, setChecked] = useState<string[]>([]);
  const [typed, setTyped] = useState("");
  const [pin, setPin] = useState("");

  const expected = match === "initials" ? (signer.initials ?? initialsOf(signer.name)) : signer.name;
  const matches = normalize(typed) === normalize(expected) && expected.trim() !== "";

  const missing: AttestationGap[] = [];
  for (const item of items) {
    if (!checked.includes(item.id)) missing.push({ key: item.id, label: item.summary ?? (typeof item.label === "string" ? item.label : "Confirm a statement") });
  }
  if (!matches) {
    const what = match === "initials" ? "initials" : "full name";
    missing.push({ key: "signature", label: typed.trim() ? `The ${what} typed must match ${expected}` : `Type your ${what}` });
  }
  if (pinLength > 0 && pin.length < pinLength) missing.push({ key: "factor", label: `Enter your ${pinLength}-digit PIN` });
  if (factorSatisfied === false) missing.push({ key: "factor", label: "Complete the second factor" });

  const toggle = (id: string, on?: boolean) =>
    setChecked((list) => {
      const has = list.includes(id);
      const next = on ?? !has;
      return next === has ? list : next ? [...list, id] : list.filter((x) => x !== id);
    });
  const reset = () => {
    setChecked([]);
    setTyped("");
    setPin("");
  };
  const buildRecord = (at: Date = new Date()): AttestationRecord => ({
    signedBy: signer.name,
    ...(signer.id != null && { signerId: signer.id }),
    signedAt: at.toISOString(),
    items: items.map((i) => i.id),
    method: match,
  });

  return { checked, toggle, typed, setTyped, pin, setPin, expected, matches, missing, complete: missing.length === 0, reset, buildRecord };
}

// The current UTC minute, read after hydration so server and client agree.
const subscribeClock = (onChange: () => void) => {
  const timer = window.setInterval(onChange, 1000);
  return () => window.clearInterval(timer);
};
const useUtcMinute = () =>
  useSyncExternalStore(
    subscribeClock,
    () => Math.floor(Date.now() / 60_000),
    () => null,
  );

const stamp = (iso: string) => `${iso.slice(0, 10)} ${iso.slice(11, 16)}Z`;

export type AttestationProps = Omit<React.ComponentProps<"div">, "title" | "onSubmit"> &
  Omit<UseAttestationOptions, "items"> & {
    /** What is being attested: “Release to service”. */
    title: React.ReactNode;
    /** The statement, in the organization's own wording. */
    statement: React.ReactNode;
    /** Statements that must each be checked. */
    items?: readonly AttestationItem[];
    /** A custom second factor (badge tap, token prompt). Pair it with `factorSatisfied`. */
    factor?: React.ReactNode;
    factorLabel?: string;
    /** Receives the record and the PIN. Return a promise to show progress; a rejection keeps the form and shows the message. */
    onSign?: (record: AttestationRecord, proof: { pin?: string }) => void | Promise<unknown>;
    /** The signed record, or null. Controlled. */
    record?: AttestationRecord | null;
    defaultRecord?: AttestationRecord | null;
    onRecordChange?: (record: AttestationRecord | null) => void;
    signLabel?: string;
    pendingLabel?: string;
    /** Turns a rejection into the message shown above the button. */
    errorMessage?: (error: unknown) => string;
  };

/**
 * A formal sign-off before a consequential submit. Every statement checked,
 * the name typed, the second factor given; until then it lists exactly what is
 * missing. Signed, it folds into a one-line record.
 */
export function Attestation({
  title,
  statement,
  items = [],
  signer,
  match = "name",
  pinLength = 0,
  factor,
  factorSatisfied,
  factorLabel = "Second factor",
  onSign,
  record: recordProp,
  defaultRecord = null,
  onRecordChange,
  signLabel = "Sign and submit",
  pendingLabel = "Signing…",
  errorMessage = () => "Couldn’t record the signature. Nothing was submitted; try again.",
  className,
  ...rest
}: AttestationProps) {
  const reduce = useReducedMotion();
  const uid = useId();
  const minute = useUtcMinute();
  const state = useAttestation({ items, signer, match, pinLength, factorSatisfied });
  const [record, setRecord] = useControllableState<AttestationRecord | null>({ value: recordProp, defaultValue: defaultRecord, onChange: onRecordChange });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fields are found by a data attribute, so the "still needed" links can reach any of them, a custom factor included.
  const goTo = (from: Element, key: string) => from.closest("[data-attestation]")?.querySelector<HTMLElement>(`[data-field="${CSS.escape(key)}"]`)?.focus();

  const sign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    // Incomplete: take them to the first thing that is missing.
    if (!state.complete) return goTo(e.currentTarget, state.missing[0].key);
    const next = state.buildRecord();
    setError(null);
    try {
      const result = onSign?.(next, { pin: pinLength > 0 ? state.pin : undefined });
      if (result instanceof Promise) {
        setPending(true);
        await result;
      }
      state.reset();
      setRecord(next);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setPending(false);
    }
  };

  const what = match === "initials" ? "initials" : "full name";
  const who = [signer.name, signer.id].filter(Boolean).join(" · ");
  const now = minute == null ? null : stamp(new Date(minute * 60_000).toISOString());
  const mismatch = !state.matches && state.typed.trim().length >= state.expected.length;
  const field = cn(
    "h-9 w-full rounded-lg border border-line-2 bg-raised px-2.5 text-base text-fg shadow-[var(--shadow)] outline-none placeholder:text-fg-4 sm:h-8 sm:text-[13px]",
    "transition-[border-color,box-shadow] duration-150 ease-out-quart hover:border-fg-4 focus:border-fg-3 focus:ring-3 focus:ring-fg/8 read-only:opacity-60",
  );

  return (
    <div
      data-attestation=""
      data-state={record ? "signed" : pending ? "pending" : state.complete ? "ready" : "incomplete"}
      className={cn("w-full min-w-0 rounded-xl border border-line bg-raised shadow-[var(--shadow)]", className)}
      {...rest}
    >
      <AnimatePresence initial={false}>
        {record ? (
          <motion.div
            key="signed"
            role="status"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.2, ease: ease.out, delay: reduce ? 0 : 0.12 }}
            className="flex items-center gap-2.5 px-3.5 py-3"
          >
            <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-success-soft text-success">
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                <motion.path d="M3.5 8.5 6.5 11.5 12.5 4.5" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.34, ease: ease.out, delay: 0.2 }} />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium leading-[18px] text-fg">{title}</p>
              <p className="text-[12px] leading-[17px] text-fg-2">
                Signed by {record.signedBy}
                {record.signerId ? <span className="text-fg-3"> · {record.signerId}</span> : null} at <time dateTime={record.signedAt} className="tabular whitespace-nowrap font-mono text-[11.5px]">{stamp(record.signedAt)}</time>
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            onSubmit={sign}
            noValidate
            exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: ease.inOut, opacity: { duration: 0.1 } }}
            className="overflow-hidden"
          >
            <div className="flex flex-col gap-3.5 p-3.5">
              <div>
                <h3 className="text-[14px] font-medium leading-5 tracking-[-0.015em] text-fg">{title}</h3>
                <div className="mt-1.5 border-l-2 border-line-2 pl-2.5 text-pretty text-[12.5px] leading-[19px] text-fg-2">{statement}</div>
              </div>

              {items.length > 0 && (
                <ul className="flex flex-col gap-2">
                  {items.map((item) => (
                    <li key={item.id}>
                      <label className="group/att relative flex select-none items-start gap-2.5 max-sm:py-1">
                        <span className="flex h-5 items-center">
                          <Checkbox.Root
                            data-field={item.id}
                            checked={state.checked.includes(item.id)}
                            onCheckedChange={(on) => state.toggle(item.id, on)}
                            readOnly={pending}
                            required
                            className={cn(
                              "relative inline-grid size-4 shrink-0 place-items-center rounded-[3px] border border-fg-4 bg-raised text-frame outline-none",
                              "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
                              "transition-[background-color,border-color,scale] duration-150 ease-out-expo group-hover/att:border-fg-3 motion-safe:group-active/att:scale-[0.86]",
                              "data-checked:border-fg data-checked:bg-fg",
                            )}
                          >
                            <Checkbox.Indicator keepMounted className="grid place-items-center">
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                <motion.path
                                  d="M3.75 8.25 L6.75 11.25 L12.25 4.75"
                                  initial={false}
                                  animate={{ pathLength: state.checked.includes(item.id) ? 1 : 0, opacity: state.checked.includes(item.id) ? 1 : 0 }}
                                  transition={reduce ? { duration: 0 } : { duration: 0.22, ease: ease.out }}
                                />
                              </svg>
                            </Checkbox.Indicator>
                          </Checkbox.Root>
                        </span>
                        <span className="min-w-0 text-[13px] leading-5 text-fg">{item.label}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap gap-3">
                <div className="flex min-w-[180px] flex-1 flex-col gap-1.5">
                  <label htmlFor={`${uid}-sig`} className="text-[12.5px] font-medium text-fg">
                    Type your {what} to sign
                  </label>
                  <div className="relative">
                    <input
                      data-field="signature"
                      id={`${uid}-sig`}
                      value={state.typed}
                      onChange={(e) => state.setTyped(e.target.value)}
                      readOnly={pending}
                      aria-invalid={mismatch || undefined}
                      aria-describedby={`${uid}-sig-hint`}
                      // The person is typing their own name as an act, not filling a profile: no autofill, no correction.
                      autoComplete="off"
                      autoCorrect="off"
                      autoCapitalize={match === "initials" ? "characters" : "words"}
                      spellCheck={false}
                      className={cn(field, "pr-8", mismatch && "border-danger hover:border-danger focus:border-danger")}
                    />
                    <span aria-hidden className="pointer-events-none absolute inset-y-0 right-2.5 grid place-items-center text-success">
                      {state.matches && (
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                          <motion.path d="M3.5 8.5 6.5 11.5 12.5 4.5" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.26, ease: ease.out }} />
                        </svg>
                      )}
                    </span>
                  </div>
                  <p id={`${uid}-sig-hint`} className={cn("text-[12px] leading-4", mismatch ? "text-danger" : "text-fg-3")}>
                    {mismatch ? `That doesn’t match ${state.expected}` : `Signing as ${state.expected}`}
                  </p>
                </div>

                {pinLength > 0 && factor == null && (
                  <div className="flex w-[112px] shrink-0 flex-col gap-1.5">
                    <label htmlFor={`${uid}-pin`} className="text-[12.5px] font-medium text-fg">
                      PIN
                    </label>
                    <input
                      data-field="factor"
                      id={`${uid}-pin`}
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      maxLength={pinLength}
                      value={state.pin}
                      onChange={(e) => state.setPin(e.target.value.replace(/\D/g, "").slice(0, pinLength))}
                      readOnly={pending}
                      aria-describedby={`${uid}-pin-hint`}
                      className={cn(field, "font-mono tracking-[0.2em]")}
                    />
                    <p id={`${uid}-pin-hint`} className="text-[12px] leading-4 text-fg-3">
                      {pinLength} digits
                    </p>
                  </div>
                )}
              </div>

              {factor != null && (
                <div data-field="factor" tabIndex={-1} role="group" aria-label={factorLabel} className="flex flex-col gap-1.5 outline-none">
                  <p className="text-[12.5px] font-medium text-fg">{factorLabel}</p>
                  {factor}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-3 border-t border-line p-3.5">
              <p className="flex flex-wrap gap-x-2 gap-y-0.5 text-[12px] leading-[17px] text-fg-3">
                <span>Will be recorded as</span>
                <span className="min-w-0 text-fg-2">
                  {who} · <span className="tabular whitespace-nowrap font-mono text-[11.5px]">{now ?? "----------- --:--Z"}</span>
                </span>
              </p>

              {error && (
                <p role="alert" className="rounded-lg bg-danger-soft px-2.5 py-2 text-[12.5px] leading-[18px] text-danger">
                  {error}
                </p>
              )}

              <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
                <div id={`${uid}-gaps`} className="min-w-0 flex-1 basis-[200px]">
                  {state.complete ? (
                    <p className="text-[12px] leading-[18px] text-fg-3">Everything needed is here.</p>
                  ) : (
                    <>
                      <p className="text-[12px] leading-[18px] text-fg-3">Still needed before you can sign:</p>
                      <ul className="mt-0.5 flex flex-col">
                        {state.missing.map((gap) => (
                          <li key={gap.key} className="flex items-baseline gap-1.5 text-[12px] leading-[18px]">
                            <span aria-hidden className="text-fg-4">
                              –
                            </span>
                            {/* Each gap is a way to the field that closes it. */}
                            <button
                              type="button"
                              onClick={(e) => goTo(e.currentTarget, gap.key)}
                              className={cn(
                                "min-w-0 rounded-sm text-left text-fg-2 underline decoration-fg-4 underline-offset-[3px] outline-none transition-colors duration-150",
                                "hover:text-fg hover:decoration-fg-2 focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3 max-sm:py-1",
                              )}
                            >
                              {gap.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
                <button
                  type="submit"
                  // Focusable while locked: pressing it goes to the first gap, and the list is its description.
                  aria-disabled={!state.complete || undefined}
                  aria-busy={pending || undefined}
                  aria-describedby={`${uid}-gaps`}
                  className={cn(
                    "relative inline-flex h-8 shrink-0 select-none items-center justify-center whitespace-nowrap rounded-lg bg-fg px-2.5 text-[12.5px] font-medium tracking-[-0.005em] text-frame shadow-[var(--shadow)]",
                    "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
                    "transition-[background-color,opacity,scale] duration-150 ease-out-quart hover:bg-fg/90 active:scale-[0.97] active:duration-75",
                    "aria-disabled:bg-fg/40 aria-disabled:shadow-none aria-disabled:hover:bg-fg/40 aria-busy:pointer-events-none aria-busy:cursor-progress max-sm:h-10 max-sm:w-full",
                  )}
                >
                  <span className="grid">
                    <span aria-hidden className="invisible col-start-1 row-start-1">{signLabel}</span>
                    <span aria-hidden className="invisible col-start-1 row-start-1">{pendingLabel}</span>
                    <span className="col-start-1 row-start-1">{pending ? pendingLabel : signLabel}</span>
                  </span>
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
