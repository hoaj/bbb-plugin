// From captures/business-search/GET-api-search.shape.json (GET /api/search).
// BBB's search page asks this API; it answers 15 businesses a page, at most 15 pages per search.
import { z } from "zod";
import { defineOperation } from "../runtime/operation";

const optionsOf = z.object({ filterOptions: z.array(z.object({ value: z.string(), label: z.string() })).nullable() }).nullable().optional();

export default defineOperation({
  name: "GET /api/search",
  effect: "read",
  rest: {
    method: "GET",
    path: "/api/search",
    // An array repeats its bare key (filter_ratings=A&filter_ratings=B), as BBB's own page sends it.
    query: (v) => ({
      find_text: v.find_text,
      find_loc: v.find_loc,
      find_country: v.find_country,
      page: v.page,
      sort: v.sort,
      filter_accredited: v.filter_accredited,
      filter_ratings: v.filter_ratings,
      filter_distance: v.filter_distance,
      filter_category: v.filter_category,
      filter_state: v.filter_state,
      filter_raq: v.filter_raq,
      filter_sa: v.filter_sa,
    }),
  },
  variables: z.object({
    find_text: z.string().min(1),
    find_loc: z.string().min(1).optional(),
    find_country: z.enum(["USA", "CAN"]).optional(),
    page: z.string().regex(/^\d+$/),
    sort: z.string().optional(),
    filter_accredited: z.string().optional(),
    filter_ratings: z.array(z.string()).optional(),
    filter_distance: z.string().optional(),
    filter_category: z.array(z.string()).optional(),
    filter_state: z.string().optional(),
    filter_raq: z.string().optional(),
    filter_sa: z.string().optional(),
  }),
  response: z.object({
    page: z.number(),
    totalPages: z.number(),
    totalResults: z.number(),
    // BBB answers 200 with one of these two for input it refuses; any other message is Drift.
    errorMessage: z
      .string()
      .regex(/^(|Enter a city.*|Max number of pages.*)$/s)
      .nullable()
      .optional(),
    placeNotFound: z.string().nullable().optional(),
    location: z
      .object({
        displayText: z.string().nullable().optional(),
        city: z.string().nullable().optional(),
        state: z.string().nullable().optional(),
        country: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
    filters: z.object({ byId: z.object({ filter_category: optionsOf }).nullable().optional() }).nullable().optional(),
    results: z.array(
      z.object({
        id: z.string().min(1),
        businessId: z.string().min(1),
        bbbId: z.string().min(1),
        businessName: z.string().min(1),
        tobText: z.string().nullable().optional(),
        categories: z.array(z.object({ id: z.string(), name: z.string() })).nullable().optional(),
        address: z.string().nullable().optional(),
        city: z.string().nullable().optional(),
        state: z.string().nullable().optional(),
        postalcode: z.string().nullable().optional(),
        phone: z.array(z.string()).nullable().optional(),
        location: z.string().nullable().optional(),
        rating: z.string().nullable().optional(),
        ratingScore: z.number().nullable().optional(),
        bbbMember: z.boolean(),
        isCharity: z.union([z.number(), z.boolean()]).nullable().optional(),
        charitySeal: z.boolean().nullable().optional(),
        reportUrl: z.string().min(1),
        localReportUrl: z.string().nullable().optional(),
        logoUri: z.string().nullable().optional(),
        requestAQuoteUrl: z.string().nullable().optional(),
        raqEnabled: z.boolean().nullable().optional(),
        leaveReviewUrl: z.string().nullable().optional(),
        bbbName: z.string().nullable().optional(),
        outOfBusinessStatus: z.union([z.number(), z.string()]).nullable().optional(),
        hasServiceArea: z.boolean().nullable().optional(),
        serviceAreasSummary: z.array(z.string()).nullable().optional(),
      }),
    ),
  }),
  needs: { find_text: { value: "plumber" }, find_loc: { value: "Austin, TX" }, page: { value: "1" } },
});
