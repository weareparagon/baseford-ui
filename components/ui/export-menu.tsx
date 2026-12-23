"use client";
import { Menu } from "@base-ui/react/menu";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { ChevronDown, Download, File, Refresh, X } from "@/lib/icons";
import { ease, spring } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

export type ExportFormat = {
  value: string;
  /** Short name shown in the trigger: "CSV". */
  label: string;
  /** What it is good for, shown under the name in the menu. */
  description?: string;
};

export type ExportScope = {
  value: string;
  label: string;
  /** How much that is, at the end of the row: "1,440 rows". */
  detail?: string;
  disabled?: boolean;
};

export type ExportRequest = {
  format: string;
  scope: string;
  /** Aborted when the user cancels. Pass it to fetch. */
  signal: AbortSignal;
  /** Report progress from 0 to 1. Never calling it leaves the bar indeterminate. */
  progress: (fraction: number) => void;
};

/** Resolve with a link and the ready state downloads it when pressed. */
export type ExportResult = void | { href?: string; filename?: string };

export type ExportStatus = "idle" | "exporting" | "ready" | "failed";

/* -------------------------------------------------------------------------------------------------
 * The export lifecycle on its own
 * -----------------------------------------------------------------------------------------------*/

export type UseExportOptions = {
  onExport: (request: ExportRequest) => Promise<ExportResult>;
  /** Milliseconds the ready state stays before the control returns to rest. */
  readyTimeout?: number;
  onStatusChange?: (status: ExportStatus, detail: { format: string; scope: string; error?: string }) => void;
};

/** Start, progress, cancel, finish, fail, retry. `fraction` is a motion value so a progress bar can follow it without re-rendering. */
export function useExport({ onExport, readyTimeout = 8000, onStatusChange }: UseExportOptions) {
  const [status, setStatus] = useState<ExportStatus>("idle");
  // Whole percent, or null while the size isn't known. State changes at most 100 times per export.
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ExportResult>(undefined);
  const fraction = useMotionValue(0);
  const run = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const timer = useRef<number>(undefined);
  const last = useRef<{ format: string; scope: string } | null>(null);
  const handlers = useRef({ onExport, onStatusChange });
  useEffect(() => {
    handlers.current = { onExport, onStatusChange };
  });
  useEffect(
    () => () => {
      run.current++;
      abort.current?.abort();
      window.clearTimeout(timer.current);
    },
    [],
  );

  const reset = useCallback(() => {
    window.clearTimeout(timer.current);
    setStatus("idle");
    setError(null);
    setResult(undefined);
  }, []);

  const start = useCallback(
    async (format: string, scope: string) => {
      const id = ++run.current;
      abort.current?.abort();
      window.clearTimeout(timer.current);
      const controller = new AbortController();
      abort.current = controller;
      last.current = { format, scope };
      fraction.jump(0);
      setPercent(null);
      setError(null);
      setResult(undefined);
      setStatus("exporting");
      handlers.current.onStatusChange?.("exporting", { format, scope });
      try {
        const value = await handlers.current.onExport({
          format,
          scope,
          signal: controller.signal,
          progress: (f) => {
            if (id !== run.current) return;
            const clamped = Math.min(1, Math.max(0, f));
            animate(fraction, clamped, { duration: 0.2, ease: ease.out });
            setPercent(Math.round(clamped * 100));
          },
        });
        if (id !== run.current) return;
        setResult(value);
        setStatus("ready");
        handlers.current.onStatusChange?.("ready", { format, scope });
        timer.current = window.setTimeout(() => id === run.current && setStatus("idle"), readyTimeout);
      } catch (e) {
        if (id !== run.current || controller.signal.aborted) return;
        const message = e instanceof Error && e.message ? e.message : "The export did not finish";
        setError(message);
        setStatus("failed");
        handlers.current.onStatusChange?.("failed", { format, scope, error: message });
      }
    },
    [fraction, readyTimeout],
  );

  const cancel = useCallback(() => {
    run.current++;
    abort.current?.abort();
    setStatus("idle");
    if (last.current) handlers.current.onStatusChange?.("idle", last.current);
  }, []);

  const retry = useCallback(() => {
    if (last.current) start(last.current.format, last.current.scope);
  }, [start]);

  return { status, percent, fraction, error, result, start, cancel, retry, reset };
}

/* -------------------------------------------------------------------------------------------------
 * The control
 * -----------------------------------------------------------------------------------------------*/

export type ExportMenuProps = Omit<React.ComponentProps<"div">, "children" | "defaultValue" | "onChange"> &
  UseExportOptions & {
    formats: ExportFormat[];
    scopes?: ExportScope[];
    format?: string;
    defaultFormat?: string;
    onFormatChange?: (format: string) => void;
    scope?: string;
    defaultScope?: string;
    onScopeChange?: (scope: string) => void;
    /** Adds a Print row to the menu. */
    onPrint?: () => void;
    /** The verb before the format name. */
    label?: string;
    readyLabel?: string;
    retryLabel?: string;
    size?: "sm" | "md";
    disabled?: boolean;
    /** Where the menu is portaled. Defaults to the body. */
    container?: Menu.Portal.Props["container"];
  };

const focusRing = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3 focus-visible:z-10";
const rowClass =
  "group/item relative flex min-h-8 cursor-default select-none items-center gap-2.5 rounded-lg px-2 text-[13px] leading-[18px] outline-none transition-colors duration-100 data-highlighted:bg-fg/[0.06] data-disabled:text-fg-4 pointer-coarse:min-h-10";
const labelClass = "select-none ps-[34px] pe-2 pb-1 pt-2 font-mono text-2xs uppercase tracking-[0.08em] text-fg-3";

/**
 * Export as a split control. The main button runs the last choice; the chevron opens
 * format and scope. While it runs, the button itself is the progress display and the
 * chevron becomes Cancel. It finishes on a tick, or offers a retry.
 */
export function ExportMenu({
  formats,
  scopes = [],
  format: formatProp,
  defaultFormat,
  onFormatChange,
  scope: scopeProp,
  defaultScope,
  onScopeChange,
  onExport,
  onPrint,
  onStatusChange,
  readyTimeout,
  label = "Export",
  readyLabel = "Download ready",
  retryLabel = "Retry export",
  size = "md",
  disabled,
  container,
  className,
  ...rest
}: ExportMenuProps) {
  const reduce = !!useReducedMotion();
  const [format, setFormat] = useControllableState({ value: formatProp, defaultValue: defaultFormat ?? formats[0]?.value ?? "", onChange: onFormatChange });
  const [scope, setScope] = useControllableState({ value: scopeProp, defaultValue: defaultScope ?? scopes.find((s) => !s.disabled)?.value ?? "", onChange: onScopeChange });
  const { status, percent, fraction, error, result, start, cancel, retry, reset } = useExport({ onExport, readyTimeout, onStatusChange });
  const [announce, setAnnounce] = useState("");
  const mainRef = useRef<HTMLButtonElement>(null);

  const current = formats.find((f) => f.value === format) ?? formats[0];
  const currentScope = scopes.find((s) => s.value === scope);
  const busy = status === "exporting";
  const idleLabel = `${label} ${current?.label ?? ""}`.trim();
  const text = busy ? (percent == null ? "Exporting" : `Exporting ${percent}%`) : status === "ready" ? readyLabel : status === "failed" ? retryLabel : idleLabel;

  const begin = () => {
    setAnnounce(`Exporting ${current?.label ?? ""}${currentScope ? `, ${currentScope.label.toLowerCase()}` : ""}`);
    start(format, scope);
  };

  // Announce the outcome once; percentages are not read out.
  const [seen, setSeen] = useState<ExportStatus>("idle");
  if (seen !== status) {
    setSeen(status);
    if (status === "ready") setAnnounce(`${current?.label ?? "Export"} export ready`);
    if (status === "failed") setAnnounce(`Export failed. ${error ?? ""}`);
  }

  const onMain = () => {
    if (busy) return;
    if (status === "failed") {
      setAnnounce("Retrying export");
      return retry();
    }
    if (status === "ready") {
      if (result && result.href) {
        const a = document.createElement("a");
        a.href = result.href;
        if (result.filename) a.download = result.filename;
        a.rel = "noopener";
        a.click();
      }
      return reset();
    }
    begin();
  };

  const h = size === "sm" ? "h-7 text-[12px]" : "h-8 text-[12.5px]";
  const icon = size === "sm" ? "[&_svg]:size-3.5" : "[&_svg]:size-4";
  const surface = cn(
    "relative inline-flex shrink-0 select-none items-center justify-center border border-line-2 bg-raised font-medium tracking-[-0.005em]",
    "touch-manipulation [-webkit-tap-highlight-color:transparent]",
    "transition-[background-color,border-color,color,scale] duration-150 ease-out hover:border-fg-4 hover:bg-hover active:duration-75",
    "disabled:pointer-events-none disabled:text-fg-4 data-disabled:pointer-events-none data-disabled:text-fg-4",
    h,
    icon,
    focusRing,
  );

  return (
    <div
      role="group"
      aria-label={label}
      data-status={status}
      data-size={size}
      title={status === "failed" && error ? error : undefined}
      className={cn("relative inline-flex shrink-0 shadow-[var(--shadow)]", size === "sm" ? "rounded-md" : "rounded-lg", className)}
      {...rest}
    >
      <button
        ref={mainRef}
        type="button"
        disabled={disabled}
        aria-busy={busy || undefined}
        aria-disabled={busy || undefined}
        onClick={onMain}
        className={cn(
          surface,
          "overflow-hidden active:scale-[0.98]",
          size === "sm" ? "gap-1.5 rounded-s-md ps-2 pe-2.5" : "gap-2 rounded-s-lg ps-2.5 pe-3",
          busy && "cursor-progress hover:border-line-2 hover:bg-raised active:scale-100",
          status === "failed" ? "text-danger" : "text-fg",
        )}
      >
        <span className="relative grid size-4 shrink-0 place-items-center">
          <AnimatePresence initial={false}>
            <motion.span
              key={status}
              className="absolute inset-0 grid place-items-center"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
              transition={reduce ? { duration: 0.12 } : spring.pop}
            >
              <Glyph status={status} reduce={reduce} />
            </motion.span>
          </AnimatePresence>
        </span>

        {/* Every label shares one grid cell, so the button is as wide as the longest and never moves its neighbors. */}
        <span className="grid overflow-hidden py-1 text-start tabular">
          {[...formats.map((f) => `${label} ${f.label}`), "Exporting 100%", readyLabel, retryLabel].map((l, i) => (
            <span key={i} aria-hidden className="invisible col-start-1 row-start-1 whitespace-nowrap">{l}</span>
          ))}
          <AnimatePresence initial={false}>
            <motion.span
              // The percentage ticks in place; only a change of state swaps the label.
              key={busy ? "exporting" : text}
              className="col-start-1 row-start-1 whitespace-nowrap"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: reduce ? 0.12 : 0.18, ease: ease.out }}
            >
              {text}
            </motion.span>
          </AnimatePresence>
        </span>

        {/* Progress runs along the button's own bottom edge. */}
        <span aria-hidden className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-0.5 overflow-hidden transition-opacity duration-200", busy ? "opacity-100" : "opacity-0")}>
          {percent == null ? (
            busy && <span className="block h-full w-full origin-left animate-indeterminate bg-fg motion-reduce:animate-none motion-reduce:opacity-60" />
          ) : (
            <motion.span style={{ scaleX: fraction }} className="block h-full w-full origin-left bg-fg" />
          )}
        </span>
      </button>

      {busy ? (
        <button
          type="button"
          aria-label="Cancel export"
          onClick={() => {
            cancel();
            setAnnounce("Export cancelled");
            // This button is about to be replaced by the chevron; keep focus in the control.
            mainRef.current?.focus();
          }}
          className={cn(surface, "-ms-px text-fg-2 hover:text-fg active:scale-[0.94]", size === "sm" ? "w-7 rounded-e-md" : "w-8 rounded-e-lg", "before:absolute before:-inset-y-2 before:-end-2 before:start-0 before:content-[''] pointer-fine:before:hidden")}
        >
          <X />
        </button>
      ) : (
        <Menu.Root>
          <Menu.Trigger
            disabled={disabled}
            aria-label="Export options"
            className={cn(
              surface,
              "group/chev -ms-px text-fg-2 hover:text-fg active:scale-[0.94] data-popup-open:border-fg-4 data-popup-open:bg-hover data-popup-open:text-fg",
              size === "sm" ? "w-7 rounded-e-md" : "w-8 rounded-e-lg",
              "before:absolute before:-inset-y-2 before:-end-2 before:start-0 before:content-[''] pointer-fine:before:hidden",
            )}
          >
            <ChevronDown className="transition-transform duration-200 ease-out-expo group-data-popup-open/chev:rotate-180 motion-reduce:transition-none" />
          </Menu.Trigger>
          <Menu.Portal container={container}>
            <Menu.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={8} className="z-(--z-dropdown) outline-none">
              <Menu.Popup
                // The chevron gives way to Cancel once an export starts, so focus returns to the main button.
                finalFocus={mainRef}
                className={cn(
                  "max-h-(--available-height) w-[min(17rem,var(--available-width))] overflow-y-auto overscroll-contain rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none [scrollbar-width:none]",
                  "origin-(--transform-origin) transition-[opacity,scale,translate] duration-180 ease-out-expo",
                  "data-starting-style:scale-96 data-starting-style:opacity-0 data-[side=bottom]:data-starting-style:-translate-y-1 data-[side=top]:data-starting-style:translate-y-1",
                  "data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-120",
                  "data-instant:duration-0 motion-reduce:scale-100 motion-reduce:translate-none",
                )}
              >
                <Menu.RadioGroup value={format} onValueChange={(v) => setFormat(v as string)}>
                  <Menu.GroupLabel className={labelClass}>Format</Menu.GroupLabel>
                  {formats.map((f) => (
                    <Menu.RadioItem key={f.value} value={f.value} label={f.label} className={rowClass}>
                      <Dot />
                      <span className="w-10 shrink-0 font-mono text-[12px] tabular">{f.label}</span>
                      {f.description && <span className="min-w-0 flex-1 truncate text-[12px] text-fg-3 group-data-highlighted/item:text-fg-2">{f.description}</span>}
                    </Menu.RadioItem>
                  ))}
                </Menu.RadioGroup>
                {scopes.length > 0 && (
                  <>
                    <Menu.Separator className="-mx-1 my-1 h-px bg-line" />
                    <Menu.RadioGroup value={scope} onValueChange={(v) => setScope(v as string)}>
                      <Menu.GroupLabel className={labelClass}>Scope</Menu.GroupLabel>
                      {scopes.map((s) => (
                        <Menu.RadioItem key={s.value} value={s.value} disabled={s.disabled} className={rowClass}>
                          <Dot />
                          <span className="min-w-0 flex-1 truncate">{s.label}</span>
                          {s.detail && <span className="shrink-0 ps-3 font-mono text-[11px] text-fg-3 tabular group-data-disabled/item:text-fg-4">{s.detail}</span>}
                        </Menu.RadioItem>
                      ))}
                    </Menu.RadioGroup>
                  </>
                )}
                <Menu.Separator className="-mx-1 my-1 h-px bg-line" />
                <Menu.Item onClick={begin} className={cn(rowClass, "font-medium")}>
                  <span aria-hidden className="grid size-4 shrink-0 place-items-center text-fg-2 [&_svg]:size-4">
                    <Download />
                  </span>
                  <span className="min-w-0 flex-1 truncate">
                    {label} {currentScope ? `${currentScope.label.toLowerCase()} as ` : ""}
                    {current?.label}
                  </span>
                  <kbd aria-hidden className="font-sans text-[12px] text-fg-3 pointer-coarse:hidden">↵</kbd>
                </Menu.Item>
                {onPrint && (
                  <Menu.Item onClick={onPrint} className={rowClass}>
                    <span aria-hidden className="grid size-4 shrink-0 place-items-center text-fg-3 group-data-highlighted/item:text-fg-2 [&_svg]:size-4">
                      <File />
                    </span>
                    <span className="min-w-0 flex-1 truncate">Print</span>
                    <kbd aria-hidden className="font-sans text-[12px] tracking-[0.04em] text-fg-3 pointer-coarse:hidden">⌘P</kbd>
                  </Menu.Item>
                )}
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      )}

      <span role="status" aria-live="polite" className="sr-only">{announce}</span>
    </div>
  );
}

function Dot() {
  return (
    <span aria-hidden className="grid size-4 shrink-0 place-items-center">
      <Menu.RadioItemIndicator className="block size-1.5 rounded-full bg-current" />
    </span>
  );
}

function Glyph({ status, reduce }: { status: ExportStatus; reduce: boolean }) {
  const common = { width: 16, height: 16, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (status === "ready")
    return (
      <svg {...common}>
        <motion.path d="M3.5 8.5 6.5 11.5 12.5 4.5" initial={reduce ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.28, ease: ease.out, delay: 0.04 }} />
      </svg>
    );
  if (status === "failed") return <Refresh />;
  if (status === "exporting")
    return (
      <svg {...common} className="animate-spin motion-reduce:animate-[spin_2s_linear_infinite]">
        <path d="M8 2.25a5.75 5.75 0 1 0 5.75 5.75" />
      </svg>
    );
  return <Download />;
}
