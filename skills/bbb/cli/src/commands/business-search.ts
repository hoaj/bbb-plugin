import { z } from "zod";
import { defineCommand } from "../runtime/command";
import searchBusinesses from "../operations/searchBusinesses";
import { DISTANCES, MAX_PAGES, RATINGS, resultOut, searchVars, SORTS, toResult } from "../lib/bbb";

export default defineCommand({
  name: "business search",
  summary:
    "BBB businesses in the US and Canada that match words or a name, near a place: rating, accreditation, categories, phones, address and profile link, 15 a page, at most 15 pages per search",
  args: z.object({
    text: z.string().min(1).describe('a trade or a business name, e.g. plumber, roofing or "roto-rooter"'),
    location: z.string().min(1).optional().describe('a place: "Austin, TX", a ZIP code (78701), a state code (TX, not Texas) or "Toronto, ON"'),
    country: z.enum(["USA", "CAN"]).optional().describe("USA or CAN, only for a city name in both (London); leave it out and BBB works it out, Canada included"),
    category: z.array(z.string().min(1)).optional().describe("a category id from categoryOptions (10113-000), repeatable"),
    accredited: z.boolean().optional().describe("only BBB-accredited businesses"),
    rating: z.array(z.enum(RATINGS)).optional().describe("a BBB grade family, A, B, C, D or F (A covers A+, A and A-), repeatable; unrated businesses cannot be chosen"),
    distance: z.enum(DISTANCES).optional().describe("miles around --location: 5, 10, 25, 50 or 100"),
    state: z.string().regex(/^[A-Za-z]{2}$/, "a two-letter state or province code").optional().describe("only businesses in this state or province, e.g. OR or ON"),
    quote: z.boolean().optional().describe("only businesses that take quote requests through BBB"),
    servesArea: z.boolean().optional().describe("only businesses that list a service area"),
    sort: z.enum(Object.keys(SORTS) as [keyof typeof SORTS, ...(keyof typeof SORTS)[]]).optional().describe("relevance (BBB's default), distance, rating, az or za"),
    page: z.number().int().positive().max(MAX_PAGES, `BBB shows at most ${MAX_PAGES} pages of one search: narrow it instead (--location, --distance, --rating, --accredited)`).optional().describe(`the page, 1 to ${MAX_PAGES}: nextPage from the call before, with the same other flags`),
  }),
  uses: [searchBusinesses],
  output: resultOut,
  run: async (args, { call }) => toResult(await call(searchBusinesses, searchVars(args))),
});
