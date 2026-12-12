import { describe, expect, it } from "vitest";
import { acceleratorInsight, cycleClause, hackathonInsight, insightFor, listingAnswer, listingTakeaways, platformLabel, returnshipInsight, roundMoney, routeSentence, words, type AnswerInput } from "@/lib/listing-aeo";
import type { AcceleratorRow, HackathonRow, ReturnshipRow } from "@/lib/indexes-format";

const R = (over: Partial<ReturnshipRow> = {}): ReturnshipRow => ({
  slug: "r1", name: "Example Returners Programme", org: "Example Bank", countries: ["GB"], verified: "2026-12-06", status: "active",
  minBreakMonths: 24, maxBreakYears: null, minExpYears: null, gender: "A", paid: "P", form: "FIX", weeks: 16, flex: [],
  rightToWorkRequired: false, degreeRequired: false, reason: "any", mustBeOnBreakNow: false, openAtLastCheck: "O", ...over,
});
const H = (over: Partial<HackathonRow> = {}): HackathonRow => ({
  slug: "h1", name: "Example Hacks", org: "Example", countries: [], deadline: "2027-01-10", status: "active", verified: "2026-12-06",
  format: "O", audience: "OPEN", minAge: 18, teamMin: 1, teamMax: 4, soloAllowed: true, free: 1, prize: 20000, currency: "USD",
  prizeKind: "cash", platform: "devpost", attendBy: "open", exclusions: null, india: "ok", travel: null, codeRule: null, demoVideoRequired: true, ...over,
});
const A = (over: Partial<AcceleratorRow> = {}): AcceleratorRow => ({
  slug: "a1", name: "Example Accelerator", org: "Example", status: "active", verified: "2026-12-06", region: "Global", kind: "accelerator",
  equityMin: 7, equityMax: 7, zeroEquity: false, investment: { min: null, max: 125000, currency: "USD" }, fee: null, soloFounder: "ok",
  inPerson: "required", stages: [], ideaStage: true, pitchDeckRequired: true, demoVideoRequired: false, ...over,
});

const returnships = [R(), R({ slug: "r2", minBreakMonths: 24 }), R({ slug: "r3", minBreakMonths: 6 }), R({ slug: "r4", minBreakMonths: null }), R({ slug: "r5", minBreakMonths: 12, gender: "W", countries: ["IN"] })];

describe("listing insights (AEO v3)", () => {
  it("compares a returnship's minimum break with the index", () => {
    expect(returnshipInsight(returnships[0], returnships, "Index").compare).toBe("Its two-year minimum break is the most common rule in the Index: 2 of the 4 programmes that set one ask for two years.");
    expect(returnshipInsight(returnships[2], returnships, "Index").compare).toContain("Only 1 of the 4 returnships in the Index that set a minimum break accept one as short as 6 months");
    expect(returnshipInsight(returnships[3], returnships, "Index").compare).toBe("It sets no minimum break, like 1 of the 5 programmes in the Index.");
  });

  it("states women-only rules and their regional pattern", () => {
    const i = returnshipInsight(returnships[4], returnships, "Index");
    expect(i.takeaways[0]).toContain("women only");
    expect(i.takeaways[0]).toContain("India or the Gulf");
    expect(i.faqs.some((f) => f.q.startsWith("Can men apply"))).toBe(true);
  });

  it("compares hackathon prizes with the median only when enough events publish one", () => {
    const rows = Array.from({ length: 12 }, (_, k) => H({ slug: `h${k}`, prize: 10000 + k * 1000 }));
    const i = hackathonInsight(H({ slug: "x", prize: 50000 }), rows, "Index");
    expect(i.compare).toContain("above the $16,000 median of the 12 dollar prize pools");
    const few = hackathonInsight(H(), [H()], "Index");
    expect(few.compare).toContain("demo video");
  });

  it("describes accelerator equity against the published median", () => {
    const rows = [A(), A({ slug: "a2", equityMax: 6, equityMin: 6 }), A({ slug: "a3", equityMax: 10, equityMin: 10 }), A({ slug: "a4", equityMax: 8, equityMin: 8 }), A({ slug: "a5", equityMax: 5, equityMin: 5 }), A({ slug: "a6", zeroEquity: true, equityMax: 0, equityMin: 0 })];
    expect(acceleratorInsight(rows[0], rows, "Index").compare).toBe("It takes 7% equity, against a median of 7% among the 5 programmes in the Index that publish their equity.");
    expect(acceleratorInsight(rows[5], rows, "Index").compare).toBe("It takes no equity: only 1 of the 6 programmes in the Index don't.");
  });

  it("returns nothing for listings outside the datasets", () => {
    expect(insightFor("grant", "x", {}).compare).toBeNull();
    expect(insightFor("returnship", "missing", { returnships: { rows: returnships, name: "Index" } }).takeaways).toEqual([]);
  });
});

describe("the listing answer block", () => {
  const base: AnswerInput = {
    name: "Example Returners Programme", typeLabel: "Returnship", orgName: "Example Bank", place: "London, United Kingdom",
    timing: { tone: "open", label: "Apply by 30 January 2027", date: "2027-01-30T00:00:00.000Z" }, closed: false, cycle: null,
    benefit: "£44,800 a year salary", eligibility: ["At least 2 years of experience"], checkedAt: "2026-12-06T00:00:00.000Z",
    platform: "Workday", requiresAccount: true, insight: returnshipInsight(returnships[0], returnships, "Onward Scout Returnship Index"),
  };

  it("fits 40–80 words, carries no links and ends with the check date", () => {
    const a = listingAnswer(base);
    expect(words(a)).toBeGreaterThanOrEqual(40);
    expect(words(a)).toBeLessThanOrEqual(80);
    expect(a).not.toMatch(/https?:|\]\(/);
    expect(a.endsWith("Onward Scout last checked the official page on 6 December 2026.")).toBe(true);
    expect(a.startsWith("Example Returners Programme is a returnship for professionals returning after a career break of 2 years or more")).toBe(true);
  });

  it("says a closed round has closed and keeps the cycle", () => {
    const a = listingAnswer({ ...base, closed: true, timing: { tone: "closed", label: "Closed", date: "2026-10-01T00:00:00.000Z" }, cycle: "Annual; applications open each autumn." });
    expect(a).toContain("This round closed on 1 October 2026; the organiser describes the cycle as annual.");
    expect(words(a)).toBeLessThanOrEqual(80);
  });

  it("names known application platforms and nominations, never internal codes", () => {
    expect(routeSentence("own_portal", true)).toBe("Applications go through the official page, with an account in your name.");
    expect(routeSentence("devpost", false)).toBe("Applications go through Devpost.");
    expect(routeSentence("university_nomination", false)).toBe("Candidates apply or are nominated through a partner institution, not directly.");
    expect(platformLabel("partner_institution")).toBeNull();
  });

  it("quotes only a short first clause of a cycle note", () => {
    expect(cycleClause("Annual; the 2026 round closed 30 April")).toBe("annual");
    expect(cycleClause("Registration on Unstop closes at 00:00 IST on 26 November 2026 and round one ideas are due a day later in the official template")).toBeNull();
  });

  it("drops takeaways the answer already says", () => {
    expect(listingTakeaways("It offers £44,800 a year salary.", ["It offers £44,800 a year salary.", "New fact.", "New fact.", null])).toEqual(["New fact."]);
  });

  it("rounds money the way people say it", () => {
    expect(roundMoney(12250)).toBe(12000);
    expect(roundMoney(1234567)).toBe(1200000);
  });
});
