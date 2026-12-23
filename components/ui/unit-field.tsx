"use client";
import { Select } from "@base-ui/react/select";
import { useAnimate, useReducedMotion } from "motion/react";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { Check, ChevronsUpDown, Minus, Plus } from "@/lib/icons";
import { ease } from "@/lib/motion";
import NumberFlow from "@/lib/number";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Units
 * -----------------------------------------------------------------------------------------------*/

export type Unit = {
  id: string;
  /** The symbol shown in the field: "psi", "°C". */
  label: string;
  /** The spoken name: "pounds per square inch". */
  name?: string;
  /** base = value × factor + offset. The base unit has factor 1 and no offset. */
  factor: number;
  offset?: number;
  /** Decimal places shown and stepped in this unit. */
  precision?: number;
  /** What one press of a stepper or arrow key adds. Defaults to one unit of the last decimal place. */
  step?: number;
  /** Other spellings accepted when typed or pasted: "lbs", "lbf/in2". */
  aliases?: string[];
};

export type UnitSet = {
  /** The id of the unit `value`, `min` and `max` are expressed in. */
  base: string;
  units: Unit[];
};

/** The sets most operations software needs. The first unit in each is its base. */
export const unitSets = {
  pressure: {
    base: "kPa",
    units: [
      { id: "kPa", label: "kPa", name: "kilopascals", factor: 1, precision: 0, step: 5 },
      { id: "psi", label: "psi", name: "pounds per square inch", factor: 6.894757293168, precision: 1, step: 0.5, aliases: ["psig", "lbf/in2"] },
      { id: "bar", label: "bar", name: "bar", factor: 100, precision: 2, step: 0.05 },
    ],
  },
  length: {
    base: "m",
    units: [
      { id: "m", label: "m", name: "meters", factor: 1, precision: 2, step: 0.1, aliases: ["meter", "meters", "metre", "metres"] },
      { id: "ft", label: "ft", name: "feet", factor: 0.3048, precision: 1, step: 1, aliases: ["foot", "feet"] },
    ],
  },
  temperature: {
    base: "C",
    units: [
      { id: "C", label: "°C", name: "degrees Celsius", factor: 1, precision: 1, step: 1, aliases: ["c", "celsius", "degc"] },
      { id: "F", label: "°F", name: "degrees Fahrenheit", factor: 5 / 9, offset: -160 / 9, precision: 1, step: 1, aliases: ["f", "fahrenheit", "degf"] },
    ],
  },
  mass: {
    base: "kg",
    units: [
      { id: "kg", label: "kg", name: "kilograms", factor: 1, precision: 1, step: 1, aliases: ["kgs", "kilo", "kilos"] },
      { id: "lb", label: "lb", name: "pounds", factor: 0.45359237, precision: 1, step: 1, aliases: ["lbs", "pound", "pounds"] },
    ],
  },
  dimension: {
    base: "mm",
    units: [
      { id: "mm", label: "mm", name: "millimeters", factor: 1, precision: 2, step: 0.1 },
      { id: "in", label: "in", name: "inches", factor: 25.4, precision: 3, step: 0.005, aliases: ["inch", "inches"] },
    ],
  },
  distance: {
    base: "km",
    units: [
      { id: "km", label: "km", name: "kilometers", factor: 1, precision: 1, step: 1 },
      { id: "nm", label: "NM", name: "nautical miles", factor: 1.852, precision: 1, step: 1, aliases: ["nmi"] },
      { id: "mi", label: "mi", name: "statute miles", factor: 1.609344, precision: 1, step: 1, aliases: ["mile", "miles", "sm"] },
    ],
  },
  volume: {
    base: "L",
    units: [
      { id: "L", label: "L", name: "liters", factor: 1, precision: 1, step: 1, aliases: ["l", "liter", "liters", "litre", "litres"] },
      { id: "gal", label: "gal", name: "US gallons", factor: 3.785411784, precision: 1, step: 1, aliases: ["gallon", "gallons", "usg"] },
    ],
  },
  torque: {
    base: "Nm",
    units: [
      { id: "Nm", label: "N·m", name: "newton meters", factor: 1, precision: 1, step: 1, aliases: ["nm", "n-m"] },
      { id: "lbf-ft", label: "lbf·ft", name: "pound-feet", factor: 1.3558179483314, precision: 1, step: 1, aliases: ["ft-lb", "ftlb", "ft-lbs", "lb-ft", "ftlbf"] },
      { id: "lbf-in", label: "lbf·in", name: "pound-inches", factor: 0.1129848290276, precision: 0, step: 5, aliases: ["in-lb", "inlb", "in-lbs", "lb-in", "inlbf"] },
    ],
  },
} satisfies Record<string, UnitSet>;

const resolve = (unit: Unit | string, set?: UnitSet): Unit => {
  if (typeof unit !== "string") return unit;
  const found = set?.units.find((u) => u.id === unit);
  if (!found) throw new Error(`Unknown unit "${unit}"`);
  return found;
};

/**
 * Converts between two units of one set, through the base. Pass unit objects, or ids plus the set.
 * Nothing is rounded here: round for display only, and keep the base value as the record.
 */
export function convert(value: number, from: Unit | string, to: Unit | string, set?: UnitSet) {
  const a = resolve(from, set);
  const b = resolve(to, set);
  if (a === b) return value;
  return (value * a.factor + (a.offset ?? 0) - (b.offset ?? 0)) / b.factor;
}

const norm = (s: string) => s.toLowerCase().replace(/[\s°·.*]/g, "");

function separators(locale: string) {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
  return { decimal: parts.find((p) => p.type === "decimal")?.value ?? ".", group: parts.find((p) => p.type === "group")?.value ?? "," };
}

/**
 * Reads what someone typed or pasted: "1,250.5 psi", "1.250,5", "32psi", "−4 °F". The locale decides
 * what a lone comma or point means; when both appear, the last one is the decimal mark. A trailing
 * unit is matched against the set's labels, ids and aliases.
 */
export function parseQuantity(text: string, locale = "en-US", units: Unit[] = []): { value: number | null; unit: Unit | null } {
  const clean = text.replace(/[   ]/g, " ").replace(/[−–]/g, "-").trim();
  const match = /^([-+]?[\d.,'’ ]*)(.*)$/.exec(clean);
  let digits = (match?.[1] ?? "").replace(/[ '’]/g, "");
  const suffix = norm(match?.[2] ?? "");
  const unit = suffix ? (units.find((u) => [u.id, u.label, ...(u.aliases ?? [])].some((a) => norm(a) === suffix)) ?? null) : null;

  const { decimal, group } = separators(locale);
  const lastComma = digits.lastIndexOf(",");
  const lastPoint = digits.lastIndexOf(".");
  if (lastComma >= 0 && lastPoint >= 0) {
    const dec = lastComma > lastPoint ? "," : ".";
    digits = digits.split(dec === "," ? "." : ",").join("").replace(dec, ".");
  } else if (lastComma >= 0 || lastPoint >= 0) {
    const mark = lastComma >= 0 ? "," : ".";
    const pieces = digits.split(mark);
    // A lone mark is the decimal unless it is this locale's grouping mark sitting where one belongs.
    const grouping = pieces.length > 2 || (mark !== decimal && mark === group && pieces[1].length === 3 && /^[-+]?\d{1,3}$/.test(pieces[0]));
    digits = grouping ? pieces.join("") : pieces.join(".");
  }
  const value = digits === "" || digits === "-" || digits === "+" ? null : Number(digits);
  return { value: value == null || Number.isNaN(value) ? null : value, unit };
}

const roundTo = (n: number, places: number) => {
  const f = 10 ** places;
  return Math.round((n + Number.EPSILON * Math.sign(n)) * f) / f;
};

/* -------------------------------------------------------------------------------------------------
 * Field
 * -----------------------------------------------------------------------------------------------*/

function subscribeLanguage(notify: () => void) {
  window.addEventListener("languagechange", notify);
  return () => window.removeEventListener("languagechange", notify);
}

export type UnitFieldProps = Omit<React.ComponentProps<"div">, "defaultValue" | "onChange"> & {
  label: React.ReactNode;
  /** A built-in set (`unitSets.pressure`) or your own `{ base, units }`. */
  units: UnitSet;
  /** The value in the base unit. This is the record; the field only ever rounds what it shows. */
  value?: number | null;
  defaultValue?: number | null;
  onValueChange?: (value: number | null) => void;
  /** The id of the unit being displayed. */
  unit?: string;
  defaultUnit?: string;
  onUnitChange?: (unit: string) => void;
  /** Limits, in the base unit. Typing past one is allowed and flagged; the steppers stop at it. */
  min?: number;
  max?: number;
  /** Show the value in a second unit under the field. `true` picks the next unit in the set. */
  dualReadout?: boolean | string;
  /** A hint under the field. An out-of-range message takes its place. */
  description?: React.ReactNode;
  /** An error from outside (a failed save, a server rule). Takes the place of the hint. */
  error?: React.ReactNode;
  /** BCP 47 tag for decimal marks and grouping. Defaults to the browser's. */
  locale?: string;
  size?: "sm" | "md" | "lg";
  placeholder?: string;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  /** Submits the base-unit value under this name. */
  name?: string;
  /** Builds the out-of-range message. `limit` is already formatted in the current unit. */
  rangeMessage?: (kind: "min" | "max", limit: string) => string;
};

const sizes = {
  sm: { group: "h-7 rounded-md", pad: "pl-2", btn: "w-7", text: "text-base sm:text-[12.5px]", unit: "text-[12px]", icon: 12 },
  md: { group: "h-8 rounded-lg", pad: "pl-2.5", btn: "w-8", text: "text-base sm:text-[13px]", unit: "text-[12.5px]", icon: 14 },
  lg: { group: "h-9 rounded-lg", pad: "pl-3", btn: "w-9", text: "text-base sm:text-[13px]", unit: "text-[12.5px]", icon: 14 },
};

export function UnitField({
  label,
  units: set,
  value: valueProp,
  defaultValue = null,
  onValueChange,
  unit: unitProp,
  defaultUnit,
  onUnitChange,
  min,
  max,
  dualReadout = false,
  description,
  error,
  locale: localeProp,
  size = "md",
  placeholder,
  disabled = false,
  readOnly = false,
  required = false,
  name,
  rangeMessage = (kind, limit) => (kind === "min" ? `Below the ${limit} minimum` : `Above the ${limit} maximum`),
  id: idProp,
  className,
  ...rest
}: UnitFieldProps) {
  const autoId = useId();
  const id = idProp ?? autoId;
  const messageId = `${id}-message`;
  const dualId = `${id}-dual`;
  const browserLocale = useSyncExternalStore(subscribeLanguage, () => navigator.language, () => "en-US");
  const locale = localeProp ?? browserLocale;
  const reduce = useReducedMotion();
  const [scope, animate] = useAnimate<HTMLDivElement>();

  const base = useMemo(() => set.units.find((u) => u.id === set.base) ?? set.units[0], [set]);
  // `undefined` means uncontrolled to the shared hook, so an empty controlled field travels as null.
  const [canonical, setCanonical] = useControllableState<number | null>({ value: valueProp, defaultValue, onChange: onValueChange });
  const [unitId, setUnitId] = useControllableState<string>({ value: unitProp, defaultValue: defaultUnit ?? set.base, onChange: onUnitChange });
  const unit = set.units.find((u) => u.id === unitId) ?? base;
  // What is being typed, verbatim. Null hands the field back to the formatted value.
  const [draft, setDraft] = useState<string | null>(null);

  const precision = unit.precision ?? 0;
  const format = useMemo(() => new Intl.NumberFormat(locale, { minimumFractionDigits: precision, maximumFractionDigits: precision }), [locale, precision]);
  const shown = canonical == null ? null : roundTo(convert(canonical, base, unit), precision);
  const text = draft ?? (shown == null ? "" : format.format(shown));

  // Limits are compared as displayed, so a value that reads "29.0 psi" is never below a "29.0 psi" minimum.
  const minShown = min == null ? null : roundTo(convert(min, base, unit), precision);
  const maxShown = max == null ? null : roundTo(convert(max, base, unit), precision);
  const range = shown == null ? null : minShown != null && shown < minShown ? "min" : maxShown != null && shown > maxShown ? "max" : null;
  const rangeText = range ? rangeMessage(range, `${format.format((range === "min" ? minShown : maxShown) as number)} ${unit.label}`) : null;
  const message = error ?? rangeText;
  const invalid = message != null;

  const other = dualReadout === false ? null : typeof dualReadout === "string" ? set.units.find((u) => u.id === dualReadout) : set.units[(set.units.indexOf(unit) + 1) % set.units.length];
  const dual = other && other !== unit ? other : null;

  const locked = disabled || readOnly;

  const switchUnit = (next: string) => {
    if (next === unit.id) return;
    setDraft(null);
    setUnitId(next);
    // The converted number arrives in place: a short rise, so the change of scale is seen, not missed.
    if (scope.current) animate(scope.current, reduce ? { opacity: [0, 1] } : { opacity: [0, 1], y: [4, 0] }, { duration: 0.15, ease: ease.out });
  };

  const stepBy = (direction: 1 | -1, multiplier = 1) => {
    if (locked) return;
    const step = unit.step ?? 10 ** -precision;
    const places = Math.max(precision, (String(step).split(".")[1] ?? "").length);
    if (shown == null) {
      // An empty field starts from its floor, or zero.
      setDraft(null);
      setCanonical(convert(minShown ?? 0, unit, base));
      return;
    }
    const from = shown;
    // Land on the step grid, so 31.7 goes to 32.0 and not 32.2.
    let next = roundTo((direction > 0 ? Math.floor(from / step + 1e-9) + multiplier : Math.ceil(from / step - 1e-9) - multiplier) * step, places);
    if (direction > 0 && maxShown != null) next = Math.min(next, Math.max(maxShown, from));
    if (direction < 0 && minShown != null) next = Math.max(next, Math.min(minShown, from));
    setDraft(null);
    setCanonical(convert(next, unit, base));
  };

  // Held steppers repeat. The interval calls through a ref so it always steps from the latest value.
  const stepRef = useRef(stepBy);
  useEffect(() => {
    stepRef.current = stepBy;
  });
  const hold = useRef<{ delay?: number; repeat?: number }>({});
  const release = () => {
    window.clearTimeout(hold.current.delay);
    window.clearInterval(hold.current.repeat);
  };
  useEffect(() => release, []);
  const press = (direction: 1 | -1) => (e: React.PointerEvent) => {
    if (e.button !== 0 || locked) return;
    release();
    stepBy(direction);
    hold.current.delay = window.setTimeout(() => {
      hold.current.repeat = window.setInterval(() => stepRef.current(direction), 70);
    }, 400);
  };

  const atMin = minShown != null && shown != null && shown <= minShown;
  const atMax = maxShown != null && shown != null && shown >= maxShown;
  const s = sizes[size];

  return (
    <div
      data-disabled={disabled || undefined}
      data-readonly={readOnly || undefined}
      data-invalid={invalid || undefined}
      data-unit={unit.id}
      className={cn("group/unit flex min-w-0 flex-col gap-1.5", className)}
      {...rest}
    >
      <label htmlFor={id} className="w-fit text-[12.5px] font-medium text-fg-2 group-data-disabled/unit:text-fg-3">
        {label}
        {required && (
          <span aria-hidden className="ml-0.5 text-fg-3">
            *
          </span>
        )}
      </label>

      <div
        className={cn(
          "relative flex w-full items-stretch border border-line-2 bg-raised text-fg shadow-[var(--shadow)]",
          "transition-[border-color,box-shadow,background-color] duration-150 ease-out",
          "hover:border-fg-4 focus-within:border-fg-3 focus-within:ring-3 focus-within:ring-fg/8 hover:focus-within:border-fg-3",
          "group-data-invalid/unit:border-danger/70 group-data-invalid/unit:focus-within:border-danger group-data-invalid/unit:focus-within:ring-danger/15",
          "group-data-disabled/unit:cursor-not-allowed group-data-disabled/unit:opacity-50 group-data-disabled/unit:shadow-none group-data-disabled/unit:hover:border-line-2",
          "group-data-readonly/unit:bg-frame group-data-readonly/unit:shadow-none group-data-readonly/unit:hover:border-line-2",
          s.group,
        )}
      >
        <div ref={scope} className={cn("flex min-w-0 flex-1 items-center", s.pad)}>
          <input
            id={id}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            spellCheck={false}
            role="spinbutton"
            aria-valuenow={shown ?? undefined}
            aria-valuetext={shown == null ? undefined : `${format.format(shown)} ${unit.name ?? unit.label}`}
            aria-valuemin={minShown ?? undefined}
            aria-valuemax={maxShown ?? undefined}
            aria-invalid={invalid || undefined}
            aria-required={required || undefined}
            aria-describedby={cn((message != null || description != null) && messageId, dual && dualId) || undefined}
            placeholder={placeholder}
            disabled={disabled}
            readOnly={readOnly}
            value={text}
            onChange={(e) => {
              const raw = e.target.value;
              const parsed = parseQuantity(raw, locale, set.units);
              const target = parsed.unit ?? unit;
              // A typed or pasted unit selects it, and leaves only the number in the field.
              if (parsed.unit) {
                if (parsed.unit.id !== unit.id) setUnitId(parsed.unit.id);
                setDraft(parsed.value == null ? "" : raw.replace(/[^\d.,'’\s+\-−]+.*$/, "").trim());
              } else setDraft(raw);
              if (raw.trim() === "") setCanonical(null);
              else if (parsed.value != null) setCanonical(convert(parsed.value, target, base));
            }}
            onBlur={() => setDraft(null)}
            onKeyDown={(e) => {
              if (e.altKey || e.metaKey || e.ctrlKey) return;
              const big = e.shiftKey ? 10 : 1;
              if (e.key === "ArrowUp") (e.preventDefault(), stepBy(1, big));
              else if (e.key === "ArrowDown") (e.preventDefault(), stepBy(-1, big));
              else if (e.key === "PageUp") (e.preventDefault(), stepBy(1, 10));
              else if (e.key === "PageDown") (e.preventDefault(), stepBy(-1, 10));
              else if (e.key === "Home" && min != null && !locked) (e.preventDefault(), setDraft(null), setCanonical(min));
              else if (e.key === "End" && max != null && !locked) (e.preventDefault(), setDraft(null), setCanonical(max));
              else if (e.key === "Enter") setDraft(null);
            }}
            className={cn("h-full w-full min-w-0 bg-transparent tabular text-fg caret-fg outline-none placeholder:text-fg-4 disabled:cursor-not-allowed", s.text)}
          />
        </div>

        {set.units.length > 1 && !locked ? (
          <Select.Root value={unit.id} onValueChange={(next) => next && switchUnit(next)}>
            <Select.Trigger
              aria-label={`Unit, ${unit.name ?? unit.label}`}
              className={cn(
                "group/trigger relative flex shrink-0 cursor-default select-none items-center gap-0.5 pl-1.5 pr-1 text-fg-2 outline-none",
                "transition-[background-color,color] duration-150 ease-out hover:bg-hover hover:text-fg data-popup-open:bg-hover data-popup-open:text-fg",
                "focus-visible:bg-hover focus-visible:text-fg",
                "before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] pointer-coarse:before:-inset-y-2",
                s.unit,
              )}
            >
              {/* Every label shares one cell, so the trigger is as wide as the longest unit and the number never shifts. */}
              <span className="grid text-left">
                {set.units.map((u) => (
                  <span key={u.id} aria-hidden className={cn("col-start-1 row-start-1", u.id !== unit.id && "invisible")}>
                    {u.label}
                  </span>
                ))}
              </span>
              <ChevronsUpDown size={12} className="text-fg-4 transition-colors duration-150 group-hover/trigger:text-fg-3" />
            </Select.Trigger>
            <Select.Portal>
              <Select.Positioner alignItemWithTrigger={false} side="bottom" align="end" sideOffset={6} collisionPadding={8} className="z-(--z-popover) outline-none select-none">
                <Select.Popup
                  className={cn(
                    "min-w-36 origin-(--transform-origin) rounded-xl border border-line-2 bg-raised p-1 text-fg shadow-pop outline-none",
                    "transition-[opacity,scale] duration-150 ease-out-expo data-ending-style:duration-100 data-ending-style:ease-out",
                    "data-starting-style:scale-[0.96] data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:data-starting-style:scale-100",
                  )}
                >
                  {set.units.map((u) => (
                    <Select.Item
                      key={u.id}
                      value={u.id}
                      className="flex h-[30px] cursor-default items-center gap-2 rounded-lg pl-2 pr-1.5 text-[13px] outline-none data-highlighted:bg-hover"
                    >
                      <Select.ItemText className="w-12 shrink-0 font-medium">{u.label}</Select.ItemText>
                      <span className="min-w-0 flex-1 truncate text-[12px] text-fg-3">{u.name}</span>
                      <Select.ItemIndicator className="grid size-4 shrink-0 place-items-center text-fg-2">
                        <Check size={14} />
                      </Select.ItemIndicator>
                    </Select.Item>
                  ))}
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>
        ) : (
          <span className={cn("flex shrink-0 select-none items-center pl-1.5 pr-2.5 text-fg-3", s.unit)}>{unit.label}</span>
        )}

        {!readOnly &&
          ([-1, 1] as const).map((direction) => {
            const Icon = direction > 0 ? Plus : Minus;
            const stopped = disabled || (direction > 0 ? atMax : atMin);
            return (
              <button
                key={direction}
                type="button"
                tabIndex={-1}
                aria-label={direction > 0 ? "Increase" : "Decrease"}
                aria-controls={id}
                disabled={stopped}
                onPointerDown={press(direction)}
                onPointerUp={release}
                onPointerLeave={release}
                onPointerCancel={release}
                // Pointer presses are handled on the way down; a click with no pointer behind it is a keyboard or assistive press.
                onClick={(e) => e.detail === 0 && stepBy(direction)}
                className={cn(
                  "group/step relative grid shrink-0 place-items-center border-l border-line text-fg-3 outline-none last:rounded-r-[inherit]",
                  "transition-[background-color,color] duration-150 ease-out hover:bg-hover hover:text-fg active:bg-hover",
                  "disabled:pointer-events-none disabled:text-fg-4 disabled:opacity-60",
                  "before:absolute before:inset-x-0 before:-inset-y-1.5 before:content-[''] pointer-coarse:before:-inset-y-2",
                  s.btn,
                )}
              >
                <Icon size={s.icon} className="transition-transform duration-150 ease-out group-active/step:scale-[0.8] group-active/step:duration-75 motion-reduce:transition-none" />
              </button>
            );
          })}
      </div>

      {(description != null || dual || min != null || max != null || error != null) && (
        <div className="flex min-h-4 items-start justify-between gap-3 text-[12px] leading-4">
          <p id={messageId} aria-live="polite" className={cn("min-w-0 text-pretty", invalid ? "text-danger" : "text-fg-3")}>
            {invalid && (
              <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="-mt-px mr-1 inline-block align-middle">
                <path d="M7.1 2.9a1 1 0 0 1 1.8 0l5 9.1a1 1 0 0 1-.9 1.5H3a1 1 0 0 1-.9-1.5z" />
                <path d="M8 6.25v3M8 11.2v.05" />
              </svg>
            )}
            {message ?? description}
          </p>
          {dual && (
            <p id={dualId} className="shrink-0 whitespace-nowrap tabular text-fg-3">
              {canonical == null ? (
                <span aria-hidden>—</span>
              ) : (
                <>
                  <span aria-hidden>≈ </span>
                  <NumberFlow
                    value={roundTo(convert(canonical, base, dual), dual.precision ?? 0)}
                    locales={locale}
                    format={{ minimumFractionDigits: dual.precision ?? 0, maximumFractionDigits: dual.precision ?? 0 }}
                    className="text-fg-2"
                  />{" "}
                  {dual.label}
                </>
              )}
            </p>
          )}
        </div>
      )}

      {name && <input type="hidden" name={name} value={canonical ?? ""} />}
    </div>
  );
}
