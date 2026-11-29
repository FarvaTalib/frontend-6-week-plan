# Week 1, Day 4 (29 Nov): The DOM and events

## Assignment

Make the Day 2 page interactive in plain JS: live filter, a favourite button per card using one delegated listener, favourites saved in localStorage. Then add infinite scroll: an IntersectionObserver on a sentinel below the grid appends the next 20 cards.

**Live page:** [farvatalib.github.io/frontend-6-week-plan/w1d4-29-nov/site/](https://farvatalib.github.io/frontend-6-week-plan/w1d4-29-nov/site/)

Code: [`site/index.html`](site/index.html) · [`site/app.js`](site/app.js) (about 200 lines, no libraries)

## What changed from Day 2

| Day 2 (static) | Day 4 (interactive) |
|---|---|
| 6 cards written by hand in the HTML | 240 made-up cars in JS, cards built from a `<template>` |
| "Show results" does nothing | Results update **as you type or tick**; Submit no longer reloads the page |
| One click listener **per** favourite button | **One** listener on the grid for every card, including ones added later |
| Favourites forgotten on reload | Saved in `localStorage`, count shown in the header |
| All cards at once | 20 at a time; more load as you scroll |

## How each piece works

### 1. Building cards safely

Each card is a copy of `<template id="card-template">`, filled in with **`textContent`**, never `innerHTML`:

```js
item.querySelector(".card-link").textContent = car.title;
```

`textContent` treats the value as plain text. If a seller named their car `<img src=x onerror=alert(1)>`, it shows up as those literal characters instead of running code.

### 2. Live filter

```js
form.addEventListener("input", applyFilters);
```

One listener on the `<form>` catches every field, because `input` events **bubble** up from the select, number boxes and checkboxes. `applyFilters` reads the form with `new FormData(form)`, then runs `filter`/`sort` (Day 3's array methods), empties the grid and shows the first 20.

```js
form.addEventListener("submit", (event) => {
  event.preventDefault(); // stop the browser from reloading the page with ?make=…
  applyFilters();
});
```

### 3. Favourites: one delegated listener

```js
grid.addEventListener("click", (event) => {
  const button = event.target.closest(".favourite");
  if (!button) return;              // clicked somewhere else in the grid
  const { id } = button.closest(".card").dataset;
  // toggle id in the Set, update aria-pressed, save
});
```

- A click on the heart **bubbles** from the `<svg>` → `<button>` → `<article>` → `<li>` → `<ul class="card-grid">`, where the one listener hears it.
- `event.target` is whatever was actually clicked (often the `<svg>` path), so `closest(".favourite")` walks up to find the button.
- Cards added later by infinite scroll work automatically, with no new listeners.

### 4. localStorage

```js
localStorage.setItem("carfinder:favourites", JSON.stringify([...favourites]));
new Set(JSON.parse(localStorage.getItem("carfinder:favourites")) ?? []);
```

localStorage only stores **strings**, so the `Set` of ids goes through `JSON.stringify`/`JSON.parse`. Both are wrapped in `try`/`catch` because storage can be full or blocked in private browsing. A `storage` event listener keeps two open tabs in sync.

### 5. Infinite scroll

```js
const observer = new IntersectionObserver(
  (entries) => { if (entries[0].isIntersecting) appendPage(); },
  { rootMargin: "200px" }  // start loading 200px before the bottom is reached
);
```

`<p id="load-more">` sits under the grid as the **sentinel**. When it comes within 200px of the screen, the next 20 cards are added. After every append the page **unobserves and re-observes** the sentinel. If 20 cards weren't enough to push it off screen, the observer would otherwise never fire again, because from its point of view nothing changed. When everything is shown, it stops observing and prints "That's all 240 cars."

## Evidence

Checked in a real browser (Chromium) against a local copy of the page:

| Check | Result |
|---|---|
| First load | `240 cars match · showing 20` |
| Scroll to the bottom repeatedly | 20 → 40 → 60 → … → 240, then "That's all 240 cars." |
| Make = Toyota, Body = SUV | `10 cars match`, every card is a Toyota SUV |
| …plus Max price 60,000 | `2 cars match` |
| Clear filters | Back to `240 cars match` |
| Favourite 2 cars (one toggled on and off) | `localStorage` = `["car-1","car-8"]`, header shows `Saved cars (2)` |
| Click the heart's `<svg>` instead of the button | Still toggles (delegation + `closest`) |
| Reload the page | Favourites still marked, header still `(2)` |
| Saved cars only | Shows exactly those 2 cars |
| Press Show results | No page reload, no `?make=` in the URL |
| Put `<img src=x onerror=…>` into a title via `textContent` | Shown as text, no element created |

**Something I learned while testing:** with the browser window hidden, infinite scroll stopped working. IntersectionObserver (and `requestAnimationFrame`) only run when the page is actually being drawn, and browsers pause drawing for hidden tabs. Once the window was visible, it worked. That's a feature, not a bug: background tabs don't waste work.

## Key ideas in plain words

- **The DOM** is the live tree of elements. JS finds them with `querySelector` and changes them; the browser redraws.
- **Events bubble up** from the clicked element through every parent. Capturing is the trip down first; you rarely use it.
- **Delegation:** one listener on a parent, then check `event.target`. Fewer listeners, and it works for elements added later.
- **`preventDefault()`** stops the browser's built-in action (form submit, link navigation).
- **`textContent` for data, `innerHTML` only for markup you wrote yourself.**
- **Observers** (Intersection, Resize, Mutation) let the browser tell you when something changes, instead of you checking on every scroll. Always `disconnect()` when done.
- **This is what React automates:** in this page I rebuild the grid by hand on every filter change. React does the "what changed in the DOM" work for you.

## Self-check

Try answering out loud first, then open the answer.

**1. What is the difference between textContent and innerHTML, and why is one an XSS risk?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- `textContent` sets or reads **plain text**. Any `<` or `>` is shown as characters.
- `innerHTML` **parses the string as HTML** and creates real elements.

If the string comes from users or an API (a car title, a seller's name) and you put it in `innerHTML`, someone can submit `<img src=x onerror="steal(document.cookie)">` and it runs in every visitor's browser. That's XSS. The cards here use `textContent` only. React escapes text the same way by default; its `dangerouslySetInnerHTML` is the unsafe opt-out.

</details>

**2. A click on a button inside a card: in what order do the button's and the card's listeners run?**

<details markdown="1">
<summary markdown="span">Answer</summary>

With normal listeners: the **button's first, then the card's**. The event fires on the target and then **bubbles up** through each ancestor.

The full trip is: **capture** (window → down to the button, only for listeners added with `{ capture: true }`) → **target** → **bubble** (back up to window). `event.stopPropagation()` in the button's listener would stop the card's listener from running.

</details>

**3. Why attach one delegated listener to the list instead of one per card?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **Cards added later just work.** Infinite scroll adds 20 cards at a time; with per-card listeners I'd have to remember to attach one to every new card.
- **Fewer listeners:** 1 instead of 240, less memory, nothing to clean up when cards are removed.
- **One place for the logic.**

Day 2 had one listener per button, which is exactly what this replaced.

</details>

**4. What does event.preventDefault() stop on a form submit?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The browser's default action: **sending the form and loading a new page** (here, reloading with `?make=Toyota&price_max=…` in the URL). That throws away all JS state.

With `preventDefault()` the page stays put and JS handles it: filter in place, or `fetch` to an API. It doesn't stop the event from bubbling; that's `stopPropagation()`.

</details>

**5. What can localStorage hold, how much, and why must a token not live there carelessly?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **Holds:** strings only, as key/value pairs, per origin. Objects need `JSON.stringify` / `JSON.parse`.
- **How much:** about **5 MB** per origin. It survives reloads and restarts, and is **never sent to the server** automatically.
- **Tokens:** **any** JavaScript on the page can read it, including an XSS payload or a compromised third-party script. One XSS bug and the attacker has the token and can use it from anywhere. An `HttpOnly` cookie can't be read by JS at all. Favourite ids are fine in localStorage; secrets are not.

</details>

**6. Why is an IntersectionObserver cheaper than a scroll listener that measures elements?**

<details markdown="1">
<summary markdown="span">Answer</summary>

A scroll event can fire dozens of times per second. If each one calls `getBoundingClientRect()`, the browser has to **recalculate layout** to answer, on the main thread, while you scroll. That causes jank.

IntersectionObserver lets the browser do the check itself, as part of drawing frames it's already drawing, and calls you back **asynchronously, only when the visibility actually changes**. No forced layout, no work while nothing changes, and it pauses in hidden tabs (as I found out while testing).

</details>

**7. What must happen to an observer when its element or component goes away?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Call **`disconnect()`** (or `unobserve(element)`). Otherwise the observer keeps the element alive in memory and its callback keeps firing, a **memory leak**, possibly loading pages for a list that no longer exists.

In React this goes in the `useEffect` cleanup: create the observer in the effect, return `() => observer.disconnect()`. Without that, every re-render adds another observer (Lesson 8).

</details>

## Notes and questions

- Re-rendering the whole grid on each keystroke is fine for 240 cars. With an API, the filter should be **debounced** (Day 3) so it doesn't send a request per keystroke.
- When "Saved cars only" is on and I unsave a car, it stays visible until the next filter change. A real app would decide whether that's wanted (undo-friendly) or not.
- ResizeObserver and MutationObserver were read about but not needed for this build.
