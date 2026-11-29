# Week 1, Day 5 (29 Nov): Async, the event loop, tooling

## Assignment

Ordering drills; freeze the page with a 3-second loop, then fix it by chunking; fetch cars JSON into the Day 4 page with loading and error states; scaffold the Car Listings Admin with Vite. Finally run the production build and open the output folder: find your JSX as compiled JavaScript in a hashed chunk.

**Live pages:**
- Listings with fetch: [w1d5-29-nov/site/](https://farvatalib.github.io/frontend-6-week-plan/w1d5-29-nov/site/) · slow load: [`?demo=slow`](https://farvatalib.github.io/frontend-6-week-plan/w1d5-29-nov/site/?demo=slow) · error: [`?demo=error`](https://farvatalib.github.io/frontend-6-week-plan/w1d5-29-nov/site/?demo=error)
- Freeze vs. chunking: [w1d5-29-nov/site/freeze.html](https://farvatalib.github.io/frontend-6-week-plan/w1d5-29-nov/site/freeze.html)

## The event loop in one picture

```
 ┌─────────────┐   setTimeout, fetch, clicks    ┌──────────────────────┐
 │ Call stack  │ ─────────────────────────────▶ │ Browser / Node does  │
 │ (one thread)│                                │ does the waiting     │
 └─────▲───────┘                                └──────────┬───────────┘
       │                                                   │ done
       │   when the stack is empty:                        ▼
       │   1. run ALL microtasks  ◀── .then, after await, queueMicrotask
       └── 2. run ONE task        ◀── timers, clicks, I/O
           3. maybe repaint, repeat
```

Coming from Rails: there is **no thread pool**. `await` pauses *that function* and gives the one thread back; it doesn't hand the work to a worker. Anything synchronous and long blocks clicks, rendering and timers.

## 1. Ordering drills

[`code/ordering.js`](code/ordering.js) runs 8 drills and checks my prediction for each. **Result: 8/8 correct.** Cover the right column and try them.

| Drill | Order |
|---|---|
| Lesson snippet: `log 1`, timer 2, `.then 3 → .then 4`, microtask 5, `log 6` | <details><summary>show</summary><code>1 6 3 5 4 2</code>: sync first; then microtasks in queue order (4 is only queued when 3 finishes); the timer is a task, so last</details> |
| `log 1`, timer 2, `.then 3`, `log 4` | <details><summary>show</summary><code>1 4 3 2</code></details> |
| `log A`, `new Promise(r => { log B; r() }).then(log C)`, `log D` | <details><summary>show</summary><code>A B D C</code>: the function passed to <code>new Promise</code> runs immediately</details> |
| `async f() { log 2; await null; log 3 }`: `log 1; f(); log 4` | <details><summary>show</summary><code>1 2 4 3</code>: code after <code>await</code> becomes a microtask</details> |
| Timer t1 (queues microtask m1), timer t2 | <details><summary>show</summary><code>t1 m1 t2</code>: microtasks drain after <b>each</b> task</details> |
| Timer "slow" 20 ms, then timer "fast" 0 ms | <details><summary>show</summary><code>fast slow</code>: delay decides, not the order set</details> |
| `async function answer() { return 42 }` | <details><summary>show</summary>Returns a <b>Promise</b> that resolves to 42</details> |
| `Promise.all` vs `allSettled` with A ok, B fails, C ok | <details><summary>show</summary><code>all</code> rejects with B; <code>allSettled</code> gives fulfilled, rejected, fulfilled</details> |

## 2. Freeze, then fix by chunking

[`site/freeze.html`](site/freeze.html): a car moved by JavaScript every frame, a "Click me" counter, and two buttons that each do 3 seconds of maths.

```js
// Freeze: the call stack never empties for 3 s
while (performance.now() < end) doUnit();

// Chunked: same work in 10 ms slices, giving the browser a turn in between
while (performance.now() < end) {
  const sliceEnd = performance.now() + 10;
  while (performance.now() < sliceEnd) doUnit();
  await new Promise((resolve) => setTimeout(resolve)); // yield: a new task
}
```

Measured in the browser, clicking "Click me" 3 times during each run:

| | Total time | Longest frozen gap | Clicks handled while working | Clicks handled late |
|---|---|---|---|---|
| **Freeze** | 3.00 s | **3,016 ms** | 0 | 3 (all at once, after) |
| **Chunked** | 3.01 s | **9 ms** | **3** | 0 |

Same work, same total time. The difference is whether the event loop ever gets a turn. The clicks during the freeze weren't lost: they waited in the task queue and all ran the moment the loop ended.

Note `setTimeout`, not `Promise.resolve()`, to yield: a microtask would run **before** the browser gets to paint or handle clicks, so it wouldn't unfreeze anything.

## 3. Fetch cars into the Day 4 page

The 240 cars moved from JS into [`site/cars.json`](site/cars.json). [`site/app.js`](site/app.js) now loads them:

```js
async function loadCars() {
  results.setAttribute("aria-busy", "true");
  status.textContent = "Loading cars…";
  try {
    const response = await fetch(CARS_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    cars = await response.json();
    loaded = true;
    applyFilters();
  } catch (error) {
    status.textContent = `Couldn't load cars (${error.message}).`;
    retryButton.hidden = false;
  } finally {
    results.removeAttribute("aria-busy");
  }
}
```

- **`fetch` doesn't reject on 404 or 500**, only on network failure. Without the `response.ok` check, a 404 page would go into `response.json()` and fail with a confusing parse error.
- Two demo switches show the states on demand: `?demo=slow` waits 2 s before fetching, `?demo=error` fetches a file that doesn't exist.

| Check | Result |
|---|---|
| `?demo=slow`, right after load | "Loading cars…", `aria-busy="true"`, 0 cards |
| …3 s later | "240 cars match · showing 20", `aria-busy` removed |
| `?demo=error` | "Couldn't load cars (HTTP 404)." and a **Try again** button |

## 4. Car Listings Admin, scaffolded with Vite

[`../car-listings-admin/`](../car-listings-admin/) lives at the repo root because it grows through the coming weeks.

```bash
npm create vite@9.4.0 car-listings-admin -- --template react --no-interactive
cd car-listings-admin && yarn install
yarn dev      # dev server
yarn build    # production build into dist/
```

Vite 8.4, React 19. I replaced the starter page with a small list of cars that uses the lesson's `Title` component.

| File | What it's for | Rails equivalent |
|---|---|---|
| `package.json` `dependencies` | Needed in the browser at runtime (React) | Gems in the default group |
| `package.json` `devDependencies` | Only for building and checking (Vite, oxlint) | `group :development, :test` |
| `yarn.lock` | Exact version of every package, committed | `Gemfile.lock` |
| `node_modules/` | Installed packages, **not** committed | Installed gems |
| `vite.config.js` | Build config (React plugin) | `config/` |

## 5. Find the JSX in the production build

`yarn build` output:

```
dist/index.html                   0.46 kB │ gzip:  0.30 kB
dist/assets/index-DX8ZFTLt.css    0.30 kB │ gzip:  0.22 kB
dist/assets/index-CBhCN8NG.js   219.56 kB │ gzip: 68.72 kB
✓ built in 377ms
```

What I wrote, in `src/App.jsx`:

```jsx
const Title = ({ car }) => <h2 className="title">{car.make}</h2>
```

What's in `dist/assets/index-CBhCN8NG.js`, all on one minified line:

```js
m=({car:e})=>(0,f.jsx)(`h2`,{className:`title`,children:e.make})
```

- JSX became a **function call**: `jsx("h2", { className, children })`.
- **Minified:** `Title` → `m`, `car` → `e`, no whitespace. React and my code are in **one** bundled file.
- The **hash** in `index-CBhCN8NG.js` changes whenever the content changes, so browsers can cache it forever (like Rails asset digests).
- `dist/index.html` now points at the hashed files instead of `/src/main.jsx`.

**Dev vs. build:** with `yarn dev`, asking the server for `/src/App.jsx` returns that one file, transpiled but **not bundled or minified**:

```js
import __vite__cjsImport1_react_jsxDevRuntime from "/node_modules/.vite/deps/react_jsx-dev-runtime.js?v=…";
const Title = ({ car }) => /* @__PURE__ */ _jsxDEV("h2", { …
```

The browser loads each file as a native ES module. That `__vite__cjsImport` line is Vite converting React's CommonJS package so it can be `import`ed.

## Key ideas in plain words

- **One thread.** Long synchronous code freezes everything, clicks and painting included.
- **Microtasks before tasks.** After each task, *all* promise callbacks run before the next timer or click.
- **`async` always returns a promise; `await` pauses only that function.**
- **`Promise.all`** for "all or nothing" in parallel; **`allSettled`** when you want every result, even failures.
- **`fetch` only rejects on network errors:** always check `response.ok`.
- **ES modules** (`import`/`export`) are static, so tools can follow them; that's what makes tree shaking possible.
- **Transpiler** (esbuild/Oxc/Babel/SWC) rewrites syntax: JSX → function calls, TS → JS with types deleted. **Bundler** (Rolldown in Vite 8) joins, tree-shakes, minifies and hashes files.

## Self-check

Try answering out loud first, then open the answer.

**1. What does an async function always return?**

<details markdown="1">
<summary markdown="span">Answer</summary>

A **Promise**. `return 42` becomes a promise that resolves to 42; a `throw` becomes a rejected promise. Callers need `await` or `.then` to get the value (drill 7).

</details>

**2. In what order do log(1), setTimeout(() => log(2)), Promise.resolve().then(() => log(3)) and log(4) print? Why?**

<details markdown="1">
<summary markdown="span">Answer</summary>

**1, 4, 3, 2.**
- 1 and 4 are synchronous: they run on the call stack straight away.
- 3 is a **microtask**: it runs as soon as the stack is empty.
- 2 is a **task** (timer), even with 0 ms: it only runs after all microtasks have drained.

</details>

**3. Why does a long for loop freeze clicks and rendering?**

<details markdown="1">
<summary markdown="span">Answer</summary>

JavaScript has **one call stack**, and the browser only handles clicks and paints between tasks. A long loop keeps the stack busy, so the event loop never gets a turn. Clicks wait in the task queue and nothing repaints.

Measured: the 3 s loop gave a 3,016 ms gap with no frames; the 3 clicks ran only afterwards. Fix: split the work and yield with `setTimeout` (chunking), or move it to a Web Worker.

</details>

**4. How do you run three requests in parallel and wait for all? What if one fails?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Start all three, then wait together:

```js
const [cars, makes, user] = await Promise.all([
  fetch("/cars").then((r) => r.json()),
  fetch("/makes").then((r) => r.json()),
  fetch("/me").then((r) => r.json()),
]);
```

- `Promise.all` **rejects as soon as one fails**; the other results are lost (the requests still finish, you just don't get them).
- `Promise.allSettled` waits for **all** and gives `{ status, value | reason }` for each, so you can show what loaded and handle what didn't.

Don't `await` them one by one; that runs them in sequence.

</details>

**5. What are devDependencies and the lockfile for?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **devDependencies:** packages needed only to **build, test or lint** (Vite, oxlint), not shipped to the browser. Like Bundler's `:development` group.
- **Lockfile (`yarn.lock`):** pins the **exact** version of every package, including dependencies of dependencies, so everyone and CI install the same thing. Commit it, like `Gemfile.lock`. `package.json` only says ranges (`^19.3.1`).

</details>

**6. What does a transpiler do to JSX, and what does it not do to TypeScript types?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **JSX** → plain function calls: `<h2 className="title">` became `jsx("h2", { className: "title", … })` in my build.
- **TypeScript:** it just **deletes the types**. It does **not check** them, so a type error still builds. Type checking is a separate step (`tsc --noEmit` or the editor).
- It also doesn't add missing APIs to old browsers; that needs a **polyfill**.

</details>

**7. Why can code work on the Vite dev server and break in the production build?**

<details markdown="1">
<summary markdown="span">Answer</summary>

They're different pipelines:
- **Dev:** no bundling. Each file is transpiled on request and loaded as a native ES module (I saw `App.jsx` served on its own).
- **Build:** Rolldown bundles, tree-shakes, minifies and hashes everything into a few files.

So things can differ: CommonJS packages converted differently, import order or circular imports, code removed by tree shaking that had side effects, case-sensitive file paths (macOS dev vs. Linux CI), `import.meta.env` values, and asset paths/`base` when deployed under a sub-path. Run `yarn build && yarn preview` before shipping.

</details>

## Notes and questions

- The admin's `dist/` isn't committed (it's in `.gitignore`); `yarn build` regenerates it.
- The bundle is 220 kB (69 kB gzipped), almost all React. Worth comparing later when routes are code-split.
