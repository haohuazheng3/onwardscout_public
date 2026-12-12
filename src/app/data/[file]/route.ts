import { DATASET_FILES, toCsv } from "@/lib/indexes";

/*
 * /data/<dataset>.csv — the rows of an Onward Scout dataset (content/data), the download named in
 * each flagship page's Dataset JSON-LD. Static: rebuilt with the site.
 */
export const dynamic = "force-static";

export function generateStaticParams() {
  return Object.keys(DATASET_FILES)
    .filter((id) => DATASET_FILES[id].load())
    .map((id) => ({ file: `${id}.csv` }));
}

export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const id = file.replace(/\.csv$/, "");
  const ds = file.endsWith(".csv") ? DATASET_FILES[id]?.load() : null;
  if (!ds) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  const rows = ds.rows.map((r) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(r)) out[k] = v;
    return out;
  });
  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `inline; filename="${id}-${ds.edition}.csv"`,
      "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
