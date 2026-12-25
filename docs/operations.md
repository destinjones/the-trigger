# Operations

How the site updates itself, how to tell when it has stopped, and how to undo a bad day.

## The daily loop

1. `snapshot.yml` runs at 14:15 UTC (GitHub often starts scheduled jobs late). It pulls every source, scores the day, logs the projection, and checks the result (`validate-data`, `audit-chain`, build, `check-site`). Only if every check passes does it commit `data/YYYY-MM-DD.json`.
2. `deploy.yml` starts when `snapshot.yml` finishes successfully, builds the site, checks it again, deploys to GitHub Pages (and Cloudflare Pages when its secrets are set), then the `smoke` job fetches the live site and confirms it serves the new snapshot.
3. One failing source does not fail the run. Its last values are carried forward marked stale, and the `pipeline-health` issue lists it.

## Knowing when it has stopped

- `pipeline-health` issue: opened or updated by every snapshot run that has something to report (failed or skipped sources, curated files near expiry). Closes itself on a clean run.
- `pipeline-dead` issue: opened by `watchdog.yml`, which runs every six hours on its own schedule, when the newest snapshot is more than two days old. Closes itself when a fresh one lands.
- The site shows a "Stale" banner when the snapshot it renders is more than two days older than the reader's clock.
- Optional, outside GitHub: an uptime monitor (UptimeRobot, Better Stack) on `https://destinjones.github.io/the-trigger/api/latest.json` with a keyword check for the expected date catches the case where GitHub Actions itself stops scheduling.

GitHub disables scheduled workflows after 60 days without repository activity. The daily commits count as activity; a long run of failed days does not. If the schedule is disabled, re-enable it from the workflow's page in the Actions tab.

## Running a day by hand

Actions, `snapshot`, "Run workflow". Leave the date blank for today. A past date writes that day's file from today's upstream data, so prefer leaving gaps over backfilling.

## Rolling back a bad deploy

Past snapshots are never rewritten (CLAUDE.md, non-negotiable 2), so a rollback is never a `git revert` of a data commit.

1. Put the last good site back: Actions, `deploy`, "Run workflow", with `ref` set to the last good commit SHA. For Cloudflare, "Rollback to this deployment" in the Pages dashboard is instant.
2. Fix the cause on `main` in a pull request.
3. Publish a correction for the bad day as a new revision: Actions, `snapshot`, "Run workflow" with that date, or locally `pnpm snapshot -- --date D --revise` and commit the result on its own.
4. The next scheduled deploy builds `main` again.

## Custom domain

1. Buy the domain and add the DNS records GitHub lists under "Managing a custom domain for your GitHub Pages site".
2. In the repository, Settings, Pages, enter the domain and turn on "Enforce HTTPS".
3. Settings, Secrets and variables, Actions, Variables: set `SITE_URL` to `https://<domain>` and `BASE_PATH` to `/`.
4. Run the `deploy` workflow. Its smoke job checks the new address.
5. Update the links in README.md and `.github/ISSUE_TEMPLATE/config.yml`.

## Keys and signups

| Setting | Kind | What it turns on |
|---|---|---|
| `LEGISCAN_API_KEY` | secret | State bill count |
| `SEC_USER_AGENT` (`the-trigger you@domain`) | secret | Company filings. The address is sent to the SEC with each request |
| `CONGRESS_API_KEY` | secret | Avoids the shared key's rate limit |
| `ALERT_SIGNUP_URL` | variable | An email signup link on /bills. Point the mail service's RSS feature at `/alerts.xml` |
