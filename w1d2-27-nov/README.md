# Week 1, Day 2 (27 Nov): HTML and CSS

## Assignment

A static car listings page: semantic header and main, a labelled filter form, a card grid that collapses to one column on a phone. Score 90+ on Lighthouse accessibility. Then put the mouse away: use the filter form and reach every card with the keyboard only, and listen to one card with VoiceOver (Cmd+F5) or NVDA.

## The page

**Live page: <https://farvatalib.github.io/frontend-6-week-plan/w1d2-27-nov/site/>** (served by GitHub Pages)

The code is in [`site/`](site/): [`index.html`](site/index.html), [`styles.css`](site/styles.css) and [`car.svg`](site/car.svg). It has no framework and no build step. The only JavaScript is 6 lines that toggle the save buttons.

To open it, serve the folder and visit `http://127.0.0.1:8765/w1d2-27-nov/site/`:

```bash
cd ~/Documents/frontend-6-week-plan && python3 -m http.server 8765
```

| Desktop: filters left, 3 columns | Phone: filters on top | Phone: 1 column |
|---|---|---|
| ![Desktop layout](images/desktop.jpg) | ![Phone, filters](images/phone-filters.jpg) | ![Phone, results](images/phone-results.jpg) |

## Where each idea from the lesson lives

| Lesson idea | In this page |
|---|---|
| **Semantic HTML** | `<header>`, `<nav aria-label="Main">`, `<main>`, `<section>`, `<article>` per car, `<footer>`. Headings go `h1` → `h2` → `h3` with no levels skipped. The car specs are a `<dl>` (term/definition pairs). |
| **Forms and labels** | Every input has a `<label for="…">`. Related inputs are grouped in a `<fieldset>` with a `<legend>` ("Price (AED)", "Body type"). The price hint is linked with `aria-describedby`, so screen readers read it with the field. |
| **The cascade and specificity** | General rules first (`a { color }`), then more specific ones override them (`.site-header nav a`, `.card-link`). Colours live in `:root` variables. |
| **Box model** | `*, *::before, *::after { box-sizing: border-box }` at the top, so `width` includes padding and border. |
| **Flexbox (1D)** | The header row (logo ↔ nav), the nav links, the min/max price row, the buttons, and each card's inner column. |
| **Grid (2D)** | The page layout (`16rem` filters column + `1fr` results) and the card grid (`repeat(3, 1fr)`). |
| **Responsive** | Two media queries: `≤ 64rem` → 2 cards per row; `≤ 40rem` → filters on top and 1 card per row. `<meta name="viewport">` makes phones use the real width. |
| **Units** | `rem` for sizes and spacing (they scale with the user's text size), `%` / `1fr` for widths, `px` only for borders. |
| **ARIA, used only where HTML can't say it** | Icon-only save button: `aria-label="Save 2021 Toyota Corolla"` (a unique name per car) and `aria-pressed` for its on/off state. The heart `<svg>` has `aria-hidden="true"`. `role="status"` on "6 cars match". `aria-current="page"` on the active nav link. |
| **Images** | `alt=""` on the car pictures. They're decorative placeholders, so screen readers skip them rather than reading "car, car, car". |
| **Keyboard and focus** | A "Skip to results" link appears on the first Tab. A clear `:focus-visible` ring for keyboard users, which mouse clicks don't trigger. Each card is **one** link (its title); a CSS `::after` stretches it over the whole card, so the entire card is clickable without extra tab stops. |

## Evidence

### Automated checks (run in the browser)

| Check | Result |
|---|---|
| `<html lang>` and `<title>` | `en`, "Used cars for sale · CarFinder" |
| Landmarks | `header`, `nav`, `main`, `footer` |
| Heading order | `h1 h2 h2 h3 ×6`, no skipped levels |
| Form controls without a label | **0** |
| Buttons without an accessible name | **0** |
| Images without `alt` | **0** |
| Positive `tabindex` | **0** |
| Duplicate `id`s | **0** |
| `aria-hidden` on anything focusable | **0** |
| Lowest text contrast | **6.4 : 1** (WCAG AA needs 4.5 : 1) |
| Horizontal scroll at 390 px wide | none |

### Keyboard only

26 tab stops in this order: the skip link → logo → 3 nav links → the 8 filter controls → Show results → Clear filters → for each card, its **title link**, then its **save button**.

Tested by keyboard: Tab reaches every card, the focused card gets an orange outline, and **Space** on the save button fills the heart (`aria-pressed="true"`).

![Keyboard focus: the Honda Accord card outlined and saved](images/keyboard-focus.jpg)

### Lighthouse

Chrome DevTools → **Lighthouse** → Navigation, Mobile, all categories. Target was 90+ for accessibility.

![Lighthouse: Performance 100, Accessibility 100, Best Practices 100, SEO 91](images/lighthouse.png)

| Category | Score | Notes |
|---|---|---|
| **Accessibility** | **100** | Labels, names, contrast, headings and landmarks all pass |
| Performance | 100 | A tiny static page: no framework, one CSS file, one SVG |
| Best practices | 100 | Only after adding a favicon. Before that, the browser's request for a missing `/favicon.ico` logged a console error |
| SEO | 91 | The page had no `<meta name="description">`, the summary search engines show under the link. Added it after this run |

> **A 100 isn't the whole story.** Lighthouse can only test what a machine can detect (labels exist, contrast is high enough…). It can't tell whether the tab order makes sense or whether a screen reader's announcements are understandable. That's why the assignment also asks for the keyboard and VoiceOver tests.

### VoiceOver (skipped)

Not tested this time. What the markup should make it announce, still to be confirmed by ear:

| Focus on | Expected announcement | Comes from |
|---|---|---|
| Card title | "2021 Toyota Corolla, link, heading level 3" | `<h3><a>` |
| Heart button | "Save 2021 Toyota Corolla, toggle button, not pressed" | `aria-label` + `aria-pressed="false"` |
| After Space | "pressed" / "selected" | `aria-pressed` flips to `"true"` |

To try it later: **Cmd + F5** to turn VoiceOver on, Tab through a card, **Cmd + F5** again to turn it off.

## Key ideas in plain words

- **Pick the element that already does the job.** A `<button>` is focusable, works with Enter and Space, and tells screen readers it's a button. A `<div>` does none of that until you rebuild it all yourself.
- **The cascade decides between conflicting rules:** `!important` first, then **specificity** (inline style > `#id` > `.class` / `[attr]` / `:hover` > `element`), then **whichever comes last**.
- **Box model:** content → padding → border → margin. With `border-box`, `width: 300px` means 300 px *including* padding and border.
- **Flexbox for a line of things, Grid for rows and columns.** Flexbox: a header, a toolbar, a button row. Grid: a page layout, a card grid.
- **Responsive = one page whose layout changes with the screen width,** using media queries (`@media (max-width: 40rem) { … }`).
- **ARIA only adds meaning; it never adds behaviour.** `role="button"` doesn't make a div clickable with the keyboard.
- **Every control needs a name:** a visible `<label>` first, then `aria-labelledby` (pointing at text already on screen), then `aria-label` (only when there's no visible text, such as an icon).

## Self-check

Try answering out loud first, then open the answer.

**1. Why use a button and a label instead of a styled div?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Because they come with behaviour and meaning built in:
- **`<button>`** is in the tab order, fires on **Enter and Space**, can submit a form, and is announced as "button".
- **`<label for>`** gives the input its **accessible name** (the screen reader says "Make, pop-up button"). Clicking the label also focuses or ticks the input, which makes a bigger tap target on phones.

A styled `<div>` looks the same but is invisible to the keyboard and to screen readers.

</details>

**2. Two rules set a colour on the same element. How does the browser decide which wins?**

<details markdown="1">
<summary markdown="span">Answer</summary>

The **cascade**, in order:
1. **Importance:** `!important` beats normal declarations.
2. **Specificity:** inline `style` > `#id` > `.class`, `[attribute]`, `:pseudo-class` > `element`. Count each kind, and compare left to right.
3. **Source order:** if still tied, **the rule that comes last wins**.

Inheritance only applies if *no* rule targets the element. In DevTools → Elements → Styles, losing declarations are shown struck through.

*In this page:* `a { color: var(--accent) }` loses to `.card-link { color: var(--text) }` because a class beats an element.

</details>

**3. What are content, padding, border and margin, and what does box-sizing border-box change?**

<details markdown="1">
<summary markdown="span">Answer</summary>

From the inside out:
- **Content:** the text or image.
- **Padding:** space inside the border; it takes the element's background.
- **Border:** the line around it.
- **Margin:** space outside, pushing other elements away; always transparent.

By default (`content-box`), `width` is the content only, so `width: 300px` + `padding: 20px` + `border: 1px` = **342 px** wide. With **`border-box`**, `width` includes padding and border, so it stays **300 px** and the content shrinks to fit. Layouts become far easier to predict, which is why most sites set it on everything.

</details>

**4. When do you pick Flexbox, and when Grid?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **Flexbox: one direction**, a row *or* a column. The items' own sizes drive the layout, and spare space is shared out. Use it for navbars, toolbars, a button row, centring something, or a card's inner layout.
- **Grid: two directions**, rows *and* columns defined on the container, with items placed into cells. Use it for page layouts and card grids where things must line up both ways.

*In this page:* the header and price row use Flexbox; the page layout and card grid use Grid. They're often nested.

</details>

**5. How do you make a three-column card grid collapse to one column on a phone?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Define the columns on the container and change them in a media query:

```css
.card-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.25rem; }

@media (max-width: 64rem) { .card-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 40rem) { .card-grid { grid-template-columns: 1fr; } }
```

No media query needed alternative: `grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));` fits as many 16rem+ columns as there's room for.

Don't forget `<meta name="viewport" content="width=device-width, initial-scale=1">`, or phones pretend to be about 980 px wide and the media query never fires.

</details>

**6. Why is a `<div onclick>` worse than a `<button>`, even with `role="button"` added?**

<details markdown="1">
<summary markdown="span">Answer</summary>

`role="button"` only changes **what a screen reader announces**. The div still:
- is **not focusable** (it needs `tabindex="0"`),
- does **nothing on Enter or Space** (it needs a `keydown` handler for both),
- can't be **disabled** or submit a form,
- has no default focus style.

You'd have to rebuild all of that by hand, and it's easy to miss a piece. `<button>` gives it all for free. This is the **first rule of ARIA**.

</details>

**7. When do you use a visible label, aria-labelledby or aria-label?**

<details markdown="1">
<summary markdown="span">Answer</summary>

In order of preference:
1. **Visible `<label for>`:** whenever there's room. Everyone sees it, and clicking it focuses the field. *Here:* every filter field.
2. **`aria-labelledby="id"`:** when the name is **text already on screen** somewhere else, such as a dialog titled by its heading, or a section named by its `h2`. *Here:* `<section aria-labelledby="results-heading">`.
3. **`aria-label="…"`:** only when there's **no visible text**, for example an icon-only button. *Here:* the heart buttons, "Save 2021 Toyota Corolla".

Related: `aria-describedby` adds *extra* help text, not the name. *Here:* the price hint.

</details>

**8. A modal opens and closes. Where should focus be at each step, and which keys must work?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **On open:** move focus **into** the modal, to its first control or its heading.
- **While open:** a **focus trap**. Tab and Shift+Tab cycle only inside the modal, and the page behind is inert.
- **On close:** focus returns to **the button that opened it**, so the keyboard user doesn't lose their place.
- **Keys:** **Esc** closes it; **Tab / Shift+Tab** move within it; **Enter / Space** activate its buttons.

antd's `Modal` does all of this for you, but only if you open it from a real button.

</details>

## Notes and questions

- The filter form doesn't filter yet. It submits as a normal `GET` form, so the choices end up in the URL. Making it update the cards needs JavaScript (Lesson 3).
- `.card:has(.card-link:focus-visible)` outlines the whole card when its link is focused. `:has()` is newish CSS, so check it's supported where you need it.
