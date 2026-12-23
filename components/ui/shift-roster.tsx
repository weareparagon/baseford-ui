"use client";
import { Menu } from "@base-ui/react/menu";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { ChevronLeft, ChevronRight } from "@/lib/icons";
import NumberFlow from "@/lib/number";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Model
 * -----------------------------------------------------------------------------------------------*/

/** How a code's chip is drawn. Every code gets its own texture, so the roster reads without color. */
export type ShiftPattern = "solid" | "strong" | "hatch" | "dots" | "outline" | "none";

export type ShiftCode = {
  /** What the cell shows: "D", "N", "Off". Up to three characters. */
  code: string;
  /** The full name, used in the menu, the legend and announcements: "Night shift". */
  label: string;
  /** Hours counted toward the person's total. */
  hours: number;
  pattern?: ShiftPattern;
  /** The key that assigns it. Defaults to the code's first letter. */
  key?: string;
  /** Counts toward the day's coverage. Leave it off for leave, training and days off. */
  staffs?: boolean;
};

export type RosterPerson = {
  id: string;
  name: string;
  /** A role or qualification tag: "B1", "Lead", "Avionics". */
  role?: string;
  /** This person's hours limit for the visible period. Falls back to `hoursLimit`. */
  maxHours?: number;
};

/** Shift codes by `rosterKey(personId, day)`. A missing key is an unassigned day. */
export type RosterValue = Record<string, string>;

const pad = (n: number) => String(n).padStart(2, "0");
const dayId = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monday = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));

/** The key of one person's day in the value map: "okafor:2026-05-12". */
export const rosterKey = (personId: string, day: Date) => `${personId}:${dayId(day)}`;

export const defaultShiftCodes: ShiftCode[] = [
  { code: "D", label: "Day shift", hours: 8, pattern: "solid", staffs: true },
  { code: "S", label: "Swing shift", hours: 8, pattern: "hatch", staffs: true },
  { code: "N", label: "Night shift", hours: 8, pattern: "strong", staffs: true },
  { code: "Tr", label: "Training", hours: 8, pattern: "dots" },
  { code: "Lv", label: "Leave", hours: 0, pattern: "outline" },
  { code: "Off", label: "Off", hours: 0, pattern: "none" },
];

const ink = "color-mix(in oklab, var(--fg) 26%, transparent)";
const chipClass: Record<ShiftPattern, string> = {
  solid: "bg-fg/[0.12] text-fg",
  strong: "bg-fg text-frame",
  hatch: "border border-line-2 text-fg",
  dots: "border border-line-2 text-fg",
  outline: "border border-dashed border-fg-4 text-fg-2",
  none: "text-fg-4",
};
const chipImage: Partial<Record<ShiftPattern, React.CSSProperties>> = {
  hatch: { backgroundImage: `repeating-linear-gradient(135deg, ${ink} 0 1.5px, transparent 1.5px 5px)` },
  dots: { backgroundImage: `radial-gradient(${ink} 1px, transparent 1.3px)`, backgroundSize: "5px 5px" },
};

function Chip({ code, className }: { code: ShiftCode; className?: string }) {
  const pattern = code.pattern ?? "solid";
  return (
    <span
      data-pattern={pattern}
      style={chipImage[pattern]}
      className={cn("grid h-6 w-full place-items-center rounded-sm font-mono text-[11px] font-medium leading-none", chipClass[pattern], className)}
    >
      {/* A backing plate keeps the letters legible over the hatch and the dots. */}
      <span className={cn((pattern === "hatch" || pattern === "dots") && "rounded-[2px] bg-raised px-0.5 py-px")}>{code.code}</span>
    </span>
  );
}

/* -------------------------------------------------------------------------------------------------
 * Roster
 * -----------------------------------------------------------------------------------------------*/

type Cell = { r: number; c: number };
const none = () => () => {};

export type ShiftRosterChange = { keys: string[]; code: string | null };

export type ShiftRosterProps = Omit<React.ComponentProps<"div">, "onChange" | "defaultValue"> & {
  people: RosterPerson[];
  value?: RosterValue;
  defaultValue?: RosterValue;
  /** Called with the whole next map, and what changed: the keys touched and the code (null when cleared). */
  onChange?: (value: RosterValue, change: ShiftRosterChange) => void;
  codes?: ShiftCode[];
  /** The first day shown. Defaults to the Monday of the current week. */
  start?: Date;
  defaultStart?: Date;
  onStartChange?: (start: Date) => void;
  /** How many days are shown. */
  days?: number;
  /** People needed on shift each day: one number, or a function of the day. */
  required?: number | ((day: Date) => number);
  /** Hours each person may be rostered across the visible days before the total is flagged. */
  hoursLimit?: number;
  /** Overrides the clock, for tests and fixed demos. */
  today?: Date;
  locale?: string;
  readOnly?: boolean;
  /** The grid's accessible name. */
  label?: string;
  /** Show the key to the codes under the grid. */
  legend?: boolean;
  /** Where the assign menu portals to. */
  container?: Menu.Portal.Props["container"];
};

const iconButton = cn(
  "relative grid size-7 place-items-center rounded-md text-fg-3 outline-none transition-[background-color,color,scale] duration-150 ease-out",
  "hover:bg-hover hover:text-fg active:scale-[0.94] active:duration-75 focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3",
  "before:absolute before:-inset-2 before:content-[''] pointer-fine:before:hidden",
);

export function ShiftRoster({
  people,
  value: valueProp,
  defaultValue,
  onChange,
  codes = defaultShiftCodes,
  start: startProp,
  defaultStart,
  onStartChange,
  days = 14,
  required,
  hoursLimit,
  today: todayProp,
  locale = "en-GB",
  readOnly = false,
  label = "Shift roster",
  legend = true,
  container,
  className,
  ...rest
}: ShiftRosterProps) {
  const baseId = useId();
  const reduce = useReducedMotion();
  const gridRef = useRef<HTMLDivElement>(null);
  const change = useRef<ShiftRosterChange>({ keys: [], code: null });
  const [value, setValue] = useControllableState<RosterValue>({ value: valueProp, defaultValue: defaultValue ?? {}, onChange: (next) => onChange?.(next, change.current) });

  // The clock only exists in the browser; the server renders without a "today".
  const clockDay = useSyncExternalStore(none, () => dayId(new Date()), () => null);
  const todayId = todayProp ? dayId(todayProp) : clockDay;
  const [innerStart, setInnerStart] = useState<Date | undefined>(defaultStart);
  const fallback = useMemo(() => {
    if (!todayId) return null;
    const [y, m, d] = todayId.split("-").map(Number);
    return monday(new Date(y, m - 1, d));
  }, [todayId]);
  const start = startProp ?? innerStart ?? fallback;
  const setStart = (next: Date) => {
    if (startProp === undefined) setInnerStart(next);
    onStartChange?.(next);
  };

  const [active, setActive] = useState<Cell>({ r: 0, c: 0 });
  const [anchor, setAnchor] = useState<Cell | null>(null);
  const [menu, setMenu] = useState<Cell | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  // Typed codes land in one frame; a code picked with the pointer gets a short pop.
  const [instant, setInstant] = useState(true);
  const [announcement, setAnnouncement] = useState("");
  const drag = useRef<{ origin: Cell; moved: boolean } | null>(null);

  const codeBy = useMemo(() => new Map(codes.map((c) => [c.code, c])), [codes]);
  const keyBy = useMemo(() => new Map(codes.map((c) => [(c.key ?? c.code[0]).toLowerCase(), c])), [codes]);
  const dates = useMemo(() => (start ? Array.from({ length: days }, (_, i) => addDays(start, i)) : []), [start, days]);
  const fmt = useMemo(
    () => ({
      weekday: new Intl.DateTimeFormat(locale, { weekday: "short" }),
      long: new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }),
      short: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }),
      full: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }),
    }),
    [locale],
  );

  const rows = people.length;
  const cols = dates.length;
  const range = useMemo(() => {
    const a = anchor ?? active;
    return { r0: Math.min(a.r, active.r), r1: Math.max(a.r, active.r), c0: Math.min(a.c, active.c), c1: Math.max(a.c, active.c) };
  }, [anchor, active]);
  const inRange = (r: number, c: number) => r >= range.r0 && r <= range.r1 && c >= range.c0 && c <= range.c1;
  const multi = range.r0 !== range.r1 || range.c0 !== range.c1;

  const focusCell = (cell: Cell) => gridRef.current?.querySelector<HTMLElement>(`[data-r="${cell.r}"][data-c="${cell.c}"]`)?.focus();
  const move = (cell: Cell, extend = false) => {
    const next = { r: Math.max(0, Math.min(rows - 1, cell.r)), c: Math.max(0, Math.min(cols - 1, cell.c)) };
    setAnchor(extend ? (anchor ?? active) : null);
    setActive(next);
    focusCell(next);
  };

  const assign = (code: ShiftCode | null, area = range, viaKeyboard = false) => {
    if (readOnly) return;
    const next = { ...value };
    const keys: string[] = [];
    for (let r = area.r0; r <= area.r1; r++)
      for (let c = area.c0; c <= area.c1; c++) {
        const key = rosterKey(people[r].id, dates[c]);
        if ((next[key] ?? null) === (code?.code ?? null)) continue;
        keys.push(key);
        if (code) next[key] = code.code;
        else delete next[key];
      }
    if (!keys.length) return;
    change.current = { keys, code: code?.code ?? null };
    setInstant(viaKeyboard);
    setValue(next);
    const who = area.r0 === area.r1 ? people[area.r0].name : `${area.r1 - area.r0 + 1} people`;
    const when = area.c0 === area.c1 ? fmt.long.format(dates[area.c0]) : `${area.c1 - area.c0 + 1} days from ${fmt.long.format(dates[area.c0])}`;
    setAnnouncement(`${who}, ${when}: ${code ? code.label : "cleared"}`);
  };

  const openMenu = (cell: Cell) => {
    if (readOnly) return;
    setMenuAnchor(gridRef.current?.querySelector<HTMLElement>(`[data-r="${cell.r}"][data-c="${cell.c}"]`) ?? null);
    setMenu(cell);
  };

  const shiftWeek = (direction: 1 | -1) => start && setStart(addDays(start, direction * 7));

  const onKeyDown = (e: React.KeyboardEvent, cell: Cell) => {
    const { r, c } = cell;
    const mod = e.ctrlKey || e.metaKey;
    switch (e.key) {
      case "ArrowRight": move({ r, c: c + 1 }, e.shiftKey); break;
      case "ArrowLeft": move({ r, c: c - 1 }, e.shiftKey); break;
      case "ArrowDown": move({ r: r + 1, c }, e.shiftKey); break;
      case "ArrowUp": move({ r: r - 1, c }, e.shiftKey); break;
      case "Home": move({ r: mod ? 0 : r, c: 0 }, e.shiftKey); break;
      case "End": move({ r: mod ? rows - 1 : r, c: cols - 1 }, e.shiftKey); break;
      case "PageDown": shiftWeek(1); break;
      case "PageUp": shiftWeek(-1); break;
      case "Enter":
      case " ":
      case "F2": openMenu(cell); break;
      case "Delete":
      case "Backspace": assign(null, range, true); break;
      case "Escape":
        if (!anchor) return;
        setAnchor(null);
        break;
      default: {
        if (mod || e.altKey || e.key.length !== 1) return;
        const code = keyBy.get(e.key.toLowerCase());
        if (!code) return;
        assign(code, range, true);
      }
    }
    e.preventDefault();
  };

  // Drag from a cell to paint its code across the range; from an empty cell the drag only selects.
  const cellAt = (x: number, y: number): Cell | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-r][data-c]");
    return el && gridRef.current?.contains(el) ? { r: Number(el.dataset.r), c: Number(el.dataset.c) } : null;
  };
  const onPointerDown = (e: React.PointerEvent<HTMLElement>, cell: Cell) => {
    if (e.button !== 0 || e.pointerType === "touch") return;
    drag.current = { origin: cell, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
    setAnchor(e.shiftKey ? (anchor ?? active) : cell);
    setActive(cell);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const over = cellAt(e.clientX, e.clientY);
    if (!over || (over.r === active.r && over.c === active.c)) return;
    d.moved = true;
    setActive(over);
  };
  const onPointerUp = () => {
    const d = drag.current;
    if (!d?.moved) return;
    const origin = codeBy.get(value[rosterKey(people[d.origin.r].id, dates[d.origin.c])] ?? "");
    if (origin) assign(origin, range);
    // The press focused the cell the drag started on; the cursor ended somewhere else.
    focusCell(active);
  };
  useEffect(() => {
    // The flag outlives pointerup by one click, which is what tells a drag from a press.
    const clear = () => window.setTimeout(() => (drag.current = null), 0);
    window.addEventListener("pointerup", clear);
    return () => window.removeEventListener("pointerup", clear);
  }, []);

  const template = { gridTemplateColumns: `var(--roster-name) repeat(${Math.max(cols, 1)}, minmax(var(--roster-cell), 1fr))` };
  const requiredOn = (d: Date) => (typeof required === "function" ? required(d) : required);
  const menuCode = menu && start ? (value[rosterKey(people[menu.r].id, dates[menu.c])] ?? "") : "";
  const stickyHead = "sticky left-0 z-[2] border-r border-line bg-frame";

  return (
    <div
      data-readonly={readOnly || undefined}
      // Column widths are variables, so a copy can retune them without touching the grid math.
      className={cn("[--roster-cell:38px] [--roster-name:116px] sm:[--roster-name:148px]", "flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-line bg-frame text-[13px] text-fg", className)}
      {...rest}
    >
      <div className="flex items-center gap-1 border-b border-line py-1.5 pl-3 pr-1.5">
        <h3 id={`${baseId}-title`} aria-live="polite" suppressHydrationWarning className="min-w-0 flex-1 truncate text-[13px] font-medium tabular tracking-[-0.01em]">
          {/* Two plain formats joined by hand: formatRange spaces its dash differently on the server and in the browser. */}
          {start ? `${fmt.short.format(start)} – ${fmt.full.format(addDays(start, days - 1))}` : "\u00a0"}
        </h3>
        {fallback && start && dayId(start) !== dayId(fallback) && (
          <button
            type="button"
            onClick={() => setStart(fallback)}
            className="h-7 rounded-md px-2 text-[12px] font-medium text-fg-2 outline-none transition-[background-color,color,scale] duration-150 hover:bg-hover hover:text-fg active:scale-[0.97] focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-1 focus-visible:outline-fg-3"
          >
            This week
          </button>
        )}
        <button type="button" aria-label="Previous week" onClick={() => shiftWeek(-1)} className={iconButton}>
          <ChevronLeft size={14} />
        </button>
        <button type="button" aria-label="Next week" onClick={() => shiftWeek(1)} className={iconButton}>
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="relative min-h-24 overflow-auto overscroll-x-contain" aria-busy={!start || undefined}>
        {start && (
          <div
            ref={gridRef}
            role="grid"
            aria-label={label}
            aria-describedby={`${baseId}-title`}
            aria-readonly={readOnly || undefined}
            aria-multiselectable
            aria-rowcount={rows + 2}
            aria-colcount={cols + 1}
            className="w-max min-w-full select-none"
          >
            <div role="row" aria-rowindex={1} style={template} className="sticky top-0 z-[3] grid border-b border-line bg-frame">
              <div role="columnheader" aria-colindex={1} className={cn(stickyHead, "z-[4] flex h-10 items-end px-3 pb-1.5 text-[11.5px] text-fg-3")}>
                Crew
              </div>
              {dates.map((d, c) => {
                const isToday = dayId(d) === todayId;
                const weekend = d.getDay() === 0 || d.getDay() === 6;
                return (
                  <div
                    key={c}
                    role="columnheader"
                    aria-colindex={c + 2}
                    aria-label={`${fmt.long.format(d)}${isToday ? ", today" : ""}`}
                    aria-current={isToday ? "date" : undefined}
                    data-today={isToday || undefined}
                    className={cn("relative flex h-10 flex-col items-center justify-center gap-0.5 leading-none", c > 0 && d.getDay() === 1 ? "border-l border-line-2" : c > 0 && "border-l border-line")}
                  >
                    <span aria-hidden className={cn("text-[10.5px]", isToday ? "text-signal" : weekend ? "text-fg-4" : "text-fg-3")}>
                      {fmt.weekday.format(d).slice(0, 2)}
                    </span>
                    <span aria-hidden className={cn("font-mono text-[12px] tabular", isToday ? "font-medium text-signal" : weekend ? "text-fg-3" : "text-fg")}>
                      {d.getDate()}
                    </span>
                    {/* Today is marked by a bar as well as the color. */}
                    {isToday && <span aria-hidden className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-signal" />}
                  </div>
                );
              })}
            </div>

            {people.map((p, r) => {
              const hours = dates.reduce((sum, d) => sum + (codeBy.get(value[rosterKey(p.id, d)] ?? "")?.hours ?? 0), 0);
              const limit = p.maxHours ?? hoursLimit;
              const over = limit != null && hours > limit;
              return (
                <div key={p.id} role="row" aria-rowindex={r + 2} style={template} className="grid border-b border-line">
                  <div role="rowheader" aria-colindex={1} className={cn(stickyHead, "flex h-10 min-w-0 flex-col justify-center gap-0.5 px-3")}>
                    <span className="truncate text-[12.5px] font-medium leading-4 text-fg">{p.name}</span>
                    <span className="flex min-w-0 items-center gap-1.5 text-[11px] leading-[14px]">
                      {p.role && <span className="shrink-0 rounded-[2px] border border-line-2 px-1 font-mono text-[10px] leading-3 text-fg-2">{p.role}</span>}
                      <span data-over={over || undefined} className={cn("ml-auto inline-flex items-center gap-1 whitespace-nowrap font-mono tabular", over ? "font-medium text-danger" : "text-fg-3")}>
                        {over && (
                          <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor" aria-hidden>
                            <path d="M6 1.2 11.2 10.6H.8z" />
                          </svg>
                        )}
                        <NumberFlow value={hours} aria-hidden />
                        <span aria-hidden>h</span>
                        <span className="sr-only">
                          {hours} hours{over ? `, ${hours - (limit as number)} over the ${limit} hour limit` : ""}
                        </span>
                      </span>
                    </span>
                  </div>
                  {dates.map((d, c) => {
                    const code = codeBy.get(value[rosterKey(p.id, d)] ?? "");
                    const isActive = active.r === r && active.c === c;
                    const selected = inRange(r, c);
                    return (
                      <div
                        key={c}
                        role="gridcell"
                        aria-colindex={c + 2}
                        aria-label={`${p.name}, ${fmt.long.format(d)}, ${code ? code.label : "unassigned"}`}
                        aria-selected={selected}
                        aria-haspopup={readOnly ? undefined : "menu"}
                        tabIndex={isActive ? 0 : -1}
                        data-r={r}
                        data-c={c}
                        data-today={dayId(d) === todayId || undefined}
                        data-in-range={(multi && selected) || undefined}
                        onKeyDown={(e) => onKeyDown(e, { r, c })}
                        // Focus that arrives from outside (a screen reader's own cursor) moves the grid cursor with it; the range is left alone.
                        onFocus={() => setActive((a) => (a.r === r && a.c === c ? a : { r, c }))}
                        onPointerDown={(e) => onPointerDown(e, { r, c })}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onClick={() => {
                          if (drag.current?.moved) return;
                          if (!multi || !selected) setAnchor(null);
                          setActive({ r, c });
                          openMenu({ r, c });
                        }}
                        className={cn(
                          "relative grid h-10 cursor-default place-items-center px-0.5 outline-none transition-colors duration-100",
                          c > 0 && d.getDay() === 1 ? "border-l border-line-2" : c > 0 && "border-l border-line",
                          "data-today:bg-fg/[0.035] hover:bg-hover/70 data-in-range:bg-fg/[0.08]",
                          // The grid cursor: always drawn on the focused cell, mouse or keyboard, like a sheet.
                          "focus:z-[1] focus:outline-solid focus:outline-[1.5px] focus:-outline-offset-[1.5px] focus:outline-fg-2",
                        )}
                      >
                        {code && (
                          <motion.span
                            key={code.code}
                            className="w-full"
                            initial={instant || reduce ? false : { opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 0.1 }}
                          >
                            <Chip code={code} />
                          </motion.span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {required != null && (
              <div role="row" aria-rowindex={rows + 2} style={template} className="sticky bottom-0 z-[3] grid border-t border-line-2 bg-frame">
                <div role="rowheader" aria-colindex={1} className={cn(stickyHead, "flex h-8 items-center justify-between gap-2 px-3 text-[11.5px] text-fg-3")}>
                  Coverage
                  <span className="font-mono text-[10.5px] text-fg-4">on / need</span>
                </div>
                {dates.map((d, c) => {
                  const need = requiredOn(d) ?? 0;
                  const staffed = people.reduce((n, p) => n + (codeBy.get(value[rosterKey(p.id, d)] ?? "")?.staffs ? 1 : 0), 0);
                  const short = staffed < need;
                  return (
                    <div
                      key={c}
                      role="gridcell"
                      aria-colindex={c + 2}
                      aria-label={`${fmt.long.format(d)}: ${staffed} of ${need} required${short ? `, short by ${need - staffed}` : ""}`}
                      data-short={short || undefined}
                      className={cn(
                        "flex h-8 flex-col items-center justify-center font-mono text-[11px] leading-none tabular",
                        c > 0 && d.getDay() === 1 ? "border-l border-line-2" : c > 0 && "border-l border-line",
                        short ? "bg-danger-soft font-medium text-danger" : "text-fg-3",
                      )}
                    >
                      <span aria-hidden className="inline-flex items-center gap-0.5">
                        {short && (
                          <svg width="8" height="8" viewBox="0 0 12 12" fill="currentColor">
                            <path d="M6 1.2 11.2 10.6H.8z" />
                          </svg>
                        )}
                        <NumberFlow value={staffed} />/{need}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {legend && (
        <ul aria-label="Shift codes" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-3 py-2 text-[11.5px] text-fg-3">
          {codes.map((c) => (
            <li key={c.code} className="flex items-center gap-1.5">
              <span className="w-7">
                <Chip code={c} className="h-5" />
              </span>
              {c.label}
              {c.hours > 0 && <span className="font-mono text-[10.5px] text-fg-4">{c.hours}h</span>}
            </li>
          ))}
        </ul>
      )}

      <Menu.Root
        open={menu != null}
        onOpenChange={(open) => {
          if (open || !menu) return;
          const cell = menu;
          setMenu(null);
          // There is no trigger element to hand focus back to, so the cell takes it.
          requestAnimationFrame(() => focusCell(cell));
        }}
      >
        <Menu.Portal container={container}>
          <Menu.Positioner anchor={menuAnchor} side="bottom" align="start" sideOffset={4} collisionPadding={8} className="z-(--z-popover) outline-none">
            <Menu.Popup
              className={cn(
                "min-w-44 origin-(--transform-origin) rounded-xl border border-line-2 bg-raised p-1 text-[13px] text-fg shadow-pop outline-none",
                "transition-[opacity,scale] duration-150 ease-out-expo data-ending-style:duration-100 data-ending-style:ease-out",
                "data-starting-style:scale-[0.96] data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:data-starting-style:scale-100",
              )}
            >
              <Menu.RadioGroup
                value={menuCode}
                onValueChange={(next) => {
                  const code = codeBy.get(next as string);
                  if (code) assign(code, multi ? range : menu ? { r0: menu.r, r1: menu.r, c0: menu.c, c1: menu.c } : range);
                }}
              >
                {codes.map((c) => (
                  <Menu.RadioItem
                    key={c.code}
                    value={c.code}
                    closeOnClick
                    className="flex h-[30px] cursor-default select-none items-center gap-2 rounded-lg pl-1.5 pr-2 outline-none data-highlighted:bg-hover"
                  >
                    <span className="w-7 shrink-0">
                      <Chip code={c} className="h-5" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{c.label}</span>
                    <Menu.RadioItemIndicator className="text-fg-2">
                      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                      </svg>
                    </Menu.RadioItemIndicator>
                    <kbd aria-hidden className="w-4 text-center font-mono text-[11px] uppercase text-fg-4 pointer-coarse:hidden">
                      {c.key ?? c.code[0]}
                    </kbd>
                  </Menu.RadioItem>
                ))}
              </Menu.RadioGroup>
              <Menu.Separator className="mx-1 my-1 h-px bg-line" />
              <Menu.Item
                disabled={!menuCode && !multi}
                onClick={() => assign(null, multi ? range : menu ? { r0: menu.r, r1: menu.r, c0: menu.c, c1: menu.c } : range)}
                className="flex h-[30px] cursor-default select-none items-center gap-2 rounded-lg px-2 text-fg-2 outline-none data-disabled:opacity-40 data-highlighted:bg-hover data-highlighted:text-fg"
              >
                <span className="flex-1">Clear</span>
                <kbd aria-hidden className="font-mono text-[11px] text-fg-4 pointer-coarse:hidden">⌫</kbd>
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>

      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
