# Changelog

Changes to the code, the model and the site. Data changes are not listed here: every snapshot is its own commit in [`data/`](data), and the weekly [log](https://destinjones.github.io/the-trigger/log) describes what moved. Weight changes are also recorded, with their reasons, in [WEIGHTS.md](WEIGHTS.md).

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions follow [Semantic Versioning](https://semver.org/), where a change to the weights or the projection formula is a minor version.

## [Unreleased]

### Bills, sharing and alerts
- `/bills`: each watched bill, when it lapses with its Congress, and the bill that brings it back (`reintroduces` in `sources/watchlist.yaml`).
- The snapshot job reads newly updated bills and opens one `new-bill` issue for each title that looks like a dividend bill. It never changes the score by itself.
- `/alerts.xml`: an entry only when a bill, the score, the projected date or the weights change. Set the `ALERT_SIGNUP_URL` repository variable to link an email signup.
- A result card on `/calculator` that can be shared or downloaded, and household size in the link.
- `SITE_URL` and `BASE_PATH` repository variables move the site to a custom domain.
- Challenger figures through November 2026, and `pnpm health` warns when a monthly report is out and not recorded.

### Model
- Weights v3 is the default. Same weights as v2; confidence now counts sources skipped for a missing key as missing data. Confidence on current inputs goes from 64% to 55%; readiness and the projected date are unchanged. See [WEIGHTS.md](WEIGHTS.md).
- `pnpm snapshot` defaults to the newest `index/weights.v*.yaml` instead of a version named in code, and accepts the documented `pnpm snapshot -- --flag` form (the `--` used to be rejected).

### Added
- A floating "How it works" guide on wide screens, a score breakdown, a history slider over every snapshot, guess-then-reveal questions on `/learn`, and effect bars on `/what-would-move-it`.
- New color scheme (violet accent on navy), larger type, rounded surfaces, two-column `/play`, and keyboard, narrow-screen and no-JavaScript fixes.
- `/learn`: plain-language lessons, a history timeline from 1797, a quiz, a searchable glossary and a lessons-read count kept in the browser. Content and sources are in `web/src/content/learn.yaml`.
- `/play`: move any scored input, or apply an event, and see readiness and the projected date rescored in the browser by the same model as the daily run. Changes are shareable as a link.
- Tracker: a three-point primer, a plain question under each sub-index, and a "What is this?" note with a 0 to 100 scale on each input.
- Calculator: build your own fund (size, payout rate, household).
- `/data` page and static JSON endpoints: `/api/latest.json` (newest snapshot) and `/api/history.json` (one row per day). Dataset metadata (schema.org) for search engines.
- `sitemap.xml`, `robots.txt`, a 404 page, a skip-to-content link and visible keyboard focus.
- Pipeline health report (`pnpm health`). After every snapshot run the workflow opens or updates one `pipeline-health` issue listing failed or skipped sources, curated files within 14 days of expiring, and a stalled daily job, and closes it when a run is clean.
- `astro check` in `pnpm typecheck`, so the site's TypeScript is checked in CI, not only the model and sources.
- Lint rules that keep sources on `ctx.http` and `ctx.today`, and keep `new Date()` out of the model.
- CHANGELOG.md, SECURITY.md, CODE_OF_CONDUCT.md, CITATION.cff, issue forms, a pull request template and Dependabot.
- `schema/snapshot.schema.json` and `schemaVersion` (1) in each new snapshot. `/data` links the schema instead of the TypeScript types. Files written before this have no `schemaVersion` and are version 0, with the same fields.
- `pnpm validate-data`: every file in `data/` against the schema rules (required keys, ISO dates, https links, sub-indices 0 to 100, no NaN). With `--against REF`, a changed file must bump its revision. `pnpm snapshot` runs the same checks before it writes.
- `pnpm audit-chain`: each snapshot against the one before it. A stale value must equal the previous day's, and every metric of a failed source must be stale.
- `/history`: readiness and the projected date with its band for every day, weights-version changes and stale days marked, and a table of every day with how far the projection moved. Drawn at build time as SVG; nothing hydrates.
- `/snapshot/<date>`: one page per committed file, rendering that day exactly with every input and its source, revision, weights and schema version, and links to the raw file and its git history. `check-site` checks each page against its own file.
- `/glossary`: every snapshot field and site term, with the code that computes it. A test fails when a schema field has no entry.
- `/.well-known/security.txt`; `pnpm health` warns 30 days before it expires.
- `pnpm replay-check` in CI: every committed snapshot, rescored from its own inputs with its own weights version, must reproduce its published numbers (all 37 do), and each cassette must replay to the values pinned in `fixtures/cassettes/<date>.expected.json`. A parser change that moves a recorded value updates the pinned file in the same pull request.
- `pnpm a11y` in CI: axe over every page, failing on serious or critical WCAG A/AA violations.
- `watchdog.yml`: every six hours, opens a `pipeline-dead` issue when the newest snapshot is more than two days old and closes it when a fresh one lands. It runs on its own schedule, so it catches the case the snapshot job cannot report: the snapshot job not committing at all.
- A "Stale" banner on every page when the snapshot shown is more than two days older than the reader's clock.
- A `smoke` job at the end of `deploy.yml` that fetches the live site and `/api/latest.json` and checks they serve the snapshot just built.
- `docs/operations.md`: the daily loop, how a stall is reported, running a day by hand, and rollback. `deploy.yml` takes a `ref` input for rolling back to a known good commit.
- `.github/CODEOWNERS` for `index/`, `sources/`, `schema/` and `.github/`.
- Tests for the snapshot runner: failure isolation, timeouts, skipped sources, carry-forward, validation and revision rules.

### Fixed
- The daily snapshot failed every day from 2026-11-20: the scorecard skipped logging a projection that moved by days within the same months, and `check-site` then rejected the ledger for not matching to the day. Both now compare windows by month, so the site updates again.
- The runner accepted `http://` source links (and `https://` with no host). It now requires an `https` link, as CLAUDE.md always said.
- The snapshot job's commits were never checked before they were published: they use `GITHUB_TOKEN`, which triggers no workflow, so CI did not run on them. The job now runs lint, typecheck, `validate-data`, `audit-chain`, build and `check-site` before it commits. CI runs the data checks on every pull request, and a new `data` workflow covers hand-made pushes to `data/`.

### Changed
- The sitemap lists the new pages and every archive day. Archive pages carry their own date as `lastmod`; reference pages carry the date the current weights version took effect, instead of every page claiming to change daily.
- The Cloudflare Pages build is checked with `check-site` before it deploys; before, only the GitHub Pages build was checked.
- Purity lint for `index/` also blocks `Date()`, `globalThis.Date`, `performance`, `process`, `crypto`, `node:` and other I/O imports, and dynamic `import()`. `sources/` also blocks `Date()` and `performance`. Best effort: aliasing is not caught.
- `/log` is daily: one entry per snapshot against the day before, quiet days included and marked. RSS stays a weekly digest.
- The Kalshi metric is labelled "Market odds of tariff-funded household checks", which is what that market asks. It was labelled as if it priced a federal dividend.
- Fonts are self-hosted (IBM Plex, latin subset, weights 400 and 500). Pages make no third-party requests.
- Label text uses `--mut` instead of `--dim`, which was 2.1:1 against the background. All text now meets WCAG AA contrast; `--dim` remains for rules, ticks and disabled controls.
- Wide tables on `/method` and the tracker scroll inside their panel on phones instead of widening the page.

### Fixed
- The ledger's `Prediction` type on the site was missing `kind`, `window` and `revision`; the site now imports the scorecard's type.

## [0.1.0] - 2026-10-15

First public version.

- Six-sub-index readiness score, projection with band and confidence, weights v1 and v2 in versioned YAML ([WEIGHTS.md](WEIGHTS.md)).
- Sources: BLS, Congress.gov, FRED, Federal Register, guaranteed-income pilots, national polling, LegiScan, SEC EDGAR (capex vs headcount from 10-Ks, one throttled client), corporate equity proposals, Challenger AI-attributed layoffs, Kalshi. GovTrack retired after returning 502 throughout.
- Daily snapshot job, git as the database, revisions instead of rewrites, record and replay of upstream responses.
- Prediction ledger and generated SCOREBOARD.md; the dial and the ledger share one projection and the build fails if they disagree.
- Site: tracker with dial and gap chart, "what you'd get" calculator, "what would move it", weekly log with RSS, embeddable badge, generated share card, method page.

[Unreleased]: https://github.com/destinjones/the-trigger/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/destinjones/the-trigger/commits/v0.1.0
