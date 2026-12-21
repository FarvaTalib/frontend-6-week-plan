# Week 4, Day 1 (18 Dec): Run your web app locally

## Assignment

> **Build:** Your web app running on your own backend; a one-page map of where a page's code lives.

Self-check: which env file or mode points the app at the local backend, which command starts it and on which port, where a page's route, API call and state live, and whether the repo mixes older and newer styles.

I did it twice. First on the course app (`car-listings-admin` against `cars-api`), with every step measured. Then on the admin app I work on, which is private, so that part stays general (see [In my work app](#in-my-work-app)).

## Running the course app on its own backend

### What I changed

| File | Change | Why |
|---|---|---|
| `car-listings-admin/.nvmrc` | `v20.20.2` | `nvm use` picks the version every dependency was pinned for on Day 15 |
| `package.json` → `engines` | `"node": ">=20.19 <21"` | Vite 8 needs 20.19+, and the test packages were pinned to the last versions that run on 20 |
| `car-listings-admin/.env.api` | `VITE_API_URL=http://localhost:4000` | A **mode file**. Committed on purpose: it holds a local URL, nothing secret |
| `package.json` → `scripts` | `"dev:api": "vite --mode api"` | Starts the app against Rails |
| root `.gitignore` | `!.env.api` | The repo ignores `.env.*`; this one file is an exception |

### Three ways to start it

| Command | Mode | Env files loaded | API | Checked |
|---|---|---|---|---|
| `yarn dev` | `development` | none | In-browser mock (no `VITE_API_URL`) | 0 requests to port 4000; the sign-in page shows the demo-accounts hint, which only appears in mock mode |
| `yarn dev:api` | `api` | `.env.api` | `http://localhost:4000` | `GET localhost:4000/cars?make=Kia&page=1&per_page=5` → 200, "1–5 of 833 cars" |
| `VITE_API_URL=http://127.0.0.1:4000 yarn dev:api` | `api` | `.env.api`, then overridden | `http://127.0.0.1:4000` | Every request went to `127.0.0.1`: the shell variable beat the mode file |

How I checked the inlined value: in dev, Vite serves each module with `import.meta.env` already filled in, so fetching `/src/api/client.js` from the dev server shows `"VITE_API_URL": "http://localhost:4000"` and `"MODE": "api"`. A production build in `api` mode has `http://localhost:4000` as plain text inside `assets/index-*.js`, so the value is fixed at build time.

### What Rails needs

```bash
cd cars-api && bin/rails server -p 4000      # API
cd car-listings-admin && nvm use && yarn dev:api   # app on 5173
```

- **Two ports.** Rails on 4000, Vite on 5173.
- **CORS.** `config/initializers/cors.rb` allows `http://localhost:5173` and `http://127.0.0.1:5173`, and exposes `Total-Count` so the table can read the total.
- **A user.** `bin/rails db:seed` creates Sara (admin) and Omar (viewer).

What a wrong port looks like (preflight from an origin Rails doesn't allow):

```
Origin: http://localhost:5173  →  200, access-control-allow-origin: http://localhost:5173, expose-headers: Total-Count
Origin: http://localhost:5175  →  200, no access-control-* headers   →  the browser blocks it ("CORS error")
```

The preflight still returns 200. A CORS failure isn't an error status; it's the **missing header**.

## One-page map: where `/cars/table` lives

| Layer | File | What it does there |
|---|---|---|
| Route | `src/main.jsx` | `{ path: 'table', element: <CarsTablePage /> }` under `cars`, inside the `/` route whose element is `<ProtectedRoute><Layout /></ProtectedRoute>` |
| Guard | `src/components/ProtectedRoute.jsx` | `restoring` → "Signing you back in…", `signedOut` → `/login` with `state.from` |
| Page | `src/pages/CarsTablePage.jsx` | Reads `q`, `make`, `sort`, `page`, `per_page` from the URL; antd `Table` columns; quick-edit modal for admins |
| Hook | `src/hooks/useCarList.js` | Debounces `q` (300 ms), dispatches, aborts the previous request |
| State | `src/store/carsSlice.js` | `listParamsChanged`, `fetchCars` thunk, selectors; registered in `src/store/index.js` |
| API client | `src/api/client.js` | axios instance, Bearer header, refresh on 401, mock adapter when `VITE_API_URL` is empty |
| Rails route | `cars-api/config/routes.rb` | `resources :cars` |
| Controller | `cars-api/app/controllers/cars_controller.rb#index` | Filters, sort whitelist, `Total-Count`, pagination |
| Serializer | same file, `serialize` | `as_json(only: FIELDS)`; this decides which fields the page gets |
| Auth | `cars-api/app/controllers/application_controller.rb` | `authenticate!` (401), `require_admin!` (403) |

**Folder map of the course app:**

| Folder | Holds |
|---|---|
| `src/pages/` | Routed screens (cars, table, all cars, edit, dealers, login) |
| `src/components/` | Reusable pieces (CarCard, forms, ProtectedRoute, ErrorBoundary) |
| `src/hooks/` | `useCarList`, `useFetch`, `useDebounce`, `useCurrentUser`, … |
| `src/store/` | Redux Toolkit slices + the store with redux-persist |
| `src/api/` | axios client, per-resource helpers, the mock adapter |
| `src/contexts/` | Current user and locale providers |
| `src/i18n/` | English and Arabic strings |
| `src/test/` | Vitest setup, MSW server, render helpers |

**Older and newer styles in the course app:** both are newer. Function components, hooks, Redux Toolkit slices. The older shapes (`connect()`, `switch` reducers) appear only in the notes, not in this code.

## In my work app

I ran the admin app I work on against a local backend:

- **The local-backend script** loads a one-line env file into `process.env` with `node --env-file` before Vite starts. That variable beats the mode's env file, so only the API URL changes; everything else comes from the chosen environment's file. I checked it the same way as above: the served module had the local URL, and clicking "Login with Email" sent `OPTIONS` + `POST …/auth/sign_in` to `127.0.0.1:3000`.
- **Ports and base path:** the app runs on a second port and is served under a base path, so the root URL shows nothing.
- **Node:** the repo pins Node 24 in `.nvmrc` and `engines`. Only Node 20 is installed on my machine; the dev server still started on 20, but that's luck, not support.
- **The backend half didn't run.** The local Rails app stopped at `bundle exec`: three gems from the branch's lockfile aren't installed, and it would also need a local database with a user. Both are setup work I'm leaving for later. So the front end is confirmed pointing at local Rails, but there was no full round trip.
- **Folders:** pages by product, newer feature folders for reports, one big API helper file with one function per endpoint, Redux with both `switch` reducers and newer slices. A pre-commit hook rejects the older patterns on added lines.

## Evidence

| Check | Result |
|---|---|
| `yarn dev` (mock) | No requests to port 4000; 833 Kias from the mock |
| `yarn dev:api` | `VITE_API_URL` = `http://localhost:4000`, `MODE` = `api`; `GET /cars` 200 |
| Shell override | Requests went to `127.0.0.1:4000` instead of `localhost:4000` |
| Edit `.env.api` while running | Vite logged `.env.api changed, restarting server...` and served the new value without me restarting it |
| Build in `api` mode | `http://localhost:4000` is plain text in the bundle |
| Wrong origin (5175) | Preflight 200 with no `access-control-allow-origin` |
| Rails stopped, page reloaded | Before the fix: signed out and the refresh token deleted. After: sign-in page, token kept, and a reload once Rails is back signs straight in |
| Tests | 10 passed (2 new); the new network-error test fails without the fix |
| Work app | Front end on its local-backend script; API calls go to `127.0.0.1:3000` (connection refused, no backend running) |

### Bugs I found

1. **A backend outage signed people out for good.** When the app loads, it restores the session with the stored refresh token. If that request failed **for any reason**, including Rails being down or the wrong API URL, `endSession()` deleted the token. I found it when Vite's auto-restart reloaded the page while `.env.api` pointed at a dead port. Fix: `serverUnreachable(error)` (axios error with no response). In that case the provider goes to `signedOut` but keeps the token, and the 401 interceptor no longer ends the session either. A real 401 from Rails still deletes it. Two tests in `src/contexts/CurrentUserProvider.test.jsx`.
2. **My study note was wrong about restarts.** It said a changed `.env` file needs a dev-server restart. Vite watches its env files and restarts itself. A restart is still needed for values that come from **outside** those files: a shell variable, or `node --env-file` as the work app uses. A build always needs a rebuild.

### Known limits

- With Rails down, the app now lands on the sign-in page with no message saying the server is unreachable. A proper "can't reach the server, retry" screen would be better.
- `.nvmrc` pins Node 20 because the Day 15 test packages need it. Moving to Node 22 means updating jsdom, MSW and jest-dom first.
- In the work app, only the front-end half was confirmed (see above).

## Self-check

**1. Which env file or mode points the app at your local backend, and where do its values come from?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Course app: `yarn dev:api` runs Vite in mode `api`, which loads `.env.api` (`VITE_API_URL=http://localhost:4000`). Plain `yarn dev` has no `VITE_API_URL`, so the client uses the mock adapter. A shell variable beats both.

Work app: a local-backend script loads a one-line env file into `process.env` with `node --env-file`, then starts Vite in one of the normal modes. `process.env` beats that mode's file, so only the API URL changes. The env files aren't in git; you get them from the team.

</details>

**2. Which command starts the app against your local backend, and on which port?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Course app: `yarn dev:api` on 5173, with Rails on 4000. Work app: its local-backend script on a second port (Rails keeps the usual one), under the app's base path.

</details>

**3. Where do a page, its route, its API call and its state each live?**

<details markdown="1">
<summary markdown="span">Answer</summary>

For `/cars/table`: route in `src/main.jsx`, page in `src/pages/CarsTablePage.jsx`, state in `src/store/carsSlice.js` (via `src/hooks/useCarList.js`), API call in `fetchCars` through `src/api/client.js`, and on the Rails side `CarsController#index` with `serialize`. Full table above.

</details>

**4. Does the repo mix an older and a newer way of writing pages or state?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The course app doesn't; it was written in the newer style from the start. The work app does: older areas use `switch` reducers, `actions/` files, `connect()`, reactstrap and moment; newer areas use Redux Toolkit slices, hooks, an antd wrapper kit, dayjs and feature folders. New code follows the newer style, and a pre-commit hook enforces it on added lines.

</details>

## Notes and questions

- `envPrefix` decides what reaches the browser. The work app adds a second prefix so its older variable names still work after moving off Create React App.
- Worth asking the team: is there a shared seed or a documented user for running the work app's backend locally?
