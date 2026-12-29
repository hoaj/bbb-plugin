// The site this CLI skill wraps. Written by add-skill, then edited by the agent from the Capture.
// Never store personal data.
import { defineSite, type Auth } from "./runtime/site";

export default defineSite({
  plugin: "bbb",
  skill: "bbb",
  repo: "hoaj/bbb-plugin",
  version: "0.1.1",
  generatedWith: "0.37.0",
  origin: "https://www.bbb.org",
  graphqlPath: "/graphql",
  auth: "none" as Auth,
  needsChrome: false,
  // Whether the plugin repo's daily drift check (.github/workflows/drift-check.yml) runs this skill's read-only `check`. add-skill
  // asks; false keeps the skill out of it (a site that must not see traffic from CI, a short-lived sign-in).
  dailyCheck: true,
  // When the site refuses plain fetch but answers a browser (a 403 or a challenge page where the
  // Capture saw JSON), send every request from a Chrome tab on the site instead. Slower: Chrome
  // starts once per run. browserWindow: true when it also refuses headless Chrome (check --writes's triggers too).
  // The user-agent says what this is rather than claiming a Chrome it is not.
  headers: { accept: "application/json", "user-agent": "bbb-plugin (+https://github.com/hoaj/bbb-plugin)" },
  // transport: "browser",
  // Only when the public API wants a cookie or token first (one the front page sets): fetch it here, and every
  // request sends the headers it returns.
  // bootstrap: async () => ({ headers: {} }),
  // A public site that shows a busy signed-out visitor its sign-in page instead of the content.
  // Name it, and it exits 5 (blocked "sign-in-wall") instead of Drift:
  // signInWall: { paths: ["/login"], selector: "form#login" },
  // A site that serves an item from one of its own other domains and redirects a read there (an item on
  // its country domain): name those hosts, or such a redirect is Drift. Matched against the whole host
  // name, as if written ^(?:…)$, so it never matches part of one; https and reads only:
  // redirectHosts: /www\.example\.(dk|se)/,
  // Non-GET requests the pages send that change no data (token refresh, post-login), so
  // check --writes lets them through; every other non-GET is aborted while a trigger runs.
  readOnlyRequests: [],
  // Requests this CLI never sends, whatever a command or --confirm says: what the maintainer decided
  // it must never do (place an order, pay, delete the account). { method?, path, why } or
  // { graphql, why }; see the generator's reference/contracts.md.
  //
  // robots.txt: BBB's robots.txt (User-agent: * and its AI-agent block) has `Disallow: /*?`, which covers the one
  // route this plugin sends, GET /api/search?... The maintainer decided on 2026-12-29: "goahead with BBB anyways.
  // my call". That decision covers only /api/search. `/*?` cannot be listed here: never matches paths without
  // their query string, so it would block /api/search itself. Every other Disallow that touches what a search
  // could lead to is listed below, and so is everything behind BBB's bot challenge: no proxy, no challenge
  // solving, no captcha.
  never: [
    ...["/us/*/profile/*", "/ca/*/profile/*", "/*/details", "/*/customer-reviews*", "/*/complaints*", "/api/businessprofile/*"].map((path) => ({
      path,
      why: "Reading a business profile, its details, reviews or complaints: they are behind a bot challenge; the user reads them on bbb.org",
    })),
    ...["/us/*/category/*", "/ca/*/category/*"].map((path) => ({
      path,
      why: "Reading a category page: it is behind a bot challenge; business search covers it with --text and --location",
    })),
    { path: "/cdn-cgi/*", why: "Cloudflare's challenge and its scripts: the plugin never answers a bot challenge" },
    { path: "/search", why: "The search page: robots.txt asks robots to keep out, and /api/search carries the same results" },
    ...["/business-reviews/*", "/file-a-complaint/*", "/authentication/*", "/util/*", "/leave-a-review/*", "/accredited-business-directory/*"].map((path) => ({
      path,
      why: "A path BBB's robots.txt asks robots to keep out of",
    })),
    ...(["POST", "PUT", "PATCH", "DELETE"] as const).map((method) => ({
      method,
      path: "/*",
      why: "Writing on BBB (a review, a complaint, a quote request, an account): the plugin only reads search results",
    })),
  ],
  accounts: async () => [],
});
