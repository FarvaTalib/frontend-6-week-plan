# Week 1 checkpoint: car search page

Covers Lessons 1–5 (end of Week 1). Two parts: a 20-minute closed-book test (pass = 8 of 10) and a 70-minute practical.

## Hand in

- **Practical (live):** [farvatalib.github.io/frontend-6-week-plan/w1-checkpoint/site/](https://farvatalib.github.io/frontend-6-week-plan/w1-checkpoint/site/)
  - Loading state: [`?demo=slow`](https://farvatalib.github.io/frontend-6-week-plan/w1-checkpoint/site/?demo=slow) · error state: [`?demo=error`](https://farvatalib.github.io/frontend-6-week-plan/w1-checkpoint/site/?demo=error)
- **Code:** [`site/`](site/): [`index.html`](site/index.html), [`styles.css`](site/styles.css), [`app.js`](site/app.js), [`cars.json`](site/cars.json)
- **Test answers:** [below](#week-1-test-answers)

## Practical

Plain HTML, CSS and JavaScript, no libraries and no build step. It fetches 240 cars from `cars.json`, shows them as responsive cards, filters by make with a debounced text input (with suggestions from a `<datalist>`), sorts by price, and keeps favourites in `localStorage`.

### Done means: checklist

| Requirement | How | Checked in the browser |
|---|---|---|
| **Loading and error states** | `loadCars()`: "Loading cars…" + `aria-busy` while fetching; on failure, the error message and a **Try again** button. Checks `response.ok`, because `fetch` doesn't reject on 404 | `?demo=slow`: "Loading cars…", `aria-busy="true"`, 0 cards → after 2 s "240 cars found". `?demo=error`: "Couldn't load cars (HTTP 404)." + Try again |
| **One column below 600 px** | Grid `repeat(auto-fill, minmax(15rem, 1fr))`, plus `@media (max-width: 599px) { grid-template-columns: 1fr }` | 599 px wide: **1 column**, no horizontal scroll. 600 px: 2 columns |
| **Lighthouse accessibility 90+** | Real `<label>`s, `role="status"` for result counts, `aria-pressed` + `aria-label` on hearts, skip link, visible focus, 44 px targets, AA contrast | **Accessibility 100**, Best Practices 100, SEO 100 (Lighthouse 12.8, mobile) |
| **One delegated listener for every favourite** | A single `click` listener on `<ul id="cards">` using `event.target.closest(".favourite")` | Clicking the heart's inner `<path>` still toggles; no per-card listeners |
| **Favourites survive a refresh** | `Set` of ids ↔ `JSON` in `localStorage`, wrapped in `try`/`catch` | Saved 2 cars → reload → same 2 still filled, header "Saved: 2" |
| **Debounced make filter** | `debounce(render, 300)` on the input's `input` event | Typed `t`, `to`, `toy` 100 ms apart → **0 renders** while typing, **1 render** 300 ms later: "38 cars found", all Toyota |
| **Sort by price** | `toSorted((a, b) => (a.price - b.price) * direction)` | Low → high starts at AED 20,000 and never decreases; high → low never increases |
| **No for loops** | `filter`, `toSorted`, `map`, `new Set` and spread only | `grep` for `for`/`while` in `app.js`: none |

### The core of `app.js`

```js
function visibleCars() {
  const query = makeInput.value.trim().toLowerCase();
  const direction = sortSelect.value === "desc" ? -1 : 1;
  return cars
    .filter((car) => car.make.toLowerCase().includes(query))
    .toSorted((a, b) => (a.price - b.price) * direction);
}

function render() {
  const list = visibleCars();
  cardList.replaceChildren(...list.map(renderCard));
  status.textContent = list.length === 0 ? `No cars match "…".` : `${list.length} cars found`;
}

makeInput.addEventListener("input", debounce(render, 300));
sortSelect.addEventListener("change", render);

cardList.addEventListener("click", (event) => {
  const button = event.target.closest(".favourite");
  if (!button) return;
  // toggle the id in the Set, update aria-pressed, save to localStorage
});
```

Cards are filled with `textContent` from a `<template>`, never `innerHTML`, so data from the JSON can't inject HTML.

## Week 1 test answers

Closed book: write these from memory on the day. These are my reference answers to revise from.

**1. Explain what the browser does between receiving the HTML response and painting the first pixel.**

It parses the HTML top to bottom into the **DOM**, while a preload scanner starts downloading the CSS, JS and images it references. CSS is parsed into the **CSSOM**; it's render-blocking, so nothing paints until it's loaded. A plain `<script>` stops the parser until it downloads and runs (`defer`/`async`/`type="module"` don't). DOM + CSSOM combine into the **render tree** (only visible elements, with computed styles). Then **layout** works out each box's size and position, **paint** fills in the pixels for each layer, and **composite** stacks the layers on screen.

**2. What is the difference between a page's layout and its paint, and which CSS change triggers which?**

- **Layout (reflow)** = calculating the size and position of every box. Triggered by geometry changes: `width`, `height`, `padding`, `margin`, `font-size`, `top`/`left`, adding or removing elements. It's the most expensive, and is usually followed by paint.
- **Paint** = filling in the pixels. Triggered by visual-only changes: `color`, `background`, `box-shadow`, `visibility`. No layout needed.
- `transform` and `opacity` can skip both and only **composite**, which is why animations should use them.

**3. Explain the same-origin policy and how a CORS header from Rails relaxes it.**

An origin is **scheme + host + port**. The browser lets JS on one origin **send** requests anywhere, but not **read** the response from a different origin unless that server allows it. This stops a random site from using your cookies to read your data from another site. Rails relaxes it by sending CORS headers (via `rack-cors`): `Access-Control-Allow-Origin: https://admin.example.com` lets that origin read responses, and `Access-Control-Allow-Credentials: true` allows cookies. For non-simple requests (JSON body, `Authorization` header), the browser first sends an `OPTIONS` **preflight**, and Rails must answer it with the allowed methods and headers.

**4. Two selectors target one element: `.card .title` and `#featured`. Which wins, and why?**

**`#featured`** wins. Specificity is compared as (IDs, classes, elements): `#featured` is **(1, 0, 0)** and `.card .title` is **(0, 2, 0)**. One ID beats any number of classes, so source order doesn't matter here. Only an inline style or `!important` would beat it.

**5. Convert `cars.select { |c| c.price < 50_000 }.map(&:model).uniq` to JS.**

```js
const models = [...new Set(cars.filter((c) => c.price < 50_000).map((c) => c.model))];
```

`select` → `filter`, `map(&:model)` → `map((c) => c.model)`, `uniq` → `new Set` spread back into an array. (`50_000` is valid JS too.)

**6. Write the output order of the Day 5 deep-dive snippet without looking, and explain it.**

```js
console.log("1");
setTimeout(() => console.log("2"), 0);
Promise.resolve().then(() => console.log("3")).then(() => console.log("4"));
queueMicrotask(() => console.log("5"));
console.log("6");
```

**1 6 3 5 4 2.** 1 and 6 are synchronous. Then the stack is empty, so the event loop drains the **microtask** queue in order: 3 and 5 were queued first; 4 only gets queued once 3's `.then` finishes, so it comes after 5. The `setTimeout` callback is a **task**, so 2 runs last, even with a 0 ms delay.

**7. Write a `debounce(fn, ms)` from memory.**

```js
function debounce(fn, ms) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}
```

`timer` is captured by the returned function (a closure), so every call clears and restarts the same timer; `fn` runs once, `ms` after the last call.

**8. What does `this` refer to in `obj.method()`, in `const f = obj.method; f()`, and in an arrow function?**

- `obj.method()` → **`obj`**: `this` is the object before the dot at call time.
- `const f = obj.method; f()` → **`undefined`** in strict mode/modules (the global object in sloppy mode). The function was detached, so there's no object before the dot.
- **Arrow function** → it has no `this` of its own; it uses the `this` of the code it was written in, whatever that is, no matter how it's called.

**9. Explain event bubbling and how delegation uses it.**

When an event fires on an element, it first runs that element's listeners and then **bubbles up** through every ancestor to `document` and `window`, running their listeners too (after a capture phase on the way down). **Delegation** puts one listener on a parent and uses `event.target` (usually with `closest(...)`) to work out which child was clicked. One listener handles any number of children, including ones added later. The practical's favourites work this way.

**10. What is the difference between `Promise.all` and `Promise.allSettled`?**

Both run promises in parallel and wait for them.
- `Promise.all` resolves with an array of values when **all** succeed, but **rejects as soon as any one rejects**, and you lose the other results.
- `Promise.allSettled` always waits for **every** promise and resolves with `{ status: "fulfilled", value }` or `{ status: "rejected", reason }` for each, so you can handle partial failures.
