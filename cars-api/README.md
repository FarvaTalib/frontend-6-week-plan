# cars-api

A small Rails 8.1 API-only app that serves the course's cars to [`car-listings-admin`](../car-listings-admin/). Added on Week 2, Day 3 (Lesson 8).

## Run it

```bash
cd cars-api
bundle install
bin/rails db:prepare        # creates SQLite, migrates and seeds 12 cars and 8 dealers
bin/rails server -p 4000
```

Then, in another terminal:

```bash
cd car-listings-admin
cp .env.example .env.development   # VITE_API_URL=http://localhost:4000
yarn dev
```

## Endpoints

| Request | Does |
|---|---|
| `GET /cars` | All cars, in id order |
| `GET /cars?q=toy` | Cars whose title contains "toy" (case-insensitive) |
| `GET /cars?make=Kia&sort=price-asc` | Only that make; `sort` is `price-asc` or `price-desc` (id order otherwise). Added on Week 3, Day 1 |
| `GET /cars?page=2&per_page=5` | One page (`per_page` 1–50). Without `per_page` you get every match. The `Total-Count` header always has the number of matches before paging |
| `GET /cars/makes` | Every make, sorted, for the make filter (a page only has some of them) |
| `GET /cars/:id` | One car |
| `POST /cars` | Create; body `{ "car": { title, make, body, km, price, location, vin } }`. 201, or 422 with errors |
| `PATCH /cars/:id` | Update; same body. 200, or 422 with errors |
| `DELETE /cars/:id` | Scaffold default |
| `GET /dealers?q=` | Dealers in name order, optionally filtered by name (added for the Week 2 checkpoint) |
| `GET /dealers/:id` | One dealer |
| `PATCH /dealers/:id` | Update; body `{ "dealer": { name, city, email, phone, licence_number } }`. 200, or 422 with errors |
| `DELETE /dealers/:id` | 204 No Content |

Every car is rendered with the same fields: `id, title, make, body, km, price, location, vin` (`CarsController::FIELDS`). No timestamps leak out.

Validation failures come back as **422** with one array of messages per field (added on Week 2, Day 4):

```json
{ "errors": { "vin": ["has already been taken"] } }
```

`vin` is normalised (stripped, upper-cased), must be 17 letters or digits without I, O or Q, and is unique (with a unique index).

Dealers: `email` is normalised to lower case and unique; `licence_number` is 6 digits and unique (both with unique indexes); `phone` has spaces and dashes removed and must be `+971` followed by 8 or 9 digits; `city` is one of the seven emirates.

**Development only:** `?delay=1.5` sleeps that many seconds (max 5), and `?fail=1` answers 503 (a `before_action` in `ApplicationController`, so it applies to every resource). The frontend uses them to show the loading and error states and the race condition.

## CORS

The browser blocks the frontend from reading responses from another origin unless the API says it's allowed. [`config/initializers/cors.rb`](config/initializers/cors.rb) uses `rack-cors` to allow the origins in `FRONTEND_ORIGINS` on every path (`resource "*"`) and to read the `Total-Count` header (`expose:`; without it the browser hides any non-standard response header from JavaScript) (comma-separated, default `http://localhost:5173,http://127.0.0.1:5173`):

```bash
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5180 bin/rails server -p 4000
```
