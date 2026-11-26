# Week 1, Day 1 (26 Nov): What happens when I open our app's URL

## Assignment

Open the project's web app login page with DevTools: read the Network waterfall, find a render-blocking file, record a Performance trace, inspect cookies and storage. Write one page: "what happens when I open our app's URL". Then open View Page Source on the app and compare it with the Elements panel: is the HTML built on the server or in the browser?

## What happens when I open our app's URL

**1. Getting the page.** The browser looks up the hostname (DNS), opens a connection, sets up HTTPS (TLS) and sends a GET request. This is the same work any HTTP client does against our Rails API. The time until the first byte of the reply arrives is the TTFB (time to first byte).

**2. An almost empty page arrives.** Our admin is a React single-page app built with Vite. The server sends back one small `index.html`, and its body holds only `<div id="root"></div>` and a `<script type="module" src="/src/index.jsx">`. No content exists yet, which makes this **client-side rendering (CSR)**: the browser builds every page itself.

**3. The browser reads the HTML and starts the other downloads.** The parser turns the HTML into the DOM (a tree of elements). As it goes, it starts fetching the CSS and JS files the HTML points to:
- **Figtree font CSS** (Google Fonts) is a normal `<link rel="stylesheet">` in `<head>`, so it is **render-blocking**: nothing is painted until it arrives.
- **Work Sans font CSS** uses the `media="print" onload="this.media='all'"` trick. The browser treats it as print-only (non-blocking), then switches it on once it has loaded.
- **Leaflet CSS** (maps) sits at the end of `<body>`.
- **The app script** is `type="module"`, which behaves like `defer`: it downloads without stopping the parser and runs after the HTML is read.

**4. The page is deliberately hidden.** A small `<style>` in `<head>` sets `html { visibility: hidden; opacity: 0; }`. So the user sees a blank screen no matter what, until our JavaScript makes the page visible again (once `document.readyState` is `interactive` or `complete`). This avoids a flash of unstyled content, at the cost of a blank screen while the JS loads.

**5. React builds the page.** The bundle runs: React, React Router, Redux and Ant Design start up and React creates the real DOM inside `#root`. Earlier settings (colors and layout version) are read from **localStorage**.

**6. The app calls our Rails API.** Requests go out with axios and carry the logged-in user's token. If the API is on a different host or port from the page, it is **cross-origin**: the browser only lets our JS read the response if Rails sends the right CORS headers.

**7. From DOM to pixels.** The DOM and CSSOM (the style rules) combine into the render tree. Then come layout (sizes and positions), paint (pixels) and composite (stacking layers on the GPU). The page is usable once the main thread is free enough to respond to clicks.

**Server or browser?** In the browser. View Page Source shows only the empty `#root` shell, while the Elements panel shows the full page React built. *(Confirm with the screenshots below.)*

## Evidence

> To do: take each screenshot, save it in `images/` with the file name shown, and fill in the numbers.

### Network panel: page load

DevTools → Network → tick "Disable cache" → reload. Note the totals at the bottom: requests, transferred, resources, `DOMContentLoaded`, `Load`.

Requests: __ · Transferred: __ · Resources: __ · DOMContentLoaded: __ · Load: __

![Network panel during a page load](images/network-page-load.png)

### Render-blocking file

Click the Figtree `css2?family=Figtree…` request and look at the waterfall (or Performance → the "Render blocking" column in the Network table).

![The Figtree font stylesheet blocking the first paint](images/render-blocking-css.png)

### Performance panel: recording

Performance → the reload button ("Record and reload"). Note when the first content was painted and where the long JS tasks are.

![Performance trace of a page load](images/performance-trace.png)

### Cookies and storage

Application → Cookies (check the HttpOnly, Secure and SameSite columns) and Application → Local storage.

> This repo is public: crop out cookie names and values, tokens, internal URLs and any customer data before saving the screenshot.

![Cookies and local storage for the app](images/cookies-and-storage.png)

### View Page Source vs. Elements

Right-click → View Page Source (an empty `#root`) next to Elements (the full page under `#root`).

![Page source with an empty root next to the populated Elements panel](images/source-vs-elements.png)

## Self-check

- [ ] Name the steps from typing a URL to seeing pixels, from DNS to composite.
- [ ] What are the DOM and the CSSOM, and how do they become the render tree?
- [ ] Why does a script tag in the head delay the page, and what do defer and async change?
- [ ] Two URLs differ only in port. Are they the same origin? What does the same-origin policy stop?
- [ ] Where do cookies, localStorage and the HTTP cache each keep data, and which of them are sent to the server?
- [ ] Your app's index.html has an empty `<div id="root">`. Which rendering mode is that, and what does the user see before the bundle runs?
- [ ] What is hydration, and what goes wrong on a hydration mismatch?
- [ ] Why would a public car listings site pick SSR or SSG while an internal admin tool is fine with CSR?

## Notes and questions

- Cookies vs. localStorage for keeping a login token: what are the trade-offs against XSS and CSRF?
- When is an API on the same origin as the web app, and when does it need CORS?
