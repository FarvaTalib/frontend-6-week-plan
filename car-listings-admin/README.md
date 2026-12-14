# car-listings-admin

The course app: Vite + React 19, linted with oxlint. Started on Week 1, Day 5 and built on day by day.

```bash
yarn install
yarn dev      # http://localhost:5173
yarn lint
yarn build
```

## Where the data comes from (since Week 2, Day 3)

The app loads cars through one axios instance in [`src/api/client.js`](src/api/client.js):

- **`VITE_API_URL` set** (for example `http://localhost:4000` in `.env.development`; copy [`.env.example`](.env.example)): it calls the Rails API in [`../cars-api`](../cars-api/).
- **`VITE_API_URL` empty** (the GitHub Pages builds): an in-browser mock adapter ([`src/api/mockAdapter.js`](src/api/mockAdapter.js)) answers with the same JSON, so the published page still works. Add `?delay=3` or `?fail` to the page address to see the loading and error states.

## Routes (since Week 2, Day 4)

React Router 6 (`createBrowserRouter` in [`src/main.jsx`](src/main.jsx)):

| Path | Page |
|---|---|
| `/` | Redirects to `/cars` |
| `/cars?q=&make=&sort=&page=` | List, 5 per page; the filters and page live in the URL and are mirrored into the Redux store (since Week 3, Day 1) |
| `/cars/new` | Add a car (Formik + Yup) |
| `/cars/:id` | Car details |
| `/cars/:id/edit` | Edit a car |
| `/dealers?q=` | Dealers: the list on the left, the selected dealer on the right (since the Week 2 checkpoint) |
| `/dealers/:id` | One dealer, with Edit and Delete (with a confirm step) for admins |
| `/dealers/:id/edit` | Edit a dealer (Formik + Yup, PATCH, Rails 422 on the fields) |
| `/labs` | The state, effect and keys demos |
| anything else | Page not found |

The GitHub Pages builds are made with `--base /frontend-6-week-plan/<day>/site/`, and the router's `basename` follows Vite's `BASE_URL`. GitHub Pages has no history fallback, so the repo's root [`404.html`](../404.html) sends deep links back to the app as `?redirect=…`, and a small script in [`index.html`](index.html) restores the real URL before React starts.

## Shared state and hooks (since Week 2, Day 5)

- `<LocaleProvider>` (EN/AR, `t()`, `Intl` formatting, `dir="rtl"`) and `<CurrentUserProvider>` (demo admin and viewer) wrap the router in [`src/main.jsx`](src/main.jsx). Read them with `useLocale()` and `useCurrentUser()`.
- [`src/hooks/`](src/hooks/): `useFetch(path, params)` (a reducer plus AbortController), `useDebounce(value, delay)`, `useDocumentTitle(title)`.
- `useFetch` remembers which request its data belongs to and reports `loading` until the data matches the current `path` and params, so the first render after a URL change never shows the previous record (Week 2 checkpoint).
- Forms share [`RecordForm`](src/components/RecordForm.jsx): Formik with a Yup schema, focus on the first error, and a Rails 422 mapped onto the fields. `CarForm` and `DealerForm` only list their fields.

## Redux store (since Week 3, Day 1)

[`src/store/`](src/store/) holds a Redux Toolkit store, wrapped around everything in [`src/main.jsx`](src/main.jsx) with `<Provider>` and redux-persist's `<PersistGate>`:

- **`cars`** ([`carsSlice.js`](src/store/carsSlice.js)): the applied filters and page, the current page of cars, `total`, `status`, `error` and the list of makes. `fetchCars` (a `createAsyncThunk`) reads the filters from the store and calls `GET /cars?…&page=&per_page=5`. The total comes from the `Total-Count` response header. `fetchMakes` loads `GET /cars/makes` once and loads it again after a car is saved.
- **`favourites`** ([`favouritesSlice.js`](src/store/favouritesSlice.js)): the saved car ids. It's the only slice redux-persist saves to `localStorage` (`whitelist: ['favourites']`).
- Components read state through selectors exported next to each slice. Selectors that build a new value use `createSelector`.

The URL is still the source of truth for the list. `CarsPage` copies the URL params into the store (`listParamsChanged`) and dispatches `fetchCars`. The store is what the rest of the app reads: the car page's "← All cars" link comes back to the same filtered page.
