# Week 2, Day 1 (9 Dec): Components, JSX, props

## Assignment

CarCard and CarList from static data, with a filter-by-make dropdown. Then add a `console.log` to CarCard and predict, before you click, how many lines one filter change prints.

**Live page:** [farvatalib.github.io/frontend-6-week-plan/w2d1-09-dec/site/](https://farvatalib.github.io/frontend-6-week-plan/w2d1-09-dec/site/) (the production build of the admin app at this point)

Code: [`../car-listings-admin/src/`](../car-listings-admin/src/). This is the first day the course app does real work.

## The component tree

```
App                      state: make ("" = all)
├── Panel "Filters"      children ↓
│   ├── MakeFilter       props: makes, value, onChange
│   └── <p role=status>  "2 cars from Toyota"
├── Panel "Listings"
│   └── CarList          props: cars (already filtered)
│       └── CarCard ×N   props: car          ← console.log here
└── Panel "Why keys matter"
    └── KeyDemo          state: its own list of 3 cars
```

Data flows **down** as props. The only thing that flows up is the event: `MakeFilter` calls `onChange(value)`, and the state lives in `App`, the closest parent that needs it.

| File | What it does | Rails equivalent |
|---|---|---|
| [`App.jsx`](../car-listings-admin/src/App.jsx) | Holds `make` state, filters the cars, lays out the panels | The view that renders partials |
| [`CarCard.jsx`](../car-listings-admin/src/components/CarCard.jsx) | One car: title, specs as a `<dl>`, price | `_car.html.erb` with `locals: { car: }` |
| [`CarList.jsx`](../car-listings-admin/src/components/CarList.jsx) | `cars.map(car => <CarCard key={car.id} …>)`, or "No cars match" | `render partial: "car", collection: @cars` |
| [`MakeFilter.jsx`](../car-listings-admin/src/components/MakeFilter.jsx) | A labelled, **controlled** `<select>`: its value comes from props, changes go out through `onChange` | A `form.select` |
| [`Panel.jsx`](../car-listings-admin/src/components/Panel.jsx) | A titled box that renders whatever is nested in it, via **`children`** | A layout with `yield` |
| [`KeyDemo.jsx`](../car-listings-admin/src/components/KeyDemo.jsx) | The same list rendered with `key={index}` and `key={car.id}`, side by side | none |
| [`data/cars.js`](../car-listings-admin/src/data/cars.js) | 12 static cars, 2 per make | Seed data |

## The prediction: how many lines does one filter change print?

`console.log('render CarCard', car.id)` sits at the top of `CarCard`. Changing the dropdown calls `setMake` → **App** re-renders → **CarList** re-renders → **every visible CarCard** re-renders, because a parent re-rendering re-renders its children (nothing is memoized).

| Action | Visible cards | My prediction (build) | Measured: dev server | Measured: production build |
|---|---|---|---|---|
| First load | 12 | 12 | **24** | **12** |
| All → Toyota | 2 | 2 | **4** | **2** |
| Toyota → All | 12 | 12 | **24** | not measured |

- **Dev prints double** because `main.jsx` wraps the app in `<StrictMode>`, which renders every component **twice** in development to catch impure render functions. The production build doesn't, so it prints exactly one line per visible card.
- On **Toyota → All**, the 2 Toyota cards that were already on screen re-rendered too. React re-runs the function, then the commit finds nothing changed and leaves their DOM alone. **Rendering ≠ touching the DOM.**
- Only `CarCard` logs. `KeyDemo` also re-rendered (it's a child of App), but it doesn't contain any CarCards.

## Index as key: the bug, reproduced

[`KeyDemo.jsx`](../car-listings-admin/src/components/KeyDemo.jsx): each row has an uncontrolled `<input>`, so the text lives in the DOM, not in React state. I typed each car's name as its note, then clicked **Remove first car**:

| After removing the Honda | `key={index}` | `key={car.id}` |
|---|---|---|
| Row 1 | Land Cruiser → note **"Honda note"** ❌ | Land Cruiser → "Land Cruiser note" ✅ |
| Row 2 | Camry → note **"Land Cruiser note"** ❌ | Camry → "Camry note" ✅ |

With index keys, React saw "keys 0, 1, 2 became 0, 1". It assumed the **last** row was removed and kept rows 0 and 1, with their inputs, just giving them new props. The titles moved up but the inputs didn't. With id keys, React knew row `a` was removed.

## A bug from Day 2 came back

At phone width the cards overlapped each other. `.car-card { height: 100%; padding: 1rem }` with the default `content-box` sizing means 100% **plus** the padding and border, so each card stuck out of its `<li>`. Adding the `*, *::before, *::after { box-sizing: border-box }` reset to [`index.css`](../car-listings-admin/src/index.css) fixed it: 0 overlapping cards and no horizontal scroll at 375 px.

## Checks

| Check | Result |
|---|---|
| `yarn lint` (oxlint) | 0 warnings, 0 errors |
| `yarn build` | 223 kB JS (69.8 kB gzipped), 1.2 kB CSS |
| Filter: Toyota | "2 cars from Toyota", 2 cards |
| Filter: back to All | "12 cars", 12 cards |
| Phone width (375 px) | 1 column, no overlap, no horizontal scroll |

Published with `yarn build --base ./ --outDir ../w2d1-09-dec/site`. `--base ./` makes the asset paths relative, so the build works from a sub-folder on GitHub Pages.

## Key ideas in plain words

- **UI = f(data).** A component is a function: props in, elements out. Change the data and React calls the function again.
- **JSX is just function calls.** `<CarCard car={car} />` → `jsx(CarCard, { car })`. Expressions go in `{ }`; `class` is `className`, `for` is `htmlFor`.
- **Props are read-only.** A child asks its parent to change things by calling a function prop (`onChange`). The state lives in the closest common parent.
- **`children`** is whatever you nest between a component's tags. Use it for wrappers (Panel, Card, Modal, Layout).
- **Keys** must be stable ids from the data, never the array index on a list that can change.
- **Render ≠ DOM update.** Render = React calls your functions (must be pure). Commit = React changes only the DOM that differs.

## Self-check

Try answering out loud first, then open the answer.

**1. Can a component change its own props? What should it do instead?**

<details markdown="1">
<summary markdown="span">Answer</summary>

**No.** Props are read-only; they belong to the parent. Assigning to one either does nothing or breaks things, because the parent passes the old value again on its next render.

Instead:
- If the **parent** should change it: the parent passes a callback (`onChange`) and the child calls it. *Here:* `MakeFilter` calls `onChange(value)` and `App` does `setMake`.
- If it's the child's **own** changing data: keep it in the child's own state (`useState`, Lesson 7).

Rails analogy: a partial can't reassign its caller's local variables.

</details>

**2. What is children, and when would you use it?**

<details markdown="1">
<summary markdown="span">Answer</summary>

`children` is a prop holding whatever JSX you nest between a component's opening and closing tags:

```jsx
<Panel title="Filters">
  <MakeFilter … />        {/* ← this is Panel's children */}
</Panel>
```

Use it for **wrappers** that don't care what's inside: a panel, card, modal, layout or tooltip. It's like `yield` in a Rails layout. antd's `<Card>`, `<Modal>` and `<Form.Item>` all work this way.

</details>

**3. Why is the array index a bad key for a list that can be sorted or filtered?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The key is how React decides **which old item is which new item**. With the index, the key follows the **position**, not the car. After sorting, filtering or deleting, key `0` is a different car, but React thinks it's the same item. So it keeps the old component's **state and DOM** (input text, focus, open/closed, animations) and just gives it new props.

Use a stable id from the data: `key={car.id}`. Measured in `KeyDemo`: with index keys, removing the Honda moved its note onto the Land Cruiser.

</details>

**4. What does {count && <Badge />} render when count is 0?**

<details markdown="1">
<summary markdown="span">Answer</summary>

It renders **`0`**, on the page. `&&` returns its left side when that side is falsy, so the expression is `0`, and React renders numbers. (`false`, `null` and `undefined` render nothing; `0` and `""` are different.)

Fixes:
```jsx
{count > 0 && <Badge />}
{count ? <Badge /> : null}
```

</details>

**5. Sketch the component tree for a listings page with filters, a list and a detail panel.**

<details markdown="1">
<summary markdown="span">Answer</summary>

```
ListingsPage            state: filters, selectedId
├── Filters             props: filters, onChange
│   ├── MakeSelect
│   └── PriceRange
├── CarList             props: cars (filtered), selectedId, onSelect
│   └── CarRow ×N       props: car, selected, onSelect   key={car.id}
└── CarDetail           props: car (found by selectedId), onClose
```

The state lives in `ListingsPage`, the **closest common parent** of everything that reads it. Filters and the list both use `filters`; the list and the detail both use `selectedId`. Data goes down as props, events come up as callbacks. ("Thinking in React", step 4.)

</details>

**6. What happens in the render phase and in the commit phase, and which one touches the DOM?**

<details markdown="1">
<summary markdown="span">Answer</summary>

1. **Trigger:** the first render, or a state change.
2. **Render phase:** React **calls your component functions** and gets back a tree of plain objects (elements). It compares them with the last tree (**reconciliation**). **No DOM changes.** It must be pure, and React may run it more than once (Strict Mode does, on purpose).
3. **Commit phase:** React applies **only the differences** to the real DOM, the browser paints, then `useEffect` callbacks run.

**Only commit touches the DOM.** *Measured:* going back to "All" re-rendered the 2 Toyota cards that were already showing, but their DOM didn't change.

</details>

**7. Why does a component lose its state when it changes type or position in the tree?**

<details markdown="1">
<summary markdown="span">Answer</summary>

React stores state **by position in the tree**: "the 2nd child of `CarList`, of type `CarRow`". On each render it compares:
- **Same type, same position** → same component; keep its state, update its props.
- **Different type** (e.g. `<CarRow>` became `<CarCard>`, or `<div>` became `<section>` around it) → the old one is **unmounted** with its state, and a fresh one is mounted.
- **Moved to a different position** → React sees a new component there.

Keys change this: in a list, `key` (not position) says which one is which. You can also use a key on purpose to **reset** a component: `<CarForm key={car.id} />` starts fresh when you switch cars.

</details>

**8. What breaks when you use the array index as a key on a list you can reorder or delete from?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Anything the row holds **inside itself**: what's typed in an input, a checkbox's ticked state, focus, an expanded/collapsed toggle, a row's own `useState`. It stays at the **position** while the data moves. Deleting row 1 makes row 2's data appear with row 1's leftover state.

Measured in `KeyDemo`:
- With **`key={index}`**: after removing the first car, the Land Cruiser showed "Honda note" and the Camry showed "Land Cruiser note".
- With **`key={car.id}`**: every note stayed with its car.

It also wastes work: React updates every row's props instead of removing one.

</details>

## Notes and questions

- The `console.log` is shipped in the production build too; it's there for this exercise. Remove it once Lesson 7 starts.
- `KeyDemo` uses `useState` a day early, so "Remove first car" can change the list. State is Lesson 7.
- `toSorted()` (in `App.jsx`) returns a new sorted array and leaves the original alone. That matters in React: never mutate props or state.
