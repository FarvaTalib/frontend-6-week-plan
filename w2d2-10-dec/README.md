# Week 2, Day 2 (10 Dec): State and immutability

## Assignment

Favourite toggle, sort by price, and an "Add car" form that validates and appends.

**Live page:** [farvatalib.github.io/frontend-6-week-plan/w2d2-10-dec/site/](https://farvatalib.github.io/frontend-6-week-plan/w2d2-10-dec/site/) (the production build of the admin app at this point)

Code: [`../car-listings-admin/src/`](../car-listings-admin/src/). New today: [`AddCarForm.jsx`](../car-listings-admin/src/components/AddCarForm.jsx), [`SortSelect.jsx`](../car-listings-admin/src/components/SortSelect.jsx), [`StateLab.jsx`](../car-listings-admin/src/components/StateLab.jsx). Changed: [`App.jsx`](../car-listings-admin/src/App.jsx), [`CarCard.jsx`](../car-listings-admin/src/components/CarCard.jsx), [`CarList.jsx`](../car-listings-admin/src/components/CarList.jsx).

## Where the state lives

```
App                     state: cars, favouriteIds, make, sort     ref: nextId
│                       derived: makes, filtered, visibleCars
├── header              "Saved: 2"            ← reads favouriteIds
├── MakeFilter          value=make  onChange=setMake
├── SortSelect          value=sort  onChange=setSort
├── CarList             cars=visibleCars  favouriteIds  onToggleFavourite
│   └── CarCard ×N      isFavourite  onToggleFavourite(id)
├── AddCarForm          makes  onAdd(car)
│                       own state: values, submitted, message   refs: the inputs
└── StateLab            own state: demos only
```

- **Lifted up:** `favouriteIds` is in `App`, not `CarCard`, because two places read it: the header count and each card's heart. State goes in the **closest common parent** of everything that reads it.
- **Kept local:** what's being typed into the form belongs only to `AddCarForm`. `App` only hears about the finished car through `onAdd`.
- **Not state at all:** the make list, the filtered list and the sorted list are **computed during render** from `cars`, `make` and `sort`. Adding a Ford put "Ford" into the make filter with no extra code.

## The three features

### Favourite toggle

```jsx
function toggleFavourite(id) {
  setFavouriteIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
}
```

- A **new array** every time: `filter` to remove, `[...ids, id]` to add. The old array isn't touched.
- An **updater function** (`ids => …`), so it works from the latest value even if several updates are queued.
- The heart is a real `<button>` with `aria-label="Save 2022 Honda CR-V"` and `aria-pressed`, styled from `[aria-pressed='true']` as on Day 2.

### Sort by price

```jsx
const filtered = make ? cars.filter((car) => car.make === make) : cars
const visibleCars = sort ? filtered.toSorted(comparePrice[sort]) : filtered
```

`toSorted` returns a **new** array. `cars.sort(...)` would reorder the state array in place: a mutation, and the "Listing order" option would be lost for good.

### Add car form

- **Controlled inputs:** every field's `value` comes from `values` state, and `onChange` writes back with `setValues(current => ({ ...current, [name]: value }))`. React owns what's in the boxes, so clearing the form is just `setValues(EMPTY)`.
- **Validation is derived:** `const errors = validate(values)` runs on every render. Errors are only *shown* after the first submit, then update live as you fix each field.
- **Accessible errors:** an invalid field gets `aria-invalid="true"` and `aria-describedby` pointing at its error text, so a screen reader reads the message with the field.
- **`useRef` twice:**
  - In the form, the refs hold the **input elements**, so a failed submit can `focus()` the first invalid field and a successful one can focus Title again.
  - In `App`, `nextId` is a **counter that doesn't need to be on screen**, so changing it shouldn't cause a render.
- **Appends immutably:** `setCars((current) => [...current, { ...car, id }])`.

## Evidence (tested in the browser)

| Test | Result |
|---|---|
| Save Honda, save Camry | Header "Saved: 2"; both hearts `aria-pressed="true"` |
| Unsave Honda | "Saved: 1"; only the Camry still pressed |
| Sort low → high | 12 cars, AED 25,500 → 197,500, never decreasing; Camry still saved |
| Sort high → low | AED 197,500 → 25,500, never increasing |
| Submit the empty form | 6 errors, 6 fields `aria-invalid`, focus moved to **Title**, still 12 cars |
| Fill 4 fields | Their errors disappear as I type; only Price and Mileage left |
| Price `12.5` | Only the price error; focus moved to **Price**; nothing added |
| Price `95000`, valid | "Added 2019 Ford Mustang.", **13 cars**, form cleared, focus back on Title, **Ford** added to the make filter, Mustang placed 7th by the high → low sort |
| Phone width (375 px), production build | 1 column, no overlap, no horizontal scroll, heart is a 44 × 44 px target |
| Console | 0 errors · `oxlint`: 0 warnings, 0 errors |

## State lab: the self-check, measured

[`StateLab.jsx`](../car-listings-admin/src/components/StateLab.jsx) is three small panels at the bottom of the page.

| Button | What I saw | Why |
|---|---|---|
| `setCount(count + 1)` ×3, from 0 | **1** | `count` is a **snapshot**: it's 0 for the whole click. Three times "set it to 0 + 1" = 1 |
| `setCount(c => c + 1)` ×3, from 1 | **4** | Each updater gets the result of the one before it: 1 → 2 → 3 → 4 |
| `makes.push(…); setMakes(makes)`, twice | **Nothing changed** on screen | Same array object as before, so React sees "no change" and skips the render |
| Then `setMakes([...makes, new])` | **3 new items** appeared: Kia 3, Kia 4, Nissan 5 | The two hidden pushes had mutated the array; the copy finally triggered a render that showed them. Mutation = silent bugs that surface later |
| `ref.current += 1` ×3 | Screen still **0** | Changing a ref doesn't render |
| "Show the ref" | **3** | The ref kept its value across renders; copying it into state rendered it |

## Key ideas in plain words

- **State is the component's memory between renders.** A normal variable resets every time the function runs. (Coming from Rails: each render is like a fresh request, and state is the session.)
- **State is a snapshot.** Inside one render, `count` never changes. The setter schedules the *next* render.
- **Use an updater (`c => c + 1`) when the new value depends on the old one.**
- **Never mutate state.** Make a new array or object: `[...a, x]`, `a.filter`, `a.map`, `a.toSorted()`, `{ ...o, key: v }`. React compares by reference: same object = no change.
- **Don't store what you can compute.** Filtered or sorted lists, counts, "is this valid?" are all derived during render.
- **Lift state** to the closest common parent when two components need it. Pass it down as props and pass setters (or handlers) down too.
- **`useRef`** = a box that survives renders and **doesn't cause** them: DOM elements (focus, scroll, measure), timer ids, counters you don't display.

## Self-check

Try answering out loud first, then open the answer.

**1. A handler calls setCount(count + 1) three times. What is count after? How do you get +3?**

<details markdown="1">
<summary markdown="span">Answer</summary>

**+1 only.** `count` is a snapshot of this render, say 0, so all three calls say "set it to 1". React batches them into one render with count = 1.

For +3, use an **updater function**, which receives the latest pending value:

```js
setCount((c) => c + 1)
setCount((c) => c + 1)
setCount((c) => c + 1)   // 0 → 1 → 2 → 3
```

Measured in the State lab: the plain version went 0 → **1**; the updater version went 1 → **4**.

</details>

**2. Why is cars.push(newCar); setCars(cars) a bug?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Two problems:
1. **No re-render.** `push` changes the same array object, and React decides "did state change?" with `Object.is(old, new)`. Same object → no change → React may skip the render, so the new car doesn't appear.
2. **You changed the old snapshot.** Anything still holding the "previous" array (the last render, memoized children, an undo history) now sees the change too.

Measured: two `push` + `setMakes(makes)` clicks changed nothing on screen. The next correct update suddenly showed both hidden items.

Fix: `setCars([...cars, newCar])`, or `setCars(current => [...current, newCar])`.

</details>

**3. Should a filtered list live in state or be computed during render? Why?**

<details markdown="1">
<summary markdown="span">Answer</summary>

**Computed during render.** Keep the minimal state: `cars`, `make` and `sort`. Then:

```js
const visibleCars = cars.filter(...).toSorted(...)
```

If you put the filtered list in state too, you have **two copies of the truth** that you must keep in sync by hand. Add a car, delete a car, or change the filter, and forget one place, and they drift apart. Computing it means it can never be wrong.

*Here:* adding a Ford automatically updated the list, the count and the make dropdown, with no extra state. (If it were very slow to compute, you'd add `useMemo`, Lesson 9, still not state.)

</details>

**4. What is a controlled input?**

<details markdown="1">
<summary markdown="span">Answer</summary>

An input whose **value comes from React state** and whose changes go **back through `onChange`**:

```jsx
<input value={values.title} onChange={(e) => setValues({ ...values, title: e.target.value })} />
```

React is the single source of truth, so you can validate as the user types, reformat, disable Submit, or clear the form with one `setValues(EMPTY)`.

An **uncontrolled** input keeps its own value in the DOM, and you read it when needed with a ref or `FormData`. The `KeyDemo` note inputs from Day 6 were uncontrolled, which is exactly why their text got stuck to the wrong row.

Gotcha: `value` without `onChange` makes the field read-only, and React warns.

</details>

**5. When do you reach for useRef instead of useState?**

<details markdown="1">
<summary markdown="span">Answer</summary>

When you need to **remember something across renders, but it's not shown on screen**, so changing it shouldn't re-render:
- **DOM elements:** focus an input, scroll into view, measure a size. *Here:* focusing the first invalid field.
- **Ids you'll need later:** `setTimeout` / `setInterval` ids, `AbortController`s, a WebSocket.
- **Counters or flags that aren't displayed.** *Here:* `nextId` for new cars.
- **The previous value of something.**

Rule: if it appears in the JSX, it's **state**. If it doesn't, it can be a **ref**. Don't read or write `ref.current` during render (only in handlers and effects). Measured: three `ref.current += 1` clicks left the screen at 0 until I copied the ref into state.

</details>

## Notes and questions

- The `console.log` in `CarCard` from Day 6 is gone. The [Day 6 build](../w2d1-09-dec/site/) still has it.
- Favourites and added cars disappear on reload. Saving them (`localStorage`, or POSTing to the API) is Lesson 8: effects and fetching.
- `AddCarForm` uses a **callback ref** (`ref={(el) => (inputRefs.current[name] = el)}`) to keep one ref object for six inputs.
