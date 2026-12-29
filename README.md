# bbb

Search Better Business Bureau (BBB) businesses in the US and Canada by keyword and place: rating, accreditation, categories, phones and address.

A plugin for coding agents (Claude Code, Cursor, Codex, GitHub Copilot CLI). Each CLI skill in `skills/` wraps one site with a small compiled CLI that your agent runs for you. It notices when the site changes (Drift) and, once you agree, reports it here so it gets fixed.

**Maintainer:** [@hoaj](https://github.com/hoaj). Generated with [site-cli-creator](https://github.com/hoaj/site-cli-creator).

## No agent? Run it on Apify

The same CLI runs as an Apify actor: [BBB Scraper](https://apify.com/hoaj.io/bbb-business-scraper).
Give it trades or business names and cities, ZIP codes or states, or BBB search links, and download every business
as JSON, CSV or Excel, on a schedule or through Apify's API, with no install. It splits large searches to get past
BBB's 225 results. $2.00 per 1,000 businesses.

## What it does

One CLI skill, `bbb`, with one command:

| Command | Does |
|---|---|
| `bbb business search --text <words> [--location <place>] [...]` | BBB's search results for a trade or a business name near a city, ZIP code, state code or Canadian city, 15 a page: name, BBB rating, accreditation, categories, phones, address with coordinates, service areas, local BBB and the profile link. Filters: `--accredited`, `--rating A\|B\|C\|D\|F` (repeatable), `--distance`, `--state`, `--category` (repeatable), `--quote`, `--serves-area`; `--sort`, `--page 1..15` |

BBB shows at most 15 pages (225 businesses) of one search; the output says `capped: true` when it has more, and narrower searches (a ZIP code, `--distance`, `--rating`, `--accredited`, `--sort az` then `za`) reach the rest. Leave `--country` out unless a city name is in both countries (London): BBB works it out, Canada included.

### What it leaves out

- **Profile pages:** details, website, email, owner, years in business, hours, reviews and complaints. BBB's profile pages, `/api/businessprofile/` and its category pages are behind Cloudflare's bot challenge, and this plugin does not get around a challenge (no proxy, no challenge solving, no captcha). It returns each business's profile link for the user to read on bbb.org.
- **The search page** (`/search`): the API its page asks carries the same results.
- **Writes:** reviews, complaints, quote requests and accounts.

### robots.txt

BBB's robots.txt (for every robot, and for AI agents by name) has `Disallow: /*?`, which covers the one call this plugin sends, `GET /api/search?...`. On 2026-12-29 the maintainer decided to build on it anyway ("goahead with BBB anyways. my call"). The decision covers only `/api/search`: every other path robots.txt disallows that a search could lead to is in `site.ts`'s `never` list, which the CLI refuses to send, and the comment above that list records the decision. BBB's terms of use were not reviewed. The CLI sends an honest user-agent (`bbb-plugin (+https://github.com/hoaj/bbb-plugin)`); pace your own calls (one a second is what was measured, with no 429).

## Requirements

- `curl`, which macOS, Linux and Git Bash on Windows already have. The CLI binaries download over HTTPS from this repo's public releases, with no GitHub account.
- [GitHub CLI](https://cli.github.com), logged in (`gh auth login`), only to report a problem with the Feedback skill, or to install from [`hoaj/bbb-plugin`](https://github.com/hoaj/bbb-plugin) if it is private (then you also need read access).
- [Google Chrome](https://www.google.com/chrome/), for CLI skills that sign in to a site, have write commands, or send requests from or read the site's pages in Chrome. The skill tells you when it needs it.
- macOS (Apple silicon or Intel), Linux (x64 or arm64) or Windows x64. On Windows the install step runs in Git Bash.

## Install

This repo is its own plugin marketplace, named `bbb`: add the marketplace, then install the plugin from it.

### Claude Code

```
/plugin marketplace add hoaj/bbb-plugin
/plugin install bbb@bbb
```

### Cursor

Settings → Plugins → Add marketplace → `hoaj/bbb-plugin`, then install **bbb**.

### Codex

```
codex plugin marketplace add hoaj/bbb-plugin
codex plugin install bbb
```

### GitHub Copilot CLI

```
copilot plugin marketplace add hoaj/bbb-plugin
copilot plugin install bbb@bbb
```

There is no setup step. The first time your agent uses a CLI skill, it runs that skill's `install.sh`, which downloads the binary matching the skill's version into the skill's `bin/` folder. Skills that need a login open Chrome once for you to sign in.

### Any MCP client (Claude Desktop, Cursor, …)

Every CLI skill's binary is also an MCP server: `skills/<skill>/bin/<skill> mcp` serves the same Tasks as tools over stdio, with the same login, Drift checks and dry runs for writes. Clone this repo, get the binary once with `bash skills/<skill>/install.sh`, then add it to your client:

```json
{ "mcpServers": { "<skill>": { "command": "/path/to/bbb/skills/<skill>/bin/<skill>", "args": ["mcp"] } } }
```

Claude Code: `claude mcp add <skill> -- /path/to/bbb/skills/<skill>/bin/<skill> mcp` (the plugin above is the better fit there: it also brings the skills' guidance). Your session stays on your machine, in the same state dir the CLI uses.

### Remote mode (claude.ai and the phone)

To use a CLI skill from claude.ai or your phone, it has to run on a server you control. Ask your agent to deploy it: the `bbb-deploy` skill walks through Railway, one server per CLI skill. You choose an Owner password that signs your clients in (the skill can generate one), give the server your Session on its Setup page (`/setup`), and add the server's `/mcp` address as a custom connector. It is for your own account only. A connector added in claude.ai also shows up in Claude Code; if you run the CLI skill's local `mcp` there too, turn the claude.ai one off with `/mcp`, or all claude.ai connectors with `"disableClaudeAiConnectors": true` in `~/.claude/settings.json`.

## Update

Update the plugin in your agent's plugin manager (Claude Code: `/plugin update bbb`). A new version lands in a new folder, so the agent downloads the matching binary on first use. Right after a release, the binary can take a few minutes to build; `install.sh` says so when it is not there yet.

## Report a problem

Ask your agent to "report this". The `bbb-feedback` skill drafts a GitHub issue on `hoaj/bbb-plugin` from the CLI's error output (shapes and type names, never your data), shows it to you, and files it only when you say yes. It also files requests for things the plugin cannot do yet.

To check whether the site changed or the problem is on your side, ask your agent to run the skill's `check` command.

## Maintaining

Changes are made with the site-cli-creator generator (`add-skill`, `add-task`, `fix`). Every change to what is released bumps the version (`bun run bump <patch|minor|major>`); merging it to `main` builds and publishes the release.

### Daily drift check

`.github/workflows/drift-check.yml` runs every CLI skill's read-only `check` against its site each morning (and on demand: `gh workflow run drift-check.yml`), with the released binary. Drift opens an issue titled with its Fingerprint and labelled `drift`, the same issue a user's report would file, for `fix`; a failing check opens a `bug`, and an expired CI session a `ci-session` issue.

Every CLI skill is in it unless its `site.ts` says `dailyCheck: false` (the answer you gave when it was added; change it there and bump to change it). A skill with a login is checked only with a CI session stored as the secret `SESSION_<PLUGIN>_<SKILL>` (upper case, `-` as `_`), which `drift-check.yml` passes to the check by name (`add-skill` writes the line; a login skill without one turns the run red); until then it is skipped with a notice. Make it with a sign-in of its own, never a copy of your own `session.json` (the two would share a refresh token, and whichever renews first spends the other's):

```sh
(cd skills/<skill> && export SITE_CLI_HOME="$(mktemp -d)" && bin/<skill> login && gh secret set SESSION_<PLUGIN>_<SKILL> --repo hoaj/bbb-plugin < "$SITE_CLI_HOME/session.json"; rm -rf "$SITE_CLI_HOME")
```

A site whose sign-in lasts only hours, or that rotates its refresh token on every renewal, needs this again when the check opens a `ci-session` issue.

A CI login with several accounts is checked for the one in the secret `ACCOUNT_<PLUGIN>_<SKILL>` (an id as `--account` takes it); without it, `check` stops at the account choice and the run opens a `check: … (input)` issue.

A site that shows signed-out visitors its sign-in page now and then (`signInWall` in `site.ts`) is only in the run's summary on such a day; when the check has seen that page on every run for a day, it opens a `check: … (sign-in-wall)` issue: the site may now want a sign-in for that content. A site whose Imunify360 refuses the runner's address is handled the same way, but opens its `check: … (blocked)` issue only after three days.

A run that could not check a skill at all (no released binary to install, a crash) is red, so GitHub tells you. GitHub turns a scheduled workflow off after 60 days with no activity in the repo; turn it back on with `gh workflow enable drift-check.yml --repo hoaj/bbb-plugin`.
