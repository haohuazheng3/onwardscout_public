import { ArrowRight, ArrowUpRight, BookOpen } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs, type Crumb } from "@/components/seo/Breadcrumbs";
import { ListingCard } from "@/components/seo/ListingCard";
import { Pagination } from "@/components/seo/Pagination";
import { ScoutCta } from "@/components/seo/ScoutCta";
import { CiteThis } from "@/components/seo/CiteThis";
import { Container, EmptyState, Pane, Section, Tag, cx } from "@/components/ui";
import { Link } from "@/i18n/navigation";
import type { OpportunityTypeDef } from "@/lib/core/opportunity-types";
import {
  LIST_PAGE_SIZE,
  OPPORTUNITIES_PATH,
  REGION_IDS,
  REGION_LABELS,
  opportunityPath,
  playbookPath,
  regionPath,
  regionPhrase,
  regionsOf,
  typeCopy,
  typePath,
  isClosed,
  lastmodOf,
  type PublicListing,
  type RegionId,
} from "@/lib/programmatic";
import { faqLd, itemListLd } from "@/lib/seo";
import { formatPostDate, postUrl, questionPostsFor } from "@/lib/blog";
import { acceleratorTerms, hackathonIndex, returnshipIndex } from "@/lib/indexes";
import { hubAnswer, hubInsight, type FaqItem } from "@/lib/listing-aeo";

/** Regions present in a set of listings, with counts, in the fixed region order. */
export function regionCounts(listings: PublicListing[]): { region: RegionId; count: number }[] {
  const counts = new Map<RegionId, number>();
  for (const l of listings) for (const r of regionsOf(l.geo)) counts.set(r, (counts.get(r) ?? 0) + 1);
  return REGION_IDS.filter((r) => counts.has(r)).map((r) => ({ region: r, count: counts.get(r) ?? 0 }));
}

/**
 * /opportunities/<type>, its later pages and its region pages: intro, region filter (links to
 * static region pages, so filtering is instant and crawlable), the paginated grid and the link
 * to the type's playbook (which alone carries the advice, so hub and playbook never duplicate).
 */
export function TypeHubView({
  def,
  all,
  shown,
  page,
  totalPages,
  region,
  now,
}: {
  def: OpportunityTypeDef;
  /** Every live listing of the type (for region counts). */
  all: PublicListing[];
  /** The listings on this page. */
  shown: PublicListing[];
  page: number;
  totalPages: number;
  region: RegionId | null;
  now: number;
}) {
  const copy = typeCopy(def.id);
  const plural = def.plural.en;
  const regions = regionCounts(all);
  const selfPath = region ? regionPath(def.slug, region) : typePath(def.slug, page);
  const heading = region ? `${plural} ${regionPhrase(region)}` : plural;
  const crumbs: Crumb[] = [
    { name: "Opportunities", path: OPPORTUNITIES_PATH },
    { name: plural, path: typePath(def.slug) },
    ...(region ? [{ name: REGION_LABELS[region], path: selfPath }] : page > 1 ? [{ name: `Page ${page}`, path: selfPath }] : []),
  ];
  const offset = (page - 1) * LIST_PAGE_SIZE;

  // AEO v3 (2026-12-12): answer block, Last updated, FAQ and related questions; same URL, title and H1.
  const scope = region ? all.filter((l) => regionsOf(l.geo).includes(region)) : all;
  const ri = returnshipIndex();
  const hi = hackathonIndex();
  const ai = acceleratorTerms();
  const insight = hubInsight(def.id, {
    returnships: ri ? { rows: ri.rows, name: ri.name } : null,
    hackathons: hi ? { rows: hi.rows, name: hi.name } : null,
    accelerators: ai ? { rows: ai.rows, name: ai.name } : null,
  });
  const dated = scope.filter((l) => l.deadline && !l.rolling && !isClosed(l, now)).sort((a, b) => Date.parse(a.deadline as string) - Date.parse(b.deadline as string));
  const top = regions.slice().sort((a, b) => b.count - a.count)[0];
  const updated = scope.map((l) => lastmodOf(l)).filter((d): d is string => Boolean(d)).sort().pop() ?? null;
  const answer = hubAnswer({
    plural,
    count: scope.length,
    where: region ? regionPhrase(region) : null,
    soonest: dated[0] ? { name: dated[0].name, date: dated[0].deadline as string } : null,
    topRegion: top ? { phrase: regionPhrase(top.region), count: top.count } : null,
    datasetSentence: insight.sentence,
    checkedAt: null,
  });
  const faqs: FaqItem[] = [];
  if (page === 1) {
    faqs.push({
      q: `How many ${plural.toLowerCase()} are open${region ? ` ${regionPhrase(region)}` : ""} right now?`,
      a: scope.length
        ? `${scope.length} on Onward Scout's list, each checked against its official page${updated ? `; the list was last updated on ${formatPostDate(updated)}` : ""}. Closed rounds leave the list as soon as they close.`
        : "None at the moment. Closed rounds leave the list as soon as they close, and new ones appear once their official pages are checked.",
    });
    if (dated.length)
      faqs.push({
        q: `Which ${plural.toLowerCase()} close soonest?`,
        a: `${dated
          .slice(0, 3)
          .map((l) => `${l.name} (${formatPostDate(l.deadline as string)})`)
          .join(", ")}. Leave a few days for each official form: most ask for more than a CV.`,
      });
    if (!region) faqs.push(...insight.faqs);
  }
  const questions = page === 1 ? questionPostsFor(def.slug, region ? [REGION_LABELS[region]] : [], 4) : [];

  return (
    <>
      {shown.length ? (
        <JsonLd
          data={itemListLd({
            name: heading,
            path: selfPath,
            items: shown.map((l) => ({ name: l.name, path: opportunityPath(l.type, l.slug) })),
          })}
        />
      ) : null}
      {faqs.length >= 2 ? <JsonLd data={faqLd(faqs.slice(0, 5))} /> : null}
      <Container className="pt-8 sm:pt-12">
        <Breadcrumbs items={crumbs} />
        <header className="mt-6 max-w-3xl">
          <p className="eyebrow eyebrow-dot">{region ? REGION_LABELS[region] : "Opportunities"}</p>
          <h1 className="display mt-3 text-[2.2rem] text-ink sm:text-[3.1rem]">{heading}</h1>
          {page === 1 ? (
            <div className="pane relative mt-6 overflow-hidden px-6 py-5 before:absolute before:inset-y-5 before:left-0 before:w-[4px] before:rounded-r-full before:bg-accent sm:px-8 sm:py-6">
              <p className="eyebrow eyebrow-accent">The short answer</p>
              <p className="mt-2 text-[1.08rem] leading-relaxed text-ink" data-answer>
                {answer}
              </p>
            </div>
          ) : null}
          <p className="lede mt-5 sm:text-[1.12rem]">{copy.intro}</p>
          {updated ? (
            <p className="mt-3 text-[0.86rem] text-ink-4">
              Last updated <time dateTime={updated}>{formatPostDate(updated)}</time>
            </p>
          ) : null}
          <p className="mt-4 text-[0.92rem] text-ink-3">
            {all.length === 0
              ? "Nothing is open in this category right now."
              : region
                ? `${shown.length} open ${shown.length === 1 ? "listing" : "listings"} here, out of ${all.length} in this category.`
                : `${all.length} open ${all.length === 1 ? "listing" : "listings"}, each checked against its official page.`}
          </p>
        </header>

        {regions.length > 1 || region ? (
          <nav aria-label="Filter by region" className="mt-7">
            <ul className="scroll-row -mx-4 px-4 pb-1 sm:mx-0 sm:px-0">
              <li>
                <Link href={typePath(def.slug)} locale="en" className="chip" data-selected={region ? undefined : "true"} aria-current={region ? undefined : "page"}>
                  All regions <span className="num text-[0.8em] opacity-70">{all.length}</span>
                </Link>
              </li>
              {regions.map(({ region: r, count }) => (
                <li key={r}>
                  <Link
                    href={regionPath(def.slug, r)}
                    locale="en"
                    className="chip"
                    data-selected={r === region ? "true" : undefined}
                    aria-current={r === region ? "page" : undefined}
                  >
                    {REGION_LABELS[r]} <span className="num text-[0.8em] opacity-70">{count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ) : null}
      </Container>

      <Section className="!pt-8 sm:!pt-10">
        {shown.length ? (
          <>
            <ol className="pane-grid" start={offset + 1}>
              {shown.map((l) => (
                <li key={l.slug} className="flex min-w-0">
                  <ListingCard listing={l} now={now} className="w-full" />
                </li>
              ))}
            </ol>
            <Pagination className="mt-8" page={page} totalPages={totalPages} href={(n) => typePath(def.slug, n)} />
          </>
        ) : (
          <EmptyState
            title={region ? `No ${plural.toLowerCase()} ${regionPhrase(region)} are open right now` : `No ${plural.toLowerCase()} are open right now`}
            body="Listings appear here as soon as their official pages have been checked. The playbook below explains how these are judged, so you can prepare before the next round opens."
            action={
              <>
                <Link href={playbookPath(def.slug)} locale="en" className="btn btn-ghost btn-sm">
                  Read the playbook
                </Link>
                <Link href={OPPORTUNITIES_PATH} locale="en" className="btn btn-quiet btn-sm">
                  All opportunity types
                </Link>
              </>
            }
          />
        )}
      </Section>

      {faqs.length >= 2 || questions.length ? (
        <Section className="!pt-14 sm:!pt-20">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            {faqs.length >= 2 ? (
              <section aria-labelledby="faq" className="min-w-0">
                <h2 id="faq" className="headline text-[1.6rem] text-ink sm:text-[1.9rem]">
                  Questions about {plural.toLowerCase()}
                </h2>
                <div className="mt-5 grid gap-3">
                  {faqs.slice(0, 5).map((f) => (
                    <div key={f.q} className="pane px-6 py-5">
                      <h3 className="text-[1.05rem] font-semibold leading-snug text-ink">{f.q}</h3>
                      <p className="mt-2 text-[0.98rem] leading-relaxed text-ink-2">{f.a}</p>
                    </div>
                  ))}
                </div>
              </section>
            ) : null}
            {questions.length ? (
              <section aria-labelledby="related-questions" className="min-w-0">
                <h2 id="related-questions" className="eyebrow">
                  Related questions
                </h2>
                <ul className="mt-4 grid gap-3">
                  {questions.map((q) => (
                    <li key={q.slug}>
                      <Link href={postUrl(q)} locale="en" className="pane pane-hover flex items-start justify-between gap-3 px-5 py-4 text-[1rem] font-semibold leading-snug text-ink">
                        <span>{q.question ?? q.title}</span>
                        <ArrowUpRight size={18} aria-hidden className="mt-0.5 shrink-0 text-accent" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </Section>
      ) : null}

      {/* The advice (what reviewers look for, materials, questions, timeline) lives on one page,
          the playbook; the hub carries the listings and points there, so the two never duplicate. */}
      <Section className="!pt-14 sm:!pt-20">
        <Pane pad="lg" className="min-w-0">
          <p className="eyebrow eyebrow-accent">How to win these</p>
          <h2 className="headline mt-3 text-[1.6rem] text-ink sm:text-[1.9rem]">The playbook for {plural.toLowerCase()}</h2>
          <p className="mt-3 max-w-2xl text-[0.98rem] leading-relaxed text-ink-2">
            What reviewers look for, the materials you will usually need, the questions you will meet and a preparation timeline, on one page.
          </p>
          <Link href={playbookPath(def.slug)} locale="en" className="btn btn-ghost btn-sm mt-6">
            <BookOpen size={16} aria-hidden />
            <span className="btn-label">Read the playbook for {plural.toLowerCase()}</span>
          </Link>
        </Pane>
      </Section>

      {page === 1 ? (
        <Container className="mt-12">
          <CiteThis title={heading} path={selfPath} updated={updated} className="max-w-3xl" />
        </Container>
      ) : null}

      <Section className="!pt-14 pb-20 sm:!pt-20 sm:pb-28">
        <ScoutCta title={`Let Onward Scout prepare your ${plural.toLowerCase()} applications`} />
        <p className="mt-6 text-center text-[0.9rem] text-ink-3">
          <Link href={OPPORTUNITIES_PATH} locale="en" className={cx("link inline-flex items-center gap-1")}>
            Browse every kind of opportunity <ArrowRight size={14} aria-hidden />
          </Link>
        </p>
      </Section>
    </>
  );
}

export function TypeCountTag({ count }: { count: number }) {
  return <Tag tone={count ? "pine" : "default"}>{count ? `${count} open` : "None open now"}</Tag>;
}
