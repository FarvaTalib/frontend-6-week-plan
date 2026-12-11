# Week 2 checkpoint: Dealers resource

Covers Lessons 6–10 (end of Week 2). Two parts: a 25-minute closed-book test (pass = 8 of 10) and a 65-minute open-docs practical.

## Hand in

- **Practical (live):** [farvatalib.github.io/frontend-6-week-plan/w2-checkpoint/site/dealers](https://farvatalib.github.io/frontend-6-week-plan/w2-checkpoint/site/dealers)
  - Loading state: [`?delay=3`](https://farvatalib.github.io/frontend-6-week-plan/w2-checkpoint/site/dealers/2?delay=3) · error state: [`?fail`](https://farvatalib.github.io/frontend-6-week-plan/w2-checkpoint/site/dealers/2?fail) · empty state: [`?q=zzz`](https://farvatalib.github.io/frontend-6-week-plan/w2-checkpoint/site/dealers?q=zzz)
  - The Pages build has no Rails server, so an in-browser mock API answers with the same JSON and the same 422s. Edits and deletes last until you reload.
- **Code:** the app in [`car-listings-admin/`](../car-listings-admin/), the API in [`cars-api/`](../cars-api/)
- **Test answers:** [below](#week-2-test-answers)

## Practical

A Dealers resource next to Cars: a list, a detail page and an edit page, all talking to the Rails API, with Formik + Yup on the form, PATCH on save, and Delete with a confirm step. Edit and Delete are for admins only (switch the user in the header).

### What I added

**Rails ([`cars-api/`](../cars-api/))**
- `Dealer` model: `name`, `city`, `email`, `phone`, `licence_number`. Normalises the email (lower case), the phone (spaces and dashes removed) and the licence number. Validates the formats. `email` and `licence_number` are unique, with unique indexes.
- `DealersController`: `index` (with `?q=` by name), `show`, `update` (422 with `{ errors }`), `destroy` (204). `resources :dealers, only: %i[ index show update destroy ]`.
- The dev-only `?delay` / `?fail` `before_action` moved up to `ApplicationController`, so every resource gets it.
- 8 seeded dealers.

**React ([`car-listings-admin/`](../car-listings-admin/))**

| Route | Component | What it does |
|---|---|---|
| `/dealers?q=` | [`DealersPage`](../car-listings-admin/src/pages/DealersPage.jsx) | Debounced search kept in the URL, the dealer list, and an `<Outlet>` for the selected dealer. Passes `reloadDealers` and the current `search` down through the outlet context |
| `/dealers` (index) | [`DealersIndexPage`](../car-listings-admin/src/pages/DealersIndexPage.jsx) | "Choose a dealer", plus the "Deleted …" flash |
| `/dealers/:id` | [`DealerPage`](../car-listings-admin/src/pages/DealerPage.jsx) | `useFetch('/dealers/:id')`, the details, Edit, and [`DeleteDealerButton`](../car-listings-admin/src/components/DeleteDealerButton.jsx) |
| `/dealers/:id/edit` | [`EditDealerPage`](../car-listings-admin/src/pages/EditDealerPage.jsx) in `<RequireAdmin>` | [`DealerForm`](../car-listings-admin/src/components/DealerForm.jsx) with [`dealerSchema`](../car-listings-admin/src/dealerSchema.js), then PATCH |

The list and the selected dealer sit side by side from 768 px. Below that the dealer comes first and the list under it, so tapping a dealer shows it straight away.

The car form and the dealer form now share [`RecordForm`](../car-listings-admin/src/components/RecordForm.jsx): Formik, the Yup schema, focus on the first error, and the 422 mapping. Each form only lists its fields.

### Done means: checklist

| Requirement | How | Checked in the browser (against Rails) |
|---|---|---|
| **Every request shows loading, error and empty states** | List: "Loading dealers…", error + **Try again**, and "No dealers match “…”" / "No dealers yet". A search keeps the old list dimmed while it loads. Detail and edit: loading, 404 "Dealer not found", error + Try again. Save: "Saving…" with the button disabled, and errors other than 422 in the status line. Delete: "Deleting…" with both buttons disabled, and the error inside the confirm box | `?delay=3`: both panels show their loading text. `?fail`: both show "The API answered 503." + Try again. `?q=zzz`: "0 dealers" and "No dealers match “zzz”." `/dealers/99`: "Dealer not found". Delete with Rails stopped: "Could not delete. Could not reach the API…", and both buttons work again |
| **Switching quickly between two dealers never shows the wrong one** | `useFetch` aborts the old request in the effect cleanup. It also stores which request its data belongs to, and reports `loading` until that matches the current URL (see below) | `?delay=1`, clicked Gulf Auto Traders and then Emirates Drive 300 ms later: `GET /dealers/2` → **`ERR_ABORTED`**, `GET /dealers/5` → 200, and the page only ever showed "Loading dealer…" and then **Emirates Drive** |
| **Rails 422 errors appear on the right fields** | `railsErrorsToFormik(err.response.data.errors)` → `setErrors`. The messages are translation keys, so they work in Arabic too | Changed Gulf Auto Traders' email to ` SALES@alnoor.example ` and its licence to `100203`. Yup passed both, Rails normalised the email and answered **422** `{ email: ["has already been taken"], licence_number: ["has already been taken"] }`. Both messages appeared under their own fields, and focus went to Trade licence number (the first one on screen) |
| **Refresh and the back button work on every page** | Everything lives in the URL: `?q=` for the search and `:id` for the dealer. Links keep the search (`{ pathname, search }`). Save and Delete navigate with `replace: true` | A refresh on `/dealers?q=zzz`, `/dealers/99` and `/dealers/2/edit` each loads the right page. With real clicks: search `mo` → Al Noor Motors → Edit → Save → Back → Back → Back went `/dealers/1?q=mo` → `/dealers?q=mo` → `/dealers`, and the search box followed the URL each time. After a delete, Back goes to the list, not to the deleted dealer. On the built site, the deep link `/w2-checkpoint/site/dealers/3/edit?q=de` opens the edit form with the filtered list |
| **Formik form with Yup validation, PATCH on save** | `dealerSchema`: name 2–80, a city from the list, a valid email, a UAE phone `+971` + 8–9 digits (spaces and dashes allowed), and a 6-digit licence. `schema.cast` sends the cleaned values | Phone `050` → "Enter a UAE number starting +971…" and **no PATCH was sent**. Name "Gulf Auto Traders LLC" and phone `+971 50 123-4599` → `PATCH /dealers/2` 200, back to the detail with "Dealer updated.", the phone stored as `+971501234599`, and the list updated |
| **Delete with a confirm step** | Delete → an inline box "Delete Desert Wheels? This can’t be undone." with **Yes, delete** / **Cancel**. Focus moves to Cancel, so pressing Enter by accident is safe, and goes back to Delete on cancel | Rails logged `DELETE /dealers/4`. The page went to `/dealers` with "Deleted Corniche Cars.", and the list refreshed without it |

Also checked: Arabic at 375 px (right to left, "8 وكلاء", no horizontal scroll), and the viewer (Omar) sees no Edit or Delete, while `/dealers/2/edit` shows "Only admins can make changes."

### Bugs I found while testing

1. **One frame of the wrong dealer.** I sampled the page continuously while switching from Desert Wheels to Corniche Cars. With the Day 10 `useFetch`, React committed this state:

   ```
   url /dealers/4 | list highlights Corniche Cars | detail shows Desert Wheels
   ```

   The new `id` renders before the effect runs, and on that render the reducer still says `success` with the old data. The fix: the reducer stores the request `key` (`path?query`) with its data, and the hook works out the status during render:

   ```js
   const key = `${path}?${query}`
   const status = state.key === key ? state.status : 'loading'
   ```

   After the fix, the first commit for the new URL already shows "Loading dealer…". It also covers a response that arrives after the abort was too late: its key won't match, so it can't be shown. Every page using `useFetch` gets this, including the car pages.

2. **CORS only allowed `/cars*`.** The first load of `/dealers` failed with "Could not reach the API". Rails answered 200 with no `Access-Control-Allow-Origin` header, because the `rack-cors` resource was `"/cars*"`. I changed it to `"*"`.
3. **Focus went to the wrong field after a 422.** It followed the schema's field order (email first), not the order on screen (licence first). `DEALER_FIELDS` now matches the layout.
4. **On a phone, the dealer's details were below the whole list.** The detail panel now comes first on narrow screens (`order: -1`).

### Known limits

- After Save, the edit entry in history is replaced. Back from the updated dealer goes to the same dealer as it was before Edit, not to the form.
- The "Dealer updated" or "Deleted …" flash stays visible if Back lands on the same page component, because the message is kept in that component's state.

## Week 2 test answers

Closed book: write these from memory on the day. These are my reference answers to revise from.

**1. Explain "UI is a function of state" in two sentences.**

A component doesn't change the screen step by step. It returns a description of what the screen should look like for the current props and state, like a Rails view rendering from its instance variables. When state changes, React calls the component again and updates the DOM to match, so the same state always gives the same UI.

**2. What is wrong with `cars.sort(byPrice); setCars(cars)`? Fix it.**

`sort` **mutates** the array in place, so it changes the current state directly. Then `setCars` gets the **same array reference**, React sees `Object.is(old, new)` is true, and it may skip the re-render, so the screen doesn't change. Anything else holding that array has also changed under its feet.

```js
setCars((cars) => cars.toSorted(byPrice))   // or [...cars].sort(byPrice)
```

Better still, don't store the sorted list at all: keep `sort` in state (or the URL) and derive `const visible = cars.toSorted(byPrice)` during render.

**3. Write a `useEffect` that fetches car `id` and ignores the response if `id` changed before it arrived.**

```js
useEffect(() => {
  let ignore = false
  const controller = new AbortController()
  setStatus('loading')
  api.get(`/cars/${id}`, { signal: controller.signal })
    .then(({ data }) => { if (!ignore) { setCar(data); setStatus('success') } })
    .catch((error) => { if (!ignore && !axios.isCancel(error)) { setError(error); setStatus('error') } })
  return () => { ignore = true; controller.abort() }
}, [id])
```

When `id` changes, React runs the cleanup of the previous effect first. That aborts the old request and marks its result as ignored, so a slow response for the old `id` can never overwrite the new one. (`ignore` alone is enough; `abort` also cancels the request on the network.)

**4. What is wrong with `useEffect(() => setTotal(price * qty), [price, qty])`? Rewrite it.**

It stores **derived** data in state and syncs it with an effect. That costs an extra render on every change, and the first render after `price` or `qty` changes shows the **old** total. There's also a second copy of the data that can drift. Calculate it during render:

```js
const total = price * qty            // useMemo only if it were expensive
```

**5. List everything that makes a component re-render.**

- Its **own state** changes: `setState` / `dispatch` with a new value (by `Object.is`). That includes state inside the custom hooks it calls.
- Its **parent re-renders**. Children re-render by default, even if their props didn't change, unless they're wrapped in `memo` and the props are equal.
- A **context it reads** gets a new value. This happens even inside `memo`. The router's location and params come through context too.
- An external store it subscribes to changes (`useSyncExternalStore`).
- A **new `key`** doesn't re-render: it remounts the component with fresh state.
- In development, Strict Mode renders twice on purpose.

Props changing isn't a trigger on its own: new props only arrive because the parent rendered.

**6. Trace `/cars/42/edit` from the URL to the component and the request it makes.**

1. **The browser loads the page.** Locally, Vite serves `index.html` for any path. On GitHub Pages there's no such path, so `404.html` redirects to `…/site/?redirect=cars/42/edit` and a script in `index.html` puts the real URL back with `history.replaceState`.
2. **React Router matches the URL.** `createBrowserRouter` (with `basename` set to the base path) matches `/` (`Layout`) → `cars` → `:id/edit`, with `params = { id: '42' }`.
3. **The components render** as `Layout` → `<Outlet>` → `RequireAdmin` → `EditCarPage`. `EditCarPage` reads `id` with `useParams()`.
4. **The request goes out.** `useFetch('/cars/42')` dispatches `started`, and its effect calls `api.get('/cars/42')`. The interceptor adds `?delay`/`?fail` if the page has them, and axios sends `GET http://localhost:4000/cars/42`.
5. **Rails answers.** The route `resources :cars` sends it to `CarsController#show`; `set_car` runs `Car.find(42)` and the controller renders JSON. A missing car raises `RecordNotFound`, which becomes a 404.
6. **The page renders the result.** A `succeeded` dispatch → `CarForm` gets `initialValues`, and a 404 → "Car not found". Saving sends `PATCH /cars/42` with `{ car: { … } }`.

**7. In pseudo-code, map a Rails 422 error payload onto Formik field errors.**

```js
onSubmit: async (values, { setErrors, setStatus }) => {
  try {
    const saved = await api.patch(`/dealers/${id}`, { dealer: values })
    navigate(`/dealers/${saved.data.id}`)
  } catch (err) {
    if (err.response?.status !== 422) return setStatus('Could not save')
    // { errors: { email: ["has already been taken"], base: ["…"] } }
    const fieldErrors = {}
    for (const [field, messages] of Object.entries(err.response.data.errors)) {
      fieldErrors[field] = `${humanize(field)} ${messages.join(' and ')}`
    }
    setErrors(fieldErrors)                       // shows under each field
    const unknown = keys(fieldErrors) not in the form's fields   // e.g. base
    if (unknown.length) setStatus(join their messages)
  }
}
```

Rails field names must match the form's field names, so name Formik fields after the Rails attributes (`licence_number`, not `licenceNumber`).

**8. Give two user-facing benefits of keeping filters in the URL.**

- **Refresh, bookmark and share** keep the view. Reload `/dealers?q=mo`, or send it to a colleague, and you see the same filtered list.
- **The back button** steps back through filter changes. Opening a record and pressing Back returns you to the same filtered list. Open in new tab works too.

**9. When would you choose Context over props? When would you not?**

**Context:** for a value that many components at different depths need, that is about the whole app and changes rarely: the current user, the locale and direction, the theme. Without it, you'd pass it through layers that don't use it.

**Not:**
- When the data only goes one or two levels down; plain props are explicit and easy to follow.
- When composition solves it (pass `children` or elements instead).
- When the value changes often: every consumer re-renders, even inside `memo`.
- For server data per page; use a fetch hook or cache.

Context also hides a dependency: a component only works under its provider.

**10. What does an infinite render loop caused by an effect look like, and how do you fix it?**

**What it looks like:** an effect sets state that is in its own dependency list, or depends on an object, array or function created during render (a new one every time). So you get render → effect → setState → render → … for ever. The Network tab fills with the same request over and over, the CPU fans spin, the page flickers or freezes, and React logs "Maximum update depth exceeded".

**How to fix it:**
- Fix the dependencies. Depend on primitives (an `id`, or a query string like my `useFetch` builds), or memoise the object with `useMemo`/`useCallback`, or move it inside the effect.
- Use a functional update (`setCount((c) => c + 1)`) so the state isn't a dependency.
- Add a guard (`if (value !== next) setValue(next)`).
- Most often: don't use an effect at all. Calculate derived values during render.
