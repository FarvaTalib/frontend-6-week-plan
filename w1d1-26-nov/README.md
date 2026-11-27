# Week 1, Day 1 (26 Nov): What happens when I open our app's URL

## Assignment

Open the project's web app login page with DevTools: read the Network waterfall, find a render-blocking file, record a Performance trace, inspect cookies and storage. Write one page: "what happens when I open our app's URL". Then open View Page Source on the app and compare it with the Elements panel: is the HTML built on the server or in the browser?

**Setup:** our internal web admin (React + Vite + Ant Design) on the staging environment, Chrome 156, already signed in. Numbers come from the browser's Performance API (`performance.getEntriesByType(...)`) and the DevTools Network panel, measured on 27 Nov.

## What happens when I open our app's URL

**0. A gate before the app.** Staging sits behind a company single sign-on proxy. Without its cookie, the browser is redirected to a sign-in page and never reaches our app. With the cookie, the request goes straight through (0 redirects).

**1. Getting the HTML (about 0.7 s).** The browser looks up the hostname (DNS, 273 ms), opens a connection (82 ms, of which TLS 52 ms) and sends `GET /admin/login` over HTTP/2. The first byte arrives at **661 ms** (TTFB). The response is only **1.7 KB** compressed (10 KB of HTML).

**2. The HTML is an empty shell.** It has 72 elements in total. `<div id="root">` is **empty**, and there is exactly **one** `<script type="module">`. A `<style>` also hides the whole page (`html { visibility: hidden }`). So whatever the server sends, the user sees a blank page at first.

**3. The browser reads the HTML and starts downloading.** While parsing, it starts the files the `<head>` asks for:
- **46 `modulepreload` links:** JS chunks fetched early so they're ready when the app starts.
- **7 stylesheets**, and 6 of them are **render-blocking**: 5 app CSS files from our asset CDN (1.4–2.2 s each) and one Google Fonts file. Nothing can be painted until these arrive.
- **1 font stylesheet using the `media="print"` trick:** the browser treats it as print-only (so it doesn't block), then switches it on once it has loaded.
- **The single app script is `type="module"`,** which behaves like `defer`: it never blocks parsing and runs after the HTML is read.

DOM ready (`domInteractive`) at **2.9 s**. First paint at **3.4 s**, but this is just the empty, hidden page.

**4. JavaScript takes over (2.9 s to 5.5 s).** The module script imports its chunks: **119 JS files** in total, because Vite splits the code into small files. `DOMContentLoaded` at **5.5 s** means every module has downloaded and run, and React has started.

**5. Signing in and config (about 5.6 s).** The app loads a small config file and refreshes the login token with a third-party sign-in service (1.2 s). That call goes to another domain, so it is **cross-origin** and depends on CORS. Because I was already signed in, the router **sent me from `/admin/login` to the dashboard without reloading the page**. That is client-side routing at work.

**6. The page appears (6.9 s).** React builds the page inside `#root` and our code switches the page back to visible. **First Contentful Paint and Largest Contentful Paint are both 6.9 s.** That is the moment the user actually sees something. `load` fires at 6.9 s too.

**7. Dashboard data (about 11.7 s).** Five API calls go out together for the dashboard widgets (each about 300 ms), plus a token refresh and a user-details call. The API is on the **same origin** as the page (`/api/...`), so it needs no CORS. One dashboard request was sent **twice**, which wastes a call and is worth looking into.

**8. From DOM to pixels.** Each time React changes the DOM, the browser recalculates styles, does layout (sizes and positions), paints and composites. The finished page has **1,283 elements**, 1,006 of them inside `#root`.

### Server or browser? The browser.

| | View Page Source (what the server sent) | Elements panel (the live DOM) |
|---|---|---|
| Elements | 72 | 1,283 |
| Inside `#root` | nothing | 1,006 |
| Page visible? | no (`visibility: hidden`) | yes |

The server sends an empty shell, and JavaScript builds everything. This is **client-side rendering (CSR)**. That's fine for an internal tool behind a login, where search engines don't matter. The cost is a blank screen for about **7 s** on a cold load.

## Evidence

### Network panel: page load

The login page, signed out, with **Disable cache** ticked: **67 requests, 3.8 MB transferred, 4.1 MB resources, DOMContentLoaded 3.95 s, Load 3.95 s, Finish 5.62 s**.

How to read the columns:
- **Row 1 is the HTML document** (1.5 kB, 781 ms). Every other row lists it in the **Initiator** column, with the line number that asked for the file. That is the `<head>` of `index.html` at work.
- **Row 2 is the Google Fonts stylesheet**, one of the render-blocking files.
- **Rows 3 onwards are JS chunks** from the `modulepreload` links. Three are big: `Util` **1,392 kB**, `appPaths` 721 kB and `index` 702 kB. Together they are over half of the 3.8 MB.
- **"Finish" (5.62 s) is later than "Load" (3.95 s)** because the app keeps making requests after the `load` event.

How to read the **Waterfall** (each bar is one request over time; hover a bar for the breakdown):

| Colour | Meaning | What it shows here |
|---|---|---|
| Grey | Queued or stalled: waiting for a free connection | Most JS chunks wait in a queue before they start |
| Orange | Opening a connection (TCP) | Rows 4–6: new connections to the asset CDN, which is a different host from the page |
| Purple | TLS handshake | Same rows: HTTPS setup on those new connections |
| Green | Waiting for the first byte (TTFB) | Row 1, the HTML: most of its 781 ms is waiting on the server |
| Blue | Downloading the content | Long only for the three big chunks |

- **It's a staircase.** Nothing else starts until the HTML has arrived, because the browser only learns which files it needs by reading the HTML.
- **The grey queues are the real cost.** Small files like `compact-item` (5.5 kB) take over 1 s, almost all of it waiting. The asset CDN isn't serving HTTP/2, which the Performance panel's **Modern HTTP** insight confirms (below). On HTTP/1.1 the browser opens at most 6 connections per host, so the other files queue. (In Network you can also right-click a column header → tick **Protocol** to see `http/1.1` per file.)
- **Timings vary between runs.** An earlier load of the same page gave DOMContentLoaded at 2.72 s, this one 3.95 s. Measure a few times before drawing conclusions.

**Cache comparison:** in an earlier load, without "Disable cache", DevTools showed **182 kB transferred for 12,260 kB of resources**. Almost everything came from the browser cache. Caching is why a repeat visit is much faster than the first.

**Signed out vs. signed in:** signed out, the login page needs 67 requests. Signed in, the app redirects to the dashboard and loads its widgets and data, which comes to 218 requests (the table below).

| Type (signed-in load) | Requests |
|---|---|
| JS (`script`) | 119 |
| `<link>` (CSS and preloads) | 34 |
| Other (fonts and similar) | 46 |
| API (`xhr` + `fetch`) | 18 |
| Images | 1 |

> **Gotcha:** in the Performance API, most of our asset files report a size of **0**. They come from a CDN on another origin, which doesn't send a `Timing-Allow-Origin` header, so the browser hides their sizes from JavaScript. DevTools still shows the real sizes.

![Network panel during a page load](images/network-page-load.png)

### Render-blocking files

Network → **CSS** filter, signed-out login page: **9 stylesheets, 190 kB of the 3,775 kB total**. The "blocks paint?" column comes from the browser's `renderBlockingStatus`.

| Stylesheet | Size | Time | Blocks paint? | Why |
|---|---|---|---|---|
| Figtree font (Google Fonts) | 0.5 kB | 289 ms | **Yes** | Normal `<link rel="stylesheet">` in `<head>` |
| `appPaths` | 1.2 kB | 571 ms | **Yes** | App CSS in `<head>` |
| `Util` | 5.7 kB | 583 ms | **Yes** | App CSS in `<head>` |
| `Button` | 2.2 kB | 584 ms | **Yes** | App CSS in `<head>` |
| `label` | 1.0 kB | 782 ms | **Yes** | App CSS in `<head>` |
| `index` (main app CSS) | **175 kB** | **1.18 s** | **Yes** | App CSS in `<head>`, and the slowest |
| `leaflet` (maps) | 3.4 kB | 114 ms | No | Placed at the end of `<body>` |
| Work Sans font (Google Fonts) | 0.6 kB | 279 ms | No | `media="print"` trick, switched on after load |
| `style` | 0.4 kB | 110 ms | No | Added later by a script (the Initiator is a JS file, not the HTML) |

- **CSS is only 5% of the bytes, but it decides when the first paint can happen.** The page can't be painted until the slowest blocking stylesheet arrives: `index` at 1.18 s.
- **The waterfall shows all six blocking files starting together right after the HTML,** so they download in parallel. The slowest one sets the pace.
- **Ideas I could suggest:** split the 175 kB `index` CSS so only what the first screen needs loads up front, and use the `media="print"` trick (or `font-display: swap`) for the Figtree font too.
- **No JS blocks paint.** The one script is a module, so it's deferred. In our app, CSS is what blocks.

![Render-blocking CSS in the waterfall](images/render-blocking-css.png)

### Performance trace

Performance → **Record and reload**, signed-out login page, no throttling, cache disabled. 8.46 s recorded.

![Performance trace of a page load](images/performance-trace.png)

**Reading it top to bottom:**
- **Filmstrip (the thumbnails):** blank until about 3 s, then the login page appears. LCP is at **3.91 s**, when the big illustration lands.
- **Network track:** the 175 kB `index` CSS (purple bar) downloads from about 1.1 s to 2.1 s, before anything can be painted.
- **Main track:** `DCL` (DOMContentLoaded) at about 3.5 s, then `LCP` shortly after.
- **Summary, the big surprise:** in 8,460 ms the main thread did only **about 173 ms of work** (Scripting 84 ms, System 63 ms, Rendering 19 ms, Loading 6 ms, Painting 1 ms). **The CPU is idle about 98% of the time. The page is slow because it waits on the network, not because our JavaScript is heavy.**
- **Where the bytes come from:**

  | Source | Transfer size |
  |---|---|
  | Amazon Web Services (our asset CDN: JS and CSS) | **3,451 kB** |
  | Other Google APIs/SDKs (sign-in) | 103 kB |
  | Google Fonts | 21.2 kB |
  | Cloudflare CDN (`leaflet.css`) | 3.4 kB |
  | Our own server (the HTML only) | 1.5 kB |

**Insights panel (left), DevTools' own diagnosis:**

| Insight | Estimated savings | What it means |
|---|---|---|
| **Modern HTTP** | **10.99 s** | Our asset files aren't served over HTTP/2. On HTTP/1.1 the browser opens at most 6 connections per host, so most of the 119 JS chunks wait in a queue: the grey bars in the waterfall. |
| **Use efficient cache lifetimes** | 345 kB | Some files have short `Cache-Control` lifetimes, so repeat visits download them again. Vite's hashed file names (`index.B6Xedx6j.js`) make a very long `max-age` safe. |
| LCP breakdown / LCP request discovery | (no number shown) | How the 3.91 s splits up, and how late the browser discovers the LCP image (only once React renders it) |
| Layout shift culprits | (no number shown) | What caused the 0.01 CLS (tiny) |

**Conclusion:** the biggest win isn't in React code. It's how the asset CDN serves files: **HTTP/2 and longer cache lifetimes**. Both are server and CDN settings, which is backend and infra territory.

#### Signed-in load (from the Performance API)

| Milestone | Time |
|---|---|
| TTFB | 0.66 s |
| DOM interactive | 2.86 s |
| First paint (blank, hidden page) | 3.38 s |
| DOMContentLoaded (all JS ran) | 5.53 s |
| load | 6.88 s |
| First Contentful Paint / LCP | 6.91 s |

The slowest single downloads were JS chunks at about 5.5 s each. They all started at the same moment (5.6 s), so they were queued behind each other rather than individually slow. This is the same HTTP/1.1 queue.

### Core Web Vitals: Performance panel, Live metrics

The Performance tab opens on **Live metrics**: Google's three "Core Web Vitals" for the page as you just loaded it (signed out, no throttling, cache disabled).

| Metric | What it measures | Ours | Verdict |
|---|---|---|---|
| **LCP**, Largest Contentful Paint | When the biggest thing on screen appears (good ≤ 2.5 s) | **3.90 s** | Needs improvement |
| **CLS**, Cumulative Layout Shift | How much the page jumps around while loading (good ≤ 0.1) | **0.01** | Good |
| **INP**, Interaction to Next Paint | How fast the page reacts to a click or key press (good ≤ 200 ms) | not measured | Needs a click on the page first |

- **The LCP element is an `img`:** the big illustration on the left of the login page. It's the largest thing on screen, so its arrival sets LCP.
- **Why 3.9 s:** the image only appears once React renders the page, and React waits for 3.8 MB of JS and for the page to be switched back to visible. The image itself isn't the problem; the CSR start-up in front of it is.
- **CLS is good** because the page stays hidden until it's built, so nothing jumps.
- **This was a fast connection.** Real users on slower networks and laptops will see a slower LCP. The **Environment settings** panel can throttle CPU and network to simulate them.

![Core Web Vitals: LCP 3.90 s, CLS 0.01](images/performance-live-metrics.png)

### Cookies and storage

#### Signed out: Application → Cookies

![Cookies on the signed-out login page, values blacked out](images/cookies-signed-out.png)

**Our app sets no cookies of its own before you sign in.** All 9 rows belong to **Google**, from `accounts.google.com` and `.google.com`. They're there because of the **"Login with Google"** button: it loads Google's sign-in code, and the requests it makes to Google carry your Google session cookies. These are **third-party cookies**: they belong to another site, used inside ours.

How to read the flag columns:

| Column | Meaning | Here |
|---|---|---|
| **HttpOnly** ✓ | JavaScript can't read it, only the browser sends it. Protects against theft by XSS. | Most of Google's session cookies |
| **Secure** ✓ | Only sent over HTTPS | All 9 |
| **SameSite** | Whether it's sent on requests coming from *another* site. Empty = `Lax` (the default: not sent cross-site, except when following a link). `None` = sent cross-site too, which requires `Secure`. | `None` on the "3P" (third-party) cookies, so Google sign-in works when embedded in other sites like ours |
| **Expires** | When the browser deletes it. Empty = a session cookie that goes when the browser closes. | About a year (2027) |
| `__Host-` / `__Secure-` prefix | Browser-enforced rules: `__Secure-` must be Secure; `__Host-` must also be on exactly one host with path `/` | Google uses both |

> **Lesson learned while taking this:** the **Value** column holds the actual session secrets. Anyone who has them can act as you. Never share or commit a cookie screenshot without blacking out the values.

#### Signed in (from the Performance API)

- **Cookies:** 9 that JavaScript can read: app state, user info and login session. (Names and values are deliberately left out of this public repo.) The browser sends every one of them with each request to our host. Because JS can read them, they are **not** `HttpOnly`.
- **localStorage:** theme and layout settings, saved form data, and `persist:root`, the Redux store saved by `redux-persist`, so the app remembers its state after a reload.
- **IndexedDB:** databases created by the sign-in and analytics SDKs.
### View Page Source vs. Elements

**View Page Source** (Cmd + Option + U) shows exactly what the server sent, about 85 lines:

| Lines | What's there |
|---|---|
| 11 | `<style>html{visibility:hidden;opacity:0}</style>`: hides the whole page until our JS reveals it |
| 15–20 | Google Fonts: Work Sans with the non-blocking `media="print"` trick; Figtree as a normal, render-blocking stylesheet |
| 24 | The one `<script type="module" crossorigin src=".../index.js">`, the entry point |
| 25–70 | **46 `<link rel="modulepreload">`**: every JS chunk the first screen needs, so the browser can fetch them all at once |
| 71–75 | **5 `<link rel="stylesheet">`**: the render-blocking app CSS (`appPaths`, `Util`, `Button`, `label`, `index`) |
| 76 | `</head>` |
| 79 | `<noscript>You need to enable JavaScript to run this app.</noscript>`: the only text a user without JS would ever see |
| **80** | **`<div id="root"></div>`: empty** |
| 81 | `leaflet.css`, placed in `<body>`, so it doesn't block |

![End of the page source: empty root div](images/page-source.png)

**Elements** shows the live DOM after React has run: the same `<div id="root">`, now holding the whole login page.

![Elements panel: root div filled by React](images/elements.png)

What's different from the source:
- **`<div id="root">` is no longer empty.** It holds `div.cf-app` → `div.login-page` → `div.login-page-header` → `<svg>` (the logo, drawn as vector `<path>`s), and so on down to the login card. The breadcrumb bar at the bottom shows the full path: `div#root › div.cf-app › div.login-page › … › svg.login-welcome-logo`.
- **`<html>` gained `style="opacity: 1; visibility: visible;"`.** In the source, a `<style>` hid the page. This inline style was added by our JavaScript once the app was ready, and it's the moment the blank screen ends.
- **`<body>` gained `class="light-only"`,** also set by JS (the saved layout setting).
- **The Styles pane (right)** shows which CSS rules apply to the selected logo. They all come from `index.….css`, the 175 kB render-blocking stylesheet. It's also how you see the **CSSOM** at work: every rule that matched, in priority order, with overridden ones struck through.

Everything the user sees inside `#root` was built by JavaScript in the browser. **This is client-side rendering.**

- `crossorigin` on every script and link: the files come from a different origin (the asset CDN), so the browser fetches them in CORS mode.
- The `noscript` line is a nice proof: with JavaScript turned off, that sentence is the entire app.

> All screenshots are cropped to DevTools, with hostnames, asset URLs and cookie values blacked out. This repo is public.

## What I learned

1. **CSR means a blank screen first.** For us, 7 s on a cold load. JavaScript is the critical path.
2. **Render-blocking CSS is real.** Six stylesheets delayed the first paint. JS didn't block, thanks to `type="module"`.
3. **Code splitting produces many requests, and the protocol decides the cost.** 119 JS files. The HTML comes over HTTP/2, but the asset CDN serves HTTP/1.1, so the files queue 6 at a time. DevTools estimates 11 s of savings from HTTP/2.
4. **The slowness is network, not CPU.** The main thread worked about 173 ms out of 8.46 s.
5. **Same-origin vs. cross-origin, in practice:** our API is same-origin, so no CORS is needed. The sign-in service and asset CDN are cross-origin.
6. **Client-side routing:** `/admin/login` → dashboard without a page reload.

## Self-check

Try answering out loud first, then open the answer.

**1. Name the steps from typing a URL to seeing pixels, from DNS to composite.**

<details markdown="1">
<summary markdown="span">Answer</summary>

1. **DNS:** turn the hostname into an IP address.
2. **TCP + TLS:** open a connection and set up HTTPS.
3. **HTTP request → response:** send `GET`, receive the HTML (the first byte = TTFB).
4. **Parse HTML → DOM**, and fetch the CSS and JS it references.
5. **Parse CSS → CSSOM.**
6. **Render tree:** combine DOM + CSSOM (visible elements only, with their styles).
7. **Layout:** work out each element's size and position.
8. **Paint:** fill in the pixels, layer by layer.
9. **Composite:** stack the layers on screen (on the GPU).

*In our app:* TTFB 0.66 s, but nothing useful is painted until JS has run (LCP 3.9 s signed out).

</details>

**2. What are the DOM and the CSSOM, and how do they become the render tree?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **DOM:** the tree of elements the browser builds from HTML. JavaScript reads and changes the page through it, which is what React does.
- **CSSOM:** the tree of style rules the browser builds from CSS.
- **Render tree:** the browser walks the DOM and, for each *visible* node, attaches the matching CSSOM styles. Nodes that aren't shown (`<head>`, `display: none`) are left out. Layout and paint then work from the render tree.

*In our app:* the Elements panel shows the DOM. Its Styles pane shows the CSSOM rules that matched the selected element.

</details>

**3. Why does a script tag in the head delay the page, and what do defer and async change?**

<details markdown="1">
<summary markdown="span">Answer</summary>

A plain `<script src>` **stops the HTML parser**. The browser must download and run it before reading any further, because the script might change the page. Until then, nothing below it is in the DOM and nothing can paint.

| | Download | Runs | Order kept? |
|---|---|---|---|
| plain `<script>` | blocks parsing | immediately | yes |
| `defer` | in parallel | after the HTML is parsed | yes |
| `async` | in parallel | as soon as it arrives | no |
| `type="module"` | in parallel | like `defer` | yes |

*In our app:* the one script is `type="module"`, so JS never blocks. Render-blocking comes from 6 stylesheets instead.

</details>

**4. Two URLs differ only in port. Are they the same origin? What does the same-origin policy stop?**

<details markdown="1">
<summary markdown="span">Answer</summary>

**No.** Origin = **scheme + host + port**, so `http://localhost:3000` and `http://localhost:5173` are different origins.

The same-origin policy stops a page's JavaScript from **reading responses** (and the DOM or storage) of another origin. The request may still be sent; the browser just hides the response from the script. A server can allow it with **CORS** headers (`Access-Control-Allow-Origin`, …).

*In our app:* the API is on the same origin as the page, so it needs no CORS. The sign-in service and asset CDN are other origins, which is why every script tag has `crossorigin`.

</details>

**5. Where do cookies, localStorage and the HTTP cache each keep data, and which of them are sent to the server?**

<details markdown="1">
<summary markdown="span">Answer</summary>

| | Stored where | Sent to the server? | Who sets it |
|---|---|---|---|
| **Cookies** | Browser, per domain/path, with an expiry | **Yes**, automatically on every matching request | Server (`Set-Cookie`) or JS (unless `HttpOnly`) |
| **localStorage** | Browser, per origin, no expiry (about 5 MB) | **No**, only JS reads it | JS |
| **HTTP cache** | Browser's disk/memory cache, keyed by URL | No. It *avoids* sending requests (or revalidates them) | Server, via `Cache-Control` / `ETag` |

*In our app:* signed out, the only cookies are Google's. Signed in, the app keeps session cookies plus theme settings and the Redux state (`persist:root`) in localStorage. The cache took a reload from 3.8 MB down to 182 kB.

</details>

**6. Your app's index.html has an empty `<div id="root">`. Which rendering mode is that, and what does the user see before the bundle runs?**

<details markdown="1">
<summary markdown="span">Answer</summary>

**CSR, client-side rendering.** The server sends an empty shell, and JavaScript builds the page in the browser.

Before the bundle runs, the user sees a **blank page**. In our app it's deliberately blank: a `<style>` hides `<html>` until our JS sets `visibility: visible`. That lasts about 3.9 s signed out and about 7 s signed in, on a cold load.

</details>

**7. What is hydration, and what goes wrong on a hydration mismatch?**

<details markdown="1">
<summary markdown="span">Answer</summary>

**Hydration** applies to **SSR**: the server already sent finished HTML, then the browser downloads the same React code. Instead of rebuilding the DOM, React **walks the existing HTML and attaches event handlers and state** to it. Until that finishes, the page looks ready but clicks do nothing.

A **hydration mismatch** is when the browser's first render differs from the server's HTML, for example from dates or time zones, `Math.random()`, or `typeof window` checks. React warns and **throws away and re-renders** that part, which is slower and can make the page flicker.

*Our app doesn't hydrate:* it's CSR, so there's no server HTML to attach to.

</details>

**8. Why would a public car listings site pick SSR or SSG while an internal admin tool is fine with CSR?**

<details markdown="1">
<summary markdown="span">Answer</summary>

**Public listings site → SSR/SSG:**
- **SEO:** search engines and link previews need real content in the HTML, not an empty `#root`.
- **Fast first paint for strangers** on phones and slow networks, who leave if they see a blank screen. Content shows before the JS arrives.
- **SSG/ISR** for pages that rarely change (a listing, a make/model page), served from a CDN.

**Internal admin → CSR is fine:**
- It sits behind a login, so there's no SEO need.
- Users are staff on work laptops who open it once and use it all day, so a one-time load cost is acceptable and later navigation is instant.
- It's simpler: just static files plus a JSON API from Rails, with no Node server to run.

*In our app:* the 3.9–7 s blank start is the CSR price. For an internal tool it's tolerable, and HTTP/2 on the asset CDN would cut most of it.

</details>

## Notes and questions

- Why is one dashboard request sent twice? (Possibly a React effect running twice.)
- Could the 5 app CSS files be merged, or the non-critical ones loaded later, to paint sooner?
- Cookies vs. localStorage for keeping a login token: what are the trade-offs against XSS and CSRF?
