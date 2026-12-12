import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { ArrowUpRight, BookOpen, Check, CircleAlert, ExternalLink, MapPin } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { Breadcrumbs } from "@/components/seo/Breadcrumbs";
import { ListingCard, ListingRow, TIMING_TONE } from "@/components/seo/ListingCard";
import { ApplyCta, applyPromise } from "@/components/seo/ApplyCta";
import { ScoutCta } from "@/components/seo/ScoutCta";
import { CiteThis } from "@/components/seo/CiteThis";
import { englishOnly } from "@/components/seo/english-only";
import { ButtonLink, Callout, Container, Pane, Section, Tag } from "@/components/ui";
import { Link, permanentRedirect } from "@/i18n/navigation";
import { getOpportunityType } from "@/lib/core/opportunity-types";
import {
  OPPORTUNITIES_PATH,
  benefitLine,
  canonicalRedirect,
  costLines,
  countryName,
  displayTags,
  eligibilityLines,
  eventDatesOf,
  formatDay,
  getListingDetail,
  getSeoData,
  guideReadiness,
  isClosed,
  isShowable,
  isValidSlug,
  lastmodOf,
  listingIndexable,
  materialChecklist,
  opportunityPath,
  orgIndexable,
  orgPath,
  placeLine,
  programGuidePath,
  regionsOf,
  scoutHelpFor,
  shorten,
  timingOf,
  typePath,
  type ListingDetail,
  type PublicListing,
  renderTime,
} from "@/lib/programmatic";
import { absoluteUrl, eventLd, faqLd, pageMetadata } from "@/lib/seo";
import { formatPostDate, postUrl, questionPostsFor } from "@/lib/blog";
import { acceleratorTerms, hackathonIndex, returnshipIndex } from "@/lib/indexes";
import { insightFor, listingAnswer, listingTakeaways, routeSentence, type FaqItem } from "@/lib/listing-aeo";
import { applyPath, SITE } from "@/lib/site";

export const revalidate = 86400; // freshness comes from the "opportunities" cache tag (sources run, expiry cron, admin edits)

type Props = { params: Promise<{ locale: string; type: string; slug: string }> };

/** Prerender the best-documented listings; every other listing renders on its first visit and is cached. */
export async function generateStaticParams() {
  const { listings } = await getSeoData();
  return [...listings]
    .sort((a, b) => (b.qualityScore ?? 0) - (a.qualityScore ?? 0))
    .slice(0, 200)
    .map((l) => ({ type: l.typeSlug, slug: l.slug }));
}

function titleOf(d: ListingDetail): string {
  const org = d.orgName && !d.name.toLowerCase().includes(d.orgName.toLowerCase()) ? ` by ${d.orgName}` : "";
  return shorten(`${d.name}${org}`, 68);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isValidSlug(slug)) return {};
  const d = await getListingDetail(slug);
  if (!isShowable(d)) return {};
  const now = renderTime();
  const closed = isClosed(d, now);
  const timing = timingOf(d, now);
  const lead = closed ? "This round has closed. " : timing.date ? `${timing.label}. ` : "";
  return pageMetadata({
    title: titleOf(d),
    description: shorten(`${lead}${d.summary ?? getOpportunityType(d.type).description.en}`, 158),
    path: opportunityPath(d.type, d.slug),
    englishOnly: true,
    image: `/og/opportunity/${d.slug}`,
    // AEO v3: a closed round stays indexed for about 18 months (it says so and points to open ones).
    noindex: !listingIndexable(d, now),
  });
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 border-b border-[var(--line)] py-3 last:border-b-0">
      <dt className="eyebrow">{label}</dt>
      <dd className="mt-1 text-[0.98rem] leading-relaxed text-ink">{children}</dd>
    </div>
  );
}

function paragraphs(text: string, max = 2400): string[] {
  const t = text.length > max ? shorten(text, max) : text;
  return t
    .split(/\n{2,}|\r\n\r\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
}

/** Similar open listings: same type, same region first, never the listing itself. */
function similarTo(d: ListingDetail, listings: PublicListing[], n = 6): PublicListing[] {
  const regions = new Set(regionsOf(d.geo));
  return listings
    .filter((l) => l.type === d.type && l.slug !== d.slug)
    .map((l) => ({ l, s: regionsOf(l.geo).some((r) => regions.has(r)) ? 1 : 0 }))
    .sort((a, b) => b.s - a.s)
    .slice(0, n)
    .map((x) => x.l);
}

export default async function ListingPage({ params }: Props) {
  const { locale, type, slug } = await params;
  englishOnly(locale, `/opportunities/${type}/${slug}`);
  if (!isValidSlug(slug)) notFound();
  const d = await getListingDetail(slug);
  if (!isShowable(d)) notFound();
  const redirectTo = canonicalRedirect(type, d);
  if (redirectTo) permanentRedirect({ href: redirectTo, locale: "en" });

  const now = renderTime();
  const def = getOpportunityType(d.type);
  const path = opportunityPath(d.type, d.slug);
  const closed = isClosed(d, now);
  const timing = timingOf(d, now);
  const { listings } = await getSeoData();
  const fromOrg = d.orgSlug ? listings.filter((l) => l.orgSlug === d.orgSlug) : [];
  const orgHasPage = Boolean(d.orgSlug && orgIndexable(fromOrg.length));
  const moreFromOrg = fromOrg.filter((l) => l.slug !== d.slug).slice(0, 5);
  const similar = similarTo(d, listings, closed ? 6 : 4);
  const officialUrl = d.apply.url ?? d.url;
  const eligibility = eligibilityLines(d.eligibility);
  const checklist = materialChecklist(d.requiredMaterials.length ? d.requiredMaterials : def.materials);
  const benefit = benefitLine(d.benefits);
  const costs = costLines(d.cost);
  const place = placeLine(d.geo);
  const tags = displayTags(d.tags);
  const guide = guideReadiness(d, now);
  const modified = lastmodOf(d);
  // AEO v3: the answer block sits under the H1, so the organiser's summary opens the "What is" pane.
  const summaryText = d.summary?.replace(/\s+/g, " ").trim();
  const about = [...(summaryText ? [summaryText] : []), ...(d.description ? paragraphs(d.description).filter((p) => p !== summaryText) : [])];

  // AEO v3 (2026-12-12): answer block, takeaways and FAQ from the listing's own fields plus
  // Onward Scout's datasets; same URL, title and H1 as before.
  const ri = returnshipIndex();
  const hi = hackathonIndex();
  const ai = acceleratorTerms();
  const insight = insightFor(d.type, d.slug, {
    returnships: ri ? { rows: ri.rows, name: ri.name } : null,
    hackathons: hi ? { rows: hi.rows, name: hi.name } : null,
    accelerators: ai ? { rows: ai.rows, name: ai.name } : null,
  });
  const checkedAt = d.verifiedAt ?? modified;
  const platform = d.apply.platform;
  const answer = listingAnswer({
    name: d.name,
    typeLabel: def.label.en,
    orgName: d.orgName,
    place,
    timing,
    closed,
    cycle: d.cycle,
    benefit,
    eligibility,
    checkedAt,
    platform,
    requiresAccount: d.requiresAccount,
    insight,
    now,
  });
  const short = d.name.length <= 60 ? d.name : `this ${def.label.en.toLowerCase()}`;
  const materialsLine = checklist.length
    ? `${d.requiredMaterials.length ? "What the official page asks for:" : `What ${def.plural.en.toLowerCase()} usually ask for:`} ${checklist
        .slice(0, 4)
        .map((c) => c.label.toLowerCase())
        .join(", ")}${checklist.length > 4 ? ` and ${checklist.length - 4} more` : ""}.`
    : null;
  const takeaways = listingTakeaways(answer, [
    ...insight.takeaways,
    closed && similar.length ? `${similar.length} similar ${def.plural.en.toLowerCase()} are open now; they are listed right below.` : null,
    materialsLine,
    costs.length ? `${costs[0].replace(/\.$/, "")}.` : null,
    ...eligibility.slice(2).map((e) => `${e.replace(/\.$/, "")}.`),
    moreFromOrg.length ? `${d.orgName ?? "The same organiser"} has ${moreFromOrg.length} more open ${moreFromOrg.length === 1 ? "listing" : "listings"} on Onward Scout.` : null,
    !closed ? "Onward Scout drafts this application from your résumé for free; nothing is sent until you tap." : null,
  ]).slice(0, 5);
  const deadlineAnswer = closed
    ? `This round closed${timing.date ? ` on ${formatDay(timing.date)}` : ""}.${d.cycle ? ` The organiser describes the cycle as: ${d.cycle.replace(/\.$/, "")}.` : ""} Onward Scout lists the next round as soon as the official page opens it.`
    : timing.tone === "soon" || timing.tone === "open"
      ? `Applications close on ${formatDay(timing.date as string)}. Leave a few days for the official form: it often asks for more than the CV.`
      : timing.tone === "rolling"
        ? "There is no fixed deadline: applications are read as they arrive, so earlier is better."
        : timing.tone === "cycle" && d.cycle
          ? `The organiser describes the cycle as: ${d.cycle.replace(/\.$/, "")}.`
          : "The organiser has not published dates yet. Check the official page before you plan around it.";
  const faqs: FaqItem[] = [];
  const pushFaq = (f: FaqItem | null) => {
    if (f && f.a && faqs.length < 5 && !faqs.some((x) => x.q === f.q)) faqs.push(f);
  };
  insight.faqs.forEach(pushFaq);
  pushFaq({ q: `When is the ${short} deadline?`, a: deadlineAnswer });
  if (eligibility.length && !faqs.some((f) => f.q.startsWith("Who can"))) pushFaq({ q: `Who can apply to ${short}?`, a: `${eligibility.slice(0, 4).map((e) => e.replace(/\.$/, "")).join(". ")}. The official page is the final word on eligibility.` });
  pushFaq({
    q: `How do you apply to ${short}?`,
    a: `${routeSentence(platform, d.requiresAccount)} ${materialsLine ?? ""} Onward Scout can draft the application from your résumé first; you read it before anything is sent.`.replace(/\s+/g, " "),
  });
  const questions = questionPostsFor(def.slug, [d.orgName ?? "", ...d.geo.countries.map(countryName), ...d.name.split(/\s+/).slice(0, 2)], 3);

  const dates = eventDatesOf(d.tags);
  const located = d.geo.remote === "remote" || d.geo.cities.length > 0 || d.geo.countries.length > 0;
  const ld =
    def.schemaOrg === "Event" && dates && located && !closed
      ? eventLd({
          name: d.name,
          description: d.summary ?? undefined,
          path,
          startDate: dates.startDate,
          endDate: dates.endDate,
          attendanceMode: d.geo.remote === "remote" ? (d.geo.countries.length || d.geo.cities.length ? "mixed" : "online") : "offline",
          location: d.geo.remote === "remote" && !d.geo.countries.length ? null : { city: d.geo.cities[0], country: d.geo.countries[0] },
          organizer: d.orgName ? { name: d.orgName } : null,
          url: officialUrl ?? undefined,
          ...(typeof d.cost?.free === "boolean" ? { isAccessibleForFree: d.cost.free } : {}),
        })
      : {
          "@context": "https://schema.org",
          "@type": "WebPage",
          name: d.name,
          description: d.summary ?? def.description.en,
          url: absoluteUrl(path),
          inLanguage: "en",
          isPartOf: { "@id": `${SITE.url}/#website` },
          publisher: { "@id": `${SITE.url}/#organization` },
          ...(modified ? { dateModified: modified } : {}),
          about: { "@type": "Thing", name: d.name, ...(officialUrl ? { url: officialUrl } : {}) },
        };

  return (
    <>
      <JsonLd data={ld} />
      {faqs.length >= 2 ? <JsonLd data={faqLd(faqs)} /> : null}
      <Container className="pt-8 sm:pt-12">
        <Breadcrumbs
          items={[
            { name: "Opportunities", path: OPPORTUNITIES_PATH },
            { name: def.plural.en, path: typePath(def.slug) },
            { name: d.name, path },
          ]}
        />

        <header className="mt-6 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={typePath(def.slug)} locale="en" className="tag hover:text-ink">
              {def.label.en}
            </Link>
            <Tag tone={TIMING_TONE[timing.tone]} dot>
              {timing.label}
            </Tag>
          </div>
          <h1 className="display mt-4 text-[2.1rem] text-ink sm:text-[3rem]">{d.name}</h1>
          {d.orgName ? (
            <p className="mt-3 text-[1.02rem] text-ink-3">
              {orgHasPage && d.orgSlug ? (
                <Link href={orgPath(d.orgSlug)} locale="en" className="link">
                  {d.orgName}
                </Link>
              ) : (
                d.orgName
              )}
              {place ? (
                <span className="ml-2 inline-flex items-center gap-1 text-ink-4">
                  <MapPin size={14} aria-hidden /> {place}
                </span>
              ) : null}
            </p>
          ) : null}
          {modified ? (
            <p className="mt-2 text-[0.86rem] text-ink-4">
              Last updated <time dateTime={modified}>{formatPostDate(modified)}</time>
              {d.verifiedAt ? (
                <>
                  {" "}· official page checked <time dateTime={d.verifiedAt}>{formatPostDate(d.verifiedAt)}</time>
                </>
              ) : null}
            </p>
          ) : null}
          <div className="pane relative mt-6 overflow-hidden px-6 py-5 before:absolute before:inset-y-5 before:left-0 before:w-[4px] before:rounded-r-full before:bg-accent sm:px-8 sm:py-6">
            <p className="eyebrow eyebrow-accent">The short answer</p>
            <p className="mt-2 text-[1.08rem] leading-relaxed text-ink" data-answer>
              {answer}
            </p>
          </div>
          {!closed ? <ApplyCta opportunityId={d.id} type={d.type} className="mt-7" /> : null}
          {takeaways.length >= 3 ? (
            <section aria-labelledby="takeaways" className="mt-8">
              <h2 id="takeaways" className="eyebrow">
                Key takeaways
              </h2>
              <ul className="mt-3 grid gap-2">
                {takeaways.map((t) => (
                  <li key={t} className="flex gap-2.5 text-[1rem] leading-relaxed text-ink-2">
                    <Check size={18} aria-hidden className="mt-1 shrink-0 text-pine" />
                    <span className="min-w-0">{t}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </header>
      </Container>

      {closed ? (
        <Container className="mt-8">
          <Callout tone="warn" title="This round has closed">
            {d.cycle ? `The organiser describes the cycle as: ${d.cycle}. ` : ""}
            The details below are kept for reference. {similar.length ? "These similar ones are open now:" : "Check the official page for the next round."}
          </Callout>
          {similar.length ? (
            <ul className="pane-grid mt-5">
              {similar.map((l) => (
                <li key={l.slug} className="flex min-w-0">
                  <ListingCard listing={l} now={now} className="w-full" />
                </li>
              ))}
            </ul>
          ) : null}
        </Container>
      ) : null}

      <Section className="!pt-10 sm:!pt-12">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div className="grid min-w-0 content-start gap-4">
            {about.length ? (
              <Pane pad="lg" className="min-w-0">
                <h2 className="headline text-[1.3rem] text-ink sm:text-[1.45rem]">What is {short}?</h2>
                <div className="prose-ui mt-3">
                  {about.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </Pane>
            ) : null}

            <Pane pad="lg" className="min-w-0">
              <h2 className="headline text-[1.3rem] text-ink sm:text-[1.45rem]">Who can apply to {short}?</h2>
              {eligibility.length ? (
                <ul className="mt-4 grid gap-2.5">
                  {eligibility.map((e) => (
                    <li key={e} className="flex gap-3 text-[0.98rem] leading-relaxed text-ink-2">
                      <Check size={18} aria-hidden className="mt-[3px] shrink-0 text-pine" />
                      <span className="min-w-0">{e}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-[0.98rem] text-ink-2">The organiser&rsquo;s eligibility rules are not recorded here yet: check the official page before applying.</p>
              )}
            </Pane>

            <Pane pad="lg" className="min-w-0">
              <h2 className="headline text-[1.3rem] text-ink sm:text-[1.45rem]">What do you need to apply?</h2>
              {!d.requiredMaterials.length ? (
                <p className="mt-2 text-[0.9rem] text-ink-3">Typical for {def.plural.en.toLowerCase()}; the official page has the exact list.</p>
              ) : null}
              <ul className="mt-4 grid gap-3">
                {checklist.map((c) => (
                  <li key={c.id} className="flex gap-3">
                    <Check size={18} aria-hidden className="mt-[3px] shrink-0 text-pine" />
                    <span className="min-w-0">
                      <span className="block font-medium text-ink">{c.label}</span>
                      <span className="block text-[0.88rem] leading-snug text-ink-3">{c.note}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </Pane>

            <Pane pad="lg" className="min-w-0">
              <h2 className="headline text-[1.3rem] text-ink sm:text-[1.45rem]">How do you apply to {short}?</h2>
              <p className="mt-3 text-[0.98rem] leading-relaxed text-ink-2">
                {officialUrl ? "Applications go through the official page" : "The organiser has not published an application link here"}
                {d.apply.platform ? ` (${d.apply.platform.replace(/[_-]+/g, " ")})` : ""}
                {d.requiresAccount ? ", which needs an account in your name" : ""}.{" "}
                {timing.date && !closed ? `The deadline is ${formatDay(timing.date)}.` : ""}
              </p>
              {d.apply.instructions ? (
                <blockquote className="mt-4 border-l-[3px] border-pine pl-4 text-[0.95rem] leading-relaxed text-ink-2">{shorten(d.apply.instructions, 600)}</blockquote>
              ) : null}
              <div className="mt-5 flex flex-wrap gap-3">
                {!closed ? (
                  <ApplyCta opportunityId={d.id} type={d.type} variant="inline" officialUrl={officialUrl} />
                ) : officialUrl ? (
                  <ButtonLink href={officialUrl} variant="ghost" external icon={<ExternalLink size={16} aria-hidden />}>
                    Official page
                  </ButtonLink>
                ) : null}
                {guide.ready ? (
                  <ButtonLink href={programGuidePath(d.slug)} locale="en" variant="quiet" icon={<BookOpen size={16} aria-hidden />}>
                    Step-by-step guide
                  </ButtonLink>
                ) : null}
              </div>
            </Pane>

            <Pane pad="lg" className="min-w-0">
              <h2 className="headline text-[1.3rem] text-ink sm:text-[1.45rem]">Can Onward Scout apply for you?</h2>
              <p className="mt-3 text-[1rem] leading-relaxed text-ink-2">{scoutHelpFor(d)}</p>
              <p className="mt-3 text-[0.9rem] leading-relaxed text-ink-3">
                Every answer is drafted from your own documents and cites where each fact came from; anything we can&rsquo;t source is flagged for you, never invented.
              </p>
            </Pane>
          </div>

          <aside className="grid min-w-0 content-start gap-4">
            <Pane pad="md" className="min-w-0">
              <h2 className="eyebrow">Key facts</h2>
              <dl className="mt-2">
                <Fact label="Timing">{timing.label}</Fact>
                {d.cycle && timing.tone !== "cycle" ? <Fact label="Cycle">{d.cycle}</Fact> : null}
                {benefit ? <Fact label="What you get">{benefit}</Fact> : null}
                {d.benefits?.perks.length ? <Fact label="Also included">{d.benefits.perks.slice(0, 6).join(" · ")}</Fact> : null}
                {costs.length ? <Fact label="Cost">{costs.join(" · ")}</Fact> : null}
                {place ? <Fact label="Where">{place}</Fact> : null}
                {d.languages.length ? <Fact label="Language">{d.languages.map((l) => l.toUpperCase()).join(", ")}</Fact> : null}
                {d.eligibility?.nationality.length ? <Fact label="Nationality">{d.eligibility.nationality.map(countryName).join(", ")}</Fact> : null}
                {d.verifiedAt ? (
                  <Fact label="Last checked">
                    <time dateTime={d.verifiedAt}>{new Date(d.verifiedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</time>
                  </Fact>
                ) : null}
              </dl>
              {tags.length ? (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {tags.map((t) => (
                    <Tag key={t}>{t}</Tag>
                  ))}
                </div>
              ) : null}
              <p className="mt-4 flex gap-2 text-[0.8rem] leading-snug text-ink-4">
                <CircleAlert size={14} aria-hidden className="mt-[2px] shrink-0" />
                Programs change their terms. The official page is the final word on dates, amounts and rules.
              </p>
            </Pane>

            {moreFromOrg.length ? (
              <Pane pad="sm" className="min-w-0">
                <h2 className="eyebrow px-3 pt-1">More from {d.orgName ?? "this organization"}</h2>
                <ul className="mt-1">
                  {moreFromOrg.map((l) => (
                    <ListingRow key={l.slug} listing={l} now={now} />
                  ))}
                </ul>
                {orgHasPage && d.orgSlug ? (
                  <Link href={orgPath(d.orgSlug)} locale="en" className="mx-3 mb-2 mt-1 inline-flex items-center gap-1 text-[0.88rem] font-semibold text-ink">
                    All of them <ArrowUpRight size={14} aria-hidden />
                  </Link>
                ) : null}
              </Pane>
            ) : null}

            {!closed && similar.length ? (
              <Pane pad="sm" className="min-w-0">
                <h2 className="eyebrow px-3 pt-1">Similar {def.plural.en.toLowerCase()}</h2>
                <ul className="mt-1">
                  {similar.map((l) => (
                    <ListingRow key={l.slug} listing={l} now={now} />
                  ))}
                </ul>
              </Pane>
            ) : null}
          </aside>
        </div>
      </Section>

      {faqs.length >= 2 ? (
        <Container className="mt-4">
          <section aria-labelledby="faq" className="max-w-3xl">
            <h2 id="faq" className="headline text-[1.6rem] text-ink sm:text-[1.9rem]">
              Questions about {short}
            </h2>
            <div className="mt-5 grid gap-3">
              {faqs.map((f) => (
                <div key={f.q} className="pane px-6 py-5">
                  <h3 className="text-[1.05rem] font-semibold leading-snug text-ink">{f.q}</h3>
                  <p className="mt-2 text-[0.98rem] leading-relaxed text-ink-2">{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        </Container>
      ) : null}

      {questions.length ? (
        <Container className="mt-12">
          <section aria-labelledby="related-questions" className="max-w-3xl">
            <h2 id="related-questions" className="eyebrow">
              Related questions
            </h2>
            <ul className="mt-4 grid gap-3 md:grid-cols-2">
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
        </Container>
      ) : null}

      <Container className="mt-12">
        <CiteThis title={d.name} path={path} updated={modified} className="max-w-3xl" />
      </Container>

      <Section className="!pt-14 pb-20 sm:!pt-20 sm:pb-28">
        <ScoutCta
          title={closed ? "Be ready when the next round opens" : `Let Onward Scout prepare this application`}
          primary={closed ? undefined : { href: applyPath(d.id), label: "Write my application" }}
          body={
            closed
              ? "Drop in what you already have. Onward Scout keeps a sourced profile ready and tells you when rounds like this one open, with the application prepared for your tap."
              : `${applyPromise(d.type)} Free to start, no account needed: you look at the draft first, and nothing goes to ${d.orgName ?? d.name} without your tap.`
          }
          secondary={{ href: `/app/scout/${d.id}`, label: "Open it in your Scout board" }}
        />
      </Section>
    </>
  );
}
