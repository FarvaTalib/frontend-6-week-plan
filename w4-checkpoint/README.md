# Week 4 checkpoint: Unseen task in your web app

Covers Lessons 16–20 (end of Week 4). Part A: explain the capstone PR line by line, then five oral questions from any week's self-check (pass = 4 of 5). Part B: a 90-minute practical on a small task I hadn't seen.

## Hand in

- **Practical:** [PR #2, Filter the cars table by body type](https://github.com/FarvaTalib/frontend-6-week-plan/pull/2) (branch `checkpoint/body-filter`). It's stacked on the capstone PR [#1](https://github.com/FarvaTalib/frontend-6-week-plan/pull/1), which merges first.
- **Test answers:** [below](#part-a-the-test)

The checkpoint is meant for the work app, with a reviewer picking the task. That part is private. Here I did the same exercise in the course app and picked the task from the lesson's own examples ("adding a filter … to an existing list page"), so it wasn't really unseen: I chose it myself. The questions below are ones I picked from the self-checks, answered from memory, as reference answers to revise from.

## Part B: the practical

**Task:** add a Body type filter to `/cars/table`.

| Side | Change |
|---|---|
| Rails | `CarsController#index`: `where(body: params[:body])` when present |
| React | A Body `Select` next to Make; `body` read from the URL, passed to `useCarList`, stored in the slice's `filters` and sent as a query param; strings in English and Arabic |
| Mock | `body` added to the cars table's `filters` |
| Test | "filters by body from the URL, survives a reload and resets the page" |

**Following the page's pattern:** it's the Make filter again: the same `Select` props, the same `updateParams({ …, page: 1 })`, the same path through `useCarList` → `listParamsChanged` → `fetchCars`. The one difference is deliberate: Make needs `GET /cars/makes` because makes vary, but body types are a fixed list that both sides already define (`Car::BODIES` in Rails, `BODIES` in `carSchema.js`, used by the car form), so the filter reuses that list.

### Done means: checklist

| Requirement | How | Checked |
|---|---|---|
| Follows the page's existing pattern | A copy of the Make filter (above) | Diff: 57 lines added, 8 removed, mostly mirrored lines |
| Filter state lives in the URL and survives a refresh | `searchParams.get('body')`; `updateParams` writes it | Browser: `?make=Kia&body=Sedan`, reloaded: both selects and 265 Kia Sedans came back. Test starts from `?body=SUV&page=2` |
| Works against the local backend, no console errors | Rails filters with `where(body:)` | `GET /cars?make=Kia&body=Sedan&page=1&per_page=5` → 200; console on that page load: no errors |
| Lint passes; PR description explains what changed and how to test | oxlint; the description has What, How, five test steps, and the checks | oxlint clean; 13 tests pass; the new test fails with `body` removed from the hook |

**Also checked:** choosing a body resets the page (`?make=Kia&page=2` → `?make=Kia&body=Sedan`). `?body=Truck` shows "No data" with "Truck" in the select, so it can be cleared. The card list at `/cars` is unaffected.

### Known limits

- Body names aren't translated (nor are they anywhere else in the app). The label and placeholder are.
- No index on `body`. With three or five values it's a poor index anyway; the make filter has none either.
- Stacked on PR #1, which has to merge first.

## Part A: the test

### The capstone PR, line by line (summary)

[PR #1](https://github.com/FarvaTalib/frontend-6-week-plan/pull/1), "Sort the cars table by Listed date":
- **`cars_controller.rb`:** two `SORTS` entries. `created_at-desc` breaks ties by `id` descending, because the bulk import gave thousands of cars one timestamp and `id` is insertion order. The whitelist means `sort` never reaches SQL as text.
- **The migration:** `add_index :cars, :created_at` takes the plan from `SCAN cars` + `USE TEMP B-TREE FOR ORDER BY` to `SCAN cars USING INDEX`. The reviewer caught it; I hadn't looked at the plan.
- **`CarsTablePage.jsx`:** `toSortOrder` maps only `asc`/`desc` and returns `null` otherwise, so a stale URL shows no arrow. The column gets `sorter: true`, `sortDirections: ['descend', 'ascend']` (newest first on the first click) and a controlled `sortOrder` from the URL.
- **`mockAdapter.js`:** the same two comparators, so the demo site behaves like Rails.
- **Tests:** the page test checks the URL, the page reset, the row order and `aria-sort` for both clicks. The mock test checks both orders. The `matchMedia` stub exists because jsdom has none and antd's table needs it.

### Oral questions

**1. (Week 3) Two requests get a 401 at the same time. How does the client avoid refreshing the token twice?**

One shared promise: the first 401 starts `POST /session/refresh` and stores the promise. Later 401s await the same promise, then each replays its request once with the new token. If the refresh fails, the session ends and the user goes to `/login`. Week 4 added a second layer: refresh tokens rotate, so two *tabs* refreshing at once used to sign one out. Now the refresh runs inside `navigator.locks.request`, so tabs take turns and the second reads the token the first saved.

**2. (Lesson 16) `VITE_API_URL` is set in `.env.api` and also in the shell. Which wins, and why does it matter?**

The shell. Vite never overwrites a variable that's already in `process.env`, so an exported value beats every `.env*` file, including the mode file. It matters because a stale `export` in your terminal silently points the app at the wrong API. It's also baked in at build time, so it must never hold a secret.

**3. (Lesson 17) Which permission check guards a page in the web app, and which in the backend?**

In the course app: `ProtectedRoute` (signed in) and `RequireAdmin` / `isAdmin` for edits; in Rails, `authenticate!` (401) and `require_admin!` (403). The front end only hides things; the backend enforces them. Every front-end gate needs a backend twin, or a `curl` gets past it.

**4. (Lesson 18) How is a socket subscription cleaned up when its component unmounts?**

The effect returns the cleanup. For socket.io: `socket.off('event', sameHandler)`, plus `socket.disconnect()` if the component owns the connection, with `autoConnect: false` so importing doesn't connect. For my Action Cable table: `return subscribeToCarChanges(...)`, whose return value calls `subscription.unsubscribe()`. Rails logged `CarsChannel stopped streaming from cars` when I left the page.

**5. (Lesson 20) Why can hashed JS be cached for a year while `index.html` can't?**

A hashed file's name changes with its content, so a cached copy can never be stale: `public, max-age=31536000, immutable`. `index.html` keeps its URL and points at the current hashes, so it needs `no-cache` (revalidated every load). GitHub Pages can't do this; it sends `max-age=600` on everything, so an old `index.html` can live for 10 minutes.

## Notes and questions

- 90 minutes was plenty because the page already had a filter to copy. The time went on checking: the test that fails without the change, the reload, the console, the invalid value.
- For the real checkpoint, ask the reviewer to pick a task on a work-app list page I haven't traced. That's the version that tests whether I can find the pattern myself.
