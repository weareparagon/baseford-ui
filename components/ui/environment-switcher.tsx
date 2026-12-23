"use client";
import { Menu } from "@base-ui/react/menu";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { Check, ChevronsUpDown, Loader } from "@/lib/icons";
import { ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

export type EnvironmentTone = "danger" | "warning" | "info" | "success" | "neutral";

export type Environment = {
  id: string;
  name: string;
  /** One line on what this context is and what acting in it touches. */
  description?: string;
  /** Sets the color and the shape together, so the context is never told apart by color alone. */
  tone?: EnvironmentTone;
  /** Ask before switching here. Pass a string to say what is at stake. */
  guarded?: boolean | string;
  disabled?: boolean;
};

/* -------------------------------------------------------------------------------------------------
 * Tone: one color and one shape each
 * -----------------------------------------------------------------------------------------------*/

const TEXT: Record<EnvironmentTone, string> = {
  danger: "text-danger",
  warning: "text-warning",
  info: "text-info",
  success: "text-success",
  neutral: "text-fg-3",
};
const WASH: Record<EnvironmentTone, string> = {
  danger: "border-danger/45 bg-danger-soft",
  warning: "border-warning/45 bg-warning-soft",
  info: "border-info/45 bg-info-soft",
  success: "border-success/45 bg-success-soft",
  neutral: "border-line-2 bg-raised",
};

export type EnvironmentMarkProps = React.ComponentProps<"svg"> & { tone?: EnvironmentTone };

/** The shape that goes with a tone: square, triangle, diamond, circle, ring. */
export function EnvironmentMark({ tone = "neutral", className, ...rest }: EnvironmentMarkProps) {
  return (
    <svg aria-hidden viewBox="0 0 10 10" fill="currentColor" className={cn("size-2.5 shrink-0", TEXT[tone], className)} {...rest}>
      {tone === "danger" && <rect x="1" y="1" width="8" height="8" rx="1" />}
      {tone === "warning" && <path d="M5 .75 9.6 9H.4z" />}
      {tone === "info" && <path d="M5 .4 9.6 5 5 9.6.4 5z" />}
      {tone === "success" && <circle cx="5" cy="5" r="4.25" />}
      {tone === "neutral" && <circle cx="5" cy="5" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.7" />}
    </svg>
  );
}

const noop = () => () => {};
function useIsMac() {
  return useSyncExternalStore(noop, () => /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent), () => false);
}

/* -------------------------------------------------------------------------------------------------
 * Switcher
 * -----------------------------------------------------------------------------------------------*/

export type EnvironmentSwitcherProps = Omit<React.ComponentProps<"button">, "value" | "defaultValue" | "onChange" | "children"> & {
  environments: Environment[];
  value?: string;
  defaultValue?: string;
  /** Called once a switch is committed (after confirmation for a guarded one). Return a promise to show it pending; a rejection puts the previous context back. */
  onValueChange?: (id: string, environment: Environment) => void | Promise<unknown>;
  /** Modifier for the 1–9 shortcuts, or false for none. A shortcut to a guarded context opens the confirmation; it never switches on its own. */
  shortcut?: "alt" | "ctrl" | "mod" | false;
  /** What is being switched, for the menu heading and the accessible name. */
  label?: string;
  size?: "sm" | "md";
  /** Where the menu is portaled. Defaults to the body. */
  container?: Menu.Portal.Props["container"];
};

const rowClass =
  "group/item relative flex cursor-default select-none items-start gap-2.5 rounded-lg px-2 py-1.5 text-[13px] leading-[18px] outline-none transition-colors duration-100 data-highlighted:bg-fg/[0.06] data-disabled:opacity-50";
const confirmButton =
  "flex h-7 flex-1 cursor-default select-none items-center justify-center rounded-md px-2 text-[12.5px] font-medium outline-none transition-[background-color,border-color,scale] duration-100 active:scale-[0.97] pointer-coarse:h-9";

/**
 * Shows which operating context you are in, always by name, color and shape, and
 * switches between them. A guarded context asks for confirmation inside the menu
 * before anything changes.
 */
export function EnvironmentSwitcher({
  environments,
  value: valueProp,
  defaultValue,
  onValueChange,
  shortcut = "alt",
  label = "Environment",
  size = "md",
  container,
  disabled,
  className,
  ...rest
}: EnvironmentSwitcherProps) {
  const reduce = !!useReducedMotion();
  const mac = useIsMac();
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue: defaultValue ?? environments[0]?.id ?? "" });
  const current = environments.find((e) => e.id === value) ?? environments[0];
  const [open, setOpen] = useState(false);
  // The guarded context waiting on a yes.
  const [confirming, setConfirming] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [dir, setDir] = useState(1);
  const cancelRef = useRef<HTMLDivElement>(null);
  const tone = current?.tone ?? "neutral";

  const commit = async (next: Environment) => {
    const prev = current;
    setConfirming(null);
    setOpen(false);
    if (!prev || next.id === prev.id) return;
    setDir(environments.indexOf(next) >= environments.indexOf(prev) ? 1 : -1);
    setValue(next.id);
    const result = onValueChange?.(next.id, next);
    if (!(result instanceof Promise)) return setAnnounce(`Now in ${next.name}`);
    setPending(true);
    try {
      await result;
      setAnnounce(`Now in ${next.name}`);
    } catch {
      setDir((d) => -d);
      setValue(prev.id);
      setAnnounce(`Could not switch to ${next.name}. Still in ${prev.name}.`);
    } finally {
      setPending(false);
    }
  };

  const request = (next: Environment) => {
    if (next.disabled || pending) return;
    if (next.id === current?.id) return setOpen(false);
    if (next.guarded) {
      setConfirming(next.id);
      setOpen(true);
      return;
    }
    commit(next);
  };

  // The confirmation opens with focus on Cancel, the safe answer.
  useEffect(() => {
    if (!confirming || !open) return;
    const frame = requestAnimationFrame(() => cancelRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [confirming, open]);

  const latest = useRef(request);
  useEffect(() => {
    latest.current = request;
  });
  useEffect(() => {
    if (!shortcut || disabled) return;
    const onKey = (e: KeyboardEvent) => {
      const want = shortcut === "mod" ? (mac ? e.metaKey : e.ctrlKey) : shortcut === "alt" ? e.altKey : e.ctrlKey;
      if (!want || e.shiftKey || e.repeat) return;
      const n = /^Digit[1-9]$/.test(e.code) ? Number(e.code.slice(5)) : 0;
      const target = environments[n - 1];
      if (!n || !target) return;
      e.preventDefault();
      latest.current(target);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [shortcut, disabled, mac, environments]);

  const keyLabel = shortcut === "mod" ? (mac ? "⌘" : "Ctrl ") : shortcut === "alt" ? (mac ? "⌥" : "Alt ") : shortcut === "ctrl" ? (mac ? "⌃" : "Ctrl ") : "";
  const ariaMod = shortcut === "mod" ? (mac ? "Meta" : "Control") : shortcut === "alt" ? "Alt" : "Control";

  if (!current) return null;

  return (
    <>
      <Menu.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setConfirming(null);
        }}
      >
        <Menu.Trigger
          disabled={disabled}
          data-tone={tone}
          data-size={size}
          aria-label={`${label}: ${current.name}`}
          aria-busy={pending || undefined}
          className={cn(
            "group/env relative inline-flex min-w-0 max-w-full shrink-0 select-none items-center border font-medium tracking-[-0.005em] text-fg outline-none",
            "touch-manipulation [-webkit-tap-highlight-color:transparent]",
            "focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3",
            "transition-[background-color,border-color,scale] duration-200 ease-out active:scale-[0.98] active:duration-75",
            "data-disabled:pointer-events-none data-disabled:opacity-50",
            "before:absolute before:-inset-1.5 before:content-[''] pointer-fine:before:hidden",
            size === "sm" ? "h-7 gap-1.5 rounded-md ps-2 pe-1 text-[12px]" : "h-8 gap-2 rounded-lg ps-2.5 pe-1.5 text-[12.5px]",
            WASH[tone],
            className,
          )}
          {...rest}
        >
          {/* Mark and name roll together, in the direction the list runs. */}
          <span className="grid min-w-0 overflow-hidden">
            <AnimatePresence initial={false} custom={dir}>
              <motion.span
                key={current.id}
                custom={dir}
                variants={{
                  enter: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, y: d * 10 }),
                  center: { opacity: 1, y: 0 },
                  exit: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, y: d * -10 }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: reduce ? 0.12 : 0.2, ease: ease.out }}
                className="col-start-1 row-start-1 flex min-w-0 items-center gap-2"
              >
                <EnvironmentMark tone={tone} />
                <span className="truncate">{current.name}</span>
              </motion.span>
            </AnimatePresence>
          </span>
          <span className="grid size-4 shrink-0 place-items-center text-fg-3 transition-colors group-hover/env:text-fg-2 group-data-popup-open/env:text-fg">
            {pending ? <Loader size={13} className="animate-spin motion-reduce:animate-[spin_2s_linear_infinite]" /> : <ChevronsUpDown size={14} />}
          </span>
        </Menu.Trigger>

        <Menu.Portal container={container}>
          <Menu.Positioner side="bottom" align="end" sideOffset={6} collisionPadding={8} className="z-(--z-popover) outline-none">
            <Menu.Popup
              className={cn(
                "max-h-(--available-height) w-[min(19rem,var(--available-width))] overflow-y-auto overscroll-contain rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none [scrollbar-width:none]",
                "origin-(--transform-origin) transition-[opacity,scale,translate] duration-180 ease-out-expo",
                "data-starting-style:scale-96 data-starting-style:opacity-0 data-[side=bottom]:data-starting-style:-translate-y-1 data-[side=top]:data-starting-style:translate-y-1",
                "data-ending-style:scale-98 data-ending-style:opacity-0 data-ending-style:duration-120",
                "data-instant:duration-0 motion-reduce:scale-100 motion-reduce:translate-none",
              )}
            >
              <Menu.Group>
                <Menu.GroupLabel className="select-none px-2 pb-1 pt-1.5 font-mono text-2xs uppercase tracking-[0.08em] text-fg-3">{label}</Menu.GroupLabel>
                {environments.map((env, i) => {
                  const active = env.id === current.id;
                  const asking = confirming === env.id;
                  const t = env.tone ?? "neutral";
                  return (
                    <div key={env.id}>
                      <Menu.Item
                        role="menuitemradio"
                        aria-checked={active}
                        aria-expanded={env.guarded && !active ? asking : undefined}
                        aria-keyshortcuts={shortcut && i < 9 ? `${ariaMod}+${i + 1}` : undefined}
                        disabled={env.disabled}
                        closeOnClick={false}
                        label={env.name}
                        onClick={() => request(env)}
                        className={cn(rowClass, asking && "bg-fg/[0.04]")}
                      >
                        <span className="grid h-[18px] w-4 shrink-0 place-items-center">
                          <EnvironmentMark tone={t} />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate font-medium">{env.name}</span>
                          {env.description && <span className="line-clamp-2 text-[12px] leading-4 text-fg-3">{env.description}</span>}
                        </span>
                        <span className="grid h-[18px] min-w-6 shrink-0 place-items-center justify-items-end">
                          {active ? (
                            <Check size={14} className="text-fg" />
                          ) : (
                            shortcut && i < 9 && <kbd className="font-mono text-2xs text-fg-4 tabular pointer-coarse:hidden">{keyLabel}{i + 1}</kbd>
                          )}
                        </span>
                      </Menu.Item>

                      {env.guarded && (
                        // The question opens under the row it is about, so the menu grows instead of changing into something else.
                        <div
                          data-open={asking || undefined}
                          className="grid grid-rows-[0fr] transition-[grid-template-rows] duration-180 ease-out-expo data-open:grid-rows-[1fr] motion-reduce:transition-none"
                        >
                          <div className="overflow-hidden">
                            {asking && (
                              <div role="group" aria-label={`Confirm switching to ${env.name}`} className="mx-1 mb-1 mt-0.5 rounded-lg border border-line bg-frame p-2">
                                <p className="pb-2 text-[12px] leading-4 text-fg-2">
                                  {typeof env.guarded === "string" ? env.guarded : `You are leaving ${current.name}. What you do next happens in ${env.name}.`}
                                </p>
                                <div className="flex gap-1.5">
                                  <Menu.Item
                                    ref={cancelRef}
                                    closeOnClick={false}
                                    onClick={() => setConfirming(null)}
                                    className={cn(confirmButton, "border border-line-2 bg-raised text-fg data-highlighted:border-fg-4 data-highlighted:bg-hover")}
                                  >
                                    Stay in {current.name}
                                  </Menu.Item>
                                  <Menu.Item onClick={() => commit(env)} className={cn(confirmButton, "bg-fg text-frame data-highlighted:bg-fg/85")}>
                                    Switch
                                  </Menu.Item>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </Menu.Group>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <span role="status" aria-live="polite" className="sr-only">{announce}</span>
    </>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Strip
 * -----------------------------------------------------------------------------------------------*/

const STRIP: Record<EnvironmentTone, string> = {
  danger: "border-danger/30 bg-danger-soft",
  warning: "border-warning/30 bg-warning-soft",
  info: "border-info/30 bg-info-soft",
  success: "border-success/30 bg-success-soft",
  neutral: "border-line bg-fg/[0.04]",
};

export type EnvironmentStripProps = Omit<React.ComponentProps<"div">, "children"> & {
  environment: Environment;
  /** Collapse the strip, for the context that needs no reminder. */
  open?: boolean;
  /** The message after the name. Defaults to the environment's description. */
  children?: React.ReactNode;
};

/**
 * A thin, persistent band under the app header that names the context on every
 * screen. It opens and closes by height, so the page below moves once and smoothly.
 */
export function EnvironmentStrip({ environment, open = true, className, children, ...rest }: EnvironmentStripProps) {
  const tone = environment.tone ?? "neutral";
  const message = children ?? environment.description;
  return (
    <div
      role="note"
      aria-label={`Environment: ${environment.name}`}
      aria-hidden={!open || undefined}
      data-tone={tone}
      data-open={open || undefined}
      className={cn("grid grid-rows-[0fr] transition-[grid-template-rows] duration-200 ease-out-expo data-open:grid-rows-[1fr] motion-reduce:transition-none", className)}
      {...rest}
    >
      <div className="overflow-hidden">
        <div className={cn("flex h-6 items-center gap-2 border-b px-3 transition-colors duration-200", STRIP[tone])}>
          <EnvironmentMark tone={tone} className="size-2" />
          <span className="shrink-0 font-mono text-2xs uppercase tracking-[0.08em] text-fg">{environment.name}</span>
          {message != null && <span className="min-w-0 truncate text-[11.5px] leading-4 text-fg-2">{message}</span>}
        </div>
      </div>
    </div>
  );
}
