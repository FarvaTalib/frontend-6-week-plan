# Week 3, Day 5 (15 Dec): Testing

## Assignment

Three component tests plus one test of the edit form showing a Rails 422 error.

No new live page today: tests don't change what the app does. The app as of today is the [Day 14 page](https://farvatalib.github.io/frontend-6-week-plan/w3d4-15-dec/site/cars/all).

Run them:

```bash
cd car-listings-admin
yarn test          # vitest run, once
yarn test:watch    # vitest, re-runs on save
```

Code (all in [`car-listings-admin/`](../car-listings-admin/)):
- **Setup:** [`vite.config.js`](../car-listings-admin/vite.config.js) (`test.environment: 'jsdom'`, `setupFiles`, and `VITE_API_URL=http://api.test` so the real axios client runs instead of the in-browser mock) and [`src/test/setup.js`](../car-listings-admin/src/test/setup.js) (jest-dom matchers, MSW on, cleanup after each test)
- **MSW:** [`src/test/server.js`](../car-listings-admin/src/test/server.js). `onUnhandledRequest: 'error'` fails any test that makes a request it didn't mock
- **Render helper:** [`src/test/render.jsx`](../car-listings-admin/src/test/render.jsx): a fresh Redux store, the real `LocaleProvider`, and a memory router for each test
- **Component tests:**
  - [`components/CarCard.test.jsx`](../car-listings-admin/src/components/CarCard.test.jsx): what the card shows; the heart saves and unsaves
  - [`components/ProtectedRoute.test.jsx`](../car-listings-admin/src/components/ProtectedRoute.test.jsx): signed out → `/login` with `from`; restoring → waiting message; signed in → the page
  - [`components/ErrorBoundary.test.jsx`](../car-listings-admin/src/components/ErrorBoundary.test.jsx): fallback instead of a crash; Try again; `resetKey`
- **The 422 test:** [`pages/EditCarPage.test.jsx`](../car-listings-admin/src/pages/EditCarPage.test.jsx): the real edit page, the real Formik form, the real axios client; only the network is fake

Versions, pinned: Vitest 4.1.12, jsdom 26.1.0, React Testing Library 16.3.3, user-event 14.6.15, jest-dom 6.9.1, MSW 2.14.7. The newest jsdom, jest-dom and MSW need Node 22, and this machine runs Node 20 (see Bugs).

## The 422 test

```jsx
it('shows a Rails 422 on the VIN field and stays on the form', async () => {
  const user = userEvent.setup()
  let sentBody
  server.use(
    http.get(`${API}/cars/9`, () => HttpResponse.json(sportage)),
    http.patch(`${API}/cars/9`, async ({ request }) => {
      sentBody = await request.json()
      return HttpResponse.json({ errors: { vin: ['has already been taken'] } }, { status: 422 })
    }),
  )
  const { router } = renderRoutes(
    [{ path: '/cars/:id/edit', element: <EditCarPage /> }, { path: '/cars/:id', element: <h1>Car page</h1> }],
    { path: '/cars/9/edit' },
  )

  const vin = await screen.findByRole('textbox', { name: 'VIN' })
  await user.clear(vin)
  await user.type(vin, '2HKRW2H50NH600001')
  await user.click(screen.getByRole('button', { name: 'Save changes' }))

  expect(await screen.findByText('VIN has already been taken.')).toBeInTheDocument()
  expect(vin).toHaveAttribute('aria-invalid', 'true')
  expect(vin).toHaveAccessibleDescription('VIN has already been taken.')
  expect(vin).toHaveFocus()
  expect(sentBody.car).toMatchObject({ vin: '2HKRW2H50NH600001', price: 197500 })
  expect(router.state.location.pathname).toBe('/cars/9/edit')
})
```

What it proves, end to end:
1. The page loads the car with `GET /cars/9` and fills the form (`findByRole` waits for it).
2. The user types and submits like a person: `user-event` sends real key and click events, not a `fireEvent` shortcut.
3. The `PATCH` body is `{ car: { … } }` the way Rails' `params.expect(car: …)` wants it, with the price cast back to a number.
4. Rails' `{ errors: { vin: ['has already been taken'] } }` becomes **"VIN has already been taken."** on the field. `railsErrorsToFormik`, Formik's `setErrors` and the translation all run.
5. Accessibility: the field is `aria-invalid`, the error is its accessible description, and focus moves to it.
6. The user is **not** sent away from the form.

Why MSW and not `vi.mock('../api/cars.js')`: with a module mock, the test would only prove that my component calls a function. MSW intercepts the **HTTP request**, so axios, the interceptors, the URL, the JSON body and the error object (`err.response.status === 422`) are all real.

## Queries: what I reached for

| Need | Query | Why |
|---|---|---|
| The VIN input | `findByRole('textbox', { name: 'VIN' })` | Found by its `<label>`, the way a screen reader finds it. If I broke the `htmlFor`, this test would catch it |
| The heart | `getByRole('button', { name: 'Save 2021 Mazda Mazda 2' })` | The accessible name comes from `aria-label`; `aria-pressed` is the state |
| The fallback | `getByRole('alert')` | It's how the error is announced |
| Something that should be gone | `queryByRole('alert')` + `.not.toBeInTheDocument()` | `getBy` would throw instead of returning `null` |
| Something that appears later | `findBy…` | Retries until it shows up or times out (1 s) |

No `container.querySelector`, no test ids. Day 12's note applies here: antd's sort headers have no `button` role, so a test for them would use `getByRole('columnheader', { name: /Price/ })` and check `aria-sort`.

## Do the tests catch bugs? I broke the code on purpose

A test that can't fail is worth nothing, so I broke each piece of code once and ran its test:

| Change to the code | Test result |
|---|---|
| `RecordForm`: don't call `setErrors(errors)` on a 422 | ✗ 422 test: *Unable to find an element with the text: VIN has already been taken.* |
| `CarCard`: `aria-pressed={false}` always | ✗ heart test: *Expected the element to have attribute aria-pressed="true"* |
| `ProtectedRoute`: drop `state={{ from: location }}` | ✗ "remembers where they were going" (the other two still pass) |
| `ErrorBoundary`: never reset on `resetKey` | ✗ "clears the error when the resetKey changes" (Try again still passes) |

Restored all four: 8 passed. Each break failed **only** the test about that behaviour, which is what I want.

## In my work app

The admin app I work on has **no automated front-end tests**: no test runner in `package.json`, no `*.test.*` files, no MSW or Testing Library. Checks are manual on staging, plus lint. If I started there, I'd copy today's setup: the 422-on-field test first (forms are where regressions hurt), then the permission-hidden buttons, then the 401 refresh interceptor with two concurrent requests.

## Evidence

`yarn test` output (Vitest 4.1.12, `--reporter=verbose`):

```
 ✓ src/components/ErrorBoundary.test.jsx > ErrorBoundary > shows the fallback instead of crashing, and recovers on Try again 76ms
 ✓ src/components/ErrorBoundary.test.jsx > ErrorBoundary > clears the error when the resetKey changes 5ms
 ✓ src/components/ProtectedRoute.test.jsx > ProtectedRoute > sends a signed-out user to /login and remembers where they were going 55ms
 ✓ src/components/ProtectedRoute.test.jsx > ProtectedRoute > waits while the session is being restored 3ms
 ✓ src/components/ProtectedRoute.test.jsx > ProtectedRoute > renders the page for a signed-in user 4ms
 ✓ src/components/CarCard.test.jsx > CarCard > shows the car and links to its page 58ms
 ✓ src/components/CarCard.test.jsx > CarCard > saves and unsaves the car with the heart button 29ms
 ✓ src/pages/EditCarPage.test.jsx > EditCarPage > shows a Rails 422 on the VIN field and stays on the form 163ms
 Test Files  4 passed (4)
      Tests  8 passed (8)
   Duration  897ms
```

| Check | Result |
|---|---|
| `yarn test` | 4 files, 8 tests passed, under 1 s |
| Code broken on purpose (table above) | Each break failed exactly the matching test |
| React Router future-flag warnings in test output | Gone after giving the test router the same `future` flags as `main.jsx` |
| `oxlint` (now including the test files) | 0 warnings, 0 errors |
| `vite build` with the `test` block in `vite.config.js` | Builds as before (Vite ignores `test`) |

### Bugs I found while setting up

1. **The newest test packages need Node 22.** `yarn add` failed on `data-urls@8` (from jsdom 27), then `cookie@2` (from MSW 2.15), then `@testing-library/jest-dom` 6.10. This machine runs Node 20. I pinned the last version of each that supports Node 20 (jsdom 26.1.0, MSW 2.14.7, jest-dom 6.9.1, Vitest 4.1.12) rather than upgrade Node mid-course.
2. **Yarn 1 crashed while installing Vitest:** *"Invariant Violation: could not find a copy of vite to link in …/vitest/node_modules"*. Vitest's `vite: ^6 || ^7 || ^8` range confused Yarn 1's hoisting. A `"resolutions": { "vite": "8.4.0" }` entry in `package.json` fixed it.
3. **Warnings in the test output.** React Router warned about v7 future flags in every routed test. The app's own router sets those flags; the test router didn't. Now it does, so tests run the same router behaviour as the app.

### Known limits

- jsdom doesn't do layout, so nothing here tests virtual scrolling, `scroll.y` or anything about sizes. That needs a real browser (Playwright, or Vitest's browser mode).
- No test of the 401 → refresh → retry interceptor yet. MSW makes it easy: a handler that returns 401 once, then 200, and one that counts `POST /session/refresh` calls.
- The antd parts (Table, Modal) aren't covered. They need `window.matchMedia` stubbed in jsdom.

## Self-check

Try answering out loud first, then open the answer.

**1. What does "test behaviour, not implementation" mean in practice?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Assert what the **user** sees and does, not how the component does it:
- ✅ "After clicking Save with a taken VIN, the VIN field says *VIN has already been taken.* and has focus."
- ❌ "`setErrors` was called with `{ vin: 'error.taken' }`" or "state `errors.vin` is set".

The first survives a refactor (Formik → antd Form, for example) and fails when the user-visible thing breaks. The second breaks on every refactor and can pass while the screen is wrong.

</details>

**2. Why prefer `getByRole` over `getByTestId`?**

<details markdown="1">
<summary markdown="span">Answer</summary>

`getByRole('textbox', { name: 'VIN' })` finds the input the way assistive tech does: by role and accessible name, from the `<label>`. So the test also checks the accessibility: break the label and the test fails. A test id passes whatever the label says, and adds attributes that only exist for tests. Testing Library's order of preference: role → label → placeholder → text → … → test id last.

</details>

**3. What's the difference between `getBy`, `queryBy` and `findBy`?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **`getBy`**: must be there now. Throws if it's missing (or if there are several).
- **`queryBy`**: returns `null` if missing. Use it only to assert that something is **not** there.
- **`findBy`**: returns a promise and retries until the element appears (default 1 s). Use it for anything after a fetch or a state update, like the 422 message.

</details>

**4. Why mock the network with MSW instead of mocking axios or my API module?**

<details markdown="1">
<summary markdown="span">Answer</summary>

MSW intercepts the actual HTTP request, so everything above the network is real: my `api/cars.js`, the axios instance, the interceptors, the URL and method, the JSON body, and the error shape (`err.response.status === 422`, `err.response.data.errors`). A `vi.mock` of the module would skip all of that and only prove that a function was called. The same handlers can also run in the browser for development.

</details>

**5. What would you test with Playwright instead of Vitest + RTL?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Things that need a real browser or the whole system:
- layout and scrolling (virtual scrolling, the 375 px layout, RTL)
- the full sign-in flow against the real Rails API, including cookies and CORS
- navigation across pages and deep links on the built site (the `404.html` redirect)
- visual regressions

Keep component logic in fast RTL tests (8 tests in under a second here) and keep a few slow end-to-end journeys for the paths that matter most.

</details>

## Notes and questions

- `user-event` needs `userEvent.setup()` per test and `await` on every action. Forgetting the `await` gives you an "act" warning and flaky tests.
- Next: a test for the 401 refresh interceptor with two concurrent requests. That's the bug class Day 13 was about.
