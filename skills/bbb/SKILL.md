---
name: bbb
description: "Use when the user wants Better Business Bureau (BBB, bbb.org) businesses in the US or Canada by trade or name and a city, ZIP code or state: BBB rating, accreditation, categories, phones, address with coordinates, service areas and profile link, from BBB's search results."
---
<!-- version: 0.1.0 -->

# bbb

- `bin/bbb` (`bin/bbb.exe` on Windows) in this skill's folder is a CLI for https://www.bbb.org; below, `bbb` means that path. Every command prints exactly one JSON document on stdout; progress goes to stderr.
- Write commands (marked in the table) print a dry run without `--confirm`. Show the user the dry run and get an explicit yes before rerunning with `--confirm`.
- A Task that spans several logins or sites is never one command: chain commands from each CLI skill.
- Session, network and input failures are handled here. Only Drift, bugs (a bot block that keeps happening is one), and missing Tasks go to the `bbb-feedback` skill.

## Commands

<!-- commands:start -->
| Command | Flags | Does |
|---|---|---|
| `bbb business search` | `--text <text>` a trade or a business name, e.g. plumber, roofing or "roto-rooter"<br>`[--location <location>]` a place: "Austin, TX", a ZIP code (78701), a state code (TX, not Texas) or "Toronto, ON"<br>`[--country <USA\|CAN>]` USA or CAN, only for a city name in both (London); leave it out and BBB works it out, Canada included<br>`[--category <category>]...` a category id from categoryOptions (10113-000), repeatable<br>`[--accredited]` only BBB-accredited businesses<br>`[--rating <A\|B\|C\|D\|F>]...` a BBB grade family, A, B, C, D or F (A covers A+, A and A-), repeatable; unrated businesses cannot be chosen<br>`[--distance <5\|10\|25\|50\|100>]` miles around --location: 5, 10, 25, 50 or 100<br>`[--state <state>]` only businesses in this state or province, e.g. OR or ON<br>`[--quote]` only businesses that take quote requests through BBB<br>`[--serves-area]` only businesses that list a service area<br>`[--sort <relevance\|distance\|rating\|az\|za>]` relevance (BBB's default), distance, rating, az or za<br>`[--page <n>]` the page, 1 to 15: nextPage from the call before, with the same other flags | BBB businesses in the US and Canada that match words or a name, near a place: rating, accreditation, categories, phones, address and profile link, 15 a page, at most 15 pages per search |
<!-- commands:end -->

Built-ins: `help` (commands, flags, exit codes as JSON; `<command> --help` prints one command's flags), `check [--op <name>] [--writes]`, `doctor` and `version`. Global flags: `--account <id>`, `--confirm`.

Run the command the user's question needs. There is no setup step; recover only on failure.

## When it fails

A failure is `{"error": {"kind", "message", "next", ...}}` with a fixed exit code. Do what `next` says:

| Exit / case | kind | Do |
|---|---|---|
| `bin/bbb` missing | | Run `bash <this skill's folder>/install.sh` once (Git Bash on Windows), then retry |
| 1 | bug | Tell the user and offer to file it with `bbb-feedback`, passing the envelope. File only on a yes |
| 2 | input | Fix the flags (see `bbb help`) |
| 2, error lists accounts | input | Ask the user which account, then pass `--account <id>` on this and later calls |
| 3 | drift | Stop. Offer to file it with `bbb-feedback`, passing the envelope. File only on a yes |
| 5 | network | Tell the user the site isn't responding, and stop |
| 5, error has `blocked` | network | Tell the user the site refused the request as automated traffic, and stop; do not retry to find out. Ask the user whether it happens every time; if so, offer a bug report with `bbb-feedback` (the site blocks the CLI). File only on a yes |
| 5, `blocked` is `sign-in-wall` | network | Tell the user the site showed its sign-in page instead, as it does to busy signed-out visitors, and stop; do not retry now or work around it. Try again in a few hours; offer a bug report only if it still happens after a day |
| The CLI can't do what the user asked | | Offer a feature request with `bbb-feedback` |
| The user asks whether it works, or a failure looks odd | | Run `bbb check` and report what it prints |

On Drift the site has changed away from what the CLI understands. Stop the task there. Answer only from what the CLI returns: never work around Drift with `curl`, raw API calls or the browser, because that answer would rest on a response nobody has checked.

## When NOT to use

- Anything the Commands table does not list: offer a feature request instead of improvising, except what the lines at the end of this list name, which the user always does on the site.
- Bulk scraping or automated polling of the site.
- A business's profile page: details, website, email, owner, years in business, hours, reviews and complaints. They are behind BBB's bot challenge, which this CLI does not get around: give the user the business's `url` to read on bbb.org.
- BBB's category pages and the search page itself: `business search` returns the same businesses.
- Filing a complaint, writing a review or requesting a quote: the user does that on bbb.org.
<!-- never:start -->
- Reading a business profile, its details, reviews or complaints: they are behind a bot challenge; the user reads them on bbb.org. The CLI never sends `/us/*/profile/*`; the user does it on the site.
- Reading a business profile, its details, reviews or complaints: they are behind a bot challenge; the user reads them on bbb.org. The CLI never sends `/ca/*/profile/*`; the user does it on the site.
- Reading a business profile, its details, reviews or complaints: they are behind a bot challenge; the user reads them on bbb.org. The CLI never sends `/*/details`; the user does it on the site.
- Reading a business profile, its details, reviews or complaints: they are behind a bot challenge; the user reads them on bbb.org. The CLI never sends `/*/customer-reviews*`; the user does it on the site.
- Reading a business profile, its details, reviews or complaints: they are behind a bot challenge; the user reads them on bbb.org. The CLI never sends `/*/complaints*`; the user does it on the site.
- Reading a business profile, its details, reviews or complaints: they are behind a bot challenge; the user reads them on bbb.org. The CLI never sends `/api/businessprofile/*`; the user does it on the site.
- Reading a category page: it is behind a bot challenge; business search covers it with --text and --location. The CLI never sends `/us/*/category/*`; the user does it on the site.
- Reading a category page: it is behind a bot challenge; business search covers it with --text and --location. The CLI never sends `/ca/*/category/*`; the user does it on the site.
- Cloudflare's challenge and its scripts: the plugin never answers a bot challenge. The CLI never sends `/cdn-cgi/*`; the user does it on the site.
- The search page: robots.txt asks robots to keep out, and /api/search carries the same results. The CLI never sends `/search`; the user does it on the site.
- A path BBB's robots.txt asks robots to keep out of. The CLI never sends `/business-reviews/*`; the user does it on the site.
- A path BBB's robots.txt asks robots to keep out of. The CLI never sends `/file-a-complaint/*`; the user does it on the site.
- A path BBB's robots.txt asks robots to keep out of. The CLI never sends `/authentication/*`; the user does it on the site.
- A path BBB's robots.txt asks robots to keep out of. The CLI never sends `/util/*`; the user does it on the site.
- A path BBB's robots.txt asks robots to keep out of. The CLI never sends `/leave-a-review/*`; the user does it on the site.
- A path BBB's robots.txt asks robots to keep out of. The CLI never sends `/accredited-business-directory/*`; the user does it on the site.
- Writing on BBB (a review, a complaint, a quote request, an account): the plugin only reads search results. The CLI never sends `POST /*`; the user does it on the site.
- Writing on BBB (a review, a complaint, a quote request, an account): the plugin only reads search results. The CLI never sends `PUT /*`; the user does it on the site.
- Writing on BBB (a review, a complaint, a quote request, an account): the plugin only reads search results. The CLI never sends `PATCH /*`; the user does it on the site.
- Writing on BBB (a review, a complaint, a quote request, an account): the plugin only reads search results. The CLI never sends `DELETE /*`; the user does it on the site.
<!-- never:end -->
