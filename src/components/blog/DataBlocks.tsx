import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import {
  HACKATHON_LABELS,
  RETURNSHIP_LABELS,
  acceleratorTerms,
  ageCell,
  breakCell,
  countriesCell,
  equityCell,
  filterRows,
  hackathonIndex,
  investmentCell,
  linkOf,
  money,
  returnshipIndex,
  shortDate,
  sortRows,
  teamCell,
  type AcceleratorRow,
  type DatasetKey,
  type HackathonRow,
  type ReturnshipRow,
} from "@/lib/indexes";
import { getSeoData, isClosed, opportunityPath, placeLine, renderTime, timingOf, typePath, typeSlugOf, type PublicListing } from "@/lib/programmatic";
import { isOpportunityTypeId } from "@/lib/core/opportunity-types";

/*
 * Data blocks for AEO v3 question pages. <DataTable> renders rows of an Onward Scout dataset
 * (content/data, hand-coded from official pages) with the columns an article asks for;
 * <LiveList> renders what is open right now from the live catalogue (ISR, tag `opportunities`).
 * Attributes are strings (MDX expressions are blocked).
 */

type Col<T> = { head: string; cell: (r: T) => string };

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "2026-12" → "December 2026". */
function editionLabel(edition: string): string {
  const m = /^(\d{4})-(\d{2})/.exec(edition);
  return m ? `${MONTH_NAMES[Number(m[2]) - 1]} ${m[1]}` : edition;
}

const RETURNSHIP_COLS: Record<string, Col<ReturnshipRow>> = {
  country: { head: "Where", cell: (r) => countriesCell(r.countries) },
  minBreak: { head: "Minimum break", cell: (r) => breakCell(r.minBreakMonths) },
  maxBreak: { head: "Maximum break", cell: (r) => (r.maxBreakYears == null ? "None stated" : breakCell(r.maxBreakYears * 12)) },
  exp: { head: "Experience before the break", cell: (r) => (r.minExpYears == null ? "Not stated" : r.minExpYears < 1 ? `${Math.round(r.minExpYears * 12)} months` : `${r.minExpYears}+ years`) },
  gender: { head: "Open to", cell: (r) => RETURNSHIP_LABELS.gender[r.gender] },
  paid: { head: "Pay", cell: (r) => RETURNSHIP_LABELS.paid[r.paid] },
  form: { head: "Contract", cell: (r) => RETURNSHIP_LABELS.form[r.form] },
  weeks: { head: "Length", cell: (r) => (r.weeks ? `${r.weeks} weeks` : "Not stated") },
  flex: { head: "Flexibility", cell: (r) => (r.flex.length ? r.flex.map((f) => RETURNSHIP_LABELS.flex[f as keyof typeof RETURNSHIP_LABELS.flex] ?? f).join(", ") : "Not stated") },
  reason: { head: "Reasons accepted", cell: (r) => RETURNSHIP_LABELS.reason[r.reason] },
  rtw: { head: "Work permit", cell: (r) => (r.rightToWorkRequired ? "Must already have one" : "Not stated") },
  degree: { head: "Degree", cell: (r) => (r.degreeRequired ? "Required" : "Not stated") },
  current: { head: "Must be on a break now", cell: (r) => (r.mustBeOnBreakNow ? "Yes" : "Not stated") },
  open: { head: "At our last check", cell: (r) => RETURNSHIP_LABELS.open[r.openAtLastCheck] },
  checked: { head: "Checked", cell: (r) => shortDate(r.verified) },
};

const HACKATHON_COLS: Record<string, Col<HackathonRow>> = {
  where: { head: "Where", cell: (r) => (r.format === "O" ? "Online" : countriesCell(r.countries)) },
  format: { head: "Format", cell: (r) => HACKATHON_LABELS.format[r.format] },
  audience: { head: "Who", cell: (r) => HACKATHON_LABELS.audience[r.audience] },
  age: { head: "Minimum age", cell: (r) => ageCell(r.minAge) },
  team: { head: "Team size", cell: (r) => teamCell(r) },
  prize: { head: "Prizes", cell: (r) => (r.prize == null ? "Not stated" : `${money(r.prize, r.currency)}${r.prizeKind === "noncash" ? " (non-cash)" : r.prizeKind === "crypto" ? " (crypto)" : ""}`) },
  fee: { head: "Entry fee", cell: (r) => (r.free === 1 ? "Free" : r.free === "deposit" ? "Deposit may apply" : "Not stated") },
  platform: { head: "Sign up on", cell: (r) => ({ devpost: "Devpost", devfolio: "Devfolio", unstop: "Unstop", dorahacks: "DoraHacks", lablab: "lablab.ai", own_portal: "Organiser's site" })[r.platform] ?? r.platform },
  attend: { head: "How you get in", cell: (r) => HACKATHON_LABELS.attendBy[r.attendBy] },
  india: { head: "Residents of India", cell: (r) => HACKATHON_LABELS.india[r.india] },
  travel: { head: "Travel", cell: (r) => (r.travel ? HACKATHON_LABELS.travel[r.travel] : "Not stated") },
  demo: { head: "Demo video", cell: (r) => (r.demoVideoRequired ? "Required" : "Not required") },
  solo: { head: "Solo entry", cell: (r) => (r.soloAllowed === true ? "Allowed" : r.soloAllowed === false ? "Team needed" : "Not stated") },
  deadline: { head: "Deadline", cell: (r) => (r.deadline ? shortDate(r.deadline) : "See page") },
  checked: { head: "Checked", cell: (r) => shortDate(r.verified) },
};

const ACCELERATOR_COLS: Record<string, Col<AcceleratorRow>> = {
  region: { head: "Where", cell: (r) => r.region },
  equity: { head: "Equity", cell: (r) => equityCell(r) },
  invest: { head: "Investment", cell: (r) => investmentCell(r.investment) },
  fee: { head: "Fee", cell: (r) => r.fee ?? "None stated" },
  solo: { head: "Solo founders", cell: (r) => (r.soloFounder === "ok" ? "Accepted" : r.soloFounder === "team" ? "Team needed" : "Not stated") },
  inPerson: { head: "In person", cell: (r) => (r.inPerson === "required" ? "Required" : r.inPerson === "remote" ? "Remote" : r.inPerson === "hybrid" ? "Partly" : "Not stated") },
  idea: { head: "Idea stage", cell: (r) => (r.ideaStage ? "Accepted" : "Not stated") },
  deck: { head: "Pitch deck", cell: (r) => (r.pitchDeckRequired ? "Required" : "Not asked") },
  kind: { head: "Kind", cell: (r) => ({ accelerator: "Accelerator", perks: "Credits and perks", fellowship: "Fellowship", corporate: "Corporate programme" })[r.kind] },
  checked: { head: "Checked", cell: (r) => shortDate(r.verified) },
};

function datasetOf(key: DatasetKey) {
  if (key === "returnships") return { file: returnshipIndex(), cols: RETURNSHIP_COLS as Record<string, Col<unknown>> };
  if (key === "hackathons") return { file: hackathonIndex(), cols: HACKATHON_COLS as Record<string, Col<unknown>> };
  return { file: acceleratorTerms(), cols: ACCELERATOR_COLS as Record<string, Col<unknown>> };
}

/**
 * `<DataTable dataset="returnships" country="IN" cols="minBreak,gender,paid,open" sort="minBreak" caption="…" />`
 * Rows link to their listing page; the caption names the dataset, its size and the coding date.
 */
export function DataTable(props: Record<string, string | undefined>) {
  const key = (["returnships", "hackathons", "accelerators"].includes(props.dataset ?? "") ? props.dataset : "returnships") as DatasetKey;
  const { file, cols } = datasetOf(key);
  if (!file) return null;
  const rows = sortRows(key, filterRows(key, file.rows as { slug: string }[], props), props.sort);
  const limit = props.limit ? Number(props.limit) : rows.length;
  const shown = rows.slice(0, Number.isFinite(limit) ? limit : rows.length);
  const colIds = (props.cols ?? "").split(",").map((c) => c.trim()).filter((c) => c in cols);
  if (!shown.length) return null;
  return (
    <figure className="not-prose my-8">
      <div className="pane-inset overflow-x-auto">
        <table className="w-full min-w-[560px] border-collapse text-left text-[0.92rem]">
          <thead>
            <tr className="border-b border-line-2">
              <th scope="col" className="px-4 py-3 font-semibold text-ink">
                {key === "hackathons" ? "Hackathon" : "Programme"}
              </th>
              {colIds.map((c) => (
                <th key={c} scope="col" className="px-4 py-3 font-semibold text-ink">
                  {cols[c].head}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const row = r as { slug: string; name: string; org: string };
              return (
                <tr key={row.slug} className="border-b border-line last:border-0 align-top">
                  <th scope="row" className="px-4 py-3 font-medium text-ink">
                    <Link href={linkOf(key, row.slug)} locale="en" className="underline decoration-line-2 underline-offset-2 hover:decoration-accent">
                      {row.name}
                    </Link>
                    {row.org && !row.name.toLowerCase().includes(row.org.toLowerCase().split(" ")[0]) ? <span className="block text-[0.82rem] font-normal text-ink-4">{row.org}</span> : null}
                  </th>
                  {colIds.map((c) => (
                    <td key={c} className="px-4 py-3 text-ink-2">
                      {cols[c].cell(r)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <figcaption className="mt-2 text-[0.82rem] leading-relaxed text-ink-4">
        {props.caption ? `${props.caption} ` : ""}From the {file.name}: {shown.length} of {file.n} {key === "hackathons" ? "events" : "programmes"}, each read on its official page ({editionLabel(file.edition)}).
      </figcaption>
    </figure>
  );
}

function matches(l: PublicListing, p: Record<string, string | undefined>): boolean {
  if (p.country && !(l.geo.countries.includes(p.country) || (p.includeRemote === "1" && (l.geo.remote === "remote" || l.geo.countries.length === 0)))) return false;
  if (p.tag && !l.tags.some((t) => t.toLowerCase().includes(p.tag!.toLowerCase()))) return false;
  if (p.text) {
    const hay = `${l.name} ${l.summary ?? ""} ${l.tags.join(" ")}`.toLowerCase();
    if (!p.text.toLowerCase().split("|").some((w) => hay.includes(w.trim()))) return false;
  }
  if (p.slugs && !p.slugs.split(",").map((s) => s.trim()).includes(l.slug)) return false;
  return true;
}

/**
 * `<LiveList type="returnship" country="IN" limit="12" />` — open listings from the live catalogue,
 * each with its timing line and the "apply for me" entry. Closed rounds never appear here.
 */
export async function LiveList(props: Record<string, string | undefined>) {
  const type = props.type && isOpportunityTypeId(props.type) ? props.type : null;
  if (!type) return null;
  const { listings, available } = await getSeoData();
  if (!available) return null;
  const now = renderTime();
  const open = listings.filter((l) => l.type === type && !isClosed(l, now) && matches(l, props));
  const limit = Number(props.limit ?? 12);
  const shown = open.slice(0, Number.isFinite(limit) ? limit : 12);
  if (!shown.length) {
    return (
      <p className="pane-inset my-6 px-5 py-4 text-[0.98rem] text-ink-2">
        Nothing in this group is open on our list right now. We re-check official pages every week; the full list is on{" "}
        <Link href={typePath(typeSlugOf(type) ?? "")} locale="en" className="underline">
          the full list
        </Link>
        .
      </p>
    );
  }
  return (
    <div className="not-prose my-8">
      <p className="eyebrow">{props.title ?? "Open on our list right now"}</p>
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[20px] border border-line">
        {shown.map((l) => {
          const t = timingOf(l, now);
          const place = placeLine(l.geo);
          return (
            <li key={l.slug} className="flex flex-col gap-2 bg-pane px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <Link href={opportunityPath(l.type, l.slug)} locale="en" className="font-semibold text-ink underline decoration-line-2 underline-offset-2 hover:decoration-accent">
                  {l.name}
                </Link>
                <p className="mt-0.5 text-[0.86rem] text-ink-3">
                  {[l.orgName, place, t.label].filter(Boolean).join(" · ")}
                </p>
              </div>
              <Link href={`/app/apply/${l.id}`} prefetch={false} className="inline-flex shrink-0 items-center gap-1 text-[0.9rem] font-semibold text-accent-text hover:underline">
                Let Onward Scout apply <ArrowRight size={15} aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[0.82rem] text-ink-4">
        {open.length > shown.length ? `${shown.length} of ${open.length} shown. ` : ""}Live from Onward Scout&apos;s catalogue; every official page is re-checked weekly.
      </p>
    </div>
  );
}
