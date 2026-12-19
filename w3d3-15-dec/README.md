# Week 3, Day 3 (15 Dec): Auth, permissions, web security

## Assignment

Login page, request interceptor, refresh-on-401, ProtectedRoute, a button hidden by permission.

**Live page:** [farvatalib.github.io/frontend-6-week-plan/w3d3-15-dec/site/](https://farvatalib.github.io/frontend-6-week-plan/w3d3-15-dec/site/). It opens on the sign-in page; the demo accounts are listed there. Sign in as Omar (viewer) and the Quick edit / Edit / Add buttons disappear. The demo's access token lasts **20 seconds**, so wait a bit, click any page and the app refreshes it without you noticing.

Code:
- **Rails** ([`cars-api`](../cars-api/)):
  - `User` with `has_secure_password` and a `role` (admin or viewer). Two seeded users, Sara (admin) and Omar (viewer)
  - [`AccessToken`](../cars-api/app/models/access_token.rb): a signed, short-lived token (`MessageVerifier`, 5 minutes, or `ACCESS_TOKEN_TTL` seconds)
  - [`RefreshToken`](../cars-api/app/models/refresh_token.rb): a random token. Only its SHA-256 digest is stored, it lasts 7 days and is **rotated** on every use
  - [`SessionsController`](../cars-api/app/controllers/sessions_controller.rb): `POST /session` (sign in), `POST /session/refresh`, `DELETE /session` (sign out)
  - [`ApplicationController`](../cars-api/app/controllers/application_controller.rb): every request needs `Authorization: Bearer …` (401 otherwise); `require_admin!` returns 403 for viewers on create, update and delete
- **React** ([`car-listings-admin/src/`](../car-listings-admin/src/)):
  - [`api/client.js`](../car-listings-admin/src/api/client.js): the access token in memory, the refresh token in `localStorage`, a request interceptor that adds the header, and a response interceptor that refreshes on 401 and retries the request once
  - [`contexts/CurrentUserProvider.jsx`](../car-listings-admin/src/contexts/CurrentUserProvider.jsx): `signedOut | restoring | signedIn`, `signIn`, `signOut`. The fake user switcher from Day 10 is gone
  - [`components/ProtectedRoute.jsx`](../car-listings-admin/src/components/ProtectedRoute.jsx): sends you to `/login` and remembers where you were going
  - [`pages/LoginPage.jsx`](../car-listings-admin/src/pages/LoginPage.jsx): an antd form. On success it goes back to that page
  - Permission-hidden UI: the table's **Quick edit** column, **Add a car** in the nav, and **Edit** on the car and dealer pages render only for `isAdmin`. `RequireAdmin` still guards the edit routes
  - The [mock API](../car-listings-admin/src/api/mockAdapter.js) used by the published page has the same endpoints, tokens, rotation, 401s and 403s

## The flow

```
sign in ──► POST /session ─► { access_token (5 min), refresh_token (7 days), user }
              access token: module variable      refresh token: localStorage

every request ──► request interceptor adds  Authorization: Bearer <access>
                  │
                  ├─ 200 ─► done
                  └─ 401 ─► refreshSession()  ── one shared promise ──► POST /session/refresh
                              ├─ ok   ─► store the new pair, replay the original request once
                              └─ fail ─► endSession() ─► ProtectedRoute ─► /login (with `from`)

page reload ──► no access token in memory ─► "restoring" ─► refreshSession() ─► signedIn or /login
```

### The response interceptor

```js
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config
    if (error.response?.status !== 401 || !original || original._retry || original.url.startsWith('/session')) {
      return Promise.reject(error)
    }
    original._retry = true
    try {
      await refreshSession()
    } catch {
      endSession()
      return Promise.reject(error)
    }
    return api(original)
  },
)
```

- **`_retry`** stops a loop: if the replayed request is still 401, it fails instead of refreshing forever.
- **`/session` requests are skipped.** A 401 from sign-in means a wrong password, and a 401 from refresh means the session is over. Neither should trigger a refresh.
- **Replaying the request is just `api(original)`.** The request interceptor runs again and puts the *new* token on it.

### One refresh, however many 401s

```js
export function refreshSession() {
  if (!refreshPromise) {
    refreshPromise = api.post('/session/refresh', { refresh_token: readRefreshToken() })
      .then(({ data }) => { startSession(data); return data })
      .finally(() => { refreshPromise = null })
  }
  return refreshPromise
}
```

Without the shared promise, two 401s would send two refreshes with the **same** refresh token. Rotation revokes it on the first use, so the second refresh gets 401 and signs the user out. The Labs page fires two `GET /cars` at once, which made this easy to test (see the evidence table). React's StrictMode runs the restore effect twice on reload: the same thing, and the same fix.

### Where the tokens live

| | Access token | Refresh token |
|---|---|---|
| Lifetime | 5 min (20 s in the demo) | 7 days, single use |
| Stored in | a module variable | `localStorage` |
| Survives reload | No (that's what `restoring` is for) | Yes |
| On the server | Nothing stored: signed, checked by signature and expiry | SHA-256 digest + `expires_at` + `revoked_at` |
| If stolen by XSS | Usable for minutes | Usable once, and the real user's next refresh then fails |

The better place for the refresh token is an **`HttpOnly`, `Secure`, `SameSite` cookie** that JavaScript can't read at all. That needs Rails on the same site as the app (or `credentials: true` CORS plus CSRF protection), and the published page has no server. `localStorage` is the trade-off I made, and it only works because the access token is short and the refresh token rotates.

### 401 vs 403

| | Meaning | Rails | React |
|---|---|---|---|
| **401** | "I don't know who you are" (no token, bad token, expired) | `authenticate!` | Refresh, replay; if that fails, go to `/login` |
| **403** | "I know who you are, and you can't do this" | `require_admin!` | Show "You don't have permission to do that." Refreshing won't help |

Hiding the button is for the user. **The 403 is the security**: anyone can send a `PATCH` with curl.

## In my work app

The admin app I work on does the same thing with a few differences:
- **Same pattern:** a global axios response interceptor turns a 401 into a refresh-token round trip and retries the request once, with one shared `refreshPromise`.
- **Cookies, not memory:** the tokens travel as headers (`authorization`, `refresh-token`, plus Devise-style `client` and `uid`) and are stored in JavaScript-readable cookies.
- **After a refresh:** it quietly refetches what the sign-in flow normally loads (tenant config, permissions, a socket token), because the user never went through the sign-in page.
- **When the session is over:** no refresh token, a failed refresh, or a 401 after the retry. It clears the cookies, purges the persisted Redux store and reloads the page. It returns a promise that never settles, so no page shows an error while the reload happens.
- **Permissions:** a list of route permissions comes from the server with the user's roles. A `getPermission(resource, action)` helper hides menu items and buttons, and the same permission is checked again on the server.

## Evidence (tested in the browser)

Against Rails, started with `ACCESS_TOKEN_TTL=20` so expiry happens during a test. API checks with curl first:

| Test | Result |
|---|---|
| `GET /cars` with no token | **401** |
| `POST /session` with a wrong password | **401** `{"error":"invalid_credentials"}` |
| `POST /session` as `OMAR@example.com ` (caps, trailing space) | 201. User `{ id: 2, name: "Omar", role: "viewer" }`, `expires_in: 20` |
| Omar `GET /cars` | 200 |
| Omar `PATCH /cars/1` | **403** `{"error":"forbidden"}` |
| `POST /session/refresh` | 200 with a new pair |
| The same refresh token again | **401** `invalid_refresh_token`: rotated, single use |
| The first access token after 21 s | **401** `{"error":"token_expired"}` |

In the app:

| Test | Result |
|---|---|
| Open `/cars/table?sort=price-desc` signed out | Lands on `/login`. `history.state` holds `from: /cars/table?sort=price-desc`. No API call made |
| Wrong password | `POST /session` → 401, "Wrong email or password." in a `role="alert"` box, still on `/login` |
| Sign in as Omar | `POST /session` → 201, back on `/cars/table?sort=price-desc`. "Signed in as Omar (viewer)", **no Actions column**, no "Add a car" link |
| Omar opens `/cars/9/edit` directly | "Only admins can make changes." (`RequireAdmin`) |
| Wait 21 s, open Labs (two `GET /cars` at once) | `GET /cars` → 401, `GET /cars` → 401, **one** `POST /session/refresh` → 200, then both `GET /cars` → 200 |
| Reload | **One** `POST /session/refresh` (StrictMode runs the effect twice, the shared promise sends one request), still signed in, same page |
| Sign out | `DELETE /session` → 204, `/login`, refresh token removed from `localStorage`, revoked in the DB |
| Forged refresh token in `localStorage`, open `/cars/table?page=2` | `POST /session/refresh` → 401, token removed, `/login` with `from: /cars/table?page=2` |
| Sign in as Sara | Back on `/cars/table?page=2` (the `from` above), 2 "Quick edit" buttons for the Kia rows |
| Sara: wait 21 s, Quick edit, price 114,000, Save | `PATCH /cars/9` → **401**, `POST /session/refresh` → 200, `PATCH /cars/9` → **200** (replayed with its body), list refetched, modal closed. Seeds reset afterwards |
| DB after the run | Omar: 5 refresh tokens, 4 revoked, 1 usable (the curl one) |
| Built site (mock): deep link `cars/table?sort=km-desc` signed out | `/login` with the demo hint, then back to the sorted table as Omar, 0 buttons |
| Built site: wait 21 s, next page | New refresh token in `localStorage`, page 2 shown, still Omar. Reload: still signed in, 1 usable token in the mock's store |
| `oxlint` | 0 warnings, 0 errors |

### Bugs I found while testing

1. **The mock signed people out on their first refresh.** I had written `users.find((u) => u.id === revokeRefreshToken(token))`. `find` calls its callback once per user, so the revoke ran on Sara's row first (revoking Omar's token and returning his id, which didn't match Sara), then ran again on Omar's row and found nothing. I spotted it by wrapping `localStorage.setItem` and logging: two writes of `{}` in the same millisecond. A side effect inside a callback that runs more than once, the same lesson as StrictMode's double effects. Fixed by revoking first, then looking the user up.
2. **Signing out kept the old page.** After Omar signed out from `/cars/9/edit`, `ProtectedRoute` stored that page as `from`, so the next person to sign in was sent to Omar's last page. Sign-out now goes to `/login` with `replace` and no `from`.

### Known limits

- **Two tabs can race.** Both read the same refresh token. If both refresh at the same moment, one wins and the other is signed out. Fixes: a `storage` event listener, or a `BroadcastChannel` so only one tab refreshes.
- The Redux store isn't cleared on sign-out, so the next user briefly sees the cached list before their own fetch replaces it.
- `localStorage` for the refresh token is the trade-off explained above; an `HttpOnly` cookie is the real fix.
- No rate limiting on `POST /session` (Rails 8 has `rate_limit` for that).
- The demo passwords are in the seeds and on the published sign-in page on purpose: it's a demo with no real data.

## Self-check

Try answering out loud first, then open the answer.

**1. What's the difference between authentication and authorisation?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **Authentication**: who are you? Here: email and password at sign-in, then the bearer token on every request. Failing it gives **401**.
- **Authorisation**: what are you allowed to do? Here: `require_admin!` on create, update and delete. Failing it gives **403**.

Omar is authenticated (his GETs work) but not authorised to `PATCH`.

</details>

**2. Why keep the access token short and the refresh token long?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The access token goes out on **every** request and isn't checked against the DB (only its signature and expiry), so it can't be revoked. Keeping it short limits the damage if it leaks.

The refresh token is used rarely, is checked against the DB, and can be revoked (sign-out) and rotated (single use). That's what lets the user stay signed in for days without a long-lived bearer token.

</details>

**3. What goes wrong when three requests 401 at the same time, and how do you stop it?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Each one starts its own refresh with the same refresh token. With rotation, the first refresh revokes it, the other two get 401, and the user is signed out even though nothing was wrong.

Fix: **one shared refresh promise**. The first 401 starts the refresh, the others `await` the same promise, then all three replay with the new access token. I saw exactly this on the Labs page: two 401s, one refresh, two 200s.

</details>

**4. Where should tokens live, and what's the trade-off?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **Memory** (a module variable): XSS can still use it while the page is open, but it's gone on reload. Good for the short access token.
- **`localStorage`**: survives reloads, but any script on the page (XSS) can read it.
- **`HttpOnly` cookie**: JavaScript can't read it at all. The browser sends it automatically, so you then need CSRF protection (`SameSite`, a CSRF token) and the API on the same site or CORS with credentials.

I used memory + `localStorage` because the demo has no server. In production I'd put the refresh token in an `HttpOnly` cookie.

</details>

**5. Why isn't hiding a button enough?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The browser is the user's: they can open DevTools, call the API with curl, or replay a request. Hidden buttons are UX: they stop people clicking things that will fail. The **server** must check every write (here `require_admin!` → 403). I tested Omar's `PATCH` with curl to prove it.

</details>

## Notes and questions

- Rails 8 can generate an authentication system (`bin/rails generate authentication`). It's cookie and session based, made for server-rendered pages, so I wrote the token version by hand.
- `MessageVerifier` tokens are signed, not encrypted: the user id inside is readable (base64). Fine for an id, never for secrets.
- The replayed request reuses the original config, `signal` included, so a page change during a refresh still cancels it.
