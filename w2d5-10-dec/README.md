# Week 2, Day 5 (10 Dec): Context, reducers, custom hooks

## Assignment

Current-user Context and an EN/AR switch; extract `useFetch` and `useDebounce`.

**Live page:** [farvatalib.github.io/frontend-6-week-plan/w2d5-10-dec/site/](https://farvatalib.github.io/frontend-6-week-plan/w2d5-10-dec/site/). The header has the user and language switches. The [Labs](https://farvatalib.github.io/frontend-6-week-plan/w2d5-10-dec/site/labs) page has the new Context and Hooks labs; open the console there.

Code (all in [`car-listings-admin/src/`](../car-listings-admin/src/)):
- **Contexts:**
  - [`contexts/LocaleProvider.jsx`](../car-listings-admin/src/contexts/LocaleProvider.jsx) and [`contexts/CurrentUserProvider.jsx`](../car-listings-admin/src/contexts/CurrentUserProvider.jsx)
  - each with a `createContext` file next to it
  - [`i18n/messages.js`](../car-listings-admin/src/i18n/messages.js): the EN and AR strings
- **Custom hooks** ([`hooks/`](../car-listings-admin/src/hooks/)):
  - `useFetch` (with a `useReducer`)
  - `useDebounce`
  - `useLocale` and `useCurrentUser`
  - `useDocumentTitle`
- **Composition:** [`RequireAdmin.jsx`](../car-listings-admin/src/components/RequireAdmin.jsx) wraps the new and edit routes.
- **Labs:** [`ContextLab.jsx`](../car-listings-admin/src/components/ContextLab.jsx) and [`HooksLab.jsx`](../car-listings-admin/src/components/HooksLab.jsx).
- **Smaller changes:**
  - An axios **request interceptor** in [`api/client.js`](../car-listings-admin/src/api/client.js) now adds the demo `?delay` / `?fail` switches.
  - CSS uses **logical properties** for RTL.
  - `format.js` is gone; number formatting moved into the locale context.

## The provider tree

```jsx
<StrictMode>
  <LocaleProvider>                 // value: { locale, dir, setLocale, t, formatPrice, formatKm }
    <CurrentUserProvider>          // value: { user, users, isAdmin, switchUser }
      <RouterProvider router={router} />
    </CurrentUserProvider>
  </LocaleProvider>
</StrictMode>
```

Any component below calls `useLocale()` or `useCurrentUser()`. `CarCard` is four levels down (`Layout → CarsPage → Listings → CarList → CarCard`), and it gets `t` and `formatPrice` with **no props passed through the levels in between**. Without Context, that's the prop drilling the lesson describes.

## Current user (≈ Rails `current_user`)

```js
function useCurrentUser() {
  const value = useContext(CurrentUserContext)
  if (!value) throw new Error('useCurrentUser must be used inside <CurrentUserProvider>')
  return value
}
```

- Two demo users: **Sara (admin)** and **Omar (viewer)**, switched in the header and remembered in `localStorage`. In a real app the provider would load the user from the session (for example `GET /me`) once, at the top.
- **The viewer can't see the add or edit UI:**
  - "Add a car" disappears from the nav.
  - "Edit" disappears from the car page.
  - `/cars/new` and `/cars/:id/edit` show "Only admins can add or edit cars."
- **It's UI only.** This API has no authentication, so a viewer could still `PATCH` with curl. As with Rails `before_action :authorize`, the server has to enforce permissions. The frontend only hides buttons.

## EN/AR switch

```js
const { t, formatPrice, formatKm, locale, setLocale } = useLocale()

t('cars.title')                               // "Cars" / "السيارات"
t('cars.count', { count: 2 })                 // "2 cars" / "سيارتان"
t('error.taken', { field: t('field.vin') })   // "VIN has already been taken." / "رقم الهيكل (VIN) مستخدم بالفعل."
formatPrice(87500)                             // "AED 87,500" / "‏87,500 د.إ.‏"
```

- **`t(key, vars)`** looks the key up in `messages[locale]` (falling back to English) and fills in `{placeholders}`.
- **Plurals use `Intl.PluralRules`.** English has two forms (one, other). **Arabic has six** (zero, one, two, few, many, other), so `cars.count` has six Arabic strings.
- **Numbers, currency and units use `Intl.NumberFormat`** with `ar-AE` / `en-US`.
- **Direction:** an effect in the provider sets `<html lang="ar" dir="rtl">`. CSS that said `right` / `padding-right` now says `inset-inline-end` / `padding-inline-end`, so the heart button moves to the left in Arabic by itself. Numbers and the VIN are `dir="ltr"`.
- **Yup messages are keys now** (`'error.price'`), translated when shown. A Rails `"has already been taken"` is mapped to `error.taken`.
- **Not translated:**
  - **Car data** (titles, makes, locations), because it comes from the API.
  - **The lab demos**, which are about code. They're marked `lang="en" dir="ltr"`.

## `useFetch`: a custom hook with a reducer inside

Day 9's `CarPage` and `EditCarPage` each had about 20 identical lines: three `useState`s, an effect, AbortController and retry. Now:

```js
const { status, data: car, error, retry } = useFetch(`/cars/${id}`)
const { status, data: cars = [], error, retry } = useFetch('/cars', { q: debouncedQuery })
```

```js
function fetchReducer(state, action) {
  switch (action.type) {
    case 'started':   return { ...state, status: 'loading', error: null }     // keep old data (faded list)
    case 'succeeded': return { status: 'success', data: action.data, error: null }
    case 'failed':    return { ...state, status: 'error', error: action.error }
    default:          throw new Error(`Unknown action: ${action.type}`)
  }
}
```

- **Why a reducer here:** each event changes **several values together**. Success sets the status, the data and clears the error. With three `useState`s you can forget one and reach an impossible state, like `status: 'success'` with an old error. The reducer lists every transition in one pure function, which you can test without React.
- **The effect depends on a string**, `query` (the params as a query string), not the `params` object. A new `{ q }` object every render would re-run the effect every render (Day 8: objects in dependencies).
- **It returns the raw error.** The component decides what it means: `error.response?.status === 404` shows "Car not found", and `describeError(error, t)` gives a translated message.

## `useDebounce`

```js
function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)          // a new keystroke cancels the pending update
  }, [value, delay])
  return debounced
}
```

In `CarsPage`, the **URL updates on every keystroke** (so the box and Back still work), but the **fetch uses `useDebounce(query, 300)`**. While they differ, the status says "Loading cars…".

## Evidence (tested in the browser)

| Test | Result |
|---|---|
| Typed "Kia", one key every 100 ms | **1 request** (`q=Kia`); status "Loading cars…" during the pause. Day 8's version sent `K`, `Ki`, `Kia` |
| Switched to العربية | `<html lang="ar" dir="rtl">`; tab title "السيارات · إدارة إعلانات السيارات"; nav, labels, sort options and status translated; `localStorage` remembers `ar` |
| Arabic plurals (search `""`, `1`, `Kia`, `Sorento`, `zzz`) | 12 → "12 سيارة" (many), 7 → "7 سيارات" (few), 2 → "سيارتان" (two), 1 → "سيارة واحدة" (one), 0 → "لا توجد سيارات" (zero) |
| Arabic price and mileage | "‏87,500 د.إ.‏", "34,300 كم" |
| RTL layout at 375 px | Heart on the **left** of each card, no horizontal scroll |
| Arabic edit form: price `12.5`, then a duplicate VIN | Yup: "أدخل سعرًا بعدد صحيح لا يقل عن 1,000 درهم." Rails 422 → "رقم الهيكل (VIN) مستخدم بالفعل.", focus on VIN |
| Switched to Omar (viewer) on `/cars/8/edit` | Page became "Only admins can add or edit cars."; nav lost "Add a car"; `/cars/8` shows only "Save"; `/cars/new` shows the admin-only message |
| Built site: deep link `/site/cars/3`, Arabic | Restored via `404.html`; RTL details with the "→ كل السيارات" back link |
| A throwaway component with hooks after an early `return` | `oxlint`: *React Hook "useLocale" is called conditionally*, *React Hook "useState" is called conditionally*. 2 errors |
| `oxlint` on the app | 0 warnings, 0 errors |

### Context lab (production build, console)

Each box has a "Bump tick" button that changes the context value.

| Box | Rendered after "Bump tick" | Not rendered |
|---|---|---|
| **A.** `tick` state in the parent; children written inline in the parent's JSX | parent, consumer, **memo consumer**, plain child | memo plain child |
| **B.** `TickProvider({ children })` holds the state; children passed in from outside | provider, consumer | **plain child** |

- **Every component that reads the context re-renders when the value changes.** `memo` doesn't stop it (the "memo consumer" in A).
- The plain child in A re-rendered **because its parent did**, not because of Context. `memo` stopped that one.
- In B the plain child was created by `ContextLab`, which didn't re-render. So **composition (`children`) kept it out of the render**, with no `memo` needed. My `LocaleProvider` and `CurrentUserProvider` are built the same way.

### Hooks lab (against Rails)

| Test | Result |
|---|---|
| Open `/labs` | Two `GET /cars`, one per `CarCount` component that calls `useFetch('/cars')` |
| "Reload left" | **One** more request; Left showed "loading", Right stayed "12 cars" |
| Typed `hello`, one key every 100 ms, into `useDebounce(text, 500)` | Debounced stayed "—" while typing, then became "hello" 500 ms after the last key |

Side effect I noticed: in dev, Strict Mode's first request no longer shows as `ERR_ABORTED` in the Network tab (it did on Day 8). Adding a request **interceptor** makes axios send the request after a promise tick, so Strict Mode's cleanup aborts it **before** it leaves the browser.

## Self-check

Try answering out loud first, then open the answer.

**1. What problem does Context solve, and what does it cost?**

<details markdown="1">
<summary markdown="span">Answer</summary>

**Solves prop drilling.** A value many components need (current user, locale, theme) would otherwise be passed as props through every component in between, including ones that don't use it. Here, `CarCard` gets `t` and `formatPrice` four levels down with none of `CarsPage → Listings → CarList` touching them. It's the frontend version of a `current_user` helper that every view can call.

**Costs:**
- **Hidden dependency:** a component using `useCurrentUser()` only works inside the provider. My hooks throw a clear error if it's missing. It's also harder to reuse or test.
- **Re-renders:** **every consumer re-renders when the value changes**, and `memo` doesn't help (shown in the Context lab). One big context for everything means a change to one field re-renders everyone. Split contexts by how often they change (locale and user are separate here). Keep the value stable with `useMemo` so it only changes when the data changes.
- **It isn't a state manager.** It passes values down; the state still lives in a `useState` or `useReducer` in the provider.

Try **composition** first. Passing `children` or elements down often removes the drilling without Context.

</details>

**2. When is useReducer clearer than several useState calls?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **One event changes several values together.** A fetch result sets the status, the data and clears the error. In `useFetch` that's one `dispatch({ type: 'succeeded', data })` instead of three setters that must stay in sync.
- **Some combinations should be impossible:** "success" with an error left over, "loading" with no previous data cleared. The reducer lists every allowed transition in one place.
- **The next state depends on the previous one in many ways** (a cart, a multi-step form, undo).
- **You want the logic testable without React:** `fetchReducer(state, action)` is a pure function.
- **Handlers get simpler:** they say *what happened* (`'failed'`), not *how to update*.

Stick with `useState` for independent, simple values: a toggle, an input, the `attempt` counter in `useFetch`.

Rails comparison: like moving a cluster of `update_columns` calls into a state machine (AASM) with named events.

</details>

**3. What are the two rules of hooks, and why do they exist?**

<details markdown="1">
<summary markdown="span">Answer</summary>

1. **Only call hooks at the top level:** not inside `if`, loops, nested functions, or **after an early `return`**.
2. **Only call hooks from React function components or from other hooks** (functions named `useSomething`), not from regular JS functions or class components.

**Why:** React doesn't know hooks by name. It stores each component's hook state in a list and matches it by **call order**: the first `useState` call gets slot 1, the second gets slot 2, and so on. If a hook is skipped on one render, every later hook reads the wrong slot (for example, `open` gets the locale). The `use` prefix rule lets the linter and React know which functions may contain hooks.

Measured: a throwaway component with `if (!car) return null` *before* `useLocale()` and `useState()` got **2 lint errors**, "React Hook … is called conditionally". The fix is to call the hooks first, then return early. That's also why `RequireAdmin` decides *what to render* after its hooks, not *whether* to call them.

</details>

**4. Do two components that call the same custom hook share state?**

<details markdown="1">
<summary markdown="span">Answer</summary>

**No.** A custom hook shares **logic**, not **state**. Each call gets its own `useState`/`useReducer`/`useEffect` inside the component that calls it, as if you'd pasted the hook's body there. It's like a Rails **concern**: each model that includes it gets its own instance data.

Measured in the Hooks lab: `Left` and `Right` both call `useFetch('/cars')`. That made **two** requests on load, and "Reload left" made **one** request and only Left showed "loading".

To **share** state, put it in one place and hand it down: lift it to a parent, or put it in Context. A custom hook can *read* shared state, the way `useLocale()` is a custom hook around `useContext`. Every caller then sees the same provider value.

</details>

**5. Which components re-render when a Context value changes?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **Every component that reads that context** (`useContext`, here via `useLocale` / `useCurrentUser`) and sits below the provider whose value changed, **even if wrapped in `memo`**. Plus their children, unless those children are memoised or passed in as `children`.
- **Components that don't read it don't re-render because of it.** They may still re-render for the usual reason, that their parent re-rendered.
- "Changed" means a **new value by `Object.is`**. A provider that builds `{ user, isAdmin }` fresh on every render changes every time it renders. That's why my providers wrap the value in `useMemo([userId])` / `useMemo([locale])`.

Measured (Context lab, production build):
- **A**, state in the parent: consumer, memo consumer **and** plain child rendered; only the memo plain child was skipped.
- **B**, `TickProvider` with `children`: **only** the consumer (and the provider) rendered.

</details>

## Notes and questions

- `useDocumentTitle(title)` is a small extra custom hook that replaced the `document.title` effect on every page.
- `RequireAdmin` doesn't set the page title when it blocks a page. It can't call `useDocumentTitle` only in the blocked case (rule 1). Calling it always would override the child page's title, because parent effects run after child effects.
- Next up is the Week 2 checkpoint (the Dealers resource).
