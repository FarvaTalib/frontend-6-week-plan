# frontend-6-week-plan

My notes for the 6-week Frontend Guide (30 lessons, backend engineer → frontend). One folder per day: the assignment, my write-up, and screenshots as evidence.

Practice app: our team's internal web admin (React + Vite + Ant Design).

Course app: [`car-listings-admin/`](car-listings-admin/) (Vite + React), started on Day 5 and built on through the course. Its API: [`cars-api/`](cars-api/) (Rails 8.1, API-only), added on Week 2, Day 3.

## Days

| Day | Date | Topic | Live page |
|---|---|---|---|
| [W1 D1](w1d1-26-nov/README.md) | 26 Nov | How the web and the browser work | |
| [W1 D2](w1d2-27-nov/README.md) | 27 Nov | HTML and CSS: a car listings page | [Open](https://farvatalib.github.io/frontend-6-week-plan/w1d2-27-nov/site/) |
| [W1 D3](w1d3-29-nov/README.md) | 29 Nov | JS core and data: snippets, debounce, Ruby ports | |
| [W1 D4](w1d4-29-nov/README.md) | 29 Nov | The DOM and events: filter, favourites, infinite scroll | [Open](https://farvatalib.github.io/frontend-6-week-plan/w1d4-29-nov/site/) |
| [W1 D5](w1d5-29-nov/README.md) | 29 Nov | Async, the event loop, tooling: fetch, chunking, Vite | [Open](https://farvatalib.github.io/frontend-6-week-plan/w1d5-29-nov/site/) |
| [W1 checkpoint](w1-checkpoint/README.md) | 29 Nov | Car search page (practical) + Week 1 test answers | [Open](https://farvatalib.github.io/frontend-6-week-plan/w1-checkpoint/site/) |
| [W2 D1](w2d1-09-dec/README.md) | 9 Dec | Components, JSX, props: CarCard, CarList, make filter, keys | [Open](https://farvatalib.github.io/frontend-6-week-plan/w2d1-09-dec/site/) |
| [W2 D2](w2d2-10-dec/README.md) | 10 Dec | State and immutability: favourites, sort, Add car form, state lab | [Open](https://farvatalib.github.io/frontend-6-week-plan/w2d2-10-dec/site/) |
| [W2 D3](w2d3-10-dec/README.md) | 10 Dec | Effects and fetching: Rails cars API, axios, four list states, race lab | [Open](https://farvatalib.github.io/frontend-6-week-plan/w2d3-10-dec/site/) |
| [W2 D4](w2d4-10-dec/README.md) | 10 Dec | Routing and forms: React Router routes, filters in the URL, Formik + Yup, Rails 422 on fields | [Open](https://farvatalib.github.io/frontend-6-week-plan/w2d4-10-dec/site/) |
| [W2 D5](w2d5-10-dec/README.md) | 10 Dec | Context, reducers, custom hooks: current user, EN/AR with RTL, useFetch, useDebounce | [Open](https://farvatalib.github.io/frontend-6-week-plan/w2d5-10-dec/site/) |
| [W2 checkpoint](w2-checkpoint/README.md) | 10 Dec | Dealers resource (practical) + Week 2 test answers | [Open](https://farvatalib.github.io/frontend-6-week-plan/w2-checkpoint/site/dealers) |
| [W3 D1](w3d1-14-dec/README.md) | 14 Dec | Redux Toolkit: cars slice with a thunk, server-side filters and paging, persisted favourites | [Open](https://farvatalib.github.io/frontend-6-week-plan/w3d1-14-dec/site/) |
| [W3 D2](w3d2-15-dec/README.md) | 15 Dec | antd 5: server-paged and sorted Table, quick-edit Modal + Form with Rails 422, theme tokens, RTL | [Open](https://farvatalib.github.io/frontend-6-week-plan/w3d2-15-dec/site/cars/table) |
| [W3 D3](w3d3-15-dec/README.md) | 15 Dec | Auth: sign-in, bearer tokens, refresh-on-401 with rotation, ProtectedRoute, 403 for viewers | [Open](https://farvatalib.github.io/frontend-6-week-plan/w3d3-15-dec/site/) |
| [W3 D4](w3d4-15-dec/README.md) | 15 Dec | Performance: 5,000 cars, a 657 ms → 1.5 ms heart fix, error boundary, virtual scrolling measured | [Open](https://farvatalib.github.io/frontend-6-week-plan/w3d4-15-dec/site/cars/all) |
| [W3 D5](w3d5-15-dec/README.md) | 15 Dec | Testing: Vitest + Testing Library + MSW, three component tests and the edit form's Rails 422 | |
| [W4 D1](w4d1-18-dec/README.md) | 18 Dec | Run it locally: `.nvmrc`, an `api` mode, env precedence and CORS measured, a page map; a refresh bug that signed people out when Rails was down | |
| [W4 D2](w4d2-20-dec/README.md) | 20 Dec | Trace a page end to end: a reviewed sequence diagram of `/cars/table`, and a "Listed" column added on both sides | [Open](https://farvatalib.github.io/frontend-6-week-plan/w4d2-20-dec/site/cars/table) |
| [W4 D3](w4d3-22-dec/README.md) | 22 Dec | Realtime, i18n, observability: a live cars table over Action Cable that survives reconnects, a right-to-left "Live" label, and a minified stack trace mapped back to the source | [Open](https://farvatalib.github.io/frontend-6-week-plan/w4d3-22-dec/site/cars/table) |
| [W4 D4](w4d4-22-dec/README.md) | 22 Dec | Capstone: build. Sort the cars table by Listed date on both sides, self-reviewed against the Week 3 checklist; branch `capstone/sort-by-listed` | |
| [W4 D5](w4d5-22-dec/README.md) | 22 Dec | Capstone: ship and retro. The review (2 blocking, 9 nits, 2 pushed back), the PR, a demo script, and how a merge reaches Pages (measured cache headers) | [PR #1](https://github.com/FarvaTalib/frontend-6-week-plan/pull/1) |
| [W4 checkpoint](w4-checkpoint/README.md) | 22 Dec | Body filter on the cars table (practical) + Week 4 test answers | [PR #2](https://github.com/FarvaTalib/frontend-6-week-plan/pull/2) |

Pages built in a day's `site/` folder are published automatically by GitHub Pages at `https://farvatalib.github.io/frontend-6-week-plan/<day>/site/`.

## Adding a new day

1. Copy `_template/` to `w<week>d<day>-<dd>-<mon>/` (for example `w1d2-27-nov/`).
2. Fill in the assignment, write-up and evidence.
3. Add a row to the table above.
