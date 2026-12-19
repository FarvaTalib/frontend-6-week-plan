# Week 3, Day 4 (15 Dec): Performance and resilience

## Assignment

Seed 5,000 cars, profile, fix one measured slow render; add an error boundary around the table. Then render all 5,000 cars without pagination, record a Performance trace, switch the table to virtual scrolling and record again.

**Live page:** [farvatalib.github.io/frontend-6-week-plan/w3d4-15-dec/site/cars/all](https://farvatalib.github.io/frontend-6-week-plan/w3d4-15-dec/site/cars/all). Sign in (the demo accounts are on the sign-in page). The page shows all 5,000 cars in one antd table. Tick **Virtual scrolling** and type in **Find** to feel the difference. Add [`?boom`](https://farvatalib.github.io/frontend-6-week-plan/w3d4-15-dec/site/cars/all?boom) to make one row throw while rendering.

Code:
- **5,000 cars:**
  - Rails: `bin/rails cars:bulk` ([`lib/tasks/cars.rake`](../cars-api/lib/tasks/cars.rake)) tops the table up to `COUNT` rows (default 5,000) with seeded random listings, 1,000 per `insert_all`.
  - Mock: [`data/bulkCars.js`](../car-listings-admin/src/data/bulkCars.js) generates the same kind of rows, so the published page has 5,000 too.
- **Page:** [`pages/AllCarsPage.jsx`](../car-listings-admin/src/pages/AllCarsPage.jsx) at `/cars/all`: `GET /cars` without `per_page` (Rails returns everything), `pagination={false}`, a fixed-height body (`scroll.y`), a client-side Find box, a Saved (heart) column, `virtual` from `?virtual=1`.
- **The fix:** [`components/FavouriteButton.jsx`](../car-listings-admin/src/components/FavouriteButton.jsx) + `useMemo` for `columns` and `rows`.
- **Error boundary:** [`components/ErrorBoundary.jsx`](../car-listings-admin/src/components/ErrorBoundary.jsx), a class component with a `fallback({ error, reset })` render prop and a `resetKey`.
- **Measuring:** a `<Profiler id="all-cars-table" onRender>` writes each commit's `actualDuration` to `window.__renders` ([`utils/profiler.js`](../car-listings-admin/src/utils/profiler.js)). I read it from the browser together with a `longtask` PerformanceObserver.

## How I measured

The browser I test in has no React DevTools panel and no recordable Performance tab, so I used the APIs those tools are built on:
- **`<Profiler onRender>`**: React's own timing for each commit of the table subtree (`actualDuration` = time spent rendering this commit). It's what the DevTools Profiler shows as bars.
- **`PerformanceObserver({ type: 'longtask' })`**: every main-thread task over 50 ms, the same red blocks the Performance tab marks.
- **Main thread busy:** `performance.now()` before an action and in the next `setTimeout(0)`. Covers the click handler, React, and any layout the code forces.
- **JS Self-Profiling API** (`new Profiler({ sampleInterval: 1 })`) for the one case below where I needed to know *which function* was slow. Mapped back to source with the build's source map.

All numbers are from **dev mode** against Rails unless marked (dev React is slower than production, and Profiler is a no-op in production builds). Expect ±30% between runs; I give the runs.

## 1. Profile: the slow render

The first version of the page:

```jsx
const favourites = useSelector((state) => state.favourites.ids)
const rows = (data ?? []).filter((car) => car.title.toLowerCase().includes(needle))
const columns = [
  …,
  { key: 'saved', render: (_, car) => <button aria-pressed={favourites.includes(car.id)} …>♥</button> },
]
```

Clicking one heart, measured three times:

| Run | Profiler commit | Long task | Click → paint |
|---|---|---|---|
| 1 | 765.8 ms | 1,379 ms | 1,399 ms |
| 2 | 656.7 ms | 1,260 ms | 1,278 ms |
| 3 | 656.7 ms | 1,262 ms | 1,280 ms |

**Over a second to fill in one heart.** The commit is the whole 5,000-row table:
1. The page subscribes to the **whole** `favourites.ids` array, so any toggle re-renders the page.
2. The page creates a **new `columns` array and a new `rows` array** on every render.
3. antd's Table sees new props and re-renders every row and every cell (5,000 × 6).

## The fix

```jsx
function FavouriteButton({ car }) {
  const saved = useSelector((state) => selectIsFavourite(state, car.id))
  …
}

const rows = useMemo(() => (data ?? []).filter(…), [data, needle])
const columns = useMemo(() => [ …, { key: 'saved', render: (_, car) => <FavouriteButton car={car} /> } ], [t, formatKm, formatPrice, numberAlign, boom])
```

- Each heart subscribes to **its own boolean**. Toggling car 1 changes only car 1's `selectIsFavourite`, so only that button re-renders.
- The page no longer reads favourites at all, so it doesn't re-render. Even when it does (typing in Find), `columns` keeps its identity.

After, same click, measured five times:

| Run | Profiler commit | Long task | Main thread busy |
|---|---|---|---|
| 1 | 1.2 ms | none | 76 ms (first click) |
| 2 | 1.5 ms | none | 34 ms |
| 3 | 1.7 ms | none | 29 ms |
| 4 (fresh reload) | 1.6 ms | none | 25 ms |
| 5 | 1.2 ms | none | 28 ms |

**Commit 657 ms → ~1.5 ms (about 400× less), and no long task.** The remaining ~30 ms is Redux telling 5,000 `useSelector`s that the store changed. Each one runs its selector, finds its own boolean unchanged and does nothing, but 5,000 checks still cost something.

## 2. All 5,000 rows: without and with virtual scrolling

Same page, same data. Virtual on means `<Table virtual scroll={{ y: 560 }}>`.

| | Without `virtual` | With `virtual` |
|---|---|---|
| Table rows in the DOM | **5,000** | **16** |
| DOM elements on the page | **45,118** | **245** |
| First render with data (Profiler) | 704 ms; 1,571 ms in a second run | 7.8–28.4 ms per commit |
| Type "k" in Find | commit 214 / 518 / 233 ms, busy 451 / 899 / 523 ms | commit 30 ms, busy 105 ms |
| Type "ki" | commit 226 / 361 / 230 ms | commit 29 ms, busy 55 ms |
| Clear Find (back to 5,000) | commit 701 / 1,648 / 671 ms, busy 1,218 / 2,629 / 1,233 ms | commit 31 ms, busy 94 ms |
| Heart click (after the fix) | commit 1.2–1.7 ms | commit 0.9 ms |
| Jump-scroll to row ~1,500 | busy 48 ms | commit 28 ms, busy 50 ms. The first visible row changed to that part of the list ("2023 Honda Jazz") |

What virtual scrolling does: it renders only the rows inside the 560 px window plus a few above and below, and moves them as you scroll. React and the browser deal with 16 rows instead of 5,000, so **every** operation that touches the rows gets cheap: first render, filtering, clearing. Scrolling itself was already fine without it, because a scroll doesn't re-render anything.

### The production build was slower than dev

On the published (production) build, with the mock API, I expected faster numbers. I got this, three runs each:

| | Dev (Rails) | Production build (mock) |
|---|---|---|
| Type "k" | 539 / 480 / 484 ms | 1,747 / 1,911 / 1,635 ms |
| Clear Find (back to 5,000) | 1,186 / 1,193 / 1,161 ms | **9,893 / 10,240 / 9,925 ms** |
| Same, with `virtual` | 94 ms | 70 ms |

I profiled the 9-second case with the JS Self-Profiling API (1 ms samples):
- Only **737 samples landed in JavaScript** in 8.4 s. Most of the time is spent in the browser engine (style and layout), not in my code or React.
- The hottest JavaScript frame (179 samples) maps to **rc-table's `triggerOnScroll`** (`rc-table/es/Table.js:364`). After each change it reads `scrollWidth` and `clientWidth` to decide whether to draw the "more to scroll" shadows, which forces the browser to lay the table out right then.
- One forced layout of the 5,000-row table on its own took 436 ms. So the 9 s is several layouts plus style work, not one.

**What I don't know yet:** why the same code is about 8× faster in dev. Both tables have `table-layout: fixed`. My guess is how antd's CSS-in-JS styles are injected in production versus dev, but I haven't proved it, so I'm leaving it as an open question rather than a cause. Either way, virtual scrolling brings both builds under 100 ms.

## 3. The error boundary

```jsx
<ErrorBoundary
  resetKey={searchParams.toString()}
  fallback={({ error, reset }) => (
    <Alert type="error" role="alert" message={t('all.crashed')} description={error.message} action={<Button onClick={reset}>{t('common.tryAgain')}</Button>} />
  )}
>
  <Profiler …><Table … /></Profiler>
</ErrorBoundary>
```

- Only a **class** can be an error boundary (`getDerivedStateFromError` has no hook). It catches errors thrown **while rendering** the table, not in event handlers or async code (those go through normal `try`/`catch` and the error Alert).
- **Placement:** around the table only. The header, the nav, Find and the count keep working, so the user can change what's being rendered.
- **Getting out:**
  - **Try again** clears the error and renders the same children again.
  - **`resetKey`** clears it when the URL changes.
  - `getDerivedStateFromProps` handles the reset (oxlint flags `setState` in `componentDidUpdate`, and rightly: that renders twice).

## In my work app

The admin app I work on pages its tables on the server (page sizes of 5–10 are common), so a 5,000-row table never reaches the browser, and none of its tables use `virtual`. It has one error boundary, Sentry's `<Sentry.ErrorBoundary>` around the whole app, which also reports the error to Sentry. There are none around individual tables, so a render error in one row replaces the whole screen with the fallback.

## Evidence (tested in the browser)

| Test | Result |
|---|---|
| `bin/rails cars:bulk` | `cars: 5000`, 5,000 distinct VINs, last row `{ id: 5000, title: "2022 Nissan Kicks", vin: "BULK0000000004999" }` |
| `/cars/all` against Rails | "5,000 cars", 5,000 table rows, 45,118 DOM elements |
| Heart click before / after the fix | Tables in section 1. `aria-pressed="true"`, header "Saved: 1" |
| Virtual vs not | Table in section 2 |
| `?virtual=1&boom` | The table is replaced by "The table crashed. Could not render car 3" with Try again. Header, Find and "5,000 cars" still on the page |
| Try again (car 3 still in the list) | Crashes again: same alert. Correct, nothing changed |
| Find "kia", then Try again | Alert gone, "833 cars", 16 virtual rows rendered (car 3 is a Toyota) |
| Built site (mock) `cars/all` | Deep link restored, "5,000 cars", 5,000 rows; numbers in the production table above |
| `oxlint` | 0 warnings, 0 errors |

### Bugs I found while testing

1. **My first timing script hung.** It waited for two `requestAnimationFrame`s to detect "painted". When the browser pane was hidden, the page became a background page, where animation frames don't run at all. I switched to `setTimeout(0)` ("main thread busy"), which works in both states. The "click → paint" column in the before-fix table is from when the pane was visible; the after-fix table uses busy time. I compare the two with the Profiler commit and long-task columns, which are the same measure in both.
2. **The heart re-rendered 5,000 rows.** Fixed above.

### Known limits

- The table filter (Find) still re-renders all 5,000 rows when virtual scrolling is off. `useDeferredValue(find)` would keep typing responsive while the table catches up. I fixed one slow render as asked, and virtual scrolling covers this one.
- Virtual rows have a fixed height. Wrapping titles would need measuring each row.
- Ctrl+F in the browser can't find rows that aren't rendered.
- The main bundle is 408 kB gzipped (antd included). Splitting routes with `React.lazy` is the next thing to measure.

## Self-check

Try answering out loud first, then open the answer.

**1. What three things make a component re-render?**

<details markdown="1">
<summary markdown="span">Answer</summary>

1. **Its state changes** (`useState`, `useReducer`, or a `useSelector` whose value changed).
2. **Its parent re-renders**, unless it's wrapped in `memo` and its props are the same by reference.
3. **A context it reads changes.**

Props on their own don't cause a render: a new prop arrives *because* the parent re-rendered. My slow heart was case 1 at the page level (the whole `favourites` array), and case 2 for every row below it.

</details>

**2. When does `useMemo` help, and when is it a waste?**

<details markdown="1">
<summary markdown="span">Answer</summary>

It helps when:
- the work is expensive (filtering 5,000 rows), or
- the value is passed to something that compares by reference: a `memo` child, an effect's dependencies, or antd's `columns` and `dataSource`.

It's a waste for cheap values nobody compares (`a + b`, a short string): you pay for the dependency check and the memory, and save nothing. Measure first. Here `columns` and `rows` were worth it because antd re-renders the table when either array changes.

</details>

**3. What does virtual scrolling actually do, and what does it cost?**

<details markdown="1">
<summary markdown="span">Answer</summary>

It renders only the rows in view (plus a few extra) and swaps them as you scroll. A spacer keeps the scrollbar the right size. Here: 16 rows and 245 DOM elements instead of 5,000 and 45,118. Clearing Find went from ~1.2 s to 94 ms.

What it costs:
- fixed (or measured) row heights
- Ctrl+F can't find off-screen rows
- screen readers only see the rendered rows (use `aria-rowcount`)
- scroll position needs care when the data changes

</details>

**4. What can an error boundary catch, and what can't it?**

<details markdown="1">
<summary markdown="span">Answer</summary>

It **catches** errors thrown while rendering, in lifecycle methods, and in constructors of the components below it.

It **can't** catch:
- event handlers (use `try`/`catch`)
- async code such as `fetch`, timers and promises (handle them in their own `catch` and store the error in state)
- server rendering
- errors in the boundary itself

That's why the fetch error on this page is a separate Alert, and `?boom` throws inside a cell's `render`.

</details>

**5. How do you find out *where* a slow interaction spends its time?**

<details markdown="1">
<summary markdown="span">Answer</summary>

1. **Reproduce it and record.** Use the Performance panel (long tasks in red), or the APIs under it: a `longtask` observer, `performance.now()`.
2. **Ask React what rendered and why:** the Profiler (DevTools tab or `<Profiler onRender>`). A commit of ~650 ms for one heart click pointed at the whole table.
3. **When it isn't React, sample the JavaScript.** With the JS Self-Profiling API I found rc-table forcing layouts, and that most of the time wasn't JavaScript at all.
4. **Fix one thing and measure again**, same steps, several runs.

</details>

## Notes and questions

- Open: why is the production build 8× slower than dev on the 5,000-row re-render? Next try: the Performance panel in a desktop Chrome to see the style and layout breakdown.
- React Compiler would memoize `columns` and `rows` for me. It doesn't help the per-row subscription; that's a design fix, not a memo fix.
