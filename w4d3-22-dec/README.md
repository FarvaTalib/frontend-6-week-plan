# Week 4, Day 3 (22 Dec): Realtime, i18n, observability

## Assignment

> **Build:** Add one translated label (check it right-to-left if your app supports Arabic); explain how one screen in your app gets live updates, or confirm it has none.

Self-check: how a socket.io subscription is cleaned up on unmount; when to use a Firebase `onValue` listener and when a one-time `get`; how i18next picks the language and what changes for a right-to-left language; what a Sentry source map shows that a raw stack trace doesn't.

The course app had no live updates, so I built one: **the cars table now updates itself when a car changes in Rails**, and shows a translated "Live" label while it's connected. The table had to recover from dropped connections, which turned up two bugs of my own and two older ones. I also mapped a minified production stack trace back to the source line. In the admin app I work on I traced how its screens get live updates, its translations and its error tracking; that part is private, so here it stays general ([In my work app](#in-my-work-app)).

Try it: [the cars table, mock mode](https://farvatalib.github.io/frontend-6-week-plan/w4d3-22-dec/site/cars/table). Sign in as Sara, open the table in two tabs and quick-edit a price in one. The other tab updates too. Switch to العربية to see the label right-to-left.

## The translated label

`table.live`: "Live" / "مباشر", shown next to the page title while the live connection is open.

```css
.live-badge { margin-inline-start: .75rem; color: #15803d; }
.live-badge::before { margin-inline-end: .375rem; background: currentColor; /* the green dot */ }
```

**Logical properties** (`margin-inline-start`, not `margin-left`) mean "the side where text starts". So the same CSS is right in both directions:

| Measured (computed style) | English, `dir="ltr"` | Arabic, `dir="rtl"` |
|---|---|---|
| Label margin | left 12 px, right 0 | left 0, right 12 px |
| Dot margin | right 6 px | left 6 px |
| Position | to the right of "Cars table" | to the left of "جدول السيارات" (badge right edge 328 px, title starts at 340 px) |

The app already sets `<html dir lang>` and antd's `ConfigProvider direction` from the language (Week 3), so this label needed no direction code of its own.

## How the cars table gets live updates

```mermaid
sequenceDiagram
    participant A as Admin (any client)
    participant C as CarsController
    participant M as Car (after_commit)
    participant AC as Action Cable "cars"
    participant T as Cars table (another tab)

    T->>AC: WebSocket /cable?token=… → Connection#connect (user from token)
    T->>AC: subscribe CarsChannel → stream_from "cars"
    A->>C: PATCH /cars/8
    C->>M: update → commit
    M->>AC: broadcast { id: 8, action: "updated" }
    AC-->>T: received
    T->>C: GET /cars?… (the normal, authorized list request)
    T-->>T: table shows the new price
```

| Piece | What it does |
|---|---|
| `Car` `after_commit` | Broadcasts `{ id, action }` with `created`, `updated` or `destroyed`. **No car data.** The table refetches through the normal API, so permissions and serialization stay in one place |
| `ApplicationCable::Connection` | Reads the access token from `?token=` (a browser WebSocket can't send an `Authorization` header) and rejects the connection without a valid user |
| `CarsChannel` | `stream_from "cars"` |
| `allowed_request_origins` | The same `FRONTEND_ORIGINS` list as CORS, now kept in one config value |
| [`src/api/live.js`](../car-listings-admin/src/api/live.js) | `subscribeToCarChanges({ onChange, onStatus })` returns an unsubscribe function |
| `CarsTablePage` | `useEffect(() => subscribeToCarChanges({ onChange: () => dispatch(fetchCars()), onStatus: setLive }), [dispatch])`, so the effect's cleanup is the unsubscribe |

**Cleanup on unmount** is the subscription's `unsubscribe()`, returned from the effect. Leaving the page logged `CarsChannel stopped streaming from cars` in Rails. The socket itself closes on sign-out.

**The URL is a function.** `createConsumer(cableUrl)` calls `cableUrl()` on every connect and reconnect, so each attempt sends the current access token, not the one from page load. The token sits in the URL, so Rails logs show `GET "/cable?token=[FILTERED]"`.

### Mock mode

The published site has no Rails, so the mock API posts each car change on a `BroadcastChannel`. Other tabs of the same browser apply the change to their own in-memory data, and their tables refetch. It's the same `subscribeToCarChanges` interface, so the page doesn't know which one it has.

## What broke when the connection dropped

I stopped and restarted Rails with the table open. The access token lasts 20 seconds in this setup, so the page's token was stale by then.

| # | What happened | Cause | Fix |
|---|---|---|---|
| 1 | The "Live" label went off and **never came back**. A price changed in the meantime (119,000 → 121,000), and the table kept showing the old one | Action Cable did retry, about 16 s later, with the expired token. Rails rejected it as `unauthorized`, and on `unauthorized` the client **stops reconnecting** for good | On a disconnect with no retry coming (`willAttemptReconnect: false`), refresh the session, then `consumer.connect()`. Measured: rejected → refreshed → reconnected and resubscribed in about 20 ms |
| 2 | Even once reconnected, the table would show data from before the drop | Changes broadcast while you're offline are gone; Action Cable doesn't replay them | `connected({ reconnected: true })` triggers one refetch |
| 3 | **Two tabs reloaded together, and one was signed out**, and the saved refresh token was gone for both (an older bug, found while testing with two tabs) | Both tabs sent the same refresh token. Rails rotates it on use, so the second request sent a revoked token and got a 401, which ends the session | `refreshSession()` now runs inside `navigator.locks.request(...)`, so tabs take turns, and the second one reads the token the first one saved. Checked by switching the lock off: one tab signed out. With it on, both stayed signed in |
| 4 | **In mock mode, quick edit silently did nothing** on any car the table was showing (another older bug) | The mock returned its own row objects. Redux freezes what it stores, so the mock's next `Object.assign` on that row threw `Cannot assign to read only property 'price'` | The mock returns copies (`structuredClone`), like a real server would |

## Reading a production stack trace

I built the app with `--sourcemap hidden`. That writes the `.map` file but leaves out the `//# sourceMappingURL` comment, so browsers don't look for it. I kept the map off the server, opened `/cars/all?boom` (a page that throws on purpose, from Week 3) and copied the error:

```
Error: Could not render car 3
    at render (…/assets/index-Db7Tb_Rm.js:373:43472)
    at …/assets/index-Db7Tb_Rm.js:286:20980
    at a7 (…/assets/index-Db7Tb_Rm.js:286:20869)
    at Go (…/assets/index-Db7Tb_Rm.js:355:49053)
```

Then I looked each frame up in the map with Node's built-in `module.SourceMap` (`findEntry`):

```
373:43472 -> src/pages/AllCarsPage.jsx:31:45
286:20980 -> node_modules/rc-table/es/Cell/useCellRender.js:31:24 (render)
286:20869 -> node_modules/rc-table/es/Cell/useCellRender.js:20:17 (useMemo)
355:49053 -> node_modules/react-dom/cjs/react-dom-client.production.js:4645:21 (Component)
```

Line 31 of `AllCarsPage.jsx` is the `throw`. Without the map, all you know is "column 43,472 of a one-line bundle". With it, you get the file, the line and the function names, which is what Sentry shows when the release's maps are uploaded. The server never had the map: requesting it returned the app's HTML fallback page.

## In my work app

I read how the admin app I work on handles all four topics. No code changes there; this is what I found:

- **Live updates use two mechanisms.** Auction screens listen to a realtime database: the backend writes the auction's state there when its status changes, and the page's listener re-renders. Another area uses a socket.io connection.
- **One listener is never cleaned up.** A second listener is added every time the auction data changes, and the old one is never removed, not even on unmount. Listeners pile up while you watch an auction. The fix is to return an unsubscribe function from that effect, the way the first listener on the same page already does.
- **One socket connects on import**, before any screen needs it, because it doesn't set `autoConnect: false`. Its reconnect handlers are on the socket rather than its manager, so they never fire. A second socket client in the same app does this correctly.
- **Translation is partial.** Strings are keyed by their English text and translated once, when the module loads, so changing language needs a reload. The second language turns on right-to-left only in one component's settings; the page itself never gets `dir="rtl"`.
- **Error tracking runs only on live builds.** It sets the user and tenant, and only live builds upload source maps, then delete them from the build. One bug: API errors are captured *before* their request details are attached, so the details end up on the next error instead.

## Evidence

| Check | Result |
|---|---|
| Live update, Rails | `curl PATCH /cars/8` → Rails `CarsChannel transmitting {"id" => 8, "action" => "updated"}` → the open table refetched and showed the new price within a second |
| Create and delete | `Broadcasting to cars: {id: 5001, action: "created"}`, then `"destroyed"` |
| Cleanup | Leaving the page: `CarsChannel stopped streaming from cars` |
| Socket auth | `GET "/cable?token=[FILTERED]" [WebSocket]`; with an expired token: `unauthorized` |
| Restart with a stale token | Before: never recovered. After: reconnected in about 20 ms, then a change showed up (121,000 → 115,000, back to the seeded price) |
| Mock, two tabs | One quick edit (115,000 → 99,000): both tabs showed AED 99,000 |
| Two tabs reloading together | Without the lock: one signed out. With it: both signed in |
| RTL | Margins measured above |
| Source map | 4 frames mapped; the first is the `throw` line |
| Lint / tests / build | oxlint clean, 10 tests pass, `vite build` works |

### Known limits

- **Your own edit refetches twice**: once from the save, once from the broadcast.
- **Every change refetches the current page**, even when the changed car isn't on it. On a busy table I'd debounce it, or patch the row when the payload can carry it safely.
- **The `async` cable adapter only works in one process.** A change made from `bin/rails console` or `runner` doesn't reach the browser, and nor does anything that skips callbacks (`update_all`). Production would need Redis or Solid Cable.
- **The token is checked once, at connect.** A user signed out elsewhere stays connected until their next reconnect. The payload carries no data, so all they learn is that some car changed.
- **The token in the URL** is filtered in Rails logs, but a proxy in front could still log it. The alternatives are a cookie or sending the token in the first message.
- **The socket stays open** after you leave the table (unsubscribed, idle) until you sign out.
- **Mock mode** only reaches tabs of the same browser. Each tab keeps its own data, so reloading one resets it to the seed data.
- **Pages:** the sites for Days 12 to 17 hadn't published since 992db67. GitHub's Jekyll step read JSX like `theme={{ token: … }}` in a README as a template tag and failed. A `.nojekyll` file turns that step off, so Pages now serves the files as they are.

## Self-check

**1. How is a socket.io subscription cleaned up when its component unmounts?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Register the handler in a `useEffect` and return a cleanup that removes *that same handler*: `socket.on('price', onPrice)`, then `return () => socket.off('price', onPrice)`. If the component owns the connection, the cleanup also calls `socket.disconnect()`. Create the socket with `autoConnect: false` and call `connect()` in the effect, so importing the module doesn't open a connection. Connection events like `reconnect` belong to the manager (`socket.io.on(...)`), not the socket. My Action Cable version is the same shape: the effect returns `subscription.unsubscribe()`.

</details>

**2. When do you use a Firebase `onValue` listener, and when a one-time `get`?**

<details markdown="1">
<summary markdown="span">Answer</summary>

`onValue` when the screen should follow the data while it's open, like a live auction's price or status. It fires once with the current value, then on every change. It returns an unsubscribe function, which belongs in the effect's cleanup. A one-time `get()` (or `onValue` with `{ onlyOnce: true }`) is for data you read once: a settings value, or a form's starting values. A listener you never remove keeps a socket subscription and a callback alive after the screen has gone.

</details>

**3. How does i18next pick the language, and what changes for a right-to-left language?**

<details markdown="1">
<summary markdown="span">Answer</summary>

`lng` wins if you pass it. Otherwise the language-detector plugin checks its `order` (query string, cookie, `localStorage`, the browser's language, the `<html lang>` attribute) and can cache the result. A key missing from that language falls back to `fallbackLng`. `t('key', { count })` handles plurals and interpolation, `useTranslation()` re-renders on `changeLanguage`. For right-to-left: set `<html dir="rtl" lang="ar">` (`i18n.dir()` gives the direction), use logical CSS properties (`margin-inline-start`), set antd's `ConfigProvider direction="rtl"`, mirror only the icons whose meaning is a direction, and keep things like VINs and phone numbers left-to-right.

</details>

**4. What does a Sentry source map let you see that a raw stack trace doesn't?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The original file, line, column and function names, plus the code around the line, instead of `index-Db7Tb_Rm.js:373:43472`. Above, that frame became `src/pages/AllCarsPage.jsx:31:45`, the `throw`. Build with `sourcemap: 'hidden'` (no comment pointing browsers at the map), upload the maps to Sentry for that release, then delete them from the files you deploy. The release name has to match what `Sentry.init` reports, or Sentry can't find the maps.

</details>

## Notes and questions

- The hard part of live updates isn't receiving the message; it's what happens around it: an expired token on reconnect, missed changes while offline, and two tabs sharing one refresh token. Each one looked fine until I tested the drop.
- Sending only `{ id, action }` and refetching kept permissions in the API, where they already were. It costs a request per change; I'd measure that before optimizing it.
- Ask the team: should the work app's API error reports attach their details first and capture second? It's a two-line swap, but it changes what existing alerts group on.
