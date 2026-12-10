# Week 2, Day 3 (10 Dec): Effects and fetching

## Assignment

Scaffold a Rails cars API and load the list from it with all four states.

**Live page:** [farvatalib.github.io/frontend-6-week-plan/w2d3-10-dec/site/](https://farvatalib.github.io/frontend-6-week-plan/w2d3-10-dec/site/). GitHub Pages can't run Rails, so this build uses an in-browser mock API that returns the same JSON. Add [`?delay=3`](https://farvatalib.github.io/frontend-6-week-plan/w2d3-10-dec/site/?delay=3) or [`?fail`](https://farvatalib.github.io/frontend-6-week-plan/w2d3-10-dec/site/?fail) to the address to see the loading and error states.

Code:
- **New Rails app:** [`../cars-api/`](../cars-api/). See [`cars_controller.rb`](../cars-api/app/controllers/cars_controller.rb), [`car.rb`](../cars-api/app/models/car.rb), [`cors.rb`](../cars-api/config/initializers/cors.rb) and [`seeds.rb`](../cars-api/db/seeds.rb).
- **New in the React app:**
  - [`src/api/client.js`](../car-listings-admin/src/api/client.js): the axios instance
  - [`src/api/cars.js`](../car-listings-admin/src/api/cars.js)
  - [`src/api/mockAdapter.js`](../car-listings-admin/src/api/mockAdapter.js)
  - [`Listings.jsx`](../car-listings-admin/src/components/Listings.jsx)
  - [`EffectLab.jsx`](../car-listings-admin/src/components/EffectLab.jsx)
- **Changed:** [`App.jsx`](../car-listings-admin/src/App.jsx), [`AddCarForm.jsx`](../car-listings-admin/src/components/AddCarForm.jsx), [`CarList.jsx`](../car-listings-admin/src/components/CarList.jsx).

## How a list load flows

```
App renders (status = 'loading')            ← React paints "Loading cars…" first
  └─ useEffect([query, attempt]) runs AFTER paint
       └─ fetchCars(query, { signal })      src/api/cars.js
            └─ api.get('/cars', { params: { q } })    one axios instance: baseURL, timeout, headers
                 └─ GET http://localhost:4000/cars?q=kia
                      ├─ browser: preflight / CORS check     ← rack-cors must allow this origin
                      └─ Rails: CarsController#index → Car.where(title LIKE …) → as_json(only: FIELDS)
       ← data → setCars(data); setStatus('success')  → re-render with cards
  cleanup (query changed / unmount / Strict Mode) → controller.abort() → the old request is cancelled
```

## The pieces

### Rails API (`cars-api/`)

- **Scaffold:** `rails new cars-api --api` (Rails 8.1, SQLite), then `rails g scaffold Car title make body km:integer price:integer location`.
- **Seeds:** the 12 cars from the earlier days.
- **Model validations** match the form's rules: title ≥ 3 characters, price a whole number ≥ 1000, and so on.
- **Search:** `index` takes `?q=`:

  ```ruby
  @cars = Car.order(:id)
  @cars = @cars.where("title LIKE ?", "%#{Car.sanitize_sql_like(params[:q])}%") if params[:q].present?
  render json: serialize(@cars)   # as_json(only: %i[id title make body km price location])
  ```

- **Fixed JSON shape:** every action renders the same fields, so the frontend has a stable contract, and `created_at`/`updated_at` don't leak.
- **Development-only switches:** `?delay=1.5` sleeps and `?fail=1` answers 503. They're how I made the loading, error and race states happen on demand.
- **CORS:** `rack-cors` allows the origins in `FRONTEND_ORIGINS` (default: Vite's `:5173`).

### One axios instance

```js
// src/api/client.js
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,     // http://localhost:4000 in .env.development
  timeout: 10_000,
  headers: { Accept: 'application/json' },
  ...(usingMockApi && { adapter: mockAdapter }),
})
```

- **One place for settings:** the base URL, timeout, headers, and later the auth token and interceptors. Every call is just `api.get('/cars')`.
- **Swappable:** with no `VITE_API_URL` (the Pages build), a **mock adapter** answers in the browser instead of making real HTTP calls. Components can't tell the difference, which is the point of the abstraction.
- **`import.meta.env`:** Vite substitutes `VITE_*` values **at build time**. I checked: the Pages bundle has no `localhost:4000` in it. Everything in there is public, so never put secrets in `VITE_*` variables.

### The fetch effect and the four states

```js
useEffect(() => {
  const controller = new AbortController()

  async function load() {
    setStatus('loading')
    try {
      const data = await fetchCars(query, { signal: controller.signal })
      setCars(data)
      setStatus('success')
    } catch (err) {
      if (axios.isCancel(err)) return          // we cancelled it ourselves: not an error
      setError(describeError(err))
      setStatus('error')
    }
  }

  load()
  return () => controller.abort()              // cleanup: cancel the request we no longer want
}, [query, attempt])
```

| State | When | What the user sees |
|---|---|---|
| **Loading** | Before the first answer | "Loading cars…". On later searches, the old cards stay visible, faded, with `aria-busy="true"`, so the page doesn't flash empty |
| **Error** | Network failure, CORS block, timeout or a 4xx/5xx | `role="alert"` box with the reason and a **Try again** button (`setAttempt(n => n + 1)` re-runs the effect) |
| **Empty** | Success with 0 results (after the make filter) | "No cars match your search and filters." |
| **Success** | Success with at least 1 car | The cards |

"Empty" isn't stored as a separate state. It's **derived**: `status === 'success' && cars.length === 0`.

### Other effects and non-effects

- **Favourites persist:** `useState(readSavedIds)` reads `localStorage` once (a lazy initial value). Then `useEffect(() => localStorage.setItem(…), [favouriteIds])` keeps it in sync. `localStorage` is a system outside React, which is the reason to use an effect.
- **Add car now POSTs** with `api.post('/cars', { car })` and appends the car Rails returns (with its real id). The button is disabled while saving, and errors show in the status line.
- **Not effects (from "You Might Not Need an Effect"):**
  - The make list, filtered list, sorted list, count text and "empty" are all **computed during render**, as on Day 7.
  - Saving a car happens in the **submit handler**, not in an effect that watches for a "car to save".

## Evidence (tested in the browser against Rails)

| Test | Result |
|---|---|
| Rails running, CORS allows only `:5173`; app on `127.0.0.1:5180` | Console: *"blocked by CORS policy: No 'Access-Control-Allow-Origin' header"*. App showed the **error state**. **The Rails log shows `200 OK` for both requests**: the server did the work, and the **browser** refused to hand the response to JS |
| Restarted Rails with `FRONTEND_ORIGINS=…,http://127.0.0.1:5180`, clicked **Try again** | Preflight now returns `access-control-allow-origin: http://127.0.0.1:5180`, then **12 cars** loaded |
| First load in dev (Strict Mode) | Two `GET /cars`: the first **`ERR_ABORTED`** (Strict Mode's mount → cleanup → mount), the second `200` |
| `?delay=1`, typed `K`, `Ki`, `Kia` 150 ms apart | `q=K` and `q=Ki` **aborted**, `q=Kia` **200**. The old 12 cards stayed faded with `aria-busy` while loading, then showed **2 Kias** |
| Search `Lamborghini` | **Empty** state, "0 cars" |
| `?fail` | **Error** state: "The API answered 503." with **Try again** |
| Saved Honda + Camry, reloaded twice | `localStorage` = `[1,3]`; "Saved: 2"; the same two hearts pressed |
| Added a 2019 Ford Mustang | Button disabled, "Saving…", then "Added 2019 Ford Mustang.", **13 cards**, "Ford" in the make filter, focus on Title. **Still 13 after reload**, because it's in SQLite now |
| Pages build (mock API) | 12 cars; `?delay=2` → "Loading cars…" at 1 s and "12 cars" at 2.5 s; `?fail` → 503 error; the race lab behaves the same as against Rails |
| Phone width (375 px), production build | 1 column, no horizontal scroll |
| `oxlint` | 0 warnings, 0 errors |

## Effect lab: the self-check, measured

[`EffectLab.jsx`](../car-listings-admin/src/components/EffectLab.jsx) has two panels.

**When does an effect run?** Three effects that log to the console:

| Action | Logged |
|---|---|
| Page load, **dev** (Strict Mode) | each ran → `[]` cleanup + `[carId]` cleanup → each ran again |
| Page load, **production build** | each ran **once** |
| Parent re-render (the list finished loading) | only `no array: ran` |
| **Re-render** button | only `no array: ran` |
| **Next car** button | `no array: ran`, `[carId]: cleanup for car 1`, `[carId]: ran for car 2` (the cleanup sees the **old** id) |

**Race:** "Toy" (the server waits 1.5 s) is sent, then "Toyota Camry" (waits 0.2 s) 100 ms later. The slow, older answer arrives **last**.

| Cleanup | At 0.6 s | At 2.2 s | Network |
|---|---|---|---|
| **None** (the bug) | Toyota Camry (1 car) ✓ | **Toy (2 cars) ✗ Stale** | both `200` |
| **Ignore flag** | Toyota Camry (1 car) | Toyota Camry (1 car) ✓ | both `200`; the "Toy" answer is thrown away |
| **AbortController** | Toyota Camry (1 car) | Toyota Camry (1 car) ✓ | "Toy" **`ERR_ABORTED`** |

## Key ideas in plain words

- **An effect = "after rendering, sync with something outside React."** That means the network, `localStorage`, timers, subscriptions or the DOM. It runs **after paint**, so the first render must handle "no data yet".
- **The dependency array lists what the effect reads.**
  - No array: runs after every render.
  - `[]`: only after mount.
  - `[id]`: after mount and whenever `id` changes.
  - Don't lie to it: a missing dependency means stale values.
- **Cleanup undoes the effect.** React runs it before the next run and on unmount. Fetch → abort; subscribe → unsubscribe; `setInterval` → `clearInterval`.
- **Strict Mode in dev** mounts → unmounts → mounts, so a missing cleanup shows up immediately: two requests, two subscriptions, two timers.
- **Most "effects" aren't.** Compute derived values during render. Do user-caused work in event handlers. Reset state with a `key`.
- **CORS is a browser rule.** The **server** opts in with `Access-Control-Allow-Origin`. curl and Postman ignore it, and the request still reaches Rails.
- **`VITE_*` env values are baked into the public bundle.** Use them for config, never for secrets.

## Self-check

Try answering out loud first, then open the answer.

**1. How does an effect behave with no dependency array, with [], and with [id]?**

<details markdown="1">
<summary markdown="span">Answer</summary>

| Form | Runs after | Cleanup runs |
|---|---|---|
| `useEffect(fn)` | **Every** render | Before every re-run, and on unmount |
| `useEffect(fn, [])` | The **first** render only (mount) | On unmount |
| `useEffect(fn, [id])` | Mount, and any render where `id` changed (`Object.is`) | Before each re-run (seeing the **old** `id`), and on unmount |

Measured in the Effect lab:
- Clicking **Re-render** logged only the no-array effect.
- **Next car** logged `cleanup for car 1` and then `ran for car 2`.
- A re-render of the **parent** (the list finishing loading) also re-ran the no-array effect.

The array isn't an optimisation you choose. It must list **every** prop, state or derived value the effect reads.

</details>

**2. Why does Strict Mode run effects twice in development, and what bug does that expose?**

<details markdown="1">
<summary markdown="span">Answer</summary>

In development only, React **mounts, unmounts, then remounts** every component right away. That way, every effect does setup → cleanup → setup. It's a stress test of "can this component be removed and come back", which really happens in the app: navigating away and back, hiding a tab, and (in the future) React keeping state off-screen.

**What it exposes: a missing or wrong cleanup.**
- Two `GET /cars` requests where the first isn't cancelled
- Two subscriptions or event listeners
- Two `setInterval`s ticking
- A POST sent twice

Measured: the first dev load showed one `ERR_ABORTED` and one `200`, because my cleanup aborted the first request. In the production build, the effect lab logged each effect **once**.

The fix is **never** "turn off Strict Mode" or "use a ref to run only once". Write the cleanup so that setup → cleanup → setup behaves like a single setup.

</details>

**3. A user types "Toy", then "Toyota"; the "Toy" response arrives last. What goes wrong, and how do you prevent it?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Each keystroke starts a request. They can finish **in any order**, and with no cleanup, **the last one to arrive wins**. The slow "Toy" response overwrites the "Toyota" results, so the search box says "Toyota" while the list shows "Toy" results. That's a **race condition**.

Measured in the race lab with no cleanup: at 0.6 s the list was right (Toyota Camry, 1 car). At 2.2 s it flipped to **Toy (2 cars)**, which was stale.

Two fixes, both in the effect's **cleanup**:

```js
// 1. Ignore flag: the request finishes, but its answer is thrown away
useEffect(() => {
  let ignore = false
  fetchCars(q).then((cars) => { if (!ignore) setCars(cars) })
  return () => { ignore = true }
}, [q])

// 2. AbortController: the request is cancelled (better: frees the connection)
useEffect(() => {
  const controller = new AbortController()
  fetchCars(q, { signal: controller.signal }).then(setCars).catch((e) => { if (!axios.isCancel(e)) throw e })
  return () => controller.abort()
}, [q])
```

Both kept the list at "Toyota Camry" in my test, and with abort the "Toy" request showed as `ERR_ABORTED`.

Aborting doesn't stop the **server**: Rails still ran the query. For heavy searches you'd also **debounce** the input. Later, a data library (TanStack Query) handles all of this for you.

</details>

**4. What is CORS, who enforces it, and which side fixes it?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **Same-origin policy:** JS on one **origin** (scheme + host + port) can't *read* responses from another origin. `http://127.0.0.1:5180` and `http://localhost:4000` are different origins, because the host differs and the port differs.
- **CORS** (Cross-Origin Resource Sharing) is how a **server opts in**. It sends `Access-Control-Allow-Origin: <that origin>`. Requests that aren't "simple", such as a JSON POST or one with custom headers, first get an `OPTIONS` **preflight** that asks for permission.
- **The browser enforces it.** curl, Postman and server-to-server calls ignore it.
- **The server fixes it.** In Rails that's `rack-cors` with an explicit list of origins. Never fix it in the frontend. In development you can sidestep it with a Vite proxy, so the browser only ever talks to one origin.

Measured: with `:5180` not allowed, the console showed the CORS error, my app showed the error state, and **the Rails log showed `200 OK`**. The request reached the server and ran; only the browser refused to give JS the response. JS also can't see *why* it failed (it looks like a network error), which is why my error message mentions CORS as a possible cause.

</details>

**5. Why create one axios instance instead of setting the base URL in every call?**

<details markdown="1">
<summary markdown="span">Answer</summary>

It's the same reason you'd wrap an HTTP client in a service object in Rails instead of calling `Faraday.new(url: …)` in every controller:
- **One place for config:** base URL (from `import.meta.env.VITE_API_URL`, so it differs for dev, staging and prod), timeout, default headers.
- **Interceptors in one place:** attach the auth token to every request, turn 401 into "log out", and normalise errors. It applies to every call without touching them.
- **Call sites stay short and readable:** `api.get('/cars', { params: { q } })`.
- **Easy to swap or mock:** my Pages build swaps the instance's **adapter** for an in-browser mock. No component changed.
- **Other instances stay independent.** Changing `axios.defaults` globally would affect every library that uses axios. An instance doesn't.

</details>

## Notes and questions

- The search fires a request on **every keystroke**. Aborting keeps the results right, but a 300 ms **debounce** (Day 3) would also save the server the work. Rails still ran the aborted `q=K` and `q=Ki` queries.
- The new car is appended to the current list even if it doesn't match the current search. The next search corrects it. Lesson 9 (routing and forms) will tidy the form.
- `.env.development` is git-ignored here (the repo ignores `.env.*`). Copy [`.env.example`](../car-listings-admin/.env.example) to use the Rails API locally.
- axios is pinned to an exact version (`1.21.1`, a month old) rather than `^1.x`, so a bad future release can't sneak in on the next install.
