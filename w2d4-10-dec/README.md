# Week 2, Day 4 (10 Dec): Routing and forms

## Assignment

`/cars`, `/cars/:id`, `/cars/new`, `/cars/:id/edit`; filters in the URL; server errors shown on fields.

**Live page:** [farvatalib.github.io/frontend-6-week-plan/w2d4-10-dec/site/](https://farvatalib.github.io/frontend-6-week-plan/w2d4-10-dec/site/). It uses the same in-browser mock API as Day 8, and the mock returns the same 422 as Rails. Try a deep link: [`…/site/cars/3`](https://farvatalib.github.io/frontend-6-week-plan/w2d4-10-dec/site/cars/3) or [`…/site/cars?make=Nissan&sort=price-asc`](https://farvatalib.github.io/frontend-6-week-plan/w2d4-10-dec/site/cars?make=Nissan&sort=price-asc).

Code:
- **Rails:**
  - [`add_vin_to_cars`](../cars-api/db/migrate/20261210114159_add_vin_to_cars.rb) migration
  - VIN validation in [`car.rb`](../cars-api/app/models/car.rb)
  - `{ errors: … }` 422 responses in [`cars_controller.rb`](../cars-api/app/controllers/cars_controller.rb)
- **React, new:**
  - route tree in [`main.jsx`](../car-listings-admin/src/main.jsx)
  - [`Layout.jsx`](../car-listings-admin/src/components/Layout.jsx)
  - [`pages/`](../car-listings-admin/src/pages/): `CarsPage`, `CarPage`, `NewCarPage`, `EditCarPage`, `LabsPage`, `NotFoundPage`
  - [`CarForm.jsx`](../car-listings-admin/src/components/CarForm.jsx) (Formik)
  - [`carSchema.js`](../car-listings-admin/src/carSchema.js) (Yup + the 422 mapper)
- **Removed:** `App.jsx` (became `Layout` + `CarsPage`) and `AddCarForm.jsx` (became `CarForm`).
- **GitHub Pages deep links:** [`../404.html`](../404.html) and the small script in [`index.html`](../car-listings-admin/index.html).

## The route tree (≈ `routes.rb`)

```jsx
{ path: '/', element: <Layout />, children: [            // layout "application.html.erb"
  { index: true, element: <Navigate to="/cars" replace /> },   // root to: redirect("/cars")
  { path: 'cars', children: [                            // resources :cars
    { index: true,        element: <CarsPage /> },       //   index
    { path: 'new',        element: <NewCarPage /> },     //   new
    { path: ':id',        element: <CarPage /> },        //   show
    { path: ':id/edit',   element: <EditCarPage /> },    //   edit
  ]},
  { path: 'labs', element: <LabsPage /> },
  { path: '*',    element: <NotFoundPage /> },           // no route matches → 404 page
]}
```

- **`Layout` is the Rails layout.** It renders the header, nav and "Saved: N" once, and `<Outlet />` where the child route goes. That's `yield`. It also owns `favouriteIds` and passes them down with `<Outlet context={{ favouriteIds, toggleFavourite }} />`, read with `useOutletContext()`.
- **`new` before `:id`?** Rails needs that ordering. React Router doesn't: it **ranks** routes, and a static segment (`new`) beats a dynamic one (`:id`).
- **`useParams()` returns strings.** `/cars/8` gives `{ id: "8" }`, so it's passed straight to `GET /cars/8`. Compare with numbers only after converting.
- **Relative links:** the Edit button on `/cars/8` is `<Link to="edit">`, which resolves to `/cars/8/edit`, like a relative path helper.

## Filters in the URL

```js
const [searchParams, setSearchParams] = useSearchParams()
const query = searchParams.get('q') ?? ''
const make = searchParams.get('make') ?? ''
const sort = searchParams.get('sort') ?? ''

function setParam(name, value, options) {
  setSearchParams((params) => {
    if (value) params.set(name, value)
    else params.delete(name)
    return params
  }, options)
}
```

- **The URL is the state.** There's no `useState` for filters any more: `/cars?make=Toyota&sort=price-desc&q=Cam` *is* the filter state. That means it survives a refresh, can be bookmarked and shared, and Back/Forward walk through it.
- **History entries:** changing Make or Sort **pushes** an entry. In the search box, the first keystroke pushes and the rest **replace** (`{ replace: query !== '' }`). Typing "Sor" is one Back step, not three.
- **"Clear filters"** is just `<Link to="/cars">`.

## The form: Formik + Yup, and Rails 422 on fields

```js
// carSchema.js: client-side rules, the same as the Rails model
vin: string().trim().uppercase()
  .matches(/^[A-HJ-NPR-Z0-9]{17}$/, 'Enter the 17-character VIN (letters and digits, no I, O or Q).')
  .required('Enter the VIN.'),
price: number().typeError(PRICE_MESSAGE).integer(PRICE_MESSAGE).min(1000, PRICE_MESSAGE).required(PRICE_MESSAGE),
```

```js
// CarForm.jsx
async function handleSubmit(values, { setErrors, setStatus }) {
  try {
    saved = await onSubmit(carSchema.cast(values))      // cast: "95000" → 95000, VIN trimmed + upper-cased
  } catch (err) {
    if (err.response?.status === 422) {
      setErrors(railsErrorsToFormik(err.response.data.errors))
      // { vin: ["has already been taken"] } → { vin: "VIN has already been taken." }
    } else {
      setStatus(`Could not save. ${describeError(err)}`)
    }
    return
  }
  onSaved(saved)                                         // navigate(`/cars/${saved.id}`, { state: { flash } })
}
```

- **Two layers of validation, like Rails + JS:** Yup catches format mistakes instantly with no request. Only the **server** can know "has already been taken" (uniqueness needs the database), so that one arrives as a 422 and is put on the field with **`setErrors`**.
- **One `CarForm` for new and edit**, the way `_form.html.erb` is shared. Edit passes `initialValues={toFormValues(car)}` and `onSubmit={(v) => updateCar(id, v)}`.
- **`FormField`** wraps Formik's `useField` and adds `aria-invalid` and `aria-describedby`, the same accessibility as Day 7.
- **`FocusFirstError`** moves focus to the first field with an error once a submit finishes. That covers client errors and server errors.
- **Flash like `redirect_to … notice:`:** after saving, `navigate('/cars/8', { state: { flash: 'Car updated.' } })`. The detail page shows it once, then clears it from history state, so a reload doesn't show it again.

## Single-page app housekeeping

The browser no longer resets these for us on navigation, so the app does:
- **Page title:** each page sets `document.title` in an effect, for example "2018 Kia Sorento · Car Listings Admin".
- **Focus:** `Layout` focuses `<main tabIndex="-1">` when the **path** changes, so keyboard and screen-reader users start at the new page. Search-param changes don't move focus, so typing in the search box isn't interrupted.
- **Scroll:** `<ScrollRestoration />`.
- **Active nav link:** `NavLink` adds `aria-current="page"`, which I styled.

## Deep links on GitHub Pages

The app lives under `/frontend-6-week-plan/w2d4-10-dec/site/`, so:
1. **Build with that `base`:** `--base /frontend-6-week-plan/w2d4-10-dec/site/`. Relative `./assets` would break on `/site/cars/3`, because the browser would look in `/site/cars/assets/`.
2. **Router `basename: import.meta.env.BASE_URL`**, so `<Link to="/cars/3">` becomes `/frontend-6-week-plan/w2d4-10-dec/site/cars/3`.
3. **History fallback:** GitHub Pages can't be told "serve `index.html` for everything". But it serves the repo's **`404.html`** for any missing path. Mine redirects `…/site/cars/3?x#y` to `…/site/?redirect=cars%2F3%3Fx%23y`. A tiny script in `index.html` runs before React and puts the real URL back with `history.replaceState`.

## Evidence (tested in the browser)

Against Rails (dev):

| Test | Result |
|---|---|
| Open `/` | Redirected to `/cars`; "Cars" has `aria-current="page"`; 12 cars |
| Make Toyota → Sort high-low → typed "Cam" | URL `/cars?make=Toyota&sort=price-desc&q=Cam`, 1 car |
| Reload | All three filters restored from the URL; still 1 car |
| History, first version (`replace` on every keystroke) | Typing *replaced* the Sort entry, so Back jumped to `?make=Toyota`. A bug |
| History, fixed (first keystroke pushes) | Make + Sort + "Sor" added **2** entries; Back → `?make=Kia&sort=price-asc`; Forward → back with `&q=Sor` |
| Click "2018 Kia Sorento" | URL `/cars/8`, **no document request** (a variable I set on `window` survived), title "2018 Kia Sorento · …", focus on `<main>`, VIN shown |
| Edit → VIN `4t1b11hk5hu000003` (the Camry's, lower case) → Save | `OPTIONS` preflight then `PATCH /cars/8` → **422** `{"errors":{"vin":["has already been taken"]}}`. The VIN field shows "VIN has already been taken.", with `aria-invalid="true"` and `aria-describedby="car-vin-error"`, and focus is on VIN |
| VIN with an `O` | Yup error straight away, no request |
| New unique VIN + price 112000 → Save | `/cars/8` with "Car updated.", VIN stored upper-cased. **After reload the flash is gone** |
| Add a car, empty submit | 7 errors, 7 × `aria-invalid`, focus on Title, no request |
| Add a car with the Patrol's VIN | 422 → error on VIN |
| Same, unique VIN | `/cars/14` with "Added 2019 Ford Mustang." |
| `/cars/999` and `/cars/abc/edit` | Rails 404 → "Car not found" |
| `/nope/deeper` | "Page not found" route, page title set |

The production build, served under the same sub-path as GitHub Pages:

| Test | Result |
|---|---|
| Plain static server: open `/site/`, click the Camry, then **reload** | Clicking works (`/site/cars/3`). Reload → **404 File not found**: the server looks for a file called `cars/3` |
| Server that serves `404.html` like GitHub Pages: open `/site/cars/3?from=deep-link#top` | `404` → `/site/?redirect=cars%2F3%3Ffrom%3Ddeep-link%23top` (200) → the app showed **2017 Toyota Camry** at `/site/cars/3?from=deep-link#top` |
| Deep link `/site/cars?make=Nissan&sort=price-asc` | "2 cars from Nissan", Patrol before X-Trail |
| Mock API: duplicate VIN on edit | Same 422 → "VIN has already been taken.", focus on VIN; a unique VIN saved with "Car updated." |
| Phone width (375 px) | Nav wraps, form is one column, no horizontal scroll |
| `oxlint` | 0 warnings, 0 errors |

### A bug I found while testing

The first time, the 422 *flashed* on the VIN field and then disappeared. The cause:
1. Focus was still in **Title** after the earlier empty submit.
2. After the 422, `FocusFirstError` moved focus to VIN, which **blurred Title**.
3. Formik **validates on blur**, and its client-side result (no errors) **replaced the whole errors object**, wiping the server's VIN error.

A real user would hit this by pressing **Enter in the Title field**. Fix: `validateOnBlur={false}`. Fields are still validated on change and on submit, which also matches Day 7 ("errors only after the first submit"). After the fix, I typed the title and pressed Enter: the VIN error stayed and had focus.

Still true: editing **any** field after a 422 re-runs validation and clears the server error, even if the VIN is still a duplicate. Submitting again brings it back. Keeping server errors separate, in `status`, would fix that.

## Self-check

Try answering out loud first, then open the answer.

**1. How do nested routes and Outlet compare to Rails layouts and yield?**

<details markdown="1">
<summary markdown="span">Answer</summary>

| Rails | React Router |
|---|---|
| `layouts/application.html.erb` | The parent route's element (`<Layout />`) |
| `<%= yield %>` | `<Outlet />` |
| The action's view | The matching child route's element |
| `resources :cars` | `{ path: 'cars', children: [index, new, :id, :id/edit] }` |
| Instance variables available in the view | `<Outlet context={…} />` + `useOutletContext()` |

Differences:
- **It nests as deep as you like.** Any route can be a layout for its children. For example, `cars/:id` could render a tab bar with an `Outlet` for `details`/`history` tabs. Rails layouts are usually one level, plus partials.
- **The layout stays mounted.** Going from `/cars` to `/cars/8` only swaps what's in the `Outlet`. `Layout`'s state (favourites, "Saved: 2") isn't reset, because there's no page reload.

</details>

**2. Why keep filters in search params rather than in state?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Because then the URL fully describes the screen:
- **A refresh keeps them.** Tested: reloading `/cars?make=Toyota&sort=price-desc&q=Cam` restored all three.
- **Shareable and bookmarkable:** paste a link to a colleague and they see the same filtered list.
- **Back/Forward work:** each filter change is a history step.
- **One source of truth:** you read from `searchParams`, so there's no `useState` copy to keep in sync. It's the Day 7 "don't duplicate state" rule.
- Just like Rails `params[:make]` on an index page.

Use `useState` instead for things that shouldn't be shareable or kept in history, such as whether a dropdown is open, or half-typed form input. Use `{ replace: true }` for high-frequency changes like typing, so Back isn't flooded.

</details>

**3. What do Formik's values, errors and touched hold?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Three objects with one key per field:
- **`values`:** what's in each input right now, as the user typed it. Inputs give strings: `{ price: "95000", vin: "4t1b…" }`. That's why I call `carSchema.cast(values)` before sending, to get `95000` and an upper-case VIN.
- **`errors`:** the current message for each invalid field, `{ vin: "VIN has already been taken." }`. It's filled by the Yup schema (on change and on submit here) or by `setErrors`.
- **`touched`:** which fields the user has visited, `{ title: true }`. It's set on blur, and for **all** fields on submit. It's used so you don't shout at fields the user hasn't reached yet: show an error only when `touched && error`.

Also handy: `isSubmitting` (disables the button and shows "Saving…"), `status` (a form-level message), `submitCount`, `dirty` and `isValid`.

</details>

**4. Rails returns 422 {"errors":{"vin":["has already been taken"]}}. How do you show it on the VIN field?**

<details markdown="1">
<summary markdown="span">Answer</summary>

In the `onSubmit` catch, turn the Rails shape (field → array of messages) into the Formik shape (field → one string), then call `setErrors`:

```js
catch (err) {
  if (err.response?.status === 422) {
    setErrors(
      Object.fromEntries(
        Object.entries(err.response.data.errors).map(([field, messages]) => [field, `${LABELS[field]} ${messages.join(' and ')}.`]),
      ),
    )
  }
}
```

That gives `{ vin: "VIN has already been taken." }`. The VIN field's `useField('vin')` now has `meta.error`, and because submit marked every field `touched`, it renders under the input with `aria-invalid`. Requirements:
- **The Rails attribute name must match the Formik field name** (`vin`). Errors for keys that aren't fields, like `base`, go to `setStatus` as a form-level message.
- **Move focus to it.** Mine does via `FocusFirstError`.
- **Watch out for re-validation wiping it.** I hit exactly that with `validateOnBlur`, so it's off.

Tested against Rails: `PATCH /cars/8` → 422 with exactly that body → "VIN has already been taken." on the VIN field, with focus there.

</details>

**5. What is the difference between Link and a plain anchor tag?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Both render an `<a href>`, so right-click → "open in new tab", copy link and middle-click still work. The difference is the **left click**:
- **`<a href="/cars/8">`:** the browser does a **full page load**. It requests the HTML again, re-downloads and re-runs the JS, and all React state is lost ("Saved: 2", the fetched list, everything).
- **`<Link to="/cars/8">`:** it calls `preventDefault()`, then `history.pushState`. The URL changes with **no request**, and React Router renders the matching route. The layout and its state stay. It also adds the router `basename` for you, and resolves relative paths (`to="edit"`).

Tested: I set a marker on `window`, clicked the Sorento link, and the marker survived. The Network tab showed no document request, only the JSON for `/cars/8`.

`NavLink` is a `Link` that knows when it's active (`aria-current="page"`). Use a plain `<a>` for links that leave the app.

</details>

**6. Refreshing /cars/42 on the deployed app returns 404, but clicking to it works. Why, and what fixes it?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **Clicking:** `Link` → `pushState`. The **browser never asks the server** for `/cars/42`, and React Router draws it.
- **Refreshing (or pasting the link):** the browser asks the **server** for `/cars/42`. A static host looks for a file at that path, doesn't find one, and returns **404**. The React app, which knows the route, never gets loaded.

**Fix: a history fallback.** The server returns `index.html` for every app path that isn't a real file, so the app loads and the router reads the URL:
- nginx: `try_files $uri /index.html;`
- Netlify: `/* /index.html 200`
- S3/CloudFront: error document → `index.html`
- Rails serving the SPA: a catch-all `get "*path", to: "spa#index"` (HTML requests only)
- Vite's dev server and `vite preview` do it automatically, which is why it only breaks once deployed.

If it's served under a sub-path, also set the bundler `base` and the router `basename` to match.

**Tested:**
- Plain static server: click → `/site/cars/3` worked, reload → **404**.
- GitHub Pages can't do a real fallback, but it serves `404.html` for missing paths. Mine redirects to `/site/?redirect=cars/3…`, and `index.html` restores the URL. The deep link opened the Camry.

</details>

**7. What turns an SPA into a PWA, and what can a service worker do that the page cannot?**

<details markdown="1">
<summary markdown="span">Answer</summary>

An SPA plus:
1. **HTTPS.**
2. **A web app manifest** (`manifest.webmanifest`): name, icons, `start_url`, `display: "standalone"`. That makes it **installable** and lets it open in its own window.
3. **A service worker:** a script registered by the page that runs **separately from any tab** and sits **between the page and the network**.

What a service worker can do that the page can't:
- **Intercept every request** (`fetch` event) and answer from a **cache**, so the app **starts and works offline**.
- **Keep running after the tab is closed**: receive **push notifications** and do **background sync** (retry a POST when the connection is back).
- **Pre-cache** the app shell and assets ahead of time.

The cost is caching bugs. A service worker can keep serving the old bundle after a deploy, so you need an update flow ("New version available, reload"). An internal admin tool like this one is behind a login and always online, so it stays a plain SPA. I didn't add a manifest or service worker.

</details>

## Notes and questions

- `CarPage` and `EditCarPage` repeat the same fetch-one-car effect (status, error, abort, retry). That duplication is what a **custom hook** (`useCar(id)`) removes in Lesson 10.
- React Router's v7 behaviours are switched on now with `future` flags, so there are no console warnings and the v7 upgrade is smaller.
- Versions are pinned exactly: `react-router-dom 6.30.6`, `formik 2.4.9`, `yup 1.7.1`.
- The root `404.html` applies to the whole course site. For paths outside a `…/site/` app it just says "Page not found" with a link back to the index.
