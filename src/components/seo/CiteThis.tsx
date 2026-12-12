import { absoluteUrl } from "@/lib/seo";
import { SITE } from "@/lib/site";

/*
 * "Cite this page" (AEO v3): one citation line at the end of a page — the brand as author, the
 * page title, the date it was last updated and the canonical URL. Only the citation format.
 */
export function CiteThis({ title, path, updated, className = "" }: { title: string; path: string; updated: string | null; className?: string }) {
  const day = updated ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(updated) ? `${updated}T12:00:00Z` : updated).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null;
  return (
    <section aria-labelledby="cite-this-page" className={`pane-inset px-5 py-4 ${className}`}>
      <h2 id="cite-this-page" className="eyebrow">
        Cite this page
      </h2>
      <p className="mt-2 break-words text-[0.9rem] leading-relaxed text-ink-2">
        {SITE.name}. &ldquo;{title}.&rdquo; {SITE.name}{day ? `, last updated ${day}` : ""}. {absoluteUrl(path)}
      </p>
    </section>
  );
}
