"use client";
import { Menu } from "@base-ui/react/menu";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useId, useState } from "react";
import { CopyButton } from "@/components/ui/copy-button";
import { cn } from "@/lib/cn";
import { ease } from "@/lib/motion";
import { useControllableState } from "@/lib/use-controllable-state";

/* -------------------------------------------------------------------------------------------------
 * Geodesy: WGS 84 latitude/longitude ⇄ UTM ⇄ MGRS. Pure functions, no dependencies.
 * -----------------------------------------------------------------------------------------------*/

const A_WGS = 6378137;
const F_WGS = 1 / 298.257223563;
const K0 = 0.9996;
const N = F_WGS / (2 - F_WGS);
const ECC = Math.sqrt(F_WGS * (2 - F_WGS));
const [n1, n2, n3, n4, n5, n6] = [1, 2, 3, 4, 5, 6].map((p) => N ** p);
const A_MER = (A_WGS / (1 + N)) * (1 + n2 / 4 + n4 / 64 + n6 / 256);
// Krüger series to the sixth order in n: good to well under a millimetre inside a UTM zone.
const ALPHA = [
  n1 / 2 - (2 / 3) * n2 + (5 / 16) * n3 + (41 / 180) * n4 - (127 / 288) * n5 + (7891 / 37800) * n6,
  (13 / 48) * n2 - (3 / 5) * n3 + (557 / 1440) * n4 + (281 / 630) * n5 - (1983433 / 1935360) * n6,
  (61 / 240) * n3 - (103 / 140) * n4 + (15061 / 26880) * n5 + (167603 / 181440) * n6,
  (49561 / 161280) * n4 - (179 / 168) * n5 + (6601661 / 7257600) * n6,
  (34729 / 80640) * n5 - (3418889 / 1995840) * n6,
  (212378941 / 319334400) * n6,
];
const BETA = [
  n1 / 2 - (2 / 3) * n2 + (37 / 96) * n3 - (1 / 360) * n4 - (81 / 512) * n5 + (96199 / 604800) * n6,
  (1 / 48) * n2 + (1 / 15) * n3 - (437 / 1440) * n4 + (46 / 105) * n5 - (1118711 / 3870720) * n6,
  (17 / 480) * n3 - (37 / 840) * n4 - (209 / 4480) * n5 + (5569 / 90720) * n6,
  (4397 / 161280) * n4 - (11 / 504) * n5 - (830251 / 7257600) * n6,
  (4583 / 161280) * n5 - (108847 / 3991680) * n6,
  (20648693 / 638668800) * n6,
];
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;
const wrapLon = (lon: number) => ((((lon + 180) % 360) + 360) % 360) - 180;
// Latitude bands C to X, 8° each (X is 12°), without I and O.
const BANDS = "CDEFGHJKLMNPQRSTUVWXX";
// 100 km column letters repeat every three zones; row letters every 2,000 km, shifted five in even zones.
const COLS = ["ABCDEFGH", "JKLMNPQR", "STUVWXYZ"];
const ROWS = "ABCDEFGHJKLMNPQRSTUV";

export type Utm = { zone: number; hemisphere: "N" | "S"; easting: number; northing: number };
export type Mgrs = { zone: number; band: string; square: string; easting: string; northing: string };
export type LatLon = { lat: number; lon: number };

/** The UTM zone for a position, with the Norway (32V) and Svalbard (31X, 33X, 35X, 37X) exceptions. */
export function utmZone(lat: number, lon: number) {
  const l = wrapLon(lon);
  let zone = Math.min(60, Math.floor((l + 180) / 6) + 1);
  if (lat >= 56 && lat < 64 && l >= 3 && l < 12) zone = 32;
  if (lat >= 72 && lat <= 84) {
    if (l >= 0 && l < 9) zone = 31;
    else if (l >= 9 && l < 21) zone = 33;
    else if (l >= 21 && l < 33) zone = 35;
    else if (l >= 33 && l < 42) zone = 37;
  }
  return zone;
}

/** The MGRS latitude band letter, or null outside 80°S to 84°N where the grid is polar (UPS). */
export function latitudeBand(lat: number) {
  if (!(lat >= -80 && lat <= 84)) return null;
  return BANDS[Math.floor((lat + 80) / 8)];
}

/** Latitude/longitude to UTM. Pass `zone` to force a neighbouring zone. null outside 80°S to 84°N. */
export function toUtm(lat: number, lon: number, zone = utmZone(lat, lon)): Utm | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -80 || lat > 84) return null;
  const phi = rad(lat);
  const lam = rad(wrapLon(lon - ((zone - 1) * 6 - 177)));
  const tau = Math.tan(phi);
  const sigma = Math.sinh(ECC * Math.atanh((ECC * tau) / Math.sqrt(1 + tau * tau)));
  const tauP = tau * Math.sqrt(1 + sigma * sigma) - sigma * Math.sqrt(1 + tau * tau);
  const xiP = Math.atan2(tauP, Math.cos(lam));
  const etaP = Math.asinh(Math.sin(lam) / Math.sqrt(tauP * tauP + Math.cos(lam) ** 2));
  let xi = xiP;
  let eta = etaP;
  for (let j = 1; j <= 6; j++) {
    xi += ALPHA[j - 1] * Math.sin(2 * j * xiP) * Math.cosh(2 * j * etaP);
    eta += ALPHA[j - 1] * Math.cos(2 * j * xiP) * Math.sinh(2 * j * etaP);
  }
  const hemisphere = lat >= 0 ? "N" : "S";
  return { zone, hemisphere, easting: K0 * A_MER * eta + 500000, northing: K0 * A_MER * xi + (hemisphere === "S" ? 10000000 : 0) };
}

/** UTM back to latitude/longitude. */
export function fromUtm({ zone, hemisphere, easting, northing }: Utm): LatLon {
  const eta = (easting - 500000) / (K0 * A_MER);
  const xi = (hemisphere === "S" ? northing - 10000000 : northing) / (K0 * A_MER);
  let xiP = xi;
  let etaP = eta;
  for (let j = 1; j <= 6; j++) {
    xiP -= BETA[j - 1] * Math.sin(2 * j * xi) * Math.cosh(2 * j * eta);
    etaP -= BETA[j - 1] * Math.cos(2 * j * xi) * Math.sinh(2 * j * eta);
  }
  const sh = Math.sinh(etaP);
  const tauP = Math.sin(xiP) / Math.sqrt(sh * sh + Math.cos(xiP) ** 2);
  let tau = tauP;
  for (let i = 0; i < 8; i++) {
    const s = Math.sinh(ECC * Math.atanh((ECC * tau) / Math.sqrt(1 + tau * tau)));
    const t = tau * Math.sqrt(1 + s * s) - s * Math.sqrt(1 + tau * tau);
    const d = ((tauP - t) / Math.sqrt(1 + t * t)) * ((1 + (1 - ECC * ECC) * tau * tau) / ((1 - ECC * ECC) * Math.sqrt(1 + tau * tau)));
    tau += d;
    if (Math.abs(d) < 1e-13) break;
  }
  return { lat: deg(Math.atan(tau)), lon: wrapLon(deg(Math.atan2(sh, Math.cos(xiP))) + (zone - 1) * 6 - 177) };
}

/** Latitude/longitude to MGRS. `digits` is per axis: 5 is 1 m, 4 is 10 m, down to 0 for the 100 km square. */
export function toMgrs(lat: number, lon: number, digits = 5): Mgrs | null {
  const utm = toUtm(lat, lon);
  const band = latitudeBand(lat);
  if (!utm || !band) return null;
  const d = Math.max(0, Math.min(5, Math.round(digits)));
  // MGRS names the south-west corner of the cell: it truncates, it never rounds. The epsilon absorbs float noise only.
  const e = Math.floor(utm.easting + 1e-6);
  const n = Math.floor(utm.northing + 1e-6);
  const column = COLS[(utm.zone - 1) % 3][Math.floor(e / 100000) - 1];
  const row = ROWS[(Math.floor(n / 100000) + (utm.zone % 2 === 0 ? 5 : 0)) % 20];
  const cut = (v: number) => (d === 0 ? "" : String(Math.floor((v % 100000) / 10 ** (5 - d))).padStart(d, "0"));
  return { zone: utm.zone, band, square: column + row, easting: cut(e), northing: cut(n) };
}

/** "18SUJ2339407395", or "18S UJ 23394 07395" spaced for reading. */
export function formatMgrs(m: Mgrs, spaced = false) {
  const gzd = String(m.zone).padStart(2, "0") + m.band;
  return spaced ? [gzd, m.square, m.easting, m.northing].filter(Boolean).join(" ") : gzd + m.square + m.easting + m.northing;
}

/** An MGRS string, with or without spaces, to the centre of the cell it names. null when it is not a valid reference. */
export function fromMgrs(text: string): LatLon | null {
  const m = /^(\d{1,2})([C-HJ-NP-X])([A-HJ-NP-Z])([A-HJ-NP-V])(\d*)$/.exec(text.toUpperCase().replace(/\s+/g, ""));
  if (!m) return null;
  const zone = Number(m[1]);
  const band = m[2];
  const digits = m[5];
  if (zone < 1 || zone > 60 || digits.length % 2 || digits.length > 10) return null;
  const col = COLS[(zone - 1) % 3].indexOf(m[3]);
  if (col < 0) return null;
  const half = digits.length / 2;
  const scale = 10 ** (5 - half);
  const e = half ? Number(digits.slice(0, half)) * scale : 0;
  const n = half ? Number(digits.slice(half)) * scale : 0;
  const row = (ROWS.indexOf(m[4]) - (zone % 2 === 0 ? 5 : 0) + 20) % 20;
  const bandLat = BANDS.indexOf(band) * 8 - 80;
  // Row letters repeat every 2,000 km: step north until the square is inside the latitude band.
  const floor = Math.floor((toUtm(bandLat, (zone - 1) * 6 - 177, zone)?.northing ?? 0) / 100000) * 100000;
  let northing = row * 100000 + n;
  while (northing < floor) northing += 2000000;
  const p = fromUtm({ zone, hemisphere: band >= "N" ? "N" : "S", easting: (col + 1) * 100000 + e + scale / 2, northing: northing + scale / 2 });
  const top = band === "X" ? 84 : bandLat + 8;
  if (!(p.lat >= bandLat - 1 && p.lat <= top + 1)) return null;
  return p;
}

/* -------------------------------------------------------------------------------------------------
 * Formatting and parsing
 * -----------------------------------------------------------------------------------------------*/

export type CoordinateFormat = "dd" | "dms" | "ddm" | "mgrs";
/** Ground resolution in metres (1, 10, 100, 1000), or exact digits per format: decimals for dd, dms seconds and ddm minutes, digits per axis for mgrs. */
export type CoordinatePrecision = number | Partial<Record<CoordinateFormat, number>>;

export const coordinateFormats: Record<CoordinateFormat, { short: string; name: string }> = {
  dd: { short: "DD", name: "Decimal degrees" },
  dms: { short: "DMS", name: "Degrees, minutes, seconds" },
  ddm: { short: "DDM", name: "Degrees, decimal minutes" },
  mgrs: { short: "MGRS", name: "MGRS grid reference" },
};

function resolvePrecision(precision: CoordinatePrecision = 1): Record<CoordinateFormat, number> {
  const k = typeof precision === "number" ? Math.max(0, Math.min(4, Math.round(Math.log10(Math.max(1, precision))))) : 0;
  const base = { dd: 5 - k, dms: k === 0 ? 1 : 0, ddm: Math.max(0, 3 - k), mgrs: 5 - k };
  return typeof precision === "number" ? base : { ...base, ...precision };
}

const WORDS = { N: "north", S: "south", E: "east", W: "west" };

// Works in whole units of the smallest shown digit, so 59.96″ carries into the minute instead of printing 60.0″.
function sexagesimal(value: number, axis: "lat" | "lon", parts: 2 | 3, decimals: number) {
  const hemi = axis === "lat" ? (value < 0 ? "S" : "N") : value < 0 ? "W" : "E";
  const pow = 10 ** decimals;
  const per = parts === 3 ? 3600 : 60;
  const units = Math.round(Math.abs(value) * per * pow);
  const d = Math.floor(units / (per * pow));
  const rest = units - d * per * pow;
  const m = parts === 3 ? Math.floor(rest / (60 * pow)) : rest / pow;
  const s = parts === 3 ? (rest - (m as number) * 60 * pow) / pow : 0;
  const width = decimals ? decimals + 3 : 2;
  const dText = String(d).padStart(axis === "lat" ? 2 : 3, "0");
  const text = parts === 3 ? `${dText}°${String(m).padStart(2, "0")}′${s.toFixed(decimals).padStart(width, "0")}″${hemi}` : `${dText}°${m.toFixed(decimals).padStart(width, "0")}′${hemi}`;
  const spoken = parts === 3 ? `${d} ${d === 1 ? "degree" : "degrees"} ${m} ${m === 1 ? "minute" : "minutes"} ${s.toFixed(decimals)} seconds ${WORDS[hemi]}` : `${d} ${d === 1 ? "degree" : "degrees"} ${m.toFixed(decimals)} minutes ${WORDS[hemi]}`;
  return { text, spoken };
}

export type FormattedCoordinate = {
  /** What is shown. */
  text: string;
  /** What goes to the clipboard: signed decimals for dd, an unspaced reference for mgrs. */
  copy: string;
  /** What a screen reader says: "38 degrees 53 minutes 51.7 seconds north, …". */
  spoken: string;
};

/** One position in one format. null when the position is not a number, or is outside the UTM grid for mgrs. */
export function formatCoordinate(lat: number, lon: number, format: CoordinateFormat, precision?: CoordinatePrecision): FormattedCoordinate | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return null;
  const p = resolvePrecision(precision)[format];
  if (format === "mgrs") {
    const m = toMgrs(lat, lon, p);
    if (!m) return null;
    const letters = (s: string) => s.split("").join(" ");
    return { text: formatMgrs(m, true), copy: formatMgrs(m), spoken: `Grid ${[String(m.zone) + m.band, m.square, m.easting, m.northing].filter(Boolean).map(letters).join(", ")}` };
  }
  if (format === "dd") {
    const ns = lat < 0 ? "S" : "N";
    const ew = lon < 0 ? "W" : "E";
    const a = Math.abs(lat).toFixed(p);
    const b = Math.abs(lon).toFixed(p);
    return { text: `${a}°${ns} ${b}°${ew}`, copy: `${lat.toFixed(p)}, ${lon.toFixed(p)}`, spoken: `${a} degrees ${WORDS[ns]}, ${b} degrees ${WORDS[ew]}` };
  }
  const parts = format === "dms" ? 3 : 2;
  const a = sexagesimal(lat, "lat", parts, p);
  const b = sexagesimal(lon, "lon", parts, p);
  return { text: `${a.text} ${b.text}`, copy: `${a.text} ${b.text}`, spoken: `${a.spoken}, ${b.spoken}` };
}

/**
 * Reads a position typed in any of the four formats: "38.8977, -77.0365", "38.8977N 77.0365W",
 * "38°53′51.7″N 077°02′11.4″W", "38 53.862 N 77 02.190 W", "W 77 2 11 N 38 53 52", "18S UJ 23394 07395".
 * Returns the position and the format it was written in, or null.
 */
export function parseCoordinate(input: string): (LatLon & { format: CoordinateFormat }) | null {
  const text = input.trim().toUpperCase();
  if (!text) return null;
  if (/^\d{1,2}\s*[C-HJ-NP-X]\s*[A-HJ-NP-Z]{2}[\s\d]*$/.test(text)) {
    const p = fromMgrs(text);
    return p ? { ...p, format: "mgrs" } : null;
  }
  if (/[^\d\s.,;:+\-NSEW°º˚′'’‘″"”“DMS]/.test(text)) return null;
  const tokens = text.replace(/[−–]/g, "-").match(/[NSEW]|[+-]?\d+(?:\.\d+)?/g);
  if (!tokens) return null;
  const hemis = tokens.filter((t) => /^[NSEW]$/.test(t));
  const nums = tokens.filter((t) => !/^[NSEW]$/.test(t));
  if (nums.length % 2 || nums.length < 2 || nums.length > 6 || (hemis.length !== 0 && hemis.length !== 2)) return null;
  const count = nums.length / 2;
  const read = (group: string[], hemi?: string) => {
    const v = group.map(Number);
    const negative = group[0].startsWith("-");
    if (negative && hemi) return null;
    // Only the last part may carry a fraction, minutes and seconds stay under 60, and only the degrees take a sign.
    for (let i = 0; i < v.length; i++) {
      if (i < v.length - 1 && !Number.isInteger(v[i])) return null;
      if (i > 0 && (v[i] < 0 || v[i] >= 60 || /^[+-]/.test(group[i]))) return null;
    }
    const abs = Math.abs(v[0]) + (v[1] ?? 0) / 60 + (v[2] ?? 0) / 3600;
    return negative || hemi === "S" || hemi === "W" ? -abs : abs;
  };
  let a = read(nums.slice(0, count), hemis[0]);
  let b = read(nums.slice(count), hemis[1]);
  if (a == null || b == null) return null;
  if (hemis.length) {
    const firstIsLon = hemis[0] === "E" || hemis[0] === "W";
    const secondIsLon = hemis[1] === "E" || hemis[1] === "W";
    if (firstIsLon === secondIsLon) return null;
    if (firstIsLon) [a, b] = [b, a];
  }
  if (Math.abs(a) > 90 || Math.abs(b) > 180) return null;
  return { lat: a, lon: b, format: count === 1 ? "dd" : count === 2 ? "ddm" : "dms" };
}

/* -------------------------------------------------------------------------------------------------
 * CoordinateReadout
 * -----------------------------------------------------------------------------------------------*/

const ALL: CoordinateFormat[] = ["dd", "dms", "ddm", "mgrs"];
const focus = "outline-none focus-visible:outline-solid focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-fg-3";
const chip = cn(
  "group/format relative inline-flex h-6 shrink-0 select-none items-center gap-1 rounded-md border border-line-2 bg-raised pl-1.5 pr-1 font-mono text-2xs font-medium uppercase tracking-[0.06em] text-fg-2 shadow-[var(--shadow)]",
  "transition-[background-color,border-color,color,scale] duration-150 ease-out hover:border-fg-4 hover:bg-hover hover:text-fg active:scale-[0.96] active:duration-75 data-popup-open:bg-hover",
  "before:absolute before:-inset-2.5 before:content-[''] pointer-fine:before:hidden",
  focus,
);

function Chevrons() {
  return (
    <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="text-fg-4 transition-colors duration-150 group-hover/format:text-fg-2">
      <path d="m5 6 3-3 3 3M5 10l3 3 3-3" />
    </svg>
  );
}

export type CoordinateReadoutProps = Omit<React.ComponentProps<"div">, "children" | "onChange"> & {
  /** Degrees, WGS 84. North and east are positive. */
  lat: number | null | undefined;
  lon: number | null | undefined;
  format?: CoordinateFormat;
  defaultFormat?: CoordinateFormat;
  onFormatChange?: (format: CoordinateFormat) => void;
  /** The formats the reader can switch between, in order. One format hides the switcher. */
  formats?: CoordinateFormat[];
  /** Ground resolution in metres (1, 10, 100, 1000), or exact digits per format. */
  precision?: CoordinatePrecision;
  /** Pressing the format chip steps to the next format, or opens a menu of them. */
  switcher?: "cycle" | "menu";
  /** Metres. Shown on a second line with its reference. */
  altitude?: number | null;
  altitudeUnit?: "m" | "ft";
  /** What the altitude is measured from: MSL, HAE, AGL. */
  altitudeRef?: string;
  /** Horizontal accuracy in metres, shown as ±. */
  accuracy?: number | null;
  /** A datum label for the second line, e.g. "WGS 84". */
  datum?: string;
  /** Show the copy button. It copies the format on screen. */
  copyable?: boolean;
  /** Accessible name for the position: "Survey point SP-14". */
  label?: string;
  size?: "sm" | "md";
};

/**
 * A position, in the format the reader works in. The chip switches between decimal degrees,
 * DMS, decimal minutes and MGRS; the value changes inside a box as wide as the widest format,
 * and the copy button copies what is showing.
 */
export function CoordinateReadout({
  lat,
  lon,
  format: formatProp,
  defaultFormat,
  onFormatChange,
  formats = ALL,
  precision,
  switcher = "cycle",
  altitude,
  altitudeUnit = "m",
  altitudeRef,
  accuracy,
  datum,
  copyable = true,
  label = "Position",
  size = "md",
  className,
  ...rest
}: CoordinateReadoutProps) {
  const reduce = useReducedMotion();
  const [raw, setFormat] = useControllableState<CoordinateFormat>({ value: formatProp, defaultValue: defaultFormat ?? formats[0] ?? "dd", onChange: onFormatChange });
  const format = formats.includes(raw) || !formats.length ? raw : formats[0];
  const valid = typeof lat === "number" && typeof lon === "number";
  const all = formats.map((f) => [f, valid ? formatCoordinate(lat, lon, f, precision) : null] as const);
  const current = valid ? formatCoordinate(lat, lon, format, precision) : null;
  const hasFix = valid && formatCoordinate(lat, lon, "dd") != null;
  const fallback = !hasFix ? "No position" : "Outside the MGRS grid";
  const step = (by: number) => setFormat(formats[(formats.indexOf(format) + by + formats.length) % formats.length]);
  const next = formats[(formats.indexOf(format) + 1) % formats.length];
  const many = formats.length > 1;

  const shorts = (
    <span className="inline-grid">
      {formats.map((f) => (
        <span key={f} aria-hidden className={cn("col-start-1 row-start-1", f !== format && "invisible")}>
          {coordinateFormats[f].short}
        </span>
      ))}
    </span>
  );

  const meta: string[] = [];
  if (altitude != null && Number.isFinite(altitude)) {
    const v = altitudeUnit === "ft" ? altitude / 0.3048 : altitude;
    meta.push(`ALT ${v.toFixed(altitudeUnit === "ft" ? 0 : 1)} ${altitudeUnit}${altitudeRef ? ` ${altitudeRef}` : ""}`);
  }
  if (accuracy != null && Number.isFinite(accuracy)) meta.push(`±${accuracy < 10 ? accuracy.toFixed(1) : Math.round(accuracy)} m`);
  if (datum) meta.push(datum);

  return (
    <div data-slot="coordinate-readout" data-format={format} data-size={size} data-empty={!current || undefined} className={cn("inline-flex max-w-full flex-col gap-1", className)} {...rest}>
      <div className="flex min-w-0 items-center gap-2">
        {many &&
          (switcher === "menu" ? (
            <Menu.Root>
              <Menu.Trigger className={chip} aria-label={`Format: ${coordinateFormats[format].name}`}>
                {shorts}
                <Chevrons />
              </Menu.Trigger>
              <Menu.Portal>
                <Menu.Positioner side="bottom" align="start" sideOffset={4} className="z-(--z-dropdown) outline-none">
                  <Menu.Popup
                    className={cn(
                      "min-w-52 rounded-xl border border-line-2 bg-raised p-1 shadow-pop outline-none",
                      "origin-(--transform-origin) transition-[opacity,scale] duration-100 ease-out-expo",
                      "data-starting-style:scale-[0.98] data-starting-style:opacity-0 data-ending-style:opacity-0 data-ending-style:duration-75 data-instant:transition-none",
                    )}
                  >
                    <Menu.RadioGroup value={format} onValueChange={(v) => setFormat(v as CoordinateFormat)}>
                      {all.map(([f, r]) => (
                        <Menu.RadioItem
                          key={f}
                          value={f}
                          disabled={!r}
                          className="grid h-[30px] cursor-default select-none grid-cols-[14px_1fr_auto] items-center gap-2 rounded-md px-2 text-[12.5px] text-fg-2 outline-none data-disabled:opacity-45 data-highlighted:bg-hover data-highlighted:text-fg"
                        >
                          <Menu.RadioItemIndicator className="col-start-1 grid place-items-center text-fg">
                            <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                              <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
                            </svg>
                          </Menu.RadioItemIndicator>
                          <span className="col-start-2">{coordinateFormats[f].name}</span>
                          <span aria-hidden className="col-start-3 font-mono text-2xs uppercase tracking-[0.06em] text-fg-4">
                            {coordinateFormats[f].short}
                          </span>
                        </Menu.RadioItem>
                      ))}
                    </Menu.RadioGroup>
                  </Menu.Popup>
                </Menu.Positioner>
              </Menu.Portal>
            </Menu.Root>
          ) : (
            <button
              type="button"
              className={chip}
              aria-label={`Format: ${coordinateFormats[format].name}. Switch to ${coordinateFormats[next].name}`}
              onClick={() => step(1)}
              onKeyDown={(e) => {
                if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                e.preventDefault();
                step(e.key === "ArrowDown" ? 1 : -1);
              }}
            >
              {shorts}
              <Chevrons />
            </button>
          ))}

        {/* Every format is laid out in the same cell, so the box is as wide as the widest and the copy button never moves. */}
        <span className={cn("inline-grid min-w-0 whitespace-nowrap font-mono tabular", size === "sm" ? "text-[12px]" : "text-[13px]")}>
          {all.map(([f, r]) => (
            <span key={f} aria-hidden className="invisible col-start-1 row-start-1">
              {r?.text ?? fallback}
            </span>
          ))}
          <AnimatePresence initial={false}>
            <motion.span
              key={format}
              aria-hidden
              className={cn("col-start-1 row-start-1", current ? "text-fg" : "font-sans text-fg-3")}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0, transition: { duration: reduce ? 0.1 : 0.16, ease: ease.out } }}
              exit={{ opacity: 0, transition: { duration: 0.08 } }}
            >
              {current?.text ?? fallback}
            </motion.span>
          </AnimatePresence>
          <span className="sr-only">
            {label}: {current?.spoken ?? fallback}
          </span>
        </span>

        {copyable && <CopyButton value={current?.copy ?? ""} iconOnly variant="ghost" size="sm" label={`Copy ${coordinateFormats[format].short}`} copiedLabel="Copied" failedLabel="Copy failed" className="-my-0.5 size-6" />}
      </div>

      {meta.length > 0 && (
        <div className={cn("flex flex-wrap gap-x-2 font-mono text-[11px] text-fg-3 tabular", many && "pl-0.5")}>
          {meta.map((m, i) => (
            <span key={m} className="whitespace-nowrap">
              {i > 0 && <span aria-hidden className="mr-2 text-fg-4">·</span>}
              {m}
            </span>
          ))}
        </div>
      )}

      {/* A format change is said once, with the new value, so the switch is not silent. */}
      <span role="status" aria-live="polite" className="sr-only">
        {many && current ? `${coordinateFormats[format].name}: ${current.spoken}` : ""}
      </span>
    </div>
  );
}

/* -------------------------------------------------------------------------------------------------
 * CoordinateInput
 * -----------------------------------------------------------------------------------------------*/

export type CoordinateInputProps = Omit<React.ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size"> & {
  /** The parsed position, or null while the text is empty or cannot be read. */
  value?: LatLon | null;
  defaultValue?: LatLon | null;
  onValueChange?: (value: LatLon | null, format: CoordinateFormat | null) => void;
  /** The format used to write a controlled or default value into the field. */
  displayFormat?: CoordinateFormat;
  precision?: CoordinatePrecision;
  /** Error text under the field when the entry cannot be read. */
  invalidMessage?: string;
};

/**
 * A text field that accepts a position in any of the four formats and tells the reader which
 * one it recognised. It reports a position only when the text parses; an entry that does not
 * is flagged when the field is left, not while it is being typed.
 */
export function CoordinateInput({
  value,
  defaultValue = null,
  onValueChange,
  displayFormat = "dd",
  precision,
  invalidMessage = "Enter decimal degrees, DMS, decimal minutes or an MGRS reference",
  className,
  onBlur,
  onFocus,
  "aria-describedby": describedBy,
  ...rest
}: CoordinateInputProps) {
  const id = useId();
  const write = (p: LatLon | null | undefined) => (p ? (formatCoordinate(p.lat, p.lon, displayFormat, precision)?.text ?? "") : "");
  const [text, setText] = useState(() => write(value ?? defaultValue));
  const [touched, setTouched] = useState(false);
  // A controlled value that changes from outside rewrites the field; typing does not.
  const key = value ? `${value.lat},${value.lon}` : value === null ? "null" : "";
  const [seen, setSeen] = useState(key);
  const parsed = parseCoordinate(text);
  if (seen !== key) {
    setSeen(key);
    if (value !== undefined && (value === null ? parsed != null : !parsed || Math.abs(parsed.lat - value.lat) > 1e-4 || Math.abs(parsed.lon - value.lon) > 1e-4)) setText(write(value));
  }
  const invalid = touched && text.trim() !== "" && !parsed;

  return (
    <div data-slot="coordinate-input" data-invalid={invalid || undefined} className={cn("flex w-full flex-col gap-1", className)}>
      <div
        className={cn(
          "flex h-8 items-center gap-2 rounded-lg border bg-raised pl-2.5 pr-1.5 shadow-[var(--shadow)] transition-[border-color,box-shadow] duration-150",
          invalid ? "border-danger/60 focus-within:ring-2 focus-within:ring-danger/15" : "border-line-2 focus-within:border-fg-4 focus-within:ring-2 focus-within:ring-fg/10",
        )}
      >
        <input
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={invalid || undefined}
          aria-describedby={cn(describedBy, `${id}-hint`)}
          placeholder="18S UJ 23394 07395"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const p = parseCoordinate(e.target.value);
            onValueChange?.(p ? { lat: p.lat, lon: p.lon } : null, p?.format ?? null);
          }}
          onFocus={(e) => {
            setTouched(false);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setTouched(true);
            onBlur?.(e);
          }}
          className="min-w-0 flex-1 bg-transparent font-mono text-base text-fg outline-none placeholder:text-fg-4 sm:text-[13px]"
          {...rest}
        />
        {/* The recognised format appears as soon as the text parses. */}
        <span aria-hidden className={cn("shrink-0 rounded-[3px] px-1 font-mono text-2xs uppercase tracking-[0.06em] transition-[opacity,color] duration-150", parsed ? "bg-fg/[0.07] text-fg-2" : "text-fg-4 opacity-0")}>
          {parsed ? coordinateFormats[parsed.format].short : "MGRS"}
        </span>
      </div>
      <p id={`${id}-hint`} role={invalid ? "alert" : undefined} className={cn("min-h-4 text-[11.5px]", invalid ? "text-danger" : "text-fg-3")}>
        {invalid ? invalidMessage : parsed ? `Read as ${coordinateFormats[parsed.format].name.replace(/^(?!MGRS)./, (c) => c.toLowerCase())}` : ""}
      </p>
    </div>
  );
}
