# car-listings-admin

The course app: Vite + React 19, linted with oxlint. Started on Week 1, Day 5 and built on day by day.

```bash
nvm use       # Node 20, from .nvmrc (since Week 4, Day 1)
yarn install
yarn dev      # http://localhost:5173, in-browser mock API
yarn dev:api  # http://localhost:5173, against cars-api on :4000 (mode `api`, .env.api)
yarn lint
yarn test     # Vitest + Testing Library + MSW (since Week 3, Day 5)
yarn build
```

## Where the data comes from (since Week 2, Day 3)

The app loads cars through one axios instance in [`src/api/client.js`](src/api/client.js):

- **`VITE_API_URL` set** (`yarn dev:api` loads it from the committed [`.env.api`](.env.api); a shell variable overrides it): it calls the Rails API in [`../cars-api`](../cars-api/).
- **`VITE_API_URL` empty** (the GitHub Pages builds): an in-browser mock adapter ([`src/api/mockAdapter.js`](src/api/mockAdapter.js)) answers with the same JSON, so the published page still works. Add `?delay=3` or `?fail` to the page address to see the loading and error states.

## Routes (since Week 2, Day 4)

React Router 6 (`createBrowserRouter` in [`src/main.jsx`](src/main.jsx)):

| Path | Page |
|---|---|
| `/login` | Sign in (since Week 3, Day 3). Every other route is behind `ProtectedRoute` |
| `/` | Redirects to `/cars` |
| `/cars?q=&make=&sort=&page=` | List, 5 per page; the filters and page live in the URL and are mirrored into the Redux store (since Week 3, Day 1) |
| `/cars/table?q=&make=&sort=&page=&per_page=` | The same list as an antd Table: server paging (5/10/20/50 per page) and sorting by price, mileage or listed date (newest first on the first click, since Week 4, Day 4), quick edit in a Modal for admins (since Week 3, Day 2) |
| `/cars/all?virtual=1` | All cars (5,000 in the demo) in one antd Table, with a Find box, an error boundary (`?boom` makes a row throw) and optional virtual scrolling (since Week 3, Day 4) |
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

- `<LocaleProvider>` (EN/AR, `t()`, `Intl` formatting, `dir="rtl"`) and `<CurrentUserProvider>` (the signed-in user since Week 3, Day 3; a demo user switcher before that) wrap the router in [`src/main.jsx`](src/main.jsx). Read them with `useLocale()` and `useCurrentUser()`.
- [`src/hooks/`](src/hooks/): `useFetch(path, params)` (a reducer plus AbortController), `useDebounce(value, delay)`, `useDocumentTitle(title)`.
- `useFetch` remembers which request its data belongs to and reports `loading` until the data matches the current `path` and params, so the first render after a URL change never shows the previous record (Week 2 checkpoint).
- Forms share [`RecordForm`](src/components/RecordForm.jsx): Formik with a Yup schema, focus on the first error, and a Rails 422 mapped onto the fields. `CarForm` and `DealerForm` only list their fields.

## Redux store (since Week 3, Day 1)

[`src/store/`](src/store/) holds a Redux Toolkit store, wrapped around everything in [`src/main.jsx`](src/main.jsx) with `<Provider>` and redux-persist's `<PersistGate>`:

- **`cars`** ([`carsSlice.js`](src/store/carsSlice.js)): the applied filters and page, the current page of cars, `total`, `status`, `error` and the list of makes. `fetchCars` (a `createAsyncThunk`) reads the filters from the store and calls `GET /cars?…&page=&per_page=5`. The total comes from the `Total-Count` response header. `fetchMakes` loads `GET /cars/makes` once and loads it again after a car is saved.
- **`favourites`** ([`favouritesSlice.js`](src/store/favouritesSlice.js)): the saved car ids. It's the only slice redux-persist saves to `localStorage` (`whitelist: ['favourites']`).
- Components read state through selectors exported next to each slice. Selectors that build a new value use `createSelector`.

The URL is still the source of truth for the list. `CarsPage` copies the URL params into the store (`listParamsChanged`) and dispatches `fetchCars`. The store is what the rest of the app reads: the car page's "← All cars" link comes back to the same filtered page.

## antd (since Week 3, Day 2)

antd 5.29 with `@ant-design/v5-patch-for-react-19` (imported first in `main.jsx`). [`AntdProvider`](src/components/AntdProvider.jsx) wraps the app in one `ConfigProvider` with the theme tokens from [`antdTheme.js`](src/antdTheme.js), the text direction, and antd's Arabic or English strings (imported from `antd/es/locale/…`; the `antd/locale/…` path is CommonJS and didn't load). The list logic shared by `/cars` and `/cars/table` lives in [`useCarList`](src/hooks/useCarList.js).

## Sign-in (since Week 3, Day 3)

[`src/api/client.js`](src/api/client.js) keeps the access token in memory and the refresh token in `localStorage`. A request interceptor adds `Authorization: Bearer …`. A response interceptor turns a 401 into one shared `POST /session/refresh` and replays the request once; if the refresh fails, the user goes to `/login`, and after signing in comes back to the page they asked for. Admin-only buttons are hidden for viewers, and Rails answers 403 if a viewer tries anyway. The mock API implements the same endpoints, with a 20-second access token so the refresh is easy to see.

## Tests (since Week 3, Day 5)

Vitest 4 with jsdom, React Testing Library, user-event, jest-dom and MSW, configured in [`vite.config.js`](vite.config.js) and [`src/test/`](src/test/). Tests sit next to their component (`*.test.jsx`). Tests point the real axios client at `http://api.test`, and MSW answers. Versions are pinned to ones that run on Node 20.

## Live updates (since Week 4, Day 3)

[`src/api/live.js`](src/api/live.js) exports `subscribeToCarChanges({ onChange, onStatus })`, which returns an unsubscribe function, so a page can return it from `useEffect`. Against Rails it uses `@rails/actioncable`: one consumer per session, subscribed to `CarsChannel`, with a fresh access token in the URL on every connect. If Rails rejects a reconnect as `unauthorized` (expired token), it refreshes the session and connects again, and after any reconnect it calls `onChange` once so the page catches up. In mock mode the mock API announces each car change on a `BroadcastChannel`, so other tabs of the same browser update too. `/cars/table` refetches on every change and shows a "Live" label while connected. Token refreshes run under a Web Lock (`navigator.locks`), so two tabs never send the same rotating refresh token at once.
