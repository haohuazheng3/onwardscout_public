import "server-only";
import fs from "node:fs";
import path from "node:path";
import type { AcceleratorRow, DatasetFile, HackathonRow, ReturnshipRow } from "@/lib/indexes-format";

export * from "@/lib/indexes-format";

/*
 * Onward Scout's own datasets (AEO v3, 2026-12): every programme read on its official page and
 * coded by hand — content/data/<id>.json. Articles render tables from them (<DataTable>), the
 * flagship pages describe them with Dataset JSON-LD, and /data/<id>.csv serves the same rows.
 * The files are private content (like the articles): a checkout without them renders no table.
 */

const DIR = path.join(process.cwd(), "content", "data");
const memo = new Map<string, unknown>();

function read<T>(file: string, key: "programmes" | "events"): DatasetFile<T> | null {
  if (memo.has(file) && process.env.NODE_ENV === "production") return memo.get(file) as DatasetFile<T> | null;
  const full = path.join(DIR, file);
  let out: DatasetFile<T> | null = null;
  if (fs.existsSync(full)) {
    const raw = JSON.parse(fs.readFileSync(full, "utf8")) as Record<string, unknown>;
    out = { name: String(raw.name), edition: String(raw.edition), coded: String(raw.coded), method: String(raw.method), n: Number(raw.n), rows: (raw[key] as T[]) ?? [] };
  }
  memo.set(file, out);
  return out;
}

export const returnshipIndex = () => read<ReturnshipRow>("returnship-index.json", "programmes");
export const hackathonIndex = () => read<HackathonRow>("hackathon-index.json", "events");
export const acceleratorTerms = () => read<AcceleratorRow>("accelerator-terms.json", "programmes");


export const DATASET_FILES: Record<string, { load: () => DatasetFile<Record<string, unknown>> | null; title: string }> = {
  "returnship-index": { load: returnshipIndex as () => DatasetFile<Record<string, unknown>> | null, title: "Onward Scout Returnship Index" },
  "hackathon-index": { load: hackathonIndex as () => DatasetFile<Record<string, unknown>> | null, title: "Onward Scout Hackathon Index" },
  "accelerator-terms": { load: acceleratorTerms as () => DatasetFile<Record<string, unknown>> | null, title: "Onward Scout Accelerator Terms Index" },
};
