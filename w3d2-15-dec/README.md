# Week 3, Day 2 (15 Dec): antd 5 and server tables

## Assignment

Rebuild the list as an antd Table paging through the Rails API.

**Live page:** [farvatalib.github.io/frontend-6-week-plan/w3d2-15-dec/site/cars/table](https://farvatalib.github.io/frontend-6-week-plan/w3d2-15-dec/site/cars/table). Click the Price or Mileage header to sort on the server, change the page size, or pick a make. Try [`cars/table?make=Kia&sort=km-desc`](https://farvatalib.github.io/frontend-6-week-plan/w3d2-15-dec/site/cars/table?make=Kia&sort=km-desc).

Code (all in [`car-listings-admin/src/`](../car-listings-admin/src/)):
- **Page:** [`pages/CarsTablePage.jsx`](../car-listings-admin/src/pages/CarsTablePage.jsx): antd `Table` with server pagination and sorting, an `Input` search and a searchable `Select` for the make, all kept in the URL
- **Modal + Form:** [`components/QuickEditModal.jsx`](../car-listings-admin/src/components/QuickEditModal.jsx): `Modal` with an antd `Form` (`Form.useForm`, `rules`), saving with `PATCH` and putting a Rails 422 on the field with `form.setFields`
- **Theme:** [`antdTheme.js`](../car-listings-admin/src/antdTheme.js) + [`components/AntdProvider.jsx`](../car-listings-admin/src/components/AntdProvider.jsx): one `ConfigProvider` at the root with the theme tokens, the text direction and antd's own Arabic or English strings
- **Shared list logic:** [`hooks/useCarList.js`](../car-listings-admin/src/hooks/useCarList.js): the URL → store → thunk effect from Day 11, moved out of `CarsPage` so both the cards page and the table use it
- **Store:** [`store/carsSlice.js`](../car-listings-admin/src/store/carsSlice.js) now holds `perPage` (it was a fixed 5)
- **Rails** ([`cars-api`](../cars-api/)): `sort` also accepts `km-asc` and `km-desc`. The mock API used by the published page does the same.
- antd 5.29 runs on React 19 with Ant's official patch package, `@ant-design/v5-patch-for-react-19`, imported first in `main.jsx`.

## The table

```jsx
<Table
  rowKey="id"
  columns={columns}
  dataSource={cars.slice(0, perPage)}
  loading={status === 'loading'}
  onChange={handleTableChange}
  pagination={{ current: page, pageSize: perPage, total, showSizeChanger: true, pageSizeOptions: [5, 10, 20, 50] }}
/>
```

- **`dataSource`** is only the current page from Rails. **`total`** comes from the `Total-Count` header, so antd can draw the page numbers.
- **`current`, `pageSize` and each column's `sortOrder` are controlled**, and all three come from the URL. Back and refresh show exactly what the URL says.
- Price and Mileage have **`sorter: true`**: antd only draws the arrows and tells me about clicks. Rails does the sorting.

### `onChange`: one callback, three kinds of change

```js
function handleTableChange(pagination, _filters, sorter, extra) {
  if (extra.action === 'sort') {
    const direction = sorter.order === 'ascend' ? 'asc' : 'desc'
    updateParams({ sort: sorter.order ? `${sorter.columnKey}-${direction}` : '', page: 1 })
  } else if (extra.action === 'paginate') {
    const sizeChanged = pagination.pageSize !== perPage
    updateParams({ page: sizeChanged ? 1 : pagination.current, per_page: pagination.pageSize })
  }
}
```

- `onChange` **only writes the URL**. The fetch reacts to the URL, through the same hook as the cards page.
- antd says `ascend` / `descend`, Rails wants `price-asc` / `price-desc`. The mapping lives in one place, in both directions (`toSortOrder` turns the URL back into `sortOrder`).
- **A new sort, filter or page size goes back to page 1.** Otherwise page 3 of 5-per-page could become an empty page 3 of 20-per-page.
- The **third click** on a header clears the sort. `sorter.order` is `undefined`, so `sort` is removed from the URL instead of becoming `desc`.
- Default values (page 1, 5 per page, no sort) are **removed** from the URL, so `/cars/table` stays clean.

### Kaminari ↔ antd

| Rails | antd | Here |
|---|---|---|
| `params[:page]` | `pagination.current` | Both start at 1 |
| `params[:per_page]` | `pagination.pageSize` | Rails clamps it to 1–50; the UI offers 5, 10, 20, 50 |
| `@cars.count` → `Total-Count` | `pagination.total` | CORS exposes the header (Day 11) |
| `SORTS.fetch(params[:sort], :id)` | `sorter.columnKey` + `sorter.order` | Rails only accepts the four whitelisted values. Anything else falls back to id order, so the column name never reaches SQL |

## The modal and the form

```jsx
<Form form={form} layout="vertical" initialValues={{ price: car.price, vin: car.vin }} onFinish={handleFinish}>
  <Form.Item name="price" label={t('field.price')} rules={[{ required: true, type: 'integer', min: 1000, message: t('error.price') }]}>
    <InputNumber />
  </Form.Item>
  <Form.Item name="vin" label={t('field.vin')} normalize={(v) => v?.toUpperCase()} rules={[…pattern…]}>
    <Input />
  </Form.Item>
</Form>
```

- The modal's OK button calls `form.submit()`. antd runs the `rules` and only calls `onFinish` with clean values if they pass.
- **Rails 422 → field:** `form.setFields([{ name: 'vin', errors: ['VIN has already been taken.'] }])`. The VIN rule can't know about other cars, so that error only ever comes from the server.
- **`destroyOnHidden`** unmounts the form when the modal closes, so the next "Quick edit" starts from that car's values, not the last car's.
- `open` and the car being edited are two separate states. `afterClose` clears the car after the close animation, so the title doesn't go blank while it fades out.
- `App.useApp()` gives a `message` that follows the theme (the static `message.success()` renders outside `ConfigProvider`).
- **Only admins see the Actions column.** That's UX. The server still accepts the `PATCH` from anyone, which Day 13 fixes.

**antd Form vs Formik (Day 9):** the edit page still uses Formik. Its values live in React state inside `<Formik>`, and every keystroke re-renders the whole form. antd's values live in its own form store: typing in VIN only re-renders the VIN `Form.Item`. antd also brings the label, required mark and error text, which I wired by hand for Formik.

## Theme tokens

```js
export const antdTheme = {
  token: { colorPrimary: '#0b6e4f', borderRadius: 4, fontFamily: 'system-ui, sans-serif' },
  components: { Table: { headerBg: '#f2f4f7' } },
}
```

One `ConfigProvider` at the root. `colorPrimary` changes every antd button, link, focus ring and the active page number at once (measured: the active page's border is `rgb(11, 110, 79)`). `components.Table.headerBg` only changes tables. The same provider passes `direction="rtl"` and antd's Arabic strings when the app is in Arabic.

## In my work app

The admin app I work on uses antd 5 across about 30 tables:
- **One theme config** goes to a root `ConfigProvider`. `colorPrimary` is read from the app's colour config, and it uses `cssVar` with `hashed: false`, so the tokens become plain CSS variables that hand-written CSS can use too (`var(--ant-color-primary)`).
- **Pagination:** many tables turn antd's pager off (`pagination={false}`) and put a separate antd `<Pagination>` under the table, wired to the server page.
- **Row keys:** API rows are often mapped to add `key: item.id` before they reach `dataSource`, instead of passing `rowKey`.
- **Forms:** they use Formik (in over 100 files) with antd inputs. antd's own `Form.useForm` isn't used at all.

## Evidence (tested in the browser)

Against Rails unless marked.

| Test | Result |
|---|---|
| Open `/cars/table` | Requests `/cars/makes` and `/cars?page=1&per_page=5`. Table shows 5 rows, "1–5 of 12 cars", pages 1 2 3 |
| Click the Price header | URL `?sort=price-asc`, request `sort=price-asc&page=1&per_page=5`. Prices 25,500 → 87,500. The header has `aria-sort="ascending"` |
| Click again | `?sort=price-desc`, 197,500 → 115,000, `aria-sort="descending"` |
| Click a third time | URL back to `/cars/table`, request without `sort`, listing order again, no `aria-sort` |
| `?sort=price-desc`, then page 2 | URL `?sort=price-desc&page=2`, request `…&page=2&per_page=5`, "6–10 of 12 cars", page 2 active |
| Page size → 10 (keyboard in the size changer) | URL `?sort=price-desc&per_page=10` (page dropped), request `per_page=10`, 10 rows, "1–10 of 12 cars" |
| Back | URL `?sort=price-desc&page=2` again, 5 per page, page 2 active, the Price arrow still descending |
| Make: type "ki" in the Select, Enter | URL `?sort=price-desc&make=Kia` (page dropped), 2 rows, both Kia, "1–2 of 2 cars" |
| Quick edit on the Kia Sportage, VIN of the Honda CR-V typed in lower case | VIN upper-cased by `normalize`. `PATCH /cars/9` → **422**. Under VIN: "VIN has already been taken.", `aria-invalid="true"` |
| Price 500, Save | "Enter a whole price of at least AED 1,000." No request sent (still one `PATCH` in the log) |
| Price 195,000 and the car's own VIN, Save | `PATCH /cars/9` → 200, then the list refetched. Row shows AED 195,000, modal closed and unmounted (seeds reset afterwards) |
| Switch to Omar (viewer) | Actions column gone: headers Title … Price, 0 buttons in the rows |
| Arabic, `?sort=price-desc&page=2` | Table has `ant-table-rtl`, "6–10 من 12 سيارة", size changer "5 / الصفحة", prices aligned to the end |
| 375 px wide | Page width 375, no horizontal page scroll; the table scrolls inside its own box (`scroll={{ x: 'max-content' }}`) |
| Built site (mock): deep link `cars/table?make=Kia&sort=km-desc` | Restored via `404.html`. Sportage 76,200 km, then Sorento 58,000 km |
| `oxlint` | 0 warnings, 0 errors |

Bundle: antd took the main chunk from 163 to **405 kB gzipped** (1.28 MB minified). The whole app is still one chunk; Day 14 is about splitting it.

### Bugs I found while testing

1. **antd's warning after changing the page size.** Going from 10 per page back to 5, the first render still had the 10 old rows with `pageSize: 5`, and antd logged *"`dataSource` length is less than `pagination.total` but large than `pagination.pageSize`"*. antd assumes that means client-side data and slices it. The fix: `dataSource={cars.slice(0, perPage)}`. The rows are covered by the loading spinner until the new page arrives anyway.
2. **antd's Arabic strings didn't load.** With `import arEG from 'antd/locale/ar_EG'`, the size changer still said "5 / page". That path is a CommonJS re-export (`module.exports = require('../lib/locale/ar_EG')`). Importing the ES build, `antd/es/locale/ar_EG`, fixed it: "5 / الصفحة". It's the same kind of bug as Day 11's `redux-persist/lib/storage`.
3. **Numbers aligned to the wrong side in Arabic.** antd doesn't flip a column's `align`, so `align: 'right'` put prices at the start of each cell in RTL. The columns now use `align: dir === 'rtl' ? 'left' : 'right'`.

### Known limits

- The sortable headers show up as plain text in the accessibility tree (no `button` role), though the `th` does get `aria-sort`. That's antd's own markup, and worth knowing for Day 15's role queries.
- The Actions column is hidden from viewers, but Rails doesn't check roles yet.
- Changing a price in the modal doesn't touch the cards page's copy of the list until it refetches (it shares the store, so it does refetch on its next visit).

## Self-check

Try answering out loud first, then open the answer.

**1. Which Table props and callback drive server-side pagination and sorting?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **`dataSource`**: only the current page.
- **`pagination`**: `{ current, pageSize, total }`. `total` is the count from the server, which is how antd knows how many pages to draw.
- **Columns with `sorter: true`**: arrows, but no local sorting. `sortOrder` keeps the arrow in step with the URL.
- **`onChange(pagination, filters, sorter, extra)`**: the one callback for page, size, sort and filter changes. `extra.action` says which (`'paginate' | 'sort' | 'filter'`).

In my table `onChange` turns those into URL params (`page`, `per_page`, `sort`), and the URL drives the fetch.

</details>

**2. How do Kaminari's page/per_page map to antd's current/pageSize?**

<details markdown="1">
<summary markdown="span">Answer</summary>

One to one, and both start at 1, so there's no off-by-one:
- `params[:page]` ↔ `pagination.current`
- `params[:per_page]` (Kaminari's `.per`) ↔ `pagination.pageSize`
- Kaminari's `total_count` (here `@cars.count` in the `Total-Count` header) ↔ `pagination.total`
- `total_pages` isn't needed: antd works it out from `total / pageSize`.

The server still clamps `per_page` (1–50 here) and whitelists the sort, because anyone can send `?per_page=100000` or `?sort=whatever`.

</details>

**3. Why does every table need a `rowKey`?**

<details markdown="1">
<summary markdown="span">Answer</summary>

antd renders the rows as a React list, so each row needs a stable, unique key. Selection (`selectedRowKeys`) and expansion (`expandedRowKeys`) are lists of those keys too. By default antd looks for a `key` field, and Rails JSON has `id`, so without `rowKey="id"` you get React's key warning, and selection follows the **position** instead of the record. With server pages, row 0 of page 2 would have the same key as row 0 of page 1.

</details>

**4. How do antd Form and Formik differ in where field values live?**

<details markdown="1">
<summary markdown="span">Answer</summary>

- **Formik** keeps the values in **React state** inside `<Formik>`. Every keystroke updates that state and re-renders the form tree. `values.make` is always at hand.
- **antd Form** keeps them in **its own form store** (outside React state). `Form.Item name="vin"` wires its input to that store, and typing only re-renders that one item. You read values through the instance (`form.getFieldsValue()`) or opt in with `Form.useWatch`.

Server errors: Formik `setErrors({ vin })`, antd `form.setFields([{ name: 'vin', errors: [...] }])`. My quick-edit modal uses the antd one, my edit page still uses Formik.

</details>

**5. How do you change the primary colour across the whole app in antd 5?**

<details markdown="1">
<summary markdown="span">Answer</summary>

Set the `colorPrimary` **design token** once on the root `ConfigProvider`:

```jsx
<ConfigProvider theme={{ token: { colorPrimary: '#0b6e4f' } }}>
```

antd 5 has no Less variables. Its styles are generated from tokens, and the hover, active and background shades are derived from `colorPrimary` automatically. `components.Table.headerBg` changes one component; a nested `ConfigProvider` re-themes one part of the page.

</details>

## Notes and questions

- antd 5 still needs the React 19 patch package. antd 6 supports React 19 directly; this course sticks to 5 because that's what my work app runs.
- antd's filter dropdowns (`filters` on a column) would be the next step: server-driven, like the sort, with `filteredValue` from the URL.
- The cards page and the table share one slice. Switching between them refetches because the page size differs. RTK Query would cache both.
