"use client";
import { Collapsible } from "@base-ui/react/collapsible";
import { createContext, use, useId, useMemo } from "react";
import { cn } from "@/lib/cn";
import { Alert, ChevronRight, Refresh } from "@/lib/icons";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

type PanelContextValue = {
  titleId: string;
  level: Level;
  collapsible: boolean;
  loading: boolean;
  error: React.ReactNode;
  onRetry?: () => void;
  retryLabel: string;
};

const PanelContext = createContext<PanelContextValue | null>(null);

function usePanel(part: string) {
  const ctx = use(PanelContext);
  if (!ctx) throw new Error(`<${part}> must be inside <Panel>`);
  return ctx;
}

const ring = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";

/* -------------------------------------------------------------------------------------------------
 * Panel
 * -----------------------------------------------------------------------------------------------*/

export type PanelProps = Omit<React.ComponentProps<"div">, "onError"> & {
  /** Heading level PanelTitle renders at, so the panel fits the page outline it is dropped into. */
  headingLevel?: Level;
  /** Lets the title fold the body and footer away. */
  collapsible?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Draws a thin indeterminate bar along the top edge. Content stays mounted and readable. */
  loading?: boolean;
  /** When set, the body shows this message instead of its content. Say what failed and what is stale. */
  error?: React.ReactNode;
  /** Adds a retry button to the error state. */
  onRetry?: () => void;
  retryLabel?: string;
};

/**
 * The container dashboards are made of: a labeled region with a header, a body and a footer.
 * Square and hairlined, so panels tile edge to edge or sit in a grid with a gap.
 */
export function Panel({
  headingLevel = 3,
  collapsible = false,
  open,
  defaultOpen = true,
  onOpenChange,
  loading = false,
  error,
  onRetry,
  retryLabel = "Retry",
  className,
  children,
  ...rest
}: PanelProps) {
  const titleId = useId();
  const ctx = useMemo(
    () => ({ titleId, level: headingLevel, collapsible, loading, error, onRetry, retryLabel }),
    [titleId, headingLevel, collapsible, loading, error, onRetry, retryLabel],
  );
  const failed = error !== undefined && error !== null && error !== false;

  return (
    <PanelContext value={ctx}>
      <Collapsible.Root
        // A panel that cannot fold is simply always open.
        open={collapsible ? open : true}
        defaultOpen={defaultOpen}
        onOpenChange={(next) => onOpenChange?.(next)}
        render={<section />}
        aria-labelledby={titleId}
        aria-busy={loading || undefined}
        data-state={failed ? "error" : loading ? "loading" : "idle"}
        data-collapsible={collapsible || undefined}
        className={cn("group/panel relative flex min-w-0 flex-col border border-line bg-frame text-fg", className)}
        {...rest}
      >
        {children}
        {loading && (
          // Waits 150ms before showing, so a refresh that returns at once never flickers a bar.
          <span
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-px h-0.5 overflow-hidden opacity-100 transition-opacity delay-150 duration-150 starting:opacity-0"
          >
            <span className="absolute inset-0 animate-indeterminate bg-fg-2 motion-reduce:animate-pulse-soft" />
          </span>
        )}
        <span role="status" aria-live="polite" className="sr-only">
          {loading ? "Loading" : ""}
        </span>
      </Collapsible.Root>
    </PanelContext>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Header, title, actions
 * -----------------------------------------------------------------------------------------------*/

export type PanelHeaderProps = React.ComponentProps<"div">;

/** The 36px bar across the top. Its hairline goes when the body is folded, so a closed panel is one clean row. */
export function PanelHeader({ className, ...rest }: PanelHeaderProps) {
  return (
    <div
      className={cn(
        "flex h-9 shrink-0 items-center gap-2 border-b border-line pl-3 pr-1.5 transition-[border-color] duration-150 group-data-closed/panel:border-transparent",
        className,
      )}
      {...rest}
    />
  );
}

export type PanelTitleProps = React.ComponentProps<"h3"> & {
  /** Overrides the panel's headingLevel for this title. */
  level?: Level;
};

/** A real heading that names the panel's region. In a collapsible panel it is also the button that folds it. */
export function PanelTitle({ level, className, children, ...rest }: PanelTitleProps) {
  const ctx = usePanel("PanelTitle");
  const Tag = `h${level ?? ctx.level}` as "h3";
  const text = "truncate text-[12.5px] font-medium leading-5 tracking-[-0.005em] text-fg";

  if (!ctx.collapsible) {
    return (
      <Tag id={ctx.titleId} className={cn("min-w-0 flex-1", text, className)} {...rest}>
        {children}
      </Tag>
    );
  }

  return (
    <Tag className={cn("flex min-w-0 flex-1", className)} {...rest}>
      <Collapsible.Trigger
        className={cn(
          "group/trigger relative -ml-1.5 flex h-7 min-w-0 flex-1 select-none items-center gap-1 rounded-md pl-1 pr-1.5 text-left",
          "transition-[scale] duration-150 active:scale-[0.99] active:duration-75",
          "pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-2 pointer-coarse:before:content-['']",
          ring,
          "focus-visible:-outline-offset-1",
        )}
      >
        <ChevronRight
          size={14}
          className="shrink-0 text-fg-3 transition-[rotate,color] duration-150 ease-out-expo group-hover/trigger:text-fg-2 group-data-panel-open/trigger:rotate-90 motion-reduce:transition-none"
        />
        <span id={ctx.titleId} className={cn("min-w-0", text)}>
          {children}
        </span>
      </Collapsible.Trigger>
    </Tag>
  );
}

export type PanelActionsProps = React.ComponentProps<"div">;

/** Controls at the end of the header: refresh, expand, a menu. Keep them 28px so the bar stays 36. */
export function PanelActions({ className, ...rest }: PanelActionsProps) {
  return <div className={cn("ml-auto flex shrink-0 items-center gap-0.5 text-fg-3", className)} {...rest} />;
}

/* -------------------------------------------------------------------------------------------------
 * Body
 * -----------------------------------------------------------------------------------------------*/

export type PanelBodyProps = React.ComponentProps<"div"> & {
  /** Drops the padding so a table, chart or map touches the panel's edges. */
  bleed?: boolean;
  /** Shown instead of the content when it is given something to render, e.g. `empty={rows.length === 0 && <PanelEmpty … />}`. */
  empty?: React.ReactNode;
};

export function PanelBody({ bleed = false, empty, className, children, ...rest }: PanelBodyProps) {
  const ctx = usePanel("PanelBody");
  const failed = ctx.error !== undefined && ctx.error !== null && ctx.error !== false;
  const isEmpty = empty !== undefined && empty !== null && empty !== false;

  const body = (
    <div className={cn("relative min-h-0 min-w-0 flex-1", !bleed && !failed && !isEmpty && "p-3", className)} {...rest}>
      {failed ? (
        <div role="alert" className="flex flex-col items-start gap-2.5 p-3">
          <div className="flex items-start gap-2 text-[12.5px] leading-[18px] text-fg-2">
            <Alert className="mt-px shrink-0 text-danger" />
            <div className="min-w-0 text-pretty">{ctx.error}</div>
          </div>
          {ctx.onRetry && (
            <button
              type="button"
              onClick={ctx.onRetry}
              disabled={ctx.loading}
              className={cn(
                "relative ml-6 inline-flex h-7 select-none items-center gap-1.5 rounded-md border border-line-2 bg-raised pl-2 pr-2.5 text-[12px] font-medium text-fg",
                "transition-[background-color,border-color,scale,opacity] duration-150 hover:border-fg-4 hover:bg-hover active:scale-[0.97] active:duration-75",
                "disabled:pointer-events-none disabled:opacity-60",
                "pointer-coarse:before:absolute pointer-coarse:before:-inset-2 pointer-coarse:before:content-['']",
                ring,
              )}
            >
              <Refresh size={14} className={cn("text-fg-3", ctx.loading && "animate-spin-slow motion-reduce:animate-none")} />
              {ctx.retryLabel}
            </button>
          )}
        </div>
      ) : isEmpty ? (
        empty
      ) : (
        children
      )}
    </div>
  );

  if (!ctx.collapsible) return body;

  return (
    <Collapsible.Panel
      hiddenUntilFound
      className={cn(
        "flex h-(--collapsible-panel-height) min-h-0 flex-col overflow-hidden transition-[height] duration-200 ease-in-out-quart",
        "data-starting-style:h-0 data-ending-style:h-0 data-ending-style:duration-150 motion-reduce:transition-none",
        "[&[hidden]:not([hidden=until-found])]:hidden",
      )}
    >
      {body}
    </Collapsible.Panel>
  );
}

export type PanelEmptyProps = Omit<React.ComponentProps<"div">, "title"> & {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
};

/** A quiet, centered empty state sized for a panel. Children are the one action that fills it. */
export function PanelEmpty({ icon, title, description, className, children, ...rest }: PanelEmptyProps) {
  return (
    <div className={cn("flex h-full min-h-28 flex-col items-center justify-center gap-1 px-4 py-6 text-center", className)} {...rest}>
      {icon && (
        <span aria-hidden className="mb-1 grid size-4 place-items-center text-fg-4">
          {icon}
        </span>
      )}
      <p className="text-[12.5px] font-medium leading-[18px] text-fg-2">{title}</p>
      {description && <p className="max-w-[32ch] text-pretty text-[12px] leading-[17px] text-fg-3">{description}</p>}
      {children && <div className="mt-2 flex items-center gap-2">{children}</div>}
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Footer
 * -----------------------------------------------------------------------------------------------*/

export type PanelFooterProps = React.ComponentProps<"div">;

/** A 32px strip for totals, a timestamp or a "view all" link. Folds away with the body. */
export function PanelFooter({ className, ...rest }: PanelFooterProps) {
  return (
    <div
      className={cn(
        "flex min-h-8 shrink-0 items-center gap-2 border-t border-line px-3 text-[11.5px] leading-4 text-fg-3 group-data-closed/panel:hidden",
        className,
      )}
      {...rest}
    />
  );
}
