# Week 3, Day 1 (14 Dec): Redux Toolkit

## Assignment

Move the car list, filters and pagination into a slice loaded by a thunk.

**Live page:** [farvatalib.github.io/frontend-6-week-plan/w3d1-14-dec/site/](https://farvatalib.github.io/frontend-6-week-plan/w3d1-14-dec/site/). The cars list is now 5 per page with Previous and Next. Try [`cars?sort=price-desc&page=2`](https://farvatalib.github.io/frontend-6-week-plan/w3d1-14-dec/site/cars?sort=price-desc&page=2), or add `?delay=3` / `?fail` to see the loading and error states.

Code (all in [`car-listings-admin/src/`](../car-listings-admin/src/)):
- **Store:** [`store/index.js`](../car-listings-admin/src/store/index.js): `configureStore`, redux-persist (only `favourites`)
- **Slices:**
  - [`store/carsSlice.js`](../car-listings-admin/src/store/carsSlice.js): filters, page, list, total, status, makes; the thunks `fetchCars` and `fetchMakes`; selectors
  - [`store/favouritesSlice.js`](../car-listings-admin/src/store/favouritesSlice.js): the saved car ids (moved out of `Layout`'s `useState` + `localStorage` effect)
- **Pages:**
  - [`pages/CarsPage.jsx`](../car-listings-admin/src/pages/CarsPage.jsx): copies the URL into the store and dispatches the thunk
  - [`components/Pagination.jsx`](../car-listings-admin/src/components/Pagination.jsx): Previous and Next as real links
- **Rails** ([`cars-api`](../cars-api/)):
  - `GET /cars` now filters by `make`, sorts by `sort`, and pages with `page` and `per_page`, sending the count in a `Total-Count` header
  - new `GET /cars/makes`
  - CORS exposes `Total-Count`
- The mock API used by the published page does the same.

## The store

```js
{
  cars: {
    filters: { q: '', make: '', sort: '' },   // what the current list was loaded with
    page: 1,
    items: [/* 5 cars */],
    total: 12,                                 // from the Total-Count header
    status: 'idle' | 'loading' | 'success' | 'error',
    error: null,                               // { code, response: { status } }: plain data only
    requestId: 'qIC7…',                        // which request the list belongs to
    makes: ['Honda', 'Hyundai', …],
    makesStatus: 'success',
  },
  favourites: { ids: [1, 6] },                 // the only part saved to localStorage
}
```

## The thunk

```js
export const fetchCars = createAsyncThunk('cars/fetch', async (_, { getState, signal, rejectWithValue }) => {
  const { filters, page } = getState().cars
  try {
    const response = await api.get('/cars', { params: { ...filters, page, per_page: PER_PAGE }, signal })
    return { items: response.data, total: Number(response.headers['total-count']) }
  } catch (error) {
    return rejectWithValue(toSerializableError(error))
  }
})
```

`createAsyncThunk` dispatches `cars/fetch/pending`, then `cars/fetch/fulfilled` or `cars/fetch/rejected`. The slice handles all three in `extraReducers`:

```js
.addCase(fetchCars.pending, (state, action) => {
  state.status = 'loading'
  state.error = null
  state.requestId = action.meta.requestId
})
.addCase(fetchCars.fulfilled, (state, action) => {
  if (action.meta.requestId !== state.requestId) return     // a newer request has started
  state.status = 'success'
  state.items = action.payload.items
  state.total = action.payload.total
})
```

These reducers "mutate" `state`. Immer records the writes and returns a new, frozen object.

**Two guards against the race** (switching page or filter while a request is in flight):
1. `CarsPage`'s effect cleanup calls `request.abort()`. The promise `dispatch(thunk)` returns has `.abort()`, which fires the thunk's `signal`, and axios cancels the request.
2. Each reducer ignores a response whose `requestId` isn't the latest one. Even if a stale response does arrive, it can't overwrite the list.

## URL, store and page

The filters already lived in the URL (Day 9), and that's still the right place: refresh, Back and sharing a link all work. So the URL stays the source of truth, and the store copies it:

```js
useEffect(() => {
  dispatch(listParamsChanged({ filters: { q: debouncedQuery, make, sort }, page }))
  const request = dispatch(fetchCars())
  return () => request.abort()
}, [dispatch, debouncedQuery, make, sort, page])
```

What the store adds:
- **The list survives leaving the page.** Go to a car and back, and the cars are on screen at once (dimmed while they refresh) instead of "Loading cars…".
- **Other pages can read it.** The car page's "← All cars" link is built from `selectListSearch`, so it returns to `/cars?sort=price-desc&page=2` and not to `/cars`.
- **No more prop drilling for favourites.** `CarCard` reads `selectIsFavourite(state, car.id)` and dispatches `favouriteToggled` itself, so `Listings` and `CarList` lost two props each. `Layout` lost its `useState`, `localStorage` effect and Outlet context.

Changing a filter removes `page` from the URL, so a new search always starts at page 1.

**Server-side paging needed server-side filtering.** Day 9 filtered by make and sorted in the browser. With 5 cars per page that would only filter and sort the page you're on, so Rails does both now. A page also doesn't contain every make, so the make dropdown loads them from `GET /cars/makes`. That runs once (`condition: makesStatus === 'idle'`), and again after a car is saved, because the save dispatches `carSaved`.

## redux-persist

```js
persistReducer({ key: 'car-listings-admin', version: 1, storage, whitelist: ['favourites'] }, rootReducer)
```

- Only `favourites` is saved. The car list is server data I can refetch, so a saved copy could only be stale.
- `localStorage` after saving one car: `{"favourites":"{\"ids\":[1]}","_persist":"{\"version\":1,\"rehydrated\":true}"}`. No cars in it.
- `<PersistGate>` holds rendering until `persist/REHYDRATE` has put the saved slice back.
- `configureStore`'s serializability check has to ignore redux-persist's own actions (`FLUSH`, `REHYDRATE`, …), which carry functions.

## In my work app

The admin app I work on keeps global state in Redux, and the older and newer styles do sit side by side:
- **Reducers:** about 70 hand-written `switch (action.type)` reducers next to 16 `createSlice` files. 15 of those use `createAsyncThunk`.
- **Store setup:** the store is still made with Redux's legacy `createStore` + `applyMiddleware(thunk)` and a hand-wired DevTools hook, not `configureStore`. The `createSlice` reducers still get Immer. But the two dev checks I used today don't run there: mutation between dispatches, and non-serializable values.
- **Persistence:** it uses redux-persist with a whitelist of a few slices, the same pattern as here.

## Evidence (tested in the browser)

Against Rails unless marked. Each action sequence comes from a temporary logging middleware, which I removed afterwards.

| Test | Result |
|---|---|
| Open `/cars` (dev, Strict Mode) | Actions: `fetchMakes/pending`, `listParamsChanged`, `fetch/pending A`, `listParamsChanged`, `fetch/pending B`, `fetch/rejected A (aborted)`, `fetch/fulfilled B`, `fetchMakes/fulfilled`. **Two network requests:** `/cars/makes` and `/cars?page=1&per_page=5`. Strict Mode's second `fetchMakes` was skipped by `condition`, and request A was aborted before it left the browser |
| Next, Next (real clicks) | `?page=2`, then `?page=3`. Page 3 shows cars 11 and 12 and "Page 3 of 3". Next is plain text, not a link |
| From page 3, make → Toyota | URL `?make=Toyota` (page dropped). Request `make=Toyota&page=1&per_page=5`, "2 cars from Toyota", pagination hidden |
| Then sort → high to low | Request `…&sort=price-desc…`. Prices 54,000 then 39,500, sorted by Rails |
| **Race:** `?delay=1`, Next twice 75 ms apart | `pending page2`, `pending page3`, `rejected page2 (aborted)`, `fulfilled page3`. The page-2 request was cancelled after 71 ms. The store holds page 3 only |
| Stale-response guard: dispatched a fake `cars/fetch/fulfilled` with an old `requestId` | The list didn't change (`[2, 10]` before and after) |
| Back from page 3 | URL `?page=2`, store `page: 2`, list refetched |
| Car page "← All cars" | Link was `/cars?sort=price-desc&page=2` (from the store) |
| Car page → "← All cars" (`?delay=1`) | First frame: 5 cards already on screen, never "Loading cars…" |
| Nav "Cars" from page 2 (before the fix below) | For 4 ms: page-2 cars, not dimmed, with the filters already cleared |
| Same, after the fix | First frame dimmed with "Loading cars…", then the page-1 list |
| Heart on a car, then reload | "Saved: 1", button "Saved". `localStorage` has `favourites` only. First actions after reload: `persist/PERSIST`, `persist/REHYDRATE`, with 0 cars in the store |
| `state.favourites.ids.push(99)` in the console after a toggle | `TypeError: Cannot add property 2, object is not extensible` (Immer froze it). The toggle had made a **new** array: before `[1]`, after `[1, 3]` |
| Same push straight after reload (rehydrated state isn't frozen) | The push worked, but the next dispatch threw *"A state mutation was detected between dispatches, in the path 'favourites.ids.1'"* |
| Dispatched an action carrying a raw `Error` | *"A non-serializable value was detected in an action, in the path: `payload`"*. That's why the thunk rejects with a plain `{ code, response: { status } }` |
| Temporary `useSelector((s) => s.cars.items.map((c) => c.id))` | Console: *"Selector unknown returned a different result when called with the same parameters…"*. Each unrelated favourite toggle re-rendered `CarsPage` (+2 renders per dispatch, because Strict Mode renders twice) |
| Same selector through `createSelector` | 0 extra renders on the same toggles |
| `?fail&page=2` | "The API answered 503." with Try again. Store `error: { code: 'ERR_BAD_RESPONSE', response: { status: 503 } }`. Try again dispatched `pending` → `rejected` |
| Edited a car's make to BMW and saved | `makesStatus` went back to `idle`. Back on the list, `/cars/makes` was requested again and BMW was in the dropdown (seeds reset afterwards) |
| `?page=9` | Empty state, "Page 9 of 3", Previous links to page 3 |
| Arabic at 375 px, page 2 | "صفحة 2 من 3", Previous (السابق) on the right, no horizontal scroll |
| Built site (mock): deep link `cars?make=Kia&sort=price-desc` | Restored via `404.html`. "2 cars from Kia", 197,500 then 115,000. Page 2, favourites and the labs (12 cars each) work |
| `oxlint` | 0 warnings, 0 errors |

Bundle: Redux Toolkit, react-redux and redux-persist added about 15 kB gzipped (148 → 163 kB). Vite now warns that the main chunk is over 500 kB minified.

### Bugs I found while testing

1. **`storage.getItem is not a function`, blank page.** `redux-persist/lib/storage` is CommonJS. Vite's dev server handed it over wrapped as `{ default: storage }`. The fix is to import the ES build, `redux-persist/es/storage`.
2. **A one-frame stale list.** When the URL changed but `CarsPage` stayed mounted (nav "Cars" from page 2), the first render showed the store's old page as if it were current. The store only updates in the effect, after that render. This is the same class of bug as the checkpoint's `useFetch` one, and the fix is the same idea: `CarsPage` compares the store's applied params (`selectListSearch`) with the URL's, and shows "loading" until they match.

### Known limits

- The page always refetches on mount, even when the store already holds that exact page. It's fine for 12 cars. A real app would keep a cache with a freshness time, which is what RTK Query does.
- Favourites saved by the old version under `car-listings-admin:saved` aren't migrated to the new key.
- A page past the end says "No cars match your search and filters" rather than "No page 9".

## Self-check

Try answering out loud first, then open the answer.

**1. What belongs in Redux and what stays in component state? Give one example of each.**

<details markdown="1">
<summary markdown="span">Answer</summary>

Redux is for state that **several distant parts of the app read or change**, or that has to **outlive the component** that shows it. Component state is for anything only one component (and its children) cares about.

- **Redux, in my app:** the favourite ids, which the header count, every `CarCard` and the car page all read and change. Also the loaded list and its filters, which the car page reads to build "← All cars", and which should still be there when you come back.
- **Component state:** the search box's text while typing (`useDebounce` inside `CarsPage`), the dealer delete button's `idle → confirming → deleting` step, and Formik's field values. Nobody else needs them, and they should reset when the component goes away.
- **Not Redux either:** state the URL already holds (filters, page). Redux copies it; it doesn't replace it.

</details>

**2. How can `createSlice` reducers "mutate" state safely?**

<details markdown="1">
<summary markdown="span">Answer</summary>

`createSlice` runs each reducer through **Immer**. The `state` you get is a **draft** (a proxy). Writes like `state.ids.push(id)` are recorded on the draft. When the reducer returns, Immer builds a **new** object, copying only the parts that changed and sharing the rest. The real state is never touched.

Measured:
- After `favouriteToggled(3)`, the old `favourites` object still had `[1]` and the new one had `[1, 3]` (`before === after` was `false`).
- Immer also **freezes** the result in dev, so `ids.push(99)` from outside threw `object is not extensible`.
- Rehydrated state hadn't been through Immer, so there the push worked. RTK's dev middleware caught it on the next dispatch: "A state mutation was detected between dispatches".

Two rules:
- Either mutate the draft **or** return a new value, never both.
- The "mutation" is only safe **inside** a slice reducer. Anywhere else it's a real mutation.

</details>

**3. Which three actions does a `createAsyncThunk` dispatch?**

<details markdown="1">
<summary markdown="span">Answer</summary>

`<type>/pending` when it starts, then **either** `<type>/fulfilled` (the payload creator's return value) **or** `<type>/rejected` (a thrown error in `action.error`, or a `rejectWithValue(x)` in `action.payload`).

Mine are `cars/fetch/pending`, `cars/fetch/fulfilled` and `cars/fetch/rejected`. All three carry `meta.requestId`, which I use to ignore stale responses. An aborted request arrives as `rejected` with `meta.aborted: true`, as seen in the race test.

Two extras I used:
- **`condition`** can stop the thunk before `pending` is dispatched. `fetchMakes` doesn't start again while it's already loading or loaded.
- **`rejectWithValue`** keeps the rejected payload plain and serializable.

</details>

**4. Why read state through selectors instead of `state.cars.list` everywhere?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **One place knows the state's shape.** If `items` becomes `ids` + `entities`, I change `selectCars`, not every component. That's like a model scope instead of the same `where` copied into every controller.
- **Derived data is computed in one place:** `selectPageCount`, `selectMakes` (adds the current make if it's missing), `selectListSearch`.
- **Stable values mean fewer re-renders.** `useSelector` re-renders when the returned value changes by `===`. A selector that builds a new array each time "changes" on every store update. Measured:
  - `s.cars.items.map(…)` re-rendered `CarsPage` on every unrelated favourite toggle, and react-redux warned in the console.
  - The `createSelector` version returned the same array and caused 0 extra renders.
- Selectors run on **every** dispatch, so they should be cheap: read a field, or memoise.

</details>

**5. What does redux-persist do, and what is risky about persisting server data?**

<details markdown="1">
<summary markdown="span">Answer</summary>

It saves chosen slices to storage (`localStorage` here) whenever they change. On the next load it dispatches `persist/REHYDRATE` to put them back, and `<PersistGate>` holds rendering until that's done. A `whitelist` (or `blacklist`) picks the slices. In my app that's only `favourites`.

The risks of persisting server data:
- **It goes stale.** A car deleted or repriced on the server still shows up from storage until something refetches it, and the app can't tell old from new.
- **Permissions or user data cached in the browser** can outlive a change on the server, such as a role removed.
- **Shape changes.** After a deploy, old saved state may not match the new reducers. You need `version` + `migrate`, or you'll crash on rehydrate.
- **Security.** `localStorage` can be read by any script on the page (XSS), so never keep tokens there in plain text.
- **It's pointless** for anything you can refetch. Persist UI choices and drafts, and refetch the rest.

</details>

## Notes and questions

- The next step would be **RTK Query**: `createApi` generates the thunks, caching, request deduplication and refetch-on-save that I wrote by hand here (`requestId`, `condition`, `carSaved`).
- `useSelector((state) => selectIsFavourite(state, car.id))` returns a boolean, so toggling one car should only re-render that card: every other card's selector returns the same `false`, and `CarsPage` itself didn't re-render on a toggle (measured above). I didn't count the card renders.
- I kept the `useFetch` hook for the detail and dealer pages. Not everything has to move into Redux.
