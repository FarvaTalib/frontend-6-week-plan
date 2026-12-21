# Week 4, Day 2 (20 Dec): Trace a page end to end

## Assignment

> **Build:** A sequence diagram of one request, both halves, reviewed.

Self-check: which component owns the filters and how they reach the API; which Rails action and serializer answer; what changes on each side to add one column; which permission check guards the page on each side.

I traced `/cars/table` in the course app, checked the diagram against a real request, had it reviewed, and then **added a column end to end** to answer the "one column" question by doing it. I also traced one list page in the admin app I work on; that part is private, so here it stays general ([In my work app](#in-my-work-app)).

## The request I traced

`/cars/table?make=Kia&sort=price-asc&page=2`, signed in as Sara, app on `yarn dev:api` (Day 16), Rails on port 4000.

| Where | What I saw |
|---|---|
| Network tab | `POST /session/refresh` (29 ms, restoring the session on load), then `GET /cars/makes` (14 ms) and `GET /cars?make=Kia&sort=price-asc&page=2&per_page=5` (27 ms), the last two together at ~520 ms |
| Rails log | `CarsController#index`, params `make, sort, page, per_page`; `User Load` from `authenticate!`; `SELECT COUNT(*) … WHERE make = 'Kia'` for `Total-Count`; `SELECT … ORDER BY price ASC, id ASC LIMIT 5 OFFSET 5`, which runs inside `serialize` (the relation is lazy); 200 in 12 ms |

## The diagram (after review)

```mermaid
sequenceDiagram
    actor U as User
    participant R as Router (main.jsx)
    participant PR as ProtectedRoute
    participant L as Layout
    participant P as CarsTablePage
    participant H as useCarList
    participant S as carsSlice
    participant AX as api (client.js)
    participant RC as ApplicationController
    participant C as CarsController#index
    participant DB as SQLite

    U->>R: /cars/table?make=Kia&sort=price-asc&page=2
    R->>PR: '/' route element
    PR-->>U: restoring → "Signing you back in…" · signedOut → /login (state.from)
    PR->>L: signedIn
    L->>P: Outlet → cars/table
    P->>P: q, make, sort, page, per_page from useSearchParams
    P->>H: useCarList({ query, make, sort, page, perPage })
    H->>H: debounce q (300 ms)
    H->>S: effect: dispatch(fetchMakes()) once
    H->>S: effect: dispatch(listParamsChanged) + dispatch(fetchCars()), cleanup aborts the previous one
    S->>AX: api.get('/cars', { params, signal })
    AX->>AX: request interceptor: Bearer token (+ delay/fail test params)
    AX->>RC: GET /cars?make=Kia&sort=price-asc&page=2&per_page=5
    RC->>RC: simulate_network (dev only), authenticate!
    RC-->>AX: 401 token_expired / unauthorized
    AX->>AX: response interceptor: one refresh, retry once (endSession if Rails rejects the refresh)
    RC->>C: index
    C->>DB: COUNT(*) → Total-Count header
    C->>DB: SELECT … ORDER BY price, id LIMIT 5 OFFSET 5 (inside serialize)
    C-->>AX: 200 as_json(only: FIELDS) + Total-Count
    AX-->>S: fulfilled { items, total } · or rejectWithValue → state.error
    S-->>H: useSelector(cars, status, error, total, makes)
    H-->>P: { cars, status, error, total, pageCount, makes, retry }
    P-->>U: antd Table + pager · or Alert with "Try again"
```

### The review

I drew the first version from memory, checked it against the request above, then had it read by a second reviewer who saw only the diagram and the code. They were told to check every arrow and report only problems. Five came back for this diagram:

| # | Problem in my first version | Fixed by |
|---|---|---|
| 1 | `ProtectedRoute → page` skipped `Layout`. `ProtectedRoute` wraps `Layout` at `/`, and the page is its child. Its `restoring` and `signedOut` branches were also missing | Added `Layout` and both branches |
| 2 | The hook went straight to the slice, but `q` is debounced (300 ms), both dispatches run in an effect whose cleanup aborts the previous request, and `fetchMakes` fires too | Added all three |
| 3 | The request interceptor (Bearer header, test params) was missing | Added |
| 4 | `simulate_network` runs before `authenticate!` in development | Added |
| 5 | No error path: the 401 refresh-and-retry, `rejectWithValue` → `state.error`, and the page's Alert with retry | Added |

The two halves of the original were right: the same controller, serializer and query, in the same order as the log. What I'd left out was the plumbing between them: the guard, the debounce, the interceptors and the error paths.

## Who owns the filters

**The URL.** `CarsTablePage` reads every filter from `useSearchParams` and writes them back with `setSearchParams` (`updateParams`). There's no filter `useState`. The search box replaces the history entry while you type (`replace: query !== ''`), so Back skips the keystrokes. Changing a filter resets `page` to 1.

How they reach the API: `useCarList` debounces `q`, then `listParamsChanged` copies the filters into the slice, and `fetchCars` reads them from `getState().cars` and passes them as axios `params`. axios builds `?make=Kia&sort=price-asc&page=2&per_page=5`.

## Adding one column: "Listed"

I added a "Listed" (`created_at`) column to the table, both sides.

| Side | File | Change |
|---|---|---|
| Rails | `cars_controller.rb` | `FIELDS` += `created_at`, the "serializer" |
| Front end | `CarsTablePage.jsx` | One column: `{ title: t('car.listed'), dataIndex: 'created_at', render: formatDate }` |
| Front end | `LocaleProvider.jsx` | `formatDate` with `Intl.DateTimeFormat(…, { dateStyle: 'medium', timeZone: 'Asia/Dubai' })`, returning "—" when the value is missing |
| Front end | `i18n/messages.js` | `car.listed`: "Listed" / "تاريخ الإدراج" |
| Mock | `data/bulkCars.js`, `api/mockAdapter.js` | A `created_at` per car, and one for cars created in the mock |
| Unchanged | slice, hook, client | They pass the response through as-is |

**What I checked:**

| Check | Result |
|---|---|
| `GET /cars?make=Kia&per_page=2` with Omar's token | Each car now has `"created_at":"2026-12-18T13:16:33.263Z"` |
| Table, English | Headers `Title … Price, Listed, Actions`; "Dec 18, 2026" |
| Table, Arabic (mock) | `rtl`, header "تاريخ الإدراج", dates like "15‏/12‏/2026" |
| **Front end first, old backend** (I stashed the Rails change) | Every cell shows "—" |
| Same, without the "—" guard | `new Intl.DateTimeFormat(…).format(new Date(undefined))` throws `RangeError: Invalid time value`, and the page would crash |

**Why a fixed timezone:** a date-only column depends on the timezone. `2026-12-14T21:30:00Z` is "Dec 14" in UTC but "Dec 15" in Dubai and in Karachi. Without `timeZone`, two users in different places would see different dates for the same car. The cars are listed in the UAE, so the column uses Dubai time.

**Ship order:** backend first. The extra field is harmless to the old front end; the other order shows dashes (or crashes, without the guard).

All 5,000 local cars were inserted on the same day by `cars:bulk`, so in the Rails version every row shows Dec 18. The mock spaces them an hour apart.

## Permission checks on each side

| | Front end | Rails |
|---|---|---|
| The page | `ProtectedRoute` around `Layout`: signed in, or `/login` | `authenticate!` on every action: 401 |
| Quick edit (admin) | `isAdmin &&` the Actions column | `require_admin!` on `create`, `update`, `destroy`: 403 |
| New / edit pages | `RequireAdmin` route wrapper | the same `require_admin!` |

Every front-end check has a Rails twin. The front end hides; Rails enforces. On Day 13, Omar's direct `PATCH` got a 403.

## In my work app

I traced one list page in the admin app I work on, from the route to the serializer, and had that diagram reviewed the same way. **40 arrows checked across both diagrams, 11 problems.** The general lessons:

- **The filter component owns the filters through the URL.** It keeps a local draft while you edit, navigates on Apply, and fetches whenever the query string changes. On unmount it clears the list state.
- **Ten before_actions run before the permission check**: authentication, tenant, timezone, locale, column permissions and others. I had listed three, and named the wrong authentication path.
- **I guessed the serializer path wrong.** The list comes from a search engine, but the results are loaded as records, so the normal serializer runs. That changes the "add a column" answer: the search index only matters if you want to filter or sort by the column.
- **Columns have their own permissions.** A new column needs a column entry and a grant per role before non-admins see it. Admins bypass that.
- **The front-end guard renders nothing** when the permission is missing, so the user sees a blank page rather than a redirect.
- **A real bug found while tracing:** a prop-name typo means one date on the page uses the browser's timezone instead of the tenant's. The other date columns are right, so near midnight they can disagree. I've noted it for a fix; it's outside this task.

## Evidence

| Check | Result |
|---|---|
| One real request | Network and Rails log above; 27 ms in the browser, 12 ms in Rails |
| Diagram review | 5 problems in my first course-app diagram, all fixed above |
| New column, Rails | `created_at` in the JSON |
| New column, UI | English and Arabic, guarded for an old backend |
| Lint / tests / build | oxlint clean, 10 tests pass, `vite build` works |

### Known limits

- The new column isn't sortable. Sorting would need `created-asc`/`created-desc` in the controller's `SORTS` whitelist, the mock's `sorts`, and `sorter: true` on the column.
- "Reviewed" here means checked against a real request and by a second reader. A teammate's review of the work-app diagram is still worth getting.

## Self-check

**1. Which component owns the filters on the page you traced, and how do they reach the API?**

<details markdown="1">
<summary markdown="span">Answer</summary>

`CarsTablePage` owns them, in the URL (`useSearchParams`). `useCarList` debounces the search text, `listParamsChanged` copies the filters into the cars slice, and `fetchCars` sends them as axios `params` to `GET /cars`. In the work app it's the shared filter component, also through the URL, calling the page's fetch on every query-string change.

</details>

**2. Which Rails controller action and serializer answer the request?**

<details markdown="1">
<summary markdown="span">Answer</summary>

`CarsController#index`, after `ApplicationController#authenticate!`. The "serializer" is `serialize`: `as_json(only: FIELDS)`. The controller also sets `Total-Count`, which CORS exposes so the pager can read it. In the work app it's the leads controller's `index` with an ActiveModelSerializers serializer that drops columns the user's role can't see.

</details>

**3. What would you change on each side to add one column?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Done above for "Listed": `FIELDS` in Rails; one column, a formatter and two strings in React; the mock's data. Ship the backend first and guard the render for a missing value. In the work app: the serializer attribute plus a column-permission entry with role grants on the back end; the columns config, the row mapping and the string on the front end. Touch the search index only to make it filterable or sortable.

</details>

**4. Which permission check guards the page in the web app, and which in the backend?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Course app: `ProtectedRoute` (signed in) and `isAdmin` / `RequireAdmin` for edits; Rails `authenticate!` (401) and `require_admin!` (403). Work app: a route guard with the page's resource and action (it renders nothing when missing), backed by CanCanCan `load_and_authorize_resource` (403), plus per-column permissions on both sides.

</details>

## Notes and questions

- Writing the diagram first and checking it second was the useful order. My memory was right about the two halves and wrong about the plumbing between them.
- Ask the team: should the work app's guard redirect to a "no access" page instead of rendering nothing?
