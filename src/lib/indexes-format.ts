import { countryName, opportunityPath } from "@/lib/programmatic";

/*
 * Onward Scout's own datasets (AEO v3): row types and pure formatting, filtering, sorting and
 * CSV helpers. The loaders (which read content/data on the server) live in indexes.ts.
 */

export interface ReturnshipRow {
  slug: string;
  name: string;
  org: string;
  countries: string[];
  verified: string;
  status: string;
  minBreakMonths: number | null;
  maxBreakYears: number | null;
  minExpYears: number | null;
  gender: "A" | "W" | "WG";
  paid: "P" | "E" | "U";
  form: "PERM" | "FIX" | "BOTH" | "COURSE" | "U";
  weeks: number | null;
  flex: string[];
  rightToWorkRequired: boolean;
  degreeRequired: boolean;
  reason: "any" | "care" | "list" | "U";
  mustBeOnBreakNow: boolean;
  openAtLastCheck: "O" | "C" | "T" | "U";
}

export interface HackathonRow {
  slug: string;
  name: string;
  org: string;
  countries: string[];
  deadline: string | null;
  status: string;
  verified: string;
  format: "O" | "I" | "H";
  audience: "S" | "HS" | "OPEN";
  minAge: number | "AoM" | null;
  teamMin: number | null;
  teamMax: number | null;
  soloAllowed: boolean | null;
  free: 1 | "deposit" | null;
  prize: number | null;
  currency: string | null;
  prizeKind: "cash" | "crypto" | "noncash" | null;
  platform: string;
  attendBy: "open" | "application" | "shortlist";
  exclusions: string | null;
  india: "ok" | "only" | "excluded" | "local";
  travel: "covered" | "own" | "notcovered" | null;
  codeRule: string | null;
  demoVideoRequired: boolean;
}

export interface AcceleratorRow {
  slug: string;
  name: string;
  org: string;
  status: string;
  verified: string;
  region: string;
  kind: "accelerator" | "perks" | "fellowship" | "corporate";
  equityMin: number | null;
  equityMax: number | null;
  zeroEquity: boolean;
  investment: { min: number | null; max: number | null; currency: string } | null;
  fee: string | null;
  soloFounder: "ok" | "team" | null;
  inPerson: "required" | "remote" | "hybrid" | null;
  stages: string[];
  ideaStage: boolean;
  pitchDeckRequired: boolean;
  demoVideoRequired: boolean;
}

export interface DatasetFile<T> {
  name: string;
  edition: string;
  coded: string;
  method: string;
  n: number;
  rows: T[];
}

export type DatasetKey = "returnships" | "hackathons" | "accelerators";

/* ------------------------------------------------------------------ cell formatting (pure) */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "2026-12-06" → "6 Dec 2026". */
export function shortDate(iso: string | null): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

export function countriesCell(codes: string[]): string {
  if (!codes.length) return "Worldwide";
  if (codes.length > 3) return `${codes.slice(0, 3).map(countryName).join(", ")} +${codes.length - 3}`;
  return codes.map(countryName).join(", ");
}

const plural = (n: number, unit: string) => `${n % 1 === 0 ? n : n.toFixed(1)} ${unit}${n === 1 ? "" : "s"}`;

export function breakCell(months: number | null): string {
  if (months == null) return "Not stated";
  if (months >= 12 && months % 12 === 0) return plural(months / 12, "year");
  return plural(months, "month");
}

export const RETURNSHIP_LABELS = {
  gender: { A: "All genders", W: "Women only", WG: "Women and gender-diverse" },
  paid: { P: "Paid (stated)", E: "Salaried role or contract", U: "Not stated" },
  form: { PERM: "Permanent role from day one", FIX: "Fixed term", BOTH: "Either", COURSE: "Funded course", U: "Not stated" },
  open: { O: "Taking applications", C: "Closed or between rounds", T: "Register interest only", U: "Unclear" },
  reason: { any: "Any reason", care: "Caregiving only", list: "Listed reasons", U: "Not stated" },
  flex: { H: "Hybrid", R: "Remote", PT: "Part-time or job-share", F: "Flexible" },
} as const;

export const HACKATHON_LABELS = {
  format: { O: "Online", I: "In person", H: "Online rounds + in-person final" },
  audience: { S: "Students", HS: "High school", OPEN: "Open to all" },
  attendBy: { open: "Register", application: "Apply to attend", shortlist: "Idea round, then shortlist" },
  india: { ok: "Yes", only: "India only", excluded: "No", local: "Local universities only" },
  travel: { covered: "Covered", own: "Own cost", notcovered: "Not covered" },
} as const;

export function money(amount: number | null, currency: string | null): string {
  if (amount == null || !currency) return "—";
  if (currency === "INR") {
    if (amount >= 100000) return `₹${(amount / 100000).toLocaleString("en-IN", { maximumFractionDigits: 2 })} lakh`;
    return `₹${amount.toLocaleString("en-IN")}`;
  }
  const sym: Record<string, string> = { USD: "$", EUR: "€", GBP: "£", CAD: "CA$", AUD: "A$" };
  return `${sym[currency] ?? `${currency} `}${amount.toLocaleString("en-US")}`;
}

export function teamCell(r: Pick<HackathonRow, "teamMin" | "teamMax" | "soloAllowed">): string {
  if (r.teamMin === 1 && r.teamMax === 1) return "Solo only";
  if (r.teamMin != null && r.teamMax != null) return `${r.teamMin}–${r.teamMax}`;
  if (r.teamMax != null) return `Up to ${r.teamMax}`;
  if (r.teamMin === 1) return "Solo or team";
  if (r.teamMin != null) return `${r.teamMin}+`;
  return "Not stated";
}

export function ageCell(a: HackathonRow["minAge"]): string {
  if (a === "AoM") return "Adult where you live";
  if (a == null) return "Not stated";
  return `${a}+`;
}

export function equityCell(r: Pick<AcceleratorRow, "equityMin" | "equityMax" | "zeroEquity">): string {
  if (r.zeroEquity) return "None";
  if (r.equityMax == null) return "Not stated";
  return r.equityMin != null && r.equityMin !== r.equityMax ? `${r.equityMin}–${r.equityMax}%` : `${r.equityMax}%`;
}

export function investmentCell(inv: AcceleratorRow["investment"]): string {
  if (!inv) return "Not stated";
  if (inv.min != null && inv.max != null && inv.min !== inv.max) return `${money(inv.min, inv.currency)}–${money(inv.max, inv.currency)}`;
  const v = inv.max ?? inv.min;
  if (v == null) return "Not stated";
  return inv.min == null ? `Up to ${money(v, inv.currency)}` : money(v, inv.currency);
}

export function linkOf(key: DatasetKey, slug: string): string {
  return opportunityPath(key === "returnships" ? "returnship" : key === "hackathons" ? "hackathon" : "accelerator", slug);
}

/* ------------------------------------------------------------------ filtering (pure) */

/**
 * Filters a dataset by MDX attributes (all strings). Returnships: country, gender, paid, form,
 * open, reason, flex (one token), minBreakMax (months, inclusive), maxBreak="set", rtw="1",
 * degree="1", current="1", slugs (comma list). Hackathons: format, audience, india, status,
 * solo="1", demo="1", attend, currency, platform, slugs. Accelerators: zero="1", equity="set",
 * fee="set", solo, inPerson, kind, idea="1", deck="1", invest="set", region (substring), slugs.
 */
export function filterRows<T extends { slug: string }>(key: DatasetKey, rows: T[], f: Record<string, string | undefined>): T[] {
  const slugs = f.slugs ? new Set(f.slugs.split(",").map((s) => s.trim())) : null;
  return rows.filter((row) => {
    if (slugs && !slugs.has(row.slug)) return false;
    if (key === "returnships") {
      const r = row as unknown as ReturnshipRow;
      if (f.country && !r.countries.includes(f.country)) return false;
      if (f.gender && !f.gender.split(",").includes(r.gender)) return false;
      if (f.paid && !f.paid.split(",").includes(r.paid)) return false;
      if (f.form && !f.form.split(",").includes(r.form)) return false;
      if (f.open && !f.open.split(",").includes(r.openAtLastCheck)) return false;
      if (f.reason && !f.reason.split(",").includes(r.reason)) return false;
      if (f.flex && !r.flex.includes(f.flex)) return false;
      if (f.minBreakMax && !(r.minBreakMonths != null && r.minBreakMonths <= Number(f.minBreakMax))) return false;
      if (f.maxBreak === "set" && r.maxBreakYears == null) return false;
      if (f.exp === "set" && r.minExpYears == null) return false;
      if (f.rtw === "1" && !r.rightToWorkRequired) return false;
      if (f.degree === "1" && !r.degreeRequired) return false;
      if (f.current === "1" && !r.mustBeOnBreakNow) return false;
      if (f.weeks === "set" && r.weeks == null) return false;
    } else if (key === "hackathons") {
      const h = row as unknown as HackathonRow;
      if (f.format && !f.format.split(",").includes(h.format)) return false;
      if (f.audience && !f.audience.split(",").includes(h.audience)) return false;
      if (f.india && !f.india.split(",").includes(h.india)) return false;
      if (f.status && h.status !== f.status) return false;
      if (f.solo === "1" && h.soloAllowed !== true) return false;
      if (f.demo === "1" && !h.demoVideoRequired) return false;
      if (f.attend && !f.attend.split(",").includes(h.attendBy)) return false;
      if (f.currency && h.currency !== f.currency) return false;
      if (f.platform && h.platform !== f.platform) return false;
      if (f.prize === "set" && h.prize == null) return false;
      if (f.team === "set" && h.teamMax == null && h.teamMin == null) return false;
      if (f.age === "set" && h.minAge == null) return false;
      if (f.exclusions === "set" && !h.exclusions) return false;
    } else {
      const a = row as unknown as AcceleratorRow;
      if (f.zero === "1" && !a.zeroEquity) return false;
      if (f.equity === "set" && !(a.equityMax && a.equityMax > 0)) return false;
      if (f.fee === "set" && !a.fee) return false;
      if (f.solo && a.soloFounder !== f.solo) return false;
      if (f.inPerson && !f.inPerson.split(",").includes(a.inPerson ?? "")) return false;
      if (f.kind && !f.kind.split(",").includes(a.kind)) return false;
      if (f.idea === "1" && !a.ideaStage) return false;
      if (f.deck === "1" && !a.pitchDeckRequired) return false;
      if (f.invest === "set" && !a.investment) return false;
      if (f.region && !a.region.toLowerCase().includes(f.region.toLowerCase())) return false;
    }
    return true;
  });
}

export function sortRows<T>(key: DatasetKey, rows: T[], by: string | undefined): T[] {
  const out = [...rows];
  const num = (v: number | null | undefined, empty = Number.POSITIVE_INFINITY) => (v == null ? empty : v);
  const name = (r: unknown) => String((r as { name: string }).name);
  out.sort((x, y) => {
    if (key === "returnships") {
      const a = x as unknown as ReturnshipRow, b = y as unknown as ReturnshipRow;
      if (by === "minBreak") return num(a.minBreakMonths) - num(b.minBreakMonths) || name(a).localeCompare(name(b));
      if (by === "exp") return num(a.minExpYears) - num(b.minExpYears) || name(a).localeCompare(name(b));
      if (by === "weeks") return num(a.weeks) - num(b.weeks) || name(a).localeCompare(name(b));
      if (by === "maxBreak") return num(a.maxBreakYears) - num(b.maxBreakYears) || name(a).localeCompare(name(b));
    } else if (key === "hackathons") {
      const a = x as unknown as HackathonRow, b = y as unknown as HackathonRow;
      if (by === "prize") return num(b.prize, -1) - num(a.prize, -1) || name(a).localeCompare(name(b));
      if (by === "deadline") return String(a.deadline ?? "9999").localeCompare(String(b.deadline ?? "9999")) || name(a).localeCompare(name(b));
    } else {
      const a = x as unknown as AcceleratorRow, b = y as unknown as AcceleratorRow;
      if (by === "equity") return num(a.equityMax) - num(b.equityMax) || name(a).localeCompare(name(b));
      if (by === "invest") return num(b.investment?.max ?? b.investment?.min ?? null, -1) - num(a.investment?.max ?? a.investment?.min ?? null, -1) || name(a).localeCompare(name(b));
    }
    return name(x).localeCompare(name(y));
  });
  return out;
}

/* ------------------------------------------------------------------ CSV (pure) */

function csvCell(v: unknown): string {
  const s = v == null ? "" : Array.isArray(v) ? v.join(" ") : typeof v === "object" ? JSON.stringify(v) : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]);
  return [cols.join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n") + "\n";
}

