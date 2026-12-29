// business search's own logic, from made-up answers in BBB's shape (no request reaches BBB).
import { describe, expect, test } from "bun:test";
import businessSearch from "../src/commands/business-search";
import searchBusinesses from "../src/operations/searchBusinesses";
import { countryOf, latLng, plainName, resultOut, searchVars, toBusiness, toResult, type Row, type SearchAnswer } from "../src/lib/bbb";
import { buildRequest } from "../src/runtime/call";
import type { CommandCtx } from "../src/runtime/command";
import { Failure } from "../src/runtime/envelope";
import { parseArgs } from "../src/runtime/flags";

const row = (over: Partial<Row> = {}): Row => ({
  id: "0825_1000001_200001",
  businessId: "1000001",
  bbbId: "0825",
  businessName: "Acme <em>Plumbing</em> Co",
  tobText: "Plumber",
  categories: [{ id: "10113-000", name: "Plumber" }],
  address: "1 Main St",
  city: "Austin",
  state: "TX",
  postalcode: "78701",
  phone: ["(512) 555-0100"],
  location: "30.26,-97.74",
  rating: "A+",
  ratingScore: 100,
  bbbMember: true,
  isCharity: 0,
  charitySeal: false,
  reportUrl: "/us/tx/austin/profile/plumber/acme-plumbing-co-0825-1000001",
  localReportUrl: null,
  logoUri: null,
  requestAQuoteUrl: "/central-texas/quote/request-acme-1000001",
  raqEnabled: true,
  leaveReviewUrl: "/us/tx/austin/profile/plumber/acme-plumbing-co-0825-1000001/leave-a-review",
  bbbName: "BBB Serving Central Texas",
  outOfBusinessStatus: null,
  hasServiceArea: false,
  serviceAreasSummary: null,
  ...over,
});

const answer = (over: Partial<SearchAnswer> = {}): SearchAnswer => ({
  page: 1,
  totalPages: 201,
  totalResults: 3004,
  errorMessage: null,
  placeNotFound: null,
  location: { displayText: "Austin, TX", city: "Austin", state: "TX", country: "US" },
  filters: { byId: { filter_category: { filterOptions: [{ value: "10113-000", label: "Plumber" }] } } },
  results: [row()],
  ...over,
});

const failsAsInput = (f: () => unknown, words: RegExp) => {
  let e: unknown;
  try {
    f();
  } catch (x) {
    e = x;
  }
  expect(e).toBeInstanceOf(Failure);
  expect((e as Failure).kind).toBe("input");
  expect((e as Failure).message).toMatch(words);
};

const urlOf = (tokens: string[]) =>
  new URL(buildRequest(searchBusinesses, searchVars(parseArgs(businessSearch, tokens) as never), { origin: "https://www.bbb.org", headers: {} }).url);

describe("toBusiness", () => {
  test("strips <em>, splits lat,lng, makes links absolute and reads the country from the profile link", () => {
    const b = toBusiness(row());
    expect(b.name).toBe("Acme Plumbing Co");
    expect([b.lat, b.lng]).toEqual([30.26, -97.74]);
    expect(b.url).toBe("https://www.bbb.org/us/tx/austin/profile/plumber/acme-plumbing-co-0825-1000001");
    expect(b.quoteUrl).toBe("https://www.bbb.org/central-texas/quote/request-acme-1000001");
    expect(b.leaveReviewUrl).toStartWith("https://www.bbb.org/us/");
    expect(b.countryCode).toBe("US");
    expect(b.region).toBe("TX");
    expect(b.bureauId).toBe("0825");
    expect(b.outOfBusiness).toBe(false);
  });
  test("empty values become null or [], and no quote link without raqEnabled", () => {
    const b = toBusiness(row({ rating: "", address: "", location: "", phone: null, categories: null, raqEnabled: false, outOfBusinessStatus: 4501, logoUri: "" }));
    expect(b.rating).toBeNull();
    expect(b.address).toBeNull();
    expect([b.lat, b.lng]).toEqual([null, null]);
    expect(b.phones).toEqual([]);
    expect(b.categories).toEqual([]);
    expect(b.quoteUrl).toBeNull();
    expect(b.logo).toBeNull();
    expect(b.outOfBusiness).toBe(true);
  });
  test("Canada", () => {
    expect(countryOf("/ca/on/toronto/profile/plumber/x-0107-1")).toBe("CA");
    expect(countryOf("https://www.bbb.org/us/tx/austin/profile/x")).toBe("US");
    expect(countryOf("/elsewhere")).toBeNull();
  });
  test("helpers", () => {
    expect(plainName(" <em>Roto</em>-<em>Rooter</em>  Plumbing ")).toBe("Roto-Rooter Plumbing");
    expect(latLng("43.7,-79.4")).toEqual({ lat: 43.7, lng: -79.4 });
    expect(latLng(null)).toEqual({ lat: null, lng: null });
  });
});

describe("the request", () => {
  test("a repeated --rating repeats the bare key, with no []", () => {
    const u = urlOf(["--text", "plumber", "--location", "Austin, TX", "--rating", "A", "--rating", "B"]);
    expect(u.searchParams.getAll("filter_ratings")).toEqual(["A", "B"]);
    expect(u.search).not.toContain("%5B%5D");
    expect(u.search).not.toContain("[]");
  });
  test("no find_country unless --country is given", () => {
    expect(urlOf(["--text", "plumber", "--location", "Toronto, ON"]).searchParams.has("find_country")).toBe(false);
    expect(urlOf(["--text", "plumber", "--location", "London", "--country", "CAN"]).searchParams.get("find_country")).toBe("CAN");
  });
  test("flags as BBB's filters", () => {
    const u = urlOf(["--text", "hvac", "--location", "85004", "--accredited", "--distance", "10", "--sort", "za", "--page", "3", "--quote", "--serves-area", "--state", "az", "--category", "10113-000", "--category", "10182-000"]);
    expect(u.pathname).toBe("/api/search");
    expect(u.searchParams.get("filter_accredited")).toBe("1");
    expect(u.searchParams.get("filter_distance")).toBe("10");
    expect(u.searchParams.get("sort")).toBe("ZToA");
    expect(u.searchParams.get("page")).toBe("3");
    expect(u.searchParams.get("filter_raq")).toBe("1");
    expect(u.searchParams.get("filter_sa")).toBe("1");
    expect(u.searchParams.get("filter_state")).toBe("AZ");
    expect(u.searchParams.getAll("filter_category")).toEqual(["10113-000", "10182-000"]);
  });
  test("left-out flags send no key; page 1 by default", () => {
    const u = urlOf(["--text", "roto-rooter"]);
    expect([...u.searchParams.keys()].sort()).toEqual(["find_text", "page"]);
    expect(u.searchParams.get("page")).toBe("1");
  });
  test("--page above 15 is an input error before any request", () => {
    failsAsInput(() => parseArgs(businessSearch, ["--text", "plumber", "--page", "16"]), /at most 15 pages/);
  });
  test("--text is required", () => {
    failsAsInput(() => parseArgs(businessSearch, ["--location", "Austin, TX"]), /--text/);
  });
});

describe("toResult", () => {
  test("the card's output", () => {
    const r = toResult(answer());
    expect(r).toMatchObject({ page: 1, pages: 15, total: 3004, capped: true, nextPage: 2, place: { text: "Austin, TX", country: "US" } });
    expect(r.categoryOptions).toEqual([{ id: "10113-000", label: "Plumber" }]);
    expect(resultOut.safeParse(r).success).toBe(true);
  });
  test("a small search: not capped, no next page on the last", () => {
    const r = toResult(answer({ page: 2, totalPages: 2, totalResults: 20, location: null, filters: null }));
    expect(r).toMatchObject({ pages: 2, capped: false, nextPage: null, place: null, categoryOptions: [] });
  });
  test("placeNotFound is an input error that says what to try", () => {
    failsAsInput(() => toResult(answer({ placeNotFound: "Nowhereville, ZZ", results: [], totalPages: 0, totalResults: 0, location: null })), /no place "Nowhereville, ZZ".*City, ST.*--country/);
  });
  test("BBB's own input errors keep BBB's words", () => {
    failsAsInput(() => toResult(answer({ errorMessage: "Enter a city, ZIP code or postal code to search near you.", results: [] })), /^BBB: Enter a city/);
    failsAsInput(() => toResult(answer({ errorMessage: "Max number of pages cannot be greater than 15.", results: [] })), /^BBB: Max number of pages/);
  });
});

describe("the Contract", () => {
  const raw = (over: Record<string, unknown> = {}) => ({ ...answer(), googleAdData: { adParams: {} }, ...over });
  test("parses an answer and drops what it does not read", () => {
    const r = searchBusinesses.response.parse(raw());
    expect(r).not.toHaveProperty("googleAdData");
  });
  test("any other errorMessage is Drift (the Contract refuses it)", () => {
    expect(searchBusinesses.response.safeParse(raw({ errorMessage: "Something new went wrong." })).success).toBe(false);
    expect(searchBusinesses.response.safeParse(raw({ errorMessage: "Enter a city, ZIP code or postal code to search near you." })).success).toBe(true);
    expect(searchBusinesses.response.safeParse(raw({ errorMessage: "" })).success).toBe(true);
  });
  test("a row without its id, name or profile link is Drift", () => {
    expect(searchBusinesses.response.safeParse(raw({ results: [{ ...row(), reportUrl: "" }] })).success).toBe(false);
    expect(searchBusinesses.response.safeParse(raw({ results: [{ ...row(), businessName: undefined }] })).success).toBe(false);
  });
});

describe("business search", () => {
  test("runs one call with the flags and maps the answer", async () => {
    const sent: Record<string, unknown>[] = [];
    const ctx = {
      call: (async (_op: unknown, vars: Record<string, unknown>) => {
        sent.push(vars);
        return answer();
      }) as CommandCtx["call"],
      session: { ids: {} },
      note: () => {},
    } as CommandCtx;
    const out = await businessSearch.run(parseArgs(businessSearch, ["--text", "plumber", "--location", "Austin, TX", "--accredited"]) as never, ctx);
    expect(sent).toEqual([{ find_text: "plumber", find_loc: "Austin, TX", find_country: undefined, page: "1", sort: undefined, filter_accredited: "1", filter_ratings: undefined, filter_distance: undefined, filter_category: undefined, filter_state: undefined, filter_raq: undefined, filter_sa: undefined }]);
    expect(businessSearch.output!.safeParse(out).success).toBe(true);
  });
});
