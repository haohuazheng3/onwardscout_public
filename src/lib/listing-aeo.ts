import {
  RETURNSHIP_LABELS,
  breakCell,
  equityCell,
  investmentCell,
  money as indexMoney,
  teamCell,
  type AcceleratorRow,
  type HackathonRow,
  type ReturnshipRow,
} from "@/lib/indexes-format";
import { formatDay, type Timing } from "@/lib/programmatic";

/*
 * AEO v3 for listing pages (2026-12-12). Same URL, title and H1; under the H1 an answer block of
 * 40–80 words composed from the listing's own fields (what, who, when, pay) plus one comparison
 * only Onward Scout can make — the listing against the other programmes of its kind in our
 * hand-coded datasets (content/data) — and the date we last checked the official page. Then 3–5
 * takeaways that add to the answer, and 2–5 FAQ entries. Pure: the page passes the rows in.
 */

export interface FaqItem {
  q: string;
  a: string;
}

export interface Insight {
  /** Who it is for, as a phrase that follows "for" ("people back after a break of two years or more"). */
  forWhom: string | null;
  /** One comparison sentence naming the dataset. */
  compare: string | null;
  takeaways: string[];
  faqs: FaqItem[];
}

const EMPTY: Insight = { forWhom: null, compare: null, takeaways: [], faqs: [] };

export function words(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** Rounds a money figure the way people say it: 12,250 → 12,000; 1,234,567 → 1.2 million. */
export function roundMoney(v: number): number {
  if (v >= 1_000_000) return Math.round(v / 100_000) * 100_000;
  if (v >= 10_000) return Math.round(v / 1_000) * 1_000;
  if (v >= 1_000) return Math.round(v / 100) * 100;
  return Math.round(v);
}

const GULF = new Set(["AE", "SA", "QA", "BH", "KW", "OM"]);

/* ------------------------------------------------------------------ returnships */

export function returnshipInsight(r: ReturnshipRow, rows: ReturnshipRow[], indexName: string): Insight {
  const n = rows.length;
  const stated = rows.filter((x) => x.minBreakMonths != null);
  const two = stated.filter((x) => x.minBreakMonths === 24).length;
  const m = r.minBreakMonths;
  let compare: string | null = null;
  if (m == null) {
    const none = n - stated.length;
    compare = `It sets no minimum break, like ${none} of the ${n} programmes in the ${indexName}.`;
  } else if (m === 24) {
    compare = `Its two-year minimum break is the most common rule in the ${indexName}: ${two} of the ${stated.length} programmes that set one ask for two years.`;
  } else if (m < 24) {
    const asShort = stated.filter((x) => (x.minBreakMonths ?? 99) <= m).length;
    compare = `Only ${asShort} of the ${stated.length} returnships in the ${indexName} that set a minimum break accept one as short as ${breakCell(m)}; ${two} ask for two years.`;
  } else {
    const longer = stated.filter((x) => (x.minBreakMonths ?? 0) >= m).length;
    compare = `Its ${breakCell(m)} minimum break is longer than most: ${longer} of the ${stated.length} programmes in the ${indexName} that set one ask for that much.`;
  }

  const takeaways: string[] = [];
  if (r.gender === "W" || r.gender === "WG") {
    const women = rows.filter((x) => x.gender !== "A");
    const regional = women.every((x) => x.countries.every((c) => c === "IN" || GULF.has(c)));
    takeaways.push(
      `It is open to ${r.gender === "W" ? "women only" : "women and gender-diverse people"}.${regional ? ` All ${women.length} programmes with that rule in the ${indexName} are in India or the Gulf.` : ""}`,
    );
  } else if (r.countries.includes("IN")) {
    const india = rows.filter((x) => x.countries.includes("IN"));
    const womenIn = india.filter((x) => x.gender !== "A").length;
    if (india.length >= 10) takeaways.push(`It is open to every gender, while ${womenIn} of the ${india.length} Indian returnships Onward Scout tracks are for women only.`);
  }
  if (r.paid === "P") {
    const paid = rows.filter((x) => x.paid === "P").length;
    takeaways.push(`The official page says it is paid; ${paid} of ${n} programmes in the index say so outright.`);
  } else if (r.paid === "E") {
    takeaways.push("You are hired into a salaried role or contract, so it pays like the job it leads to.");
  } else {
    takeaways.push("The official page does not state pay: ask the recruiter before you commit to the weeks it runs.");
  }
  if (r.form === "PERM") {
    const perm = rows.filter((x) => x.form === "PERM").length;
    takeaways.push(`You join as a permanent employee from day one, which only ${perm} of ${n} programmes in the index offer.`);
  } else if (r.form === "FIX" && r.weeks) {
    takeaways.push(`It is a fixed-term placement of about ${r.weeks} weeks; a permanent offer depends on how it goes.`);
  }
  if (r.flex.includes("PT")) takeaways.push("It offers part-time or job-share hours, which few returnships do.");
  if (r.rightToWorkRequired) takeaways.push("You need the right to work there already: no programme in the index says it sponsors a visa.");
  if (r.mustBeOnBreakNow) takeaways.push("You must still be on your break when you apply; a job taken in the meantime can rule you out.");
  if (r.maxBreakYears != null) takeaways.push(`It sets an upper limit too: a break of no more than ${r.maxBreakYears} years.`);

  const faqs: FaqItem[] = [];
  const breakAnswer = [
    m == null ? "The official page sets no minimum length for the career break." : `It asks for a career break of at least ${breakCell(m)}.`,
    r.maxBreakYears != null ? `The break should be no longer than ${r.maxBreakYears} years.` : "It sets no upper limit.",
    r.mustBeOnBreakNow ? "You must still be on the break when you apply." : "",
    r.reason === "any" ? "Any reason for the break counts." : r.reason === "care" ? "It is meant for breaks taken to care for family." : "",
  ]
    .filter(Boolean)
    .join(" ");
  faqs.push({ q: `How long a career break does ${r.name} accept?`, a: breakAnswer });
  const payAnswer =
    r.paid === "P"
      ? `Yes. The official page says the programme is paid${r.weeks ? ` for its ${r.weeks} weeks` : ""}.`
      : r.paid === "E"
        ? "Returners are hired into a salaried role or contract, so the programme is paid like the job."
        : "The official page does not say. Ask before you accept: most returnships Onward Scout tracks are paid.";
  faqs.push({ q: `Is ${r.name} paid?`, a: `${payAnswer} ${RETURNSHIP_LABELS.form[r.form] === "Not stated" ? "" : `Contract: ${RETURNSHIP_LABELS.form[r.form].toLowerCase()}.`}`.trim() });
  if (r.gender !== "A") faqs.push({ q: `Can men apply to ${r.name}?`, a: `No. The official page opens it to ${r.gender === "W" ? "women" : "women and gender-diverse people"} returning to work.` });

  const forWhom =
    m == null ? "professionals returning after a career break" : `professionals returning after a career break of ${breakCell(m)} or more`;
  return { forWhom, compare, takeaways, faqs };
}

/* ------------------------------------------------------------------ hackathons */

export function hackathonInsight(h: HackathonRow, rows: HackathonRow[], indexName: string): Insight {
  const n = rows.length;
  let compare: string | null = null;
  const usd = rows.filter((x) => x.currency === "USD" && x.prize != null && x.prizeKind !== "noncash").map((x) => x.prize as number);
  const med = median(usd);
  if (h.prize != null && h.currency === "USD" && med != null && usd.length >= 10) {
    const rel = h.prize > med * 1.1 ? "above" : h.prize < med * 0.9 ? "below" : "close to";
    compare = `Its ${indexMoney(h.prize, "USD")} prize pool is ${rel} the $${roundMoney(med).toLocaleString("en-US")} median of the ${usd.length} dollar prize pools in the ${indexName}.`;
  } else if (h.prize != null && h.currency === "INR") {
    const inr = rows.filter((x) => x.currency === "INR" && x.prize != null).map((x) => x.prize as number);
    if (inr.length >= 3) compare = `Its ${indexMoney(h.prize, "INR")} in prizes compares with ${indexMoney(Math.min(...inr), "INR")} to ${indexMoney(Math.max(...inr), "INR")} across the ${inr.length} Indian hackathons in the ${indexName}.`;
  }
  if (!compare) {
    const demo = rows.filter((x) => x.demoVideoRequired).length;
    compare = h.demoVideoRequired
      ? `It asks for a demo video, like ${demo} of the ${n} events in the ${indexName}.`
      : `It does not ask for a demo video, unlike ${demo} of the ${n} events in the ${indexName}.`;
  }

  const takeaways: string[] = [];
  const team = teamCell(h);
  if (team !== "Not stated") takeaways.push(`Team size: ${team.toLowerCase()}${h.soloAllowed === true && !/solo/i.test(team) ? ", and solo entries are allowed" : ""}.`);
  else if (h.soloAllowed === true) takeaways.push("Solo entries are allowed.");
  if (h.free === 1) takeaways.push("Entry is free; you only spend your time.");
  if (h.india === "excluded") takeaways.push("Residents of India cannot enter under the official rules.");
  else if (h.india === "only") takeaways.push("Only teams from India can enter.");
  if (h.exclusions && h.india !== "excluded") takeaways.push(`Check the country rules: ${h.exclusions.replace(/\.$/, "")}.`);
  if (h.attendBy === "shortlist") takeaways.push("It starts with an idea round: only shortlisted teams build in the main event.");
  else if (h.attendBy === "application") takeaways.push("You apply to attend; the organisers choose who gets a place.");
  if (h.travel === "covered") takeaways.push("The organisers cover travel for accepted hackers, which almost no event in the index does.");
  if (h.demoVideoRequired && !/demo video/.test(compare)) takeaways.push("Plan time for a short demo video: the judges ask for one.");

  const faqs: FaqItem[] = [];
  if (team !== "Not stated" || h.soloAllowed != null) {
    faqs.push({
      q: `Can you enter ${h.name} solo?`,
      a:
        h.soloAllowed === true
          ? `Yes. Solo entries are allowed${team !== "Not stated" && team !== "Solo only" ? `, and teams can have ${team.replace(/^Up to/, "up to")} people` : ""}.`
          : h.soloAllowed === false
            ? `No. You need a team${h.teamMin ? ` of at least ${h.teamMin}` : ""}${h.teamMax ? ` and at most ${h.teamMax}` : ""}.`
            : `The rules set the team size at ${team.toLowerCase()}.`,
    });
  }
  const who = [
    h.audience === "S" ? "It is for students." : h.audience === "HS" ? "It is for high-school students." : "It is open to anyone who meets the rules.",
    typeof h.minAge === "number" ? `You must be ${h.minAge} or older.` : h.minAge === "AoM" ? "You must be an adult where you live." : "",
    h.exclusions ? `Country rules: ${h.exclusions.replace(/\.$/, "")}.` : "",
  ]
    .filter(Boolean)
    .join(" ");
  faqs.push({ q: `Who can enter ${h.name}?`, a: who });
  if (h.free === 1) faqs.push({ q: `Is ${h.name} free?`, a: "Yes. The official rules charge no entry fee." });

  const forWhom = h.audience === "S" ? "students" : h.audience === "HS" ? "high-school students" : null;
  return { forWhom, compare, takeaways, faqs };
}

/* ------------------------------------------------------------------ accelerators */

export function acceleratorInsight(a: AcceleratorRow, rows: AcceleratorRow[], indexName: string): Insight {
  const n = rows.length;
  const zero = rows.filter((x) => x.zeroEquity);
  const withEquity = rows.filter((x) => x.equityMax != null && x.equityMax > 0).map((x) => x.equityMax as number);
  const usdInvest = rows.filter((x) => x.investment?.currency === "USD").map((x) => (x.investment?.max ?? x.investment?.min) as number).filter((v) => Number.isFinite(v));
  let compare: string | null = null;
  if (a.zeroEquity) {
    compare = `It takes no equity: only ${zero.length} of the ${n} programmes in the ${indexName} don't.`;
  } else if (a.equityMax != null && withEquity.length >= 5) {
    const med = median(withEquity) as number;
    compare = `It takes ${equityCell(a)} equity, against a median of ${Math.round(med * 10) / 10}% among the ${withEquity.length} programmes in the ${indexName} that publish their equity.`;
  } else if (a.investment?.currency === "USD" && usdInvest.length >= 10) {
    const med = median(usdInvest) as number;
    const v = (a.investment.max ?? a.investment.min) as number;
    compare = `Its ${investmentCell(a.investment)} investment is ${v > med * 1.1 ? "above" : v < med * 0.9 ? "below" : "close to"} the $${roundMoney(med).toLocaleString("en-US")} median in the ${indexName}.`;
  } else {
    const stated = rows.filter((x) => x.equityMax != null || x.zeroEquity).length;
    compare = `Its equity terms are not published, like those of ${n - stated} of the ${n} programmes in the ${indexName}: ask before you sign.`;
  }

  const takeaways: string[] = [];
  if (a.investment && !/investment/.test(compare)) takeaways.push(`Investment: ${investmentCell(a.investment)}.`);
  if (a.fee) takeaways.push(`It charges founders: ${a.fee}.`);
  if (a.soloFounder === "ok") takeaways.push("Solo founders can apply.");
  else if (a.soloFounder === "team") takeaways.push("You need a co-founder: it does not take solo founders.");
  if (a.ideaStage) takeaways.push("It accepts idea-stage teams, before revenue or a product.");
  if (a.pitchDeckRequired) {
    const deck = rows.filter((x) => x.pitchDeckRequired).length;
    takeaways.push(`Have a pitch deck ready: the application asks for one, as ${deck} of ${n} programmes in the index do.`);
  }
  if (a.inPerson === "required") takeaways.push("Expect to relocate for the programme: it runs in person.");
  else if (a.inPerson === "remote") takeaways.push("It runs remotely, so you can join from where you are.");

  const faqs: FaqItem[] = [];
  faqs.push({
    q: `How much equity does ${a.name} take?`,
    a: a.zeroEquity ? "None. The programme takes no equity." : a.equityMax != null ? `${equityCell(a)}${a.investment ? `, for ${investmentCell(a.investment)}` : ""}.` : "The official page does not publish its equity terms.",
  });
  if (a.soloFounder) faqs.push({ q: `Can a solo founder apply to ${a.name}?`, a: a.soloFounder === "ok" ? "Yes. The programme accepts solo founders." : "No. The programme asks for a founding team." });
  if (a.fee) faqs.push({ q: `Does ${a.name} charge a fee?`, a: `Yes: ${a.fee}.` });

  return { forWhom: a.ideaStage ? "founders from the idea stage on" : null, compare, takeaways, faqs };
}

export function insightFor(
  type: string,
  slug: string,
  data: { returnships?: { rows: ReturnshipRow[]; name: string } | null; hackathons?: { rows: HackathonRow[]; name: string } | null; accelerators?: { rows: AcceleratorRow[]; name: string } | null },
): Insight {
  if (type === "returnship" && data.returnships) {
    const r = data.returnships.rows.find((x) => x.slug === slug);
    return r ? returnshipInsight(r, data.returnships.rows, data.returnships.name) : EMPTY;
  }
  if (type === "hackathon" && data.hackathons) {
    const h = data.hackathons.rows.find((x) => x.slug === slug);
    return h ? hackathonInsight(h, data.hackathons.rows, data.hackathons.name) : EMPTY;
  }
  if (type === "accelerator" && data.accelerators) {
    const a = data.accelerators.rows.find((x) => x.slug === slug);
    return a ? acceleratorInsight(a, data.accelerators.rows, data.accelerators.name) : EMPTY;
  }
  return EMPTY;
}

/* ------------------------------------------------------------------ application route */

const PLATFORM_NAMES: Record<string, string> = {
  devpost: "Devpost", devfolio: "Devfolio", unstop: "Unstop", dorahacks: "DoraHacks", lablab: "lablab.ai", mlh: "MLH",
  workday: "Workday", successfactors: "SuccessFactors", oracle: "Oracle Recruiting", avature: "Avature", smartrecruiters: "SmartRecruiters",
  icims: "iCIMS", greenhouse: "Greenhouse", ashby: "Ashby", taleo: "Taleo", jobvite: "Jobvite", eightfold: "Eightfold", beamery: "Beamery",
  brassring: "BrassRing", cornerstone: "Cornerstone", pinpoint: "Pinpoint", ukg: "UKG", slideroom: "SlideRoom", submittable: "Submittable",
  filmfreeway: "FilmFreeway", openreview: "OpenReview", sessionize: "Sessionize", pretalx: "pretalx", hotcrp: "HotCRP", airtable: "Airtable",
  fillout: "Fillout", jotform: "Jotform", google_forms: "Google Forms", formstack: "Formstack", qualtrics: "Qualtrics", paperform: "Paperform",
  interfolio: "Interfolio", mathjobs: "MathJobs", academicjobsonline: "AcademicJobsOnline", research_gov: "Research.gov",
  grants_gov_era_commons: "Grants.gov", eu_funding_tenders_portal: "the EU Funding & Tenders Portal", coursera: "Coursera", edx: "edX",
  seedlegals: "SeedLegals", skipso: "Skipso", hubspot_forms: "a HubSpot form", formassembly: "FormAssembly",
};

/** A platform name readers know, or null for the organiser's own portal and unknown systems. */
export function platformLabel(raw: string | null): string | null {
  return raw ? (PLATFORM_NAMES[raw] ?? null) : null;
}

/** One sentence on how applications are made, from the apply platform. */
export function routeSentence(raw: string | null, requiresAccount: boolean): string {
  if (raw && /nomination|partner_(institution|university|college)|institution_nomination/.test(raw)) return "Candidates apply or are nominated through a partner institution, not directly.";
  if (raw && /^embassy/.test(raw)) return "Applications go through the embassy in your country.";
  if (raw === "email") return "Applications are sent by email, as the official page describes.";
  const name = platformLabel(raw);
  return `Applications go through ${name ? name : "the official page"}${requiresAccount ? ", with an account in your name" : ""}.`;
}

/* ------------------------------------------------------------------ the answer block */

const ANSWER_MAX = 80;
const ANSWER_MIN = 40;

function article(word: string): string {
  return /^[aeiou]/i.test(word) && !/^(uni|eu|one)/i.test(word) ? "an" : "a";
}

function lowerFirst(s: string): string {
  return /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
}

export interface AnswerInput {
  name: string;
  typeLabel: string;
  orgName: string | null;
  place: string | null;
  timing: Timing;
  closed: boolean;
  cycle: string | null;
  benefit: string | null;
  eligibility: string[];
  checkedAt: string | null;
  platform: string | null;
  requiresAccount: boolean;
  insight: Insight;
  now?: number;
}

/** The first clause of an organiser's cycle note, when it is short enough to quote in a sentence. */
export function cycleClause(cycle: string | null, maxWords = 18): string | null {
  if (!cycle) return null;
  const first = cycle.split(/;|\. /)[0].replace(/\.$/, "").trim();
  return first && words(first) <= maxWords ? lowerFirst(first) : null;
}

/** Eligibility lines worth quoting in the answer: specific rules, not a generic list of groups. */
const GROUP_LINE = /^Open to (?:(?:students|working professionals|founders|researchers|creators and freelancers|licensed professionals|people in a career transition)(?:, |$))+$/;

function quotableEligibility(lines: string[]): string[] {
  return lines.filter((e) => !GROUP_LINE.test(e) && words(e) <= 25);
}

/**
 * The 40–80-word answer under the H1: what it is and for whom, when, what it pays, how it
 * compares, when we checked. Sentences are added in priority order while they fit.
 */
export function listingAnswer(i: AnswerInput): string {
  const label = i.typeLabel.toLowerCase();
  const by = i.orgName && !i.name.toLowerCase().includes(i.orgName.toLowerCase().split(/\s+/)[0]) ? ` run by ${i.orgName}` : "";
  const forWhom = i.insight.forWhom ? ` for ${i.insight.forWhom}` : "";
  const where = !i.place ? "" : /worldwide/i.test(i.place) ? `${forWhom ? "," : ""} open to applicants worldwide` : words(i.place) <= 6 ? ` (${i.place})` : "";
  const what = `${i.name} is ${article(label)} ${label}${by}${forWhom}${where}.`;

  const cycle = cycleClause(i.cycle);
  const now = i.now ?? Date.now();
  let when: string;
  if (i.closed) when = `This round closed${i.timing.date ? ` on ${formatDay(i.timing.date)}` : ""}${cycle && !/\b20\d\d\b/.test(cycle) ? `; the organiser describes the cycle as ${cycle}` : ""}.`;
  else if ((i.timing.tone === "soon" || i.timing.tone === "open") && i.timing.date && Date.parse(i.timing.date) < now)
    when = `Its stated deadline, ${formatDay(i.timing.date)}, has passed, but the organiser still reads applications as they arrive.`;
  else if (i.timing.tone === "soon" || i.timing.tone === "open") when = `Applications close on ${formatDay(i.timing.date as string)}.`;
  else if (i.timing.tone === "rolling") when = "Applications are read as they arrive, so applying early helps.";
  else if (i.timing.tone === "cycle" && cycle) when = `The organiser describes the cycle as ${cycle}.`;
  else when = "The organiser has not published dates for the next round yet.";

  const checked = i.checkedAt ? `Onward Scout last checked the official page on ${formatDay(i.checkedAt)}.` : null;
  const benefit = i.benefit && !i.benefit.includes("…") && !/^(meet|get|win|join|receive|access|build|learn|work|gain|pitch)\b/i.test(i.benefit) ? `It offers ${lowerFirst(i.benefit.replace(/\s+·\s+/g, ", ").replace(/\.$/, ""))}.` : null;
  const elig = quotableEligibility(i.eligibility).slice(0, 2).map((e) => `${e.replace(/\.$/, "")}.`);
  const route = routeSentence(i.platform, i.requiresAccount);

  const core = [what, when];
  // A hackathon's comparison already names its prize pool: the benefit would repeat it.
  const benefitRepeats = Boolean(benefit && i.insight.compare && /prize/i.test(benefit) && /prize/i.test(i.insight.compare));
  const optional = [i.insight.compare, benefitRepeats ? null : benefit, ...elig, route].filter((s): s is string => Boolean(s));
  const out = [...core];
  let total = words(core.join(" ")) + (checked ? words(checked) : 0);
  for (const s of optional) {
    if (total >= ANSWER_MIN + 25) break;
    const w = words(s);
    if (total + w > ANSWER_MAX) continue;
    out.push(s);
    total += w;
  }
  if (checked) out.push(checked);
  return out.join(" ");
}

/** Takeaways that add to the answer (never repeat it): the dataset facts first, then the listing's own. */
export function listingTakeaways(answer: string, candidates: (string | null | undefined)[], max = 5): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const a = answer.toLowerCase();
  for (const c of candidates) {
    if (!c) continue;
    const t = c.trim();
    const key = t.toLowerCase();
    if (seen.has(key) || a.includes(key.replace(/\.$/, ""))) continue;
    seen.add(key);
    out.push(t);
    if (out.length >= max) break;
  }
  return out;
}


/* ------------------------------------------------------------------ type and region hubs */

export interface HubInsight {
  sentence: string | null;
  faqs: FaqItem[];
}

const pct = (k: number, n: number) => `${Math.round((k / n) * 100)}%`;

/** One dataset sentence and 1–2 FAQ entries for a hub, when the type has an Onward Scout dataset (n ≥ 30 for percentages). */
export function hubInsight(
  type: string,
  data: { returnships?: { rows: ReturnshipRow[]; name: string } | null; hackathons?: { rows: HackathonRow[]; name: string } | null; accelerators?: { rows: AcceleratorRow[]; name: string } | null },
): HubInsight {
  if (type === "returnship" && data.returnships && data.returnships.rows.length >= 30) {
    const { rows, name } = data.returnships;
    const n = rows.length;
    const paid = rows.filter((r) => r.paid === "P" || r.paid === "E").length;
    const stated = rows.filter((r) => r.minBreakMonths != null);
    const two = stated.filter((r) => r.minBreakMonths === 24).length;
    const women = rows.filter((r) => r.gender !== "A").length;
    return {
      sentence: `In the ${name} of ${n} programmes, ${pct(paid, n)} pay, either outright or as a salaried role, and two years is the most common minimum break.`,
      faqs: [
        {
          q: "Are returnships paid?",
          a: `Most are. Of the ${n} programmes in the ${name}, ${rows.filter((r) => r.paid === "P").length} say outright that they are paid and ${rows.filter((r) => r.paid === "E").length} more hire returners into salaried roles; ${rows.filter((r) => r.paid === "U").length} do not say.`,
        },
        {
          q: "How long a career break do returnships expect?",
          a: `Two years is the most common minimum: ${two} of the ${stated.length} programmes that set one ask for it. ${n - stated.length} set no minimum at all, and ${women} are open to women only.`,
        },
      ],
    };
  }
  if (type === "hackathon" && data.hackathons && data.hackathons.rows.length >= 30) {
    const { rows, name } = data.hackathons;
    const n = rows.length;
    const free = rows.filter((r) => r.free === 1).length;
    const solo = rows.filter((r) => r.soloAllowed === true).length;
    const usd = rows.filter((r) => r.currency === "USD" && r.prize != null && r.prizeKind !== "noncash").map((r) => r.prize as number);
    const med = median(usd);
    return {
      sentence: `Across the ${n} events in the ${name}, ${pct(free, n)} state free entry, ${pct(solo, n)} allow solo entries${med != null ? ` and the median dollar prize pool is about $${roundMoney(med).toLocaleString("en-US")}` : ""}.`,
      faqs: [
        {
          q: "Can you join a hackathon alone?",
          a: `Often, yes. ${solo} of the ${n} events in the ${name} allow solo entries; ${rows.filter((r) => r.soloAllowed === false).length} require a team, and the rest leave it to the team-size rule.`,
        },
        {
          q: "Do hackathons cost money to enter?",
          a: `Rarely. ${free} of the ${n} events in the ${name} state that entry is free, and none of them charges an entry fee.`,
        },
      ],
    };
  }
  if (type === "accelerator" && data.accelerators && data.accelerators.rows.length >= 30) {
    const { rows, name } = data.accelerators;
    const n = rows.length;
    const zero = rows.filter((r) => r.zeroEquity).length;
    const usd = rows
      .filter((r) => r.investment?.currency === "USD")
      .map((r) => (r.investment?.max ?? r.investment?.min) as number)
      .filter((v) => Number.isFinite(v));
    const med = median(usd);
    return {
      sentence: `Only ${zero} of the ${n} programmes in the ${name} take no equity${med != null ? `, and the median published investment is $${roundMoney(med).toLocaleString("en-US")}` : ""}.`,
      faqs: [
        {
          q: "Do all accelerators take equity?",
          a: `No, but most do. ${zero} of the ${n} programmes in the ${name} take none, and several of those are credit-and-perk programmes rather than funded accelerators.`,
        },
        {
          q: "Do accelerators ask for a pitch deck?",
          a: `About half do: ${rows.filter((r) => r.pitchDeckRequired).length} of the ${n} programmes in the ${name} ask for a deck with the application.`,
        },
      ],
    };
  }
  return { sentence: null, faqs: [] };
}

export interface HubAnswerInput {
  plural: string;
  count: number;
  where: string | null;
  soonest: { name: string; date: string } | null;
  topRegion: { phrase: string; count: number } | null;
  datasetSentence: string | null;
  checkedAt: string | null;
}

function singular(plural: string): string {
  return plural.endsWith("ies") ? `${plural.slice(0, -3)}y` : plural.endsWith("s") ? plural.slice(0, -1) : plural;
}

/** The 40–80-word answer under a hub's H1: how many are open, the next deadline, where most are, the dataset view. */
export function hubAnswer(i: HubAnswerInput): string {
  const p = i.plural.toLowerCase();
  const where = i.where ? ` ${i.where}` : "";
  const lead = i.count
    ? `Onward Scout lists ${i.count} ${i.count === 1 ? singular(p) : p}${where} open right now, each checked against its official page.`
    : `No ${p}${where} are open on Onward Scout right now; we re-check official pages every week and list new rounds as they open.`;
  const parts = [lead];
  const optional = [
    i.soonest ? `The next deadline is ${formatDay(i.soonest.date)}, for ${i.soonest.name}.` : null,
    i.topRegion && i.count > 3 && !i.where ? `Most are ${i.topRegion.phrase} (${i.topRegion.count}).` : null,
    i.datasetSentence,
    "Each listing shows who can apply, what to prepare and the official link.",
    i.checkedAt ? `Last checked ${formatDay(i.checkedAt)}.` : null,
  ].filter((s): s is string => Boolean(s));
  let total = words(lead);
  for (const s of optional) {
    const w = words(s);
    if (total + w > ANSWER_MAX) continue;
    parts.push(s);
    total += w;
  }
  return parts.join(" ");
}

/* ------------------------------------------------------------------ guides, organisations, careers */

/** Core sentences always; optional ones in order while the total stays within `max` words. */
export function fitSentences(core: string[], optional: (string | null | undefined)[], max = ANSWER_MAX): string {
  const out = [...core];
  let total = words(core.join(" "));
  for (const s of optional) {
    if (!s) continue;
    const w = words(s);
    if (total + w > max) continue;
    out.push(s);
    total += w;
  }
  return out.join(" ");
}

/** The answer under a program guide's H1: the steps in one breath, the deadline, the check date. */
export function guideAnswer(i: {
  name: string;
  closed: boolean;
  deadline: string | null;
  firstRule: string | null;
  materials: string[];
  platform: string | null;
  requiresAccount: boolean;
  compare: string | null;
  checkedAt: string | null;
}): string {
  const items = i.materials.slice(0, 3).map((m) => m.toLowerCase());
  const more = i.materials.length > 3 ? ` and ${i.materials.length - 3} more` : "";
  const when = i.closed ? "when the next round opens" : i.deadline ? `before ${formatDay(i.deadline)}` : "as early as you can";
  const lead = `To apply to ${i.name}, check that you meet the published rules, prepare ${items.length ? `${items.join(", ")}${more}` : "the materials the official page lists"}, and submit ${when}.`;
  const route = routeSentence(i.platform, i.requiresAccount);
  const rule = i.firstRule && words(i.firstRule) <= 20 ? `The first rule to check: ${lowerFirst(i.firstRule.replace(/\.$/, ""))}.` : null;
  const checked = i.checkedAt ? `Onward Scout last checked the official page on ${formatDay(i.checkedAt)}.` : null;
  const body = fitSentences([lead], [route, rule, i.compare], ANSWER_MAX - (checked ? words(checked) : 0));
  return checked ? `${body} ${checked}` : body;
}

/** The answer under a playbook's H1: how these are won (the first two tips) and how many are open. */
export function playbookAnswer(i: { plural: string; tips: string[]; count: number; datasetSentence: string | null }): string {
  const p = i.plural.toLowerCase();
  const lead = `Applications for ${p} are won on specifics: ${lowerFirst(i.tips[0].replace(/\.$/, ""))}.`;
  return fitSentences([lead], [i.tips[1], i.datasetSentence, i.count ? `Onward Scout lists ${i.count} open right now, each checked against its official page.` : null]);
}

/** The answer under an organisation page's H1. */
export function orgAnswer(i: { name: string; count: number; types: string[]; soonest: { name: string; date: string } | null; checkedAt: string | null }): string {
  const kinds = i.types.slice(0, 3).map((t) => t.toLowerCase());
  const lead = `${i.name} has ${i.count} open ${i.count === 1 ? "opportunity" : "opportunities"} on Onward Scout${kinds.length ? `: ${kinds.join(", ")}` : ""}, each checked against its official page.`;
  return fitSentences([lead], [
    i.soonest ? `The next deadline is ${formatDay(i.soonest.date)}, for ${i.soonest.name}.` : null,
    "Each listing shows who can apply, what to prepare and the official link, and Onward Scout can draft the application from your résumé.",
    i.checkedAt ? `Last updated ${formatDay(i.checkedAt)}.` : null,
  ]);
}
