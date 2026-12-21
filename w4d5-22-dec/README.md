# Week 4, Day 5 (22 Dec): Capstone: ship and retro

## Assignment

> **Build:** Approved PR and a 15-minute demo. Hand in the PR link. Before the demo, write five lines on how your merged change reaches production: the CI job, the build command, where the files are served from, their cache headers, and how to roll back.

Self-check: what the reviewer flagged that I missed; which comment I pushed back on; what I'll do differently; one ticket I could now pick up alone; why hashed JS can be cached for a year but `index.html` can't; "Failed to fetch dynamically imported module" after a deploy; why an API change ships before the front end.

**PR:** [#1 Sort the cars table by Listed date](https://github.com/FarvaTalib/frontend-6-week-plan/pull/1) (`capstone/sort-by-listed` → `main`), the Day 19 ticket ([W4 D4](../w4d4-22-dec/README.md)): sort the cars table by Listed date.

## The review

The diff went to a second reviewer, who saw only the code and the Week 3 checklist, not my self-review. **2 blocking comments, 9 nits.** What I did with each:

| # | Comment | Kind | What I did |
|---|---|---|---|
| 1 | No index on `cars.created_at`: every page does `SCAN cars` + `USE TEMP B-TREE FOR ORDER BY` | blocking | **Fixed.** `add_index :cars, :created_at`. The plan is now `SCAN cars USING INDEX index_cars_on_created_at`, with and without the make filter |
| 2 | The page test can't fail on ordering: the MSW handler does the sorting itself | blocking | **Half fixed, half pushed back.** Added a mock-ordering test, which fails when the descending comparator is reversed. The Rails request test I pushed back on (below) |
| 3 | The page reset isn't tested | nit | **Fixed.** The test starts at `?page=2` and expects `?sort=created_at-desc` with no `page` |
| 4 | Row order checked after one click only | nit | **Fixed.** Both clicks check the first row and `aria-sort` |
| 5 | The viewer/Actions assertion doesn't belong in a sort test | nit | **Fixed.** Removed |
| 6 | `matchMedia` stub lacks `onchange`/`dispatchEvent`; jsdom prints `getComputedStyle` noise | nit | **Left.** antd's table only adds and removes listeners, and the noise was there before this PR |
| 7 | `localeCompare` is slow over 5,000 rows; use `<` / `>` | nit | **Pushed back** (below) |
| 8 | The mock data and Rails seeds list cars in opposite orders | nit | **Documented** in the PR description. Flipping the mock would change the Day 17 demo |
| 9 | A date column should sort newest first on the first click | nit | **Fixed.** `sortDirections: ['descend', 'ascend']` |
| 10 | `toSortOrder` showed "descending" for any unknown direction | nit (existing) | **Fixed.** It had come up in my self-review too |
| 11 | Third click (clearing the sort) not covered | nit | **Left.** That's antd's behaviour, and `handleTableChange` handles it the same way for every column |

### Where I pushed back

- **A Rails request test.** cars-api has no test suite at all. Setting one up (a framework, fixtures, an auth helper) is its own ticket and would hide this change in a big diff. I checked the Rails side with `curl` (ids 5000, 4999, 4998 for descending; 1, 2, 3 ascending; a bad `sort` falls back to id order) and the query plan, put those results in the PR description, and proposed the test-suite ticket instead.
- **`localeCompare`.** I measured it: 1.67 ms against 0.85 ms to sort 5,000 rows. The mock waits 400 ms on every request on purpose, to show loading states, so the saving is invisible. I kept the version that matches the other comparators.

Each one with a reason and an alternative, not ignored.

## The PR description

The full text is in the PR. In short:
- **What:** sort by Listed, newest first.
- **Why:** a Day 17 known limit.
- **How:** the whitelist, the index with the query plan before and after, the column, the mock.
- **Ship order:** backend first.
- **How to test:** four manual steps plus `yarn test` and `yarn lint`.
- **Notes for the reviewer:** the data difference, the test-setup stub, and why there's no Rails spec.

## Demo (about 5 minutes of the 15)

1. **The problem:** Listed column, no arrow; Day 17's known limit.
2. **As Omar (viewer), on page 3:** click Listed. Newest first, `page` gone from the URL, the arrow down.
3. **Click again, then Price, then Back:** the Listed sort returns. Paste the URL in a new tab: same view.
4. **The bad URL** `?sort=created_at-sideways`: no arrow, default order, no error (the bug the self-review found).
5. **The backend:** `EXPLAIN QUERY PLAN` before and after the index, and the tie-break (car 5000 first).
6. **Arabic:** the same sort under "تاريخ الإدراج".

Then questions, and the review table above: what I missed and why.

## How my merged change reaches production (five lines)

1. **CI job:** GitHub's `pages build and deployment` workflow runs on every push to `main`: build 7 s, deploy 10 s, **34 s from push to live**. It runs no lint or tests, so `yarn lint` and `yarn test` run on my machine before I push.
2. **Build command:** `VITE_API_URL= vite build --base /frontend-6-week-plan/<day>/site/ --outDir ../<day>/site`, run locally and committed. The empty `VITE_API_URL` is baked in at build time and selects the mock API.
3. **Served from:** GitHub Pages' CDN (`x-cache: HIT`), the `main` branch root, with `.nojekyll`. Deep links are rescued by a root `404.html` that redirects to the site's `index.html`.
4. **Cache headers (measured):** `Cache-Control: max-age=600` on **everything**, `index.html` and `index-CC97QSSf.js` alike, and Pages doesn't let me change it. So a returning visitor can run the old `index.html` for up to 10 minutes, and hashed files are revalidated every 10 minutes instead of cached for a year.
5. **Rollback:** `git revert` the merge and push. Pages redeploys in about 35 s. Each day's `site/` is a separate, frozen build, so older demos never change.

The Rails half doesn't deploy anywhere: it runs locally. In a real setup the migration and the whitelist would ship first.

## In my work app

From reading its config (I haven't deployed it myself):

- **CI:** pushes to the main release branches and to environment tags (dev, stage, pre-live, live) run a shared organisation workflow that builds a Docker image. The build itself lives in that shared workflow, which I can't read, so the exact command, the hosting and the cache headers are questions for the team. There's also an older script that builds and copies the files to a server by hand.
- **Build-time env:** one build per environment. The environment name decides whether error tracking and source-map upload are on (live only).
- **Hashed files:** `static/js/[name].[hash].js`, which is safe to cache for a year if the host sends the right headers.
- **Chunk load errors are already handled:** on Vite's `vite:preloadError` it reloads the page once (guarded so it can't loop within 10 seconds, and not when offline), and the error boundary skips reporting the error when that reload is already under way.
- **Locally:** a pre-commit hook runs Prettier, ESLint and the house-pattern checks, so lint happens on commit, not in CI.

## Evidence

| Check | Result |
|---|---|
| Tests | 12 pass; the page test fails without `sorter`; the mock test fails with the comparator reversed |
| Lint | oxlint clean |
| Rails | Orders and fallback above; query plan before/after the index |
| Browser, against Rails | First click: `?sort=created_at-desc`, `aria-sort="descending"`, car 5000 first, `page=3` dropped; bad value: no arrow, car 1 first |
| Pages | `pages build and deployment`: 34 s; `cache-control: max-age=600` on HTML and JS; a missing chunk returns the 404 page as `text/html` |

### Known limits

- **"Approved" here means a second reviewer's comments addressed.** The course repo has no other people to approve or merge, so I merge it myself after the review.
- **No Rails tests.** Proposed as a separate ticket.
- **Pages can't do immutable caching.** A host where I control headers (S3 with CloudFront, Netlify) would send a year for `assets/*` and `no-cache` for `index.html`.
- The course app is one bundle with no lazy routes, so it can't get a chunk load error. A missing file would come back as the HTML 404 page.

## Self-check

**1. What did the reviewer flag that you missed, and why?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The missing index, and a test that couldn't fail on ordering. I missed the index because on 5,000 rows the sort took milliseconds, so speed gave me no signal, and my checklist said "re-renders", which I read as front-end only. Now I look at the query plan for any new `ORDER BY` or `WHERE`. I missed the test because it went green and I didn't ask what would make it red: the MSW handler did the sorting, so the test only proved the table renders what it's given.

</details>

**2. Which review comment did you push back on, and how?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The Rails request test: cars-api has no test suite, setting one up is its own ticket, and I attached the `curl` and query-plan results instead. And `localeCompare`: I measured 1.67 ms against 0.85 ms per 5,000-row sort, inside a mock that waits 400 ms on purpose. Each one with a reason and an alternative.

</details>

**3. What will you do differently on your next FE ticket?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Check every new test by breaking the code it covers before I trust it. Look at the query plan whenever the API change adds a sort or filter. And check the real data for ties and nulls, not just the logic: the tie-break bug only showed up on bulk-inserted rows.

</details>

**4. Name one FE ticket you could now pick up alone.**

<details markdown="1">
<summary markdown="span">Answer</summary>

In the work app: fix the error reports that attach their request details to the wrong event. It's a two-line change in one service file, verifiable in the error tracker's event view, with no backend change. Second choice: the date formatted in the browser's timezone because of a prop-name typo.

</details>

**5. Why can hashed JS files be cached for a year while `index.html` must not be?**

<details markdown="1">
<summary markdown="span">Answer</summary>

A hashed file's name changes whenever its content does, so a cached copy can never be stale: a new build means new URLs. `index.html` keeps its URL and is what points at the current hashes, so the browser has to revalidate it on every load (`no-cache`), or users keep loading old code. Swap the two and users either run old code for days or get a new `index.html` that points at files the CDN doesn't have yet.

</details>

**6. Right after a deploy, a user gets "Failed to fetch dynamically imported module". What happened, and how do you handle it?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Their tab loaded the old build, and navigating asked for a lazy chunk that the new deploy removed. Keep the previous build's assets on the host for a while, and on `vite:preloadError` reload the page once (with a guard against loops) so the tab picks up the new `index.html`. Don't report it as a bug while that reload is under way. The work app already does the reload and the reporting guard.

</details>

**7. Why does an API change usually ship before the frontend that uses it?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The two deploy separately, so for a few minutes either can run against the other's old version. An old front end ignores an API that only *adds* something; a new front end against an old API breaks. Here: the new table on the old API would show the Listed arrow while Rails silently fell back to id order. So ship the API first, keep it backward compatible (add, don't rename or remove), then ship the front end.

</details>

## Retro

- **Went well:** reusing the page's own sort pattern kept the change to about 20 lines of app code. The self-review caught two real bugs before anyone else saw the diff.
- **Didn't:** I trusted a green test without breaking the code first, and checked the logic but not the cost.
- **Next time:** break each test before trusting it, read the query plan, look at the real data, and write the PR description before asking for review. Writing it surfaced the ship-order note.
