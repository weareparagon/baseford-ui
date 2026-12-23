"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { createContext, useContext, useId, useMemo, useRef } from "react";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";
import NumberFlow from "@/lib/number";

/* -------------------------------------------------------------------------------------------------
 * Model
 * -----------------------------------------------------------------------------------------------*/

export type TaskStatus = "not-started" | "in-progress" | "completed" | "cannot-start" | "needs-attention";

export type TaskListTask = {
  id: string;
  title: string;
  /** Where the task's page lives. Without it the row is a button that only calls `onTaskSelect`. */
  href?: string;
  /** What you know about the task. "Cannot start yet" is worked out from `dependsOn`; set it yourself only for outside reasons. */
  status?: TaskStatus;
  /** One line under the title: what the task asks for, or what a reviewer sent back. */
  hint?: string;
  /** Ids of tasks that must be completed first. Until they are, this task is not a link and says what is missing. */
  dependsOn?: string[];
  /** Does not hold up submission or its section's completion. */
  optional?: boolean;
  /** Why it cannot start, when the reason is not another task ("Opens 1 June"). */
  blockedReason?: string;
};

export type TaskListSectionDef = {
  id: string;
  title: string;
  description?: string;
  tasks: TaskListTask[];
};

export type ResolvedTask = TaskListTask & {
  /** The status after dependencies are applied. */
  status: TaskStatus;
  /** The tasks still in the way, in list order. */
  blockedBy: TaskListTask[];
  sectionId: string;
};

export type TaskListSummaryData = {
  tasks: Map<string, ResolvedTask>;
  sections: { id: string; title: string; done: number; total: number; complete: boolean }[];
  sectionsComplete: number;
  sectionsTotal: number;
  /** Required tasks not yet completed, in list order. */
  remaining: ResolvedTask[];
  canSubmit: boolean;
};

/** Works out every task's effective status, each section's roll-up and what still blocks submission. Pure. */
export function summarizeTaskList(sections: TaskListSectionDef[]): TaskListSummaryData {
  const byId = new Map<string, TaskListTask>();
  for (const s of sections) for (const t of s.tasks) byId.set(t.id, t);
  const tasks = new Map<string, ResolvedTask>();
  const remaining: ResolvedTask[] = [];
  const rolled = sections.map((s) => {
    let done = 0;
    let total = 0;
    for (const t of s.tasks) {
      const own = t.status ?? "not-started";
      const blockedBy = own === "completed" ? [] : (t.dependsOn ?? []).map((id) => byId.get(id)).filter((d): d is TaskListTask => !!d && (d.status ?? "not-started") !== "completed");
      const status: TaskStatus = blockedBy.length ? "cannot-start" : own;
      const resolved = { ...t, status, blockedBy, sectionId: s.id };
      tasks.set(t.id, resolved);
      if (t.optional) continue;
      total++;
      if (status === "completed") done++;
      else remaining.push(resolved);
    }
    return { id: s.id, title: s.title, done, total, complete: done === total };
  });
  return {
    tasks,
    sections: rolled,
    sectionsComplete: rolled.filter((s) => s.complete).length,
    sectionsTotal: rolled.length,
    remaining,
    canSubmit: remaining.length === 0,
  };
}

export type TaskListLabels = {
  status?: Partial<Record<TaskStatus, string>>;
  /** "3 of 9 sections complete" is built from the two numbers and this tail. */
  sectionsComplete?: string;
  optional?: string;
  /** Leads the blocked hint: `Complete “Emission units” first`. */
  completeFirst?: (titles: string[]) => string;
  remaining?: (count: number) => string;
};

const defaultStatus: Record<TaskStatus, string> = {
  "not-started": "Not started",
  "in-progress": "In progress",
  completed: "Completed",
  "cannot-start": "Cannot start yet",
  "needs-attention": "Needs attention",
};
const quote = (t: string) => `“${t}”`;
const defaultCompleteFirst = (titles: string[]) =>
  `Complete ${titles.length <= 2 ? titles.map(quote).join(" and ") : `${titles.slice(0, -1).map(quote).join(", ")} and ${quote(titles[titles.length - 1])}`} first`;
const defaultRemaining = (n: number) => `${n} ${n === 1 ? "task" : "tasks"} left before you can submit`;

type Ctx = {
  baseId: string;
  sections: TaskListSectionDef[];
  summary: TaskListSummaryData;
  headingLevel: 2 | 3 | 4 | 5 | 6;
  numbered: boolean;
  statusLabel: Record<TaskStatus, string>;
  labels: Required<Omit<TaskListLabels, "status">>;
  onTaskSelect?: (task: ResolvedTask, event: React.MouseEvent<HTMLElement>) => void;
  focusTask: (id: string) => void;
};
const TaskListContext = createContext<Ctx | null>(null);

/** The list's model and roll-up, for parts you draw yourself. */
export function useTaskList() {
  const ctx = useContext(TaskListContext);
  if (!ctx) throw new Error("TaskList parts must be used inside <TaskList>");
  return ctx;
}

/* -------------------------------------------------------------------------------------------------
 * Root
 * -----------------------------------------------------------------------------------------------*/

export type TaskListProps = Omit<React.ComponentProps<"div">, "onSubmit"> & {
  sections: TaskListSectionDef[];
  /** Runs when a task link is pressed. Call `event.preventDefault()` to route it yourself. */
  onTaskSelect?: (task: ResolvedTask, event: React.MouseEvent<HTMLElement>) => void;
  /** Runs when the submit action is pressed and nothing required remains. */
  onSubmit?: () => void;
  /** Label of the submit action. */
  submitLabel?: string;
  /** Heading level of the section titles. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Number the sections: "1. Applicant". */
  numbered?: boolean;
  labels?: TaskListLabels;
};

/**
 * With no children it draws the summary, every section and the submit action. Pass children to
 * place `TaskListSummary`, `TaskListSection` and `TaskListSubmit` yourself.
 */
export function TaskList({ sections, onTaskSelect, onSubmit, submitLabel, headingLevel = 3, numbered = true, labels, className, children, ...rest }: TaskListProps) {
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const summary = useMemo(() => summarizeTaskList(sections), [sections]);
  const ctx: Ctx = {
    baseId,
    sections,
    summary,
    headingLevel,
    numbered,
    statusLabel: { ...defaultStatus, ...labels?.status },
    labels: {
      sectionsComplete: labels?.sectionsComplete ?? "sections complete",
      optional: labels?.optional ?? "Optional",
      completeFirst: labels?.completeFirst ?? defaultCompleteFirst,
      remaining: labels?.remaining ?? defaultRemaining,
    },
    onTaskSelect,
    focusTask: (id) => rootRef.current?.querySelector<HTMLElement>(`[data-task="${CSS.escape(id)}"] [data-task-target]`)?.focus(),
  };

  return (
    <TaskListContext.Provider value={ctx}>
      <div ref={rootRef} data-complete={summary.canSubmit || undefined} className={cn("flex w-full min-w-0 flex-col gap-4 text-[13px] text-fg", className)} {...rest}>
        {children ?? (
          <>
            <TaskListSummary />
            <ol className="flex flex-col gap-4">
              {sections.map((s) => (
                <li key={s.id}>
                  <TaskListSection section={s.id} />
                </li>
              ))}
            </ol>
            <TaskListSubmit onSubmit={onSubmit}>{submitLabel}</TaskListSubmit>
          </>
        )}
      </div>
    </TaskListContext.Provider>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Summary
 * -----------------------------------------------------------------------------------------------*/

export type TaskListSummaryProps = Omit<React.ComponentProps<"div">, "children">;

/** "3 of 9 sections complete", with one segment per section that fills as it is finished. */
export function TaskListSummary({ className, ...rest }: TaskListSummaryProps) {
  const { summary, labels } = useTaskList();
  const { sectionsComplete: done, sectionsTotal: total } = summary;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)} {...rest}>
      <p className="text-[13px] leading-5 text-fg-2" aria-hidden>
        <NumberFlow value={done} className="font-medium tabular text-fg" /> of <span className="tabular">{total}</span> {labels.sectionsComplete}
      </p>
      {/* Read out when the count changes, as one sentence rather than digit by digit. */}
      <p role="status" className="sr-only">
        {done} of {total} {labels.sectionsComplete}
      </p>
      <div aria-hidden className="flex h-1 gap-0.5">
        {summary.sections.map((s) => (
          <span key={s.id} className="relative h-full min-w-0 flex-1 overflow-hidden rounded-full bg-fg/10">
            <span
              className="absolute inset-0 origin-left rounded-full bg-fg transition-transform duration-200 ease-out-expo motion-reduce:transition-none"
              style={{ transform: `scaleX(${s.total ? s.done / s.total : 1})` }}
            />
          </span>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Section
 * -----------------------------------------------------------------------------------------------*/

export type TaskListSectionProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** The id of a section in `sections`. */
  section: string;
  /** `TaskListItem`s, when you want to order or wrap them yourself. Defaults to every task in the section. */
  children?: React.ReactNode;
};

export function TaskListSection({ section, className, children, ...rest }: TaskListSectionProps) {
  const { baseId, sections, summary, headingLevel, numbered } = useTaskList();
  const index = sections.findIndex((s) => s.id === section);
  const def = sections[index];
  const roll = summary.sections[index];
  if (!def) return null;
  const Heading = `h${headingLevel}` as "h3";
  const headingId = `${baseId}-s-${def.id}`;

  return (
    <section aria-labelledby={headingId} data-complete={roll.complete || undefined} className={cn("flex min-w-0 flex-col", className)} {...rest}>
      <div className="flex min-w-0 items-baseline gap-3 pb-2">
        <Heading id={headingId} className="min-w-0 flex-1 text-[14px] font-medium leading-5 tracking-[-0.015em] text-fg">
          {numbered && <span className="mr-1.5 font-mono text-[12px] font-normal tabular text-fg-3">{index + 1}.</span>}
          {def.title}
        </Heading>
        {roll.total > 0 && (
          <span className="shrink-0 whitespace-nowrap font-mono text-[11.5px] tabular text-fg-3">
            <NumberFlow value={roll.done} aria-hidden />
            <span aria-hidden>/{roll.total}</span>
            <span className="sr-only">
              {roll.done} of {roll.total} tasks completed
            </span>
          </span>
        )}
      </div>
      {def.description && <p className="-mt-1 pb-2 text-pretty text-[12.5px] leading-[18px] text-fg-3">{def.description}</p>}
      <ul className="flex flex-col border-b border-line">{children ?? def.tasks.map((t) => <TaskListItem key={t.id} task={t.id} />)}</ul>
    </section>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Status tag
 * -----------------------------------------------------------------------------------------------*/

const statusTone: Record<TaskStatus, string> = {
  "not-started": "text-fg-2",
  "in-progress": "text-info",
  completed: "text-success",
  "cannot-start": "text-fg-3",
  "needs-attention": "text-danger",
};

function StatusGlyph({ status, draw }: { status: TaskStatus; draw: boolean }) {
  const common = { width: 12, height: 12, viewBox: "0 0 12 12", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, className: "shrink-0" };
  switch (status) {
    case "in-progress":
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="4.3" />
          <path d="M6 1.7a4.3 4.3 0 0 1 0 8.6z" fill="currentColor" stroke="none" />
        </svg>
      );
    case "completed":
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="5" fill="currentColor" stroke="none" />
          <motion.path
            d="m3.7 6.2 1.6 1.6 3-3.4"
            stroke="var(--frame)"
            initial={draw ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.2, ease: ease.out, delay: 0.04 }}
          />
        </svg>
      );
    case "cannot-start":
      return (
        <svg {...common}>
          <rect x="2.4" y="5.4" width="7.2" height="5" rx="1.1" />
          <path d="M4 5.4V4a2 2 0 0 1 4 0v1.4" />
        </svg>
      );
    case "needs-attention":
      return (
        <svg {...common}>
          <path d="M6 1.6 11 10.4H1z" fill="currentColor" />
          <path d="M6 5v2.4" stroke="var(--frame)" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="4.3" />
        </svg>
      );
  }
}

export type TaskListStatusProps = Omit<React.ComponentProps<"span">, "children"> & {
  status: TaskStatus;
  /** Override the words. Every label is laid out in the tag's box, so it is as wide as the longest. */
  labels?: Partial<Record<TaskStatus, string>>;
};

/**
 * Shape and word in a box as wide as the longest status, so a task that moves from
 * "Not started" to "Completed" swaps its tag without the row reflowing.
 */
export function TaskListStatus({ status, labels, className, id, ...rest }: TaskListStatusProps) {
  const reduce = useReducedMotion();
  const words = { ...defaultStatus, ...labels };
  return (
    <span data-status={status} className={cn("grid shrink-0 text-[12px] font-medium leading-5", className)} {...rest}>
      {(Object.keys(words) as TaskStatus[]).map((s) => (
        <span key={s} aria-hidden className="invisible col-start-1 row-start-1 flex h-5 items-center gap-1.5 whitespace-nowrap">
          <span className="size-3" />
          {words[s]}
        </span>
      ))}
      <AnimatePresence initial={false}>
        <motion.span
          key={status}
          id={id}
          className={cn("col-start-1 row-start-1 flex h-5 items-center gap-1.5 whitespace-nowrap", statusTone[status])}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0.08 } }}
          transition={{ duration: 0.15, ease: ease.out }}
        >
          <StatusGlyph status={status} draw={!reduce} />
          {words[status]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Item
 * -----------------------------------------------------------------------------------------------*/

export type TaskListItemProps = Omit<React.ComponentProps<"li">, "children"> & {
  /** The id of a task in `sections`. */
  task: string;
};

export function TaskListItem({ task, className, ...rest }: TaskListItemProps) {
  const { baseId, summary, statusLabel, labels, onTaskSelect } = useTaskList();
  const t = summary.tasks.get(task);
  if (!t) return null;
  const blocked = t.status === "cannot-start";
  const statusId = `${baseId}-st-${t.id}`;
  const hintId = `${baseId}-h-${t.id}`;
  const hint = blocked ? (t.blockedBy.length ? labels.completeFirst(t.blockedBy.map((b) => b.title)) : (t.blockedReason ?? t.hint)) : t.hint;
  const describedBy = cn(hint && hintId, statusId);
  // The link stretches over the row, so the whole line is the target and the tag is part of it.
  const target = cn(
    "rounded-sm font-medium text-fg outline-none after:absolute after:inset-0 after:content-['']",
    "underline decoration-line-2 underline-offset-[3px] transition-[text-decoration-color] duration-150 group-hover/task:decoration-fg-3",
    "focus-visible:after:outline-solid focus-visible:after:outline-1 focus-visible:after:-outline-offset-1 focus-visible:after:outline-fg-3 after:rounded-md",
  );

  return (
    <li
      data-task={t.id}
      data-status={t.status}
      data-blocked={blocked || undefined}
      className={cn(
        "group/task relative -mx-2 flex min-w-0 items-center gap-3 rounded-md px-2 py-2.5 transition-colors duration-150",
        // The hairline is drawn inset so the hover wash can bleed past it without the line moving.
        "before:absolute before:inset-x-2 before:top-0 before:h-px before:bg-line before:content-['']",
        !blocked && "hover:bg-hover/60 has-[[data-task-target]:active]:bg-hover",
        className,
      )}
      {...rest}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="min-w-0 text-pretty">
          {blocked ? (
            <span className="text-fg-3">{t.title}</span>
          ) : t.href != null ? (
            <a data-task-target href={t.href} aria-describedby={describedBy} onClick={(e) => onTaskSelect?.(t, e)} className={target}>
              {t.title}
            </a>
          ) : (
            <button data-task-target type="button" aria-describedby={describedBy} onClick={(e) => onTaskSelect?.(t, e)} className={cn(target, "cursor-pointer text-left")}>
              {t.title}
            </button>
          )}
          {t.optional && <span className="ml-2 whitespace-nowrap text-[11.5px] text-fg-3">{labels.optional}</span>}
        </span>
        {hint && (
          <span id={hintId} className={cn("text-pretty text-[12.5px] leading-[18px]", t.status === "needs-attention" ? "text-fg-2" : "text-fg-3")}>
            {hint}
          </span>
        )}
      </div>
      <TaskListStatus id={statusId} status={t.status} labels={statusLabel} />
    </li>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Submit
 * -----------------------------------------------------------------------------------------------*/

export type TaskListSubmitProps = Omit<React.ComponentProps<"div">, "onSubmit"> & {
  onSubmit?: () => void;
  /** Shows the action as busy and ignores presses while your request is out. */
  submitting?: boolean;
  /** How many remaining tasks are named before "and 2 more". */
  maxRemaining?: number;
  /** The button label. */
  children?: React.ReactNode;
};

/**
 * The submit action. While required tasks remain it stays focusable but inert, and lists what is
 * left as jump links; pressing it moves focus to that list instead of failing silently.
 */
export function TaskListSubmit({ onSubmit, submitting = false, maxRemaining = 3, className, children, ...rest }: TaskListSubmitProps) {
  const { baseId, summary, statusLabel, labels, focusTask } = useTaskList();
  const reduce = useReducedMotion();
  const listRef = useRef<HTMLDivElement>(null);
  const { remaining, canSubmit } = summary;
  const remainingId = `${baseId}-remaining`;
  // Tasks that can be worked on now come first; the ones waiting on them follow.
  const ordered = [...remaining.filter((t) => t.status !== "cannot-start"), ...remaining.filter((t) => t.status === "cannot-start")];
  const shown = ordered.slice(0, ordered.length === maxRemaining + 1 ? maxRemaining + 1 : maxRemaining);

  return (
    <div className={cn("flex min-w-0 flex-col", className)} {...rest}>
      <AnimatePresence initial={false}>
        {!canSubmit && (
          <motion.div
            key="remaining"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : { duration: 0.18, ease: ease.out }}
            className="overflow-hidden"
          >
            <div ref={listRef} id={remainingId} tabIndex={-1} className="mb-3 rounded-lg border border-line bg-frame px-3 py-2.5 outline-none focus-visible:border-fg-3">
              <p className="text-[12.5px] font-medium leading-[18px] text-fg">
                <NumberFlow value={remaining.length} aria-hidden className="tabular" />
                <span aria-hidden>{labels.remaining(remaining.length).replace(/^\d+/, "")}</span>
                <span className="sr-only">{labels.remaining(remaining.length)}</span>
              </p>
              <ul className="mt-1 flex flex-col">
                {shown.map((t) => (
                  <li key={t.id} className="flex min-w-0 items-baseline gap-2 text-[12.5px] leading-[22px]">
                    {t.status === "cannot-start" ? (
                      <span className="min-w-0 truncate text-fg-3">{t.title}</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => focusTask(t.id)}
                        className="relative min-w-0 truncate rounded-sm text-left text-fg-2 underline decoration-line-2 underline-offset-[3px] outline-none transition-colors duration-150 hover:text-fg hover:decoration-fg-3 focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3 before:absolute before:-inset-y-2.5 before:inset-x-0 before:content-[''] pointer-fine:before:hidden"
                      >
                        {t.title}
                      </button>
                    )}
                    <span className="shrink-0 whitespace-nowrap text-fg-4">{statusLabel[t.status].toLowerCase()}</span>
                  </li>
                ))}
                {remaining.length > shown.length && <li className="text-[12.5px] leading-[22px] text-fg-3">and {remaining.length - shown.length} more</li>}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <button
        type="button"
        aria-disabled={!canSubmit || submitting || undefined}
        aria-describedby={canSubmit ? undefined : remainingId}
        data-ready={canSubmit || undefined}
        onClick={() => {
          if (submitting) return;
          if (canSubmit) onSubmit?.();
          else listRef.current?.focus();
        }}
        className={cn(
          "inline-flex h-9 w-full select-none items-center justify-center rounded-lg px-3 text-[13px] font-medium tracking-[-0.005em] outline-none sm:w-fit",
          "transition-[background-color,color,border-color,scale] duration-150 ease-out",
          "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
          canSubmit && !submitting
            ? "border border-transparent bg-fg text-frame hover:bg-fg/90 active:scale-[0.97] active:duration-75"
            : "cursor-not-allowed border border-line bg-hover text-fg-3",
        )}
      >
        {children ?? "Submit application"}
      </button>
    </div>
  );
}
