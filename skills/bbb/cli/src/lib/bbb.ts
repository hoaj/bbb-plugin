// Shared by commands/business-search.ts: the flags as BBB's query, and BBB's rows as the command's output.
import { z } from "zod";
import { inputFailure } from "../runtime/command";

export const ORIGIN = "https://www.bbb.org";
/** BBB shows 15 businesses a page and at most 15 pages of one search. */
export const PAGE_SIZE = 15;
export const MAX_PAGES = 15;

export const SORTS = { relevance: "Relevance", distance: "Distance", rating: "Rating", az: "AToZ", za: "ZToA" } as const;
export const RATINGS = ["A", "B", "C", "D", "F"] as const;
export const DISTANCES = ["5", "10", "25", "50", "100"] as const;

export type SearchArgs = {
  text: string;
  location?: string;
  country?: "USA" | "CAN";
  category?: string[];
  accredited?: boolean;
  rating?: (typeof RATINGS)[number][];
  distance?: (typeof DISTANCES)[number];
  state?: string;
  quote?: boolean;
  servesArea?: boolean;
  sort?: keyof typeof SORTS;
  page?: number;
};

/** The flags as GET /api/search's variables. A flag left out sends no key at all. */
export function searchVars(a: SearchArgs) {
  return {
    find_text: a.text,
    find_loc: a.location,
    find_country: a.country,
    page: String(a.page ?? 1),
    sort: a.sort ? SORTS[a.sort] : undefined,
    filter_accredited: a.accredited ? "1" : undefined,
    filter_ratings: a.rating?.length ? a.rating : undefined,
    filter_distance: a.distance,
    filter_category: a.category?.length ? a.category : undefined,
    filter_state: a.state?.toUpperCase(),
    filter_raq: a.quote ? "1" : undefined,
    filter_sa: a.servesArea ? "1" : undefined,
  };
}

const abs = (path: string | null | undefined) => (path ? new URL(path, ORIGIN).toString() : null);
const text = (s: string | null | undefined) => (s && s.trim() ? s.trim() : null);

/** "30.26,-97.74" as numbers; null when either is missing or no number. */
export function latLng(s: string | null | undefined): { lat: number | null; lng: number | null } {
  const [a, b] = (s ?? "").split(",").map((x) => (x.trim() === "" ? NaN : Number(x)));
  return Number.isFinite(a) && Number.isFinite(b) ? { lat: a!, lng: b! } : { lat: null, lng: null };
}

/** BBB marks the matched words with <em>: the name without tags. */
export const plainName = (s: string) => s.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

/** US or CA from the profile link's first segment (/us/tx/... or /ca/on/...). */
export function countryOf(reportUrl: string): "US" | "CA" | null {
  const m = /^\/?(us|ca)\//i.exec(reportUrl.replace(/^https?:\/\/[^/]+/, ""));
  return m ? (m[1]!.toUpperCase() as "US" | "CA") : null;
}

export type Row = {
  id: string;
  businessId: string;
  bbbId: string;
  businessName: string;
  tobText?: string | null;
  categories?: { id: string; name: string }[] | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalcode?: string | null;
  phone?: string[] | null;
  location?: string | null;
  rating?: string | null;
  ratingScore?: number | null;
  bbbMember: boolean;
  isCharity?: number | boolean | null;
  charitySeal?: boolean | null;
  reportUrl: string;
  localReportUrl?: string | null;
  logoUri?: string | null;
  requestAQuoteUrl?: string | null;
  raqEnabled?: boolean | null;
  leaveReviewUrl?: string | null;
  bbbName?: string | null;
  outOfBusinessStatus?: number | string | null;
  hasServiceArea?: boolean | null;
  serviceAreasSummary?: string[] | null;
};

export function toBusiness(b: Row) {
  return {
    id: b.id,
    businessId: b.businessId,
    bureauId: b.bbbId,
    name: plainName(b.businessName),
    url: abs(b.reportUrl)!,
    branchUrl: abs(b.localReportUrl),
    rating: text(b.rating),
    ratingScore: b.ratingScore ?? null,
    accredited: b.bbbMember,
    primaryCategory: text(b.tobText),
    categories: (b.categories ?? []).map((c) => c.name).filter((n) => n.trim() !== ""),
    phones: (b.phone ?? []).filter((p) => p.trim() !== ""),
    address: text(b.address),
    city: text(b.city),
    region: text(b.state),
    postalCode: text(b.postalcode),
    countryCode: countryOf(b.reportUrl),
    ...latLng(b.location),
    serviceAreas: b.serviceAreasSummary ?? [],
    hasServiceArea: b.hasServiceArea ?? false,
    outOfBusiness: b.outOfBusinessStatus !== null && b.outOfBusinessStatus !== undefined,
    charity: Boolean(b.isCharity),
    logo: text(b.logoUri),
    localBbb: text(b.bbbName),
    quoteUrl: b.raqEnabled ? abs(b.requestAQuoteUrl) : null,
    leaveReviewUrl: abs(b.leaveReviewUrl),
  };
}

export const businessOut = z.object({
  id: z.string().min(1),
  businessId: z.string().min(1),
  bureauId: z.string().min(1),
  name: z.string().min(1),
  url: z.string().min(1),
  branchUrl: z.string().nullable(),
  rating: z.string().nullable(),
  ratingScore: z.number().nullable(),
  accredited: z.boolean(),
  primaryCategory: z.string().nullable(),
  categories: z.array(z.string()),
  phones: z.array(z.string()),
  address: z.string().nullable(),
  city: z.string().nullable(),
  region: z.string().nullable(),
  postalCode: z.string().nullable(),
  countryCode: z.enum(["US", "CA"]).nullable(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  serviceAreas: z.array(z.string()),
  hasServiceArea: z.boolean(),
  outOfBusiness: z.boolean(),
  charity: z.boolean(),
  logo: z.string().nullable(),
  localBbb: z.string().nullable(),
  quoteUrl: z.string().nullable(),
  leaveReviewUrl: z.string().nullable(),
});

export type SearchAnswer = {
  page: number;
  totalPages: number;
  totalResults: number;
  errorMessage?: string | null;
  placeNotFound?: string | null;
  location?: { displayText?: string | null; city?: string | null; state?: string | null; country?: string | null } | null;
  filters?: { byId?: { filter_category?: { filterOptions: { value: string; label: string }[] | null } | null } | null } | null;
  results: Row[];
};

/** BBB's answer as the command's output; BBB's input errors end as input failures (exit 2) in its own words. */
export function toResult(r: SearchAnswer) {
  if (r.placeNotFound) {
    inputFailure(`BBB knows no place "${r.placeNotFound}": try "City, ST", a ZIP code or a state code (TX, not Texas); leave --country out for Canada.`);
  }
  if (r.errorMessage) inputFailure(`BBB: ${r.errorMessage}${/^Enter a city/.test(r.errorMessage) ? " (or give --state, or a business's name as --text)" : ""}`);
  const pages = Math.min(r.totalPages, MAX_PAGES);
  const loc = r.location;
  return {
    page: r.page,
    pages,
    total: r.totalResults,
    capped: r.totalResults > PAGE_SIZE * MAX_PAGES,
    nextPage: r.page < pages ? r.page + 1 : null,
    place: loc ? { text: loc.displayText ?? null, city: loc.city ?? null, state: loc.state ?? null, country: loc.country ?? null } : null,
    categoryOptions: (r.filters?.byId?.filter_category?.filterOptions ?? []).map((o) => ({ id: o.value, label: o.label })),
    businesses: r.results.map(toBusiness),
  };
}

export const resultOut = z.object({
  page: z.number().int().positive(),
  pages: z.number().int(),
  total: z.number().int(),
  capped: z.boolean(),
  nextPage: z.number().int().positive().nullable(),
  place: z.object({ text: z.string().nullable(), city: z.string().nullable(), state: z.string().nullable(), country: z.string().nullable() }).nullable(),
  categoryOptions: z.array(z.object({ id: z.string().min(1), label: z.string() })),
  businesses: z.array(businessOut),
});
