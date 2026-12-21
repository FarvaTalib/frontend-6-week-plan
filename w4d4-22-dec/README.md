# Week 4, Day 4 (22 Dec): Capstone: build

## Assignment

> **Build:** Working change on a branch, self-reviewed against the Week 3 checklist (states, URL, permissions, re-renders). Hand in the branch link.

Self-check: the closest existing page and what I reused; the loading, error and empty states; the permission that gates the change on each side; how QA tests it in five steps.

**Branch:** [`capstone/sort-by-listed`](https://github.com/FarvaTalib/frontend-6-week-plan/tree/capstone/sort-by-listed), now [PR #1](https://github.com/FarvaTalib/frontend-6-week-plan/pull/1)

The capstone is meant to be a real ticket in the app I work on, picked with a reviewer. That part is private, so I did the same exercise end to end in the course app, with a full-stack ticket, and wrote up the work-app side in general terms ([In my work app](#in-my-work-app)). Day 20 ([W4 D5](../w4d5-22-dec/README.md)) has the review, the PR and how it ships.

## The ticket

> **Sort the cars table by Listed date.** Admins and viewers can sort `/cars/table` by the Listed column, newest first on the first click. The sort lives in the URL like the other sorts.

It was a known limit I left on Day 17, when I added the Listed column. It's small and full-stack: a whitelist entry and an index in Rails, a column change and the mock in React.

## The closest page, and what I reused

The table already sorts by price and mileage, so the house pattern is right there on the same page:

| Reused | Where |
|---|---|
| `sorter: true` + `sortOrder` from the URL (a controlled sort) | The Price and Mileage columns |
| `handleTableChange` → `updateParams({ sort, page: 1 })` | Unchanged: it already builds `<column key>-<asc|desc>` |
| The `SORTS` whitelist (`SORTS.fetch(params[:sort], :id)`) | `CarsController`: two new entries |
| The mock's `sorts` table | `mockAdapter.js`: two new comparators |
| Test helpers: `renderRoutes`, MSW `server.use`, the `CurrentUserContext` wrapper | `src/test/`, `ProtectedRoute.test.jsx` |

No new component, hook, slice field or route. The slice, hook and API client pass `sort` through as they are.

## The change

| Side | Change |
|---|---|
| Rails | `SORTS` += `created_at-asc` (`created_at, id` ascending) and `created_at-desc` (`created_at, id` **both descending**) |
| Rails | Migration: `add_index :cars, :created_at` |
| React | Listed column: `sorter`, `sortOrder`, `sortDirections: ['descend', 'ascend']` |
| React | `toSortOrder` returns `null` for a direction it doesn't know |
| Mock | The same two orders |
| Tests | A page test (URL, page reset, row order, `aria-sort`, request params); a mock-ordering test; a `matchMedia` stub in the test setup (jsdom has none and antd's table needs it) |

## Self-review against the Week 3 checklist

I read my own diff before asking anyone. What I checked, and what I found:

| Checklist item | What I checked | Result |
|---|---|---|
| **States** | Loading, error and empty with the new sort | Unchanged code paths: the table's `loading`, the Alert with "Try again", and antd's empty state. A sort that matches nothing can't happen, because sorting doesn't filter |
| **URL** | Back/forward, refresh, a shared link, page reset, a bad value | All work. Sorting from `?page=3` drops `page`. **Found:** `?sort=created_at-sideways` showed a "descending" arrow while Rails used id order. Fixed in `toSortOrder` |
| **Permissions** | What the change exposes | Nothing new: `created_at` was already in the JSON for every signed-in user, and `SORTS.fetch` is a whitelist, so `sort` never reaches SQL as text |
| **Re-renders** | Extra renders or requests | One request per click, as for the other sorts. **Found later in review:** the database cost, which I hadn't checked (Day 20) |
| **Data** | The real order on 5,000 cars | **Found:** the bulk insert gave thousands of cars the same timestamp (13 distinct values in the first 50 rows). Breaking ties by `id` ascending put the *oldest*-inserted first under "newest first". For a date, `id` is insertion order, so the descending sort now breaks ties by `id` descending: car 5000 first |

**Tests:** I checked the page test fails without the feature: with the column's `sorter` removed, it fails on the URL assertion. The mock test fails when the descending comparator is reversed. It *doesn't* catch a wrong tie-break, because the mock's cars are an hour apart and never tie, so I don't claim it does.

## Loading, error and empty states

| State | What the user sees |
|---|---|
| Loading | The table keeps the current rows with antd's spinner over them; the header already shows the new arrow |
| Error | The red Alert with the reason and "Try again"; the URL keeps the sort, so the retry uses it |
| Empty | antd's "No data", only when the search or make filter matches nothing (sorting never empties the list) |

## Permission gates

| | Web app | Rails |
|---|---|---|
| The page | `ProtectedRoute`: signed in | `authenticate!`: 401 |
| Sorting | Any signed-in user, viewer included (the test runs as a viewer) | Same; `SORTS` is a whitelist |
| Quick edit (unchanged) | `isAdmin &&` the Actions column | `require_admin!`: 403 |

## How QA would test it

1. Sign in as Omar (viewer), open **Cars → Table**, go to page 3.
2. Click **Listed**: the arrow points down, the URL shows `sort=created_at-desc` with no `page`, and the newest cars come first.
3. Click **Listed** again: the arrow points up, the oldest cars come first. Click Price, then Back: the Listed sort comes back.
4. Copy the URL into a new tab: same order and arrow. Edit it to `sort=created_at-sideways`: no arrow, default order, no error.
5. Switch to العربية: the column reads "تاريخ الإدراج" and sorts the same way.

## In my work app

The general shape of a capstone ticket there, from what I've traced on Days 16 to 18:

- **Candidate tickets I could take on myself** are small front-end bugs found while tracing: a prop-name typo that formats one date in the browser's timezone, error reports that attach their request details to the wrong event, and a realtime listener that's never removed.
- **The house pattern is enforced, not just suggested.** A pre-commit hook runs Prettier and ESLint on staged files, blocks direct commits to the main branches, and rejects new code that uses the legacy patterns: relative imports, `connect()`, the old date library, old UI libraries, raw axios outside the API helper. Copying the nearest *newest* page avoids most of that.
- **Permissions have two front-end layers**: a route guard by resource and action, and per-column permissions. A new column or sort needs its column entry and role grants on the backend too.
- **There's no front-end test runner**, by decision, so QA steps and a manual checklist carry more weight than they do here.

## Self-check

**1. Which existing page is closest to your ticket, and what are you reusing from it?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The same page: the cars table's Price and Mileage columns. I reused their controlled sort (`sorter` + `sortOrder` from the URL), the existing `handleTableChange` that writes `sort` and resets `page`, the Rails `SORTS` whitelist, the mock's `sorts` table and the test helpers. Nothing new in the slice, hook, client or routes.

</details>

**2. What are the loading, error and empty states of your change?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Loading: the current rows stay, with the table's spinner, and the header already shows the new arrow. Error: the Alert with the reason and "Try again", and the sort stays in the URL for the retry. Empty: antd's "No data", only from the search or make filter, since sorting never removes rows.

</details>

**3. Which permission gates your change, in the web app and in the backend?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Signed in, nothing more: `ProtectedRoute` in the app, `authenticate!` (401) in Rails. Viewers can sort too. The field was already visible to them, and `sort` only picks from the `SORTS` whitelist, so no input reaches SQL. Quick edit stays admin-only on both sides.

</details>

**4. How would QA test your change in five steps?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The five steps above: as a viewer on page 3, click Listed (newest first, `page` dropped); click again (oldest first) and check Back restores the sort; open the URL in a new tab and try a bad `sort` value; repeat in Arabic.

</details>

## Notes and questions

- The self-review found two real problems (a stale URL value showing the wrong arrow, and the tie-break). The reviewer found two more (Day 20). Reading my own diff "as a reviewer" worked for logic, but not for cost: I never looked at the query plan.
- Ask the team: for the work-app capstone, which of the three candidate bugs would they want first, and who reviews it?
