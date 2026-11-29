# Week 1, Day 3 (29 Nov): JS core and data

## Assignment

Predict, then run, 15 coercion, hoisting and `this` snippets; write debounce with a closure; port three Ruby methods (group by make, sum prices, top 5 by km) with no for loops.

All code is in [`code/`](code/). Run any file with `node <file>` (Node 20).

## Ruby → JS cheat sheet

| Ruby | JavaScript | Watch out |
|---|---|---|
| `x = 1` | `const x = 1` (or `let` if it changes) | Avoid `var`: it ignores block scope |
| `nil` | `null` and `undefined` | Two "nothing" values |
| Only `nil`/`false` are falsy | `false 0 -0 0n "" null undefined NaN` are falsy | `0` and `""` are falsy in JS |
| `==` | `===` | `==` coerces types: `0 == ""` is `true` |
| `a.equal?(b)` | `a === b` for objects/arrays | `===` compares references, not contents |
| blocks, lambdas | arrow functions `x => x * 2` | Both are closures |
| `self` | `this` | Set by **how** a function is called |
| `&.` | `?.` | Same idea |
| `x \|\| 0` | `x ?? 0` | JS `\|\|` also replaces `0` and `""` |
| `map select reject reduce` | `map filter filter(!…) reduce` | `sort` mutates the array in place |
| `group_by` | `reduce` into an object (or `Object.groupBy` in Node 21+) | |
| `a, b = arr` / `**opts` | `const [a, b] = arr` / `const { a, b } = obj` | Destructuring |
| `[*a, *b]` / `h.merge(o)` | `[...a, ...b]` / `{ ...h, ...o }` | Spread |
| `Hash` / `Set` | `Map` / `Set` (plain `{}` for JSON-like data) | `Map` keys can be any type |
| `to_json` / `JSON.parse` | `JSON.stringify` / `JSON.parse` | |

## 1. Predict, then run: 15 snippets

[`code/snippets.js`](code/snippets.js) holds each snippet with my prediction and checks it against the real result. **Result: 15/15 correct.** Cover the answers and try them yourself first.

### Coercion

| # | Snippet | Answer |
|---|---|---|
| 1 | `1 + "2"` | <details><summary>show</summary><code>"12"</code>: <code>+</code> with a string concatenates</details> |
| 2 | `"5" - 2` | <details><summary>show</summary><code>3</code>: <code>-</code> only does math, so <code>"5"</code> becomes a number</details> |
| 3 | `[] + {}` | <details><summary>show</summary><code>"[object Object]"</code>: both turn into strings (<code>""</code> + <code>"[object Object]"</code>)</details> |
| 4 | `0 == ""` | <details><summary>show</summary><code>true</code>: <code>==</code> converts <code>""</code> to <code>0</code>. Use <code>===</code></details> |
| 5 | `null == undefined` | <details><summary>show</summary><code>true</code>: the one useful <code>==</code> case; <code>x == null</code> checks both</details> |
| 6 | `NaN === NaN` | <details><summary>show</summary><code>false</code>: NaN never equals anything; use <code>Number.isNaN(x)</code></details> |
| 7 | `[1, 2] === [1, 2]` | <details><summary>show</summary><code>false</code>: two different arrays in memory</details> |
| 8 | `Boolean([]) && Boolean("0")` | <details><summary>show</summary><code>true</code>: empty arrays and the string <code>"0"</code> are truthy</details> |

### Hoisting

| # | Snippet | Answer |
|---|---|---|
| 9 | `const before = x; var x = 5;` → `before`? | <details><summary>show</summary><code>undefined</code>: <code>var x</code> is hoisted, but its value isn't assigned yet</details> |
| 10 | `y; let y = 1;` | <details><summary>show</summary><code>ReferenceError</code>: <code>y</code> is in the temporal dead zone</details> |
| 11 | `greet(); function greet() { return "hi" }` | <details><summary>show</summary><code>"hi"</code>: function declarations are hoisted whole</details> |
| 12 | `for (var i = 0; i < 3; i++) out.push(() => i)` → call each | <details><summary>show</summary><code>3,3,3</code>: one shared <code>var i</code>. With <code>let</code> each loop gets its own <code>i</code>: <code>0,1,2</code></details> |

### `this`

| # | Snippet | Answer |
|---|---|---|
| 13 | `car.name()` where `name() { return this.make }` | <details><summary>show</summary><code>"Toyota"</code>: called as <code>car.name()</code>, so <code>this</code> is <code>car</code></details> |
| 14 | `const fn = car.name; fn()` (strict mode) | <details><summary>show</summary><code>undefined</code>: called bare, so <code>this</code> is <code>undefined</code>. The method lost its object</details> |
| 15 | `[1].map(() => this.make)` inside a method | <details><summary>show</summary><code>"Toyota"</code>: arrow functions borrow <code>this</code> from the method around them</details> |

## 2. Debounce with a closure

[`code/debounce.js`](code/debounce.js)

```js
function debounce(fn, wait) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  };
}
```

**What it's for:** a search box shouldn't call the API on every keystroke. Debounce waits until typing pauses for `wait` ms, then runs once with the latest value.

**Where the closure is:** `timer` is created once, when `debounce(...)` is called. The returned function remembers it, so every keystroke clears and resets **the same** timer. Nothing outside can touch `timer`; it's private state, like an instance variable in Ruby.

**Output** (5 keystrokes 100 ms apart, 300 ms wait): one API call instead of five.

```
typed "t"
typed "to"
typed "toy"
typed "toyo"
typed "toyota"
API call: search "toyota"
```

## 3. Ruby methods ported to JS (no for loops)

[`code/ruby-ports.js`](code/ruby-ports.js)

| Ruby | JavaScript |
|---|---|
| `cars.group_by { \|c\| c[:make] }` | `cars.reduce((g, car) => { (g[car.make] ??= []).push(car); return g; }, {})` |
| `cars.sum { \|c\| c[:price] }` | `cars.reduce((total, { price }) => total + price, 0)` |
| `cars.max_by(5) { \|c\| c[:km] }` | `[...cars].sort((a, b) => b.km - a.km).slice(0, 5)` |

**Output:**

```
group by make:
  Toyota: Camry, Land Cruiser, Corolla
  Nissan: Patrol, Sunny
  Honda: Civic, Accord

sum prices: 657,000 AED

top 5 by km:
  1. Nissan Sunny: 134,000 km
  2. Toyota Corolla: 112,000 km
  3. Honda Civic: 91,000 km
  4. Honda Accord: 67,000 km
  5. Toyota Camry: 48,000 km

original order kept: Camry is still first
```

**Gotchas I hit:**
- `sort` changes the original array, unlike Ruby's `sort_by`. I copy first with `[...cars]` (or use `toSorted` in Node 20+).
- `sort` with no comparator sorts **as strings**: `[10, 9, 1].sort()` gives `[1, 10, 9]`. Always pass `(a, b) => a - b`.
- `reduce` needs a starting value (`{}` or `0`), or an empty array throws.

## Key ideas in plain words

- **`const` by default, `let` when it changes, never `var`.** `var` leaks out of blocks and hoists as `undefined`.
- **Hoisting:** JS registers declarations before running the code. Function declarations work early; `let`/`const` throw until their line runs.
- **Always `===`.** `==` converts types behind your back.
- **Closure:** a function remembers the variables around it where it was created, even after that outer function returned. Ruby blocks do the same.
- **`this`** depends on the call: `car.name()` → `car`; `fn()` → `undefined`; arrow functions → whatever `this` was outside them.
- **`??` vs `||`:** use `??` for defaults when `0` or `""` are valid values.
- **Objects and arrays are compared by reference.** Two lookalike arrays are not `===`.

## Self-check

Try answering out loud first, then open the answer.

**1. Which of 0, "", [] and null are falsy in JS? Which are falsy in Ruby?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **JS:** `0`, `""` and `null` are falsy. `[]` is **truthy** (every object and array is, even when empty).
- **Ruby:** only `nil` (Ruby's `null`) is falsy. `0`, `""` and `[]` are all truthy.

So `if (cars.length)` is the JS way to check "has items"; `if (cars)` is always true for an array.

</details>

**2. Why does [1, 2] === [1, 2] return false?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Each `[1, 2]` creates a **new array** in memory, and `===` on objects and arrays compares **references** (is it the same object?), not contents. It's like Ruby's `equal?`, not `==`.

To compare contents: `JSON.stringify(a) === JSON.stringify(b)` for simple data, or a deep-equal helper.

This matters in React: state changes are detected by reference, so you create a **new** array or object instead of changing the old one.

</details>

**3. What is a closure? Explain how your debounce uses one.**

<details markdown="1">
<summary markdown="span">Answer</summary>

A closure is a function **plus the variables it captured** from where it was created. It can keep reading and changing them after the outer function has returned.

In `debounce`, `let timer` lives in `debounce`'s scope. The returned function closes over it, so every call shares that one `timer`: it clears the previous timeout and starts a new one. Only the last call in a burst survives long enough to run `fn`.

</details>

**4. Why can this be undefined inside a callback, and how do arrow functions change that?**

<details markdown="1">
<summary markdown="span">Answer</summary>

`this` is set by **how a function is called**, not where it's written. A regular function passed as a callback (`setTimeout(fn)`, `arr.map(fn)`, an event handler) is later called bare as `fn()`, so `this` is `undefined` in strict mode (snippet 14).

Arrow functions **don't have their own `this`**; they use the `this` of the code around them (snippet 15). That's why `setTimeout(() => fn.apply(this, args))` in debounce keeps the right `this`.

</details>

**5. What is the difference between price || 0 and price ?? 0 when price is 0?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- `price || 0` → `0`. `||` replaces **any falsy** value, which here happens to be harmless, but `discount || 10` would turn a real `0` discount into `10`.
- `price ?? 0` → `0`. `??` replaces **only `null` or `undefined`**, so a real `0` or `""` is kept.

Rule: use `??` for defaults. Ruby's `||` behaves like JS `??` here, because `0` is truthy in Ruby.

</details>

## Notes and questions

- `Object.groupBy` (Node 21+, modern browsers) would make `group_by` a one-liner. Check which Node version our web app uses before relying on it.
- Revisit `this` with classes and event handlers on Lesson 4 (The DOM and events).
