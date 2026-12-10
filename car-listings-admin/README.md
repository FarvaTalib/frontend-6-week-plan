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
| `/cars?q=&make=&sort=` | List; the filters live in the URL |
| `/cars/new` | Add a car (Formik + Yup) |
| `/cars/:id` | Car details |
| `/cars/:id/edit` | Edit a car |
| `/labs` | The state, effect and keys demos |
| anything else | Page not found |

The GitHub Pages builds are made with `--base /frontend-6-week-plan/<day>/site/`, and the router's `basename` follows Vite's `BASE_URL`. GitHub Pages has no history fallback, so the repo's root [`404.html`](../404.html) sends deep links back to the app as `?redirect=…`, and a small script in [`index.html`](index.html) restores the real URL before React starts.

## Shared state and hooks (since Week 2, Day 5)

- `<LocaleProvider>` (EN/AR, `t()`, `Intl` formatting, `dir="rtl"`) and `<CurrentUserProvider>` (demo admin and viewer) wrap the router in [`src/main.jsx`](src/main.jsx). Read them with `useLocale()` and `useCurrentUser()`.
- [`src/hooks/`](src/hooks/): `useFetch(path, params)` (a reducer plus AbortController), `useDebounce(value, delay)`, `useDocumentTitle(title)`.
