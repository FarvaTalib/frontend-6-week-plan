# cars-api

A small Rails 8.1 API-only app that serves the course's cars to [`car-listings-admin`](../car-listings-admin/). Added on Week 2, Day 3 (Lesson 8).

## Run it

```bash
cd cars-api
bundle install
bin/rails db:prepare        # creates SQLite, migrates and seeds 12 cars, 8 dealers and 2 users
bin/rails cars:bulk         # optional: top up to 5,000 cars (COUNT=… to change), since Week 3, Day 4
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
| `POST /session` | Sign in: `{ email, password }` → 201 `{ access_token, expires_in, refresh_token, user }`, or 401. Since Week 3, Day 3 |
| `POST /session/refresh` | `{ refresh_token }` → a new pair; the old refresh token stops working (rotation). 401 if it's unknown, used or expired |
| `DELETE /session` | `{ refresh_token }` → 204; revokes it |
| `GET /cars` | All cars, in id order |
| `GET /cars?q=toy` | Cars whose title contains "toy" (case-insensitive) |
| `GET /cars?make=Kia&sort=price-asc` | Only that make; `sort` is `price-asc`, `price-desc`, `km-asc`, `km-desc`, `created_at-asc` or `created_at-desc` (id order otherwise). Added on Week 3, Day 1; mileage on Week 3, Day 2; listed date (indexed) on Week 4, Day 4 |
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

Every car is rendered with the same fields: `id, title, make, body, km, price, location, vin, created_at` (`CarsController::FIELDS`). `created_at` was added on Week 4, Day 2 for the table's "Listed" column; `updated_at` stays private.

Validation failures come back as **422** with one array of messages per field (added on Week 2, Day 4):

```json
{ "errors": { "vin": ["has already been taken"] } }
```

`vin` is normalised (stripped, upper-cased), must be 17 letters or digits without I, O or Q, and is unique (with a unique index).

Dealers: `email` is normalised to lower case and unique; `licence_number` is 6 digits and unique (both with unique indexes); `phone` has spaces and dashes removed and must be `+971` followed by 8 or 9 digits; `city` is one of the seven emirates.

**Development only:** `?delay=1.5` sleeps that many seconds (max 5), and `?fail=1` answers 503 (a `before_action` in `ApplicationController`, so it applies to every resource). The frontend uses them to show the loading and error states and the race condition.

## Auth (since Week 3, Day 3)

Every endpoint except `/session…` needs `Authorization: Bearer <access_token>`, or it answers **401** (`unauthorized` or `token_expired`). Creating, updating and deleting cars, and updating and deleting dealers, need an admin, or it answers **403** `forbidden`.

- Users: `has_secure_password` and a `role` (`admin` or `viewer`). The seeds create Sara (admin) and Omar (viewer); the password is in [`db/seeds.rb`](db/seeds.rb).
- Access token: signed with `Rails.application.message_verifier(:access_token)`, holds the user id, lasts 5 minutes (`ACCESS_TOKEN_TTL=20` for testing).
- Refresh token: 32 random bytes. Only the SHA-256 digest is stored (`refresh_tokens` table), with `expires_at` (7 days) and `revoked_at`.

## CORS

The browser blocks the frontend from reading responses from another origin unless the API says it's allowed. [`config/initializers/cors.rb`](config/initializers/cors.rb) uses `rack-cors` to allow the origins in `FRONTEND_ORIGINS` on every path (`resource "*"`) and to read the `Total-Count` header (`expose:`; without it the browser hides any non-standard response header from JavaScript) (comma-separated, default `http://localhost:5173,http://127.0.0.1:5173`):

```bash
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5180 bin/rails server -p 4000
```

The same `FRONTEND_ORIGINS` list is Action Cable's `allowed_request_origins`.

## Live updates (since Week 4, Day 3)

Action Cable is mounted at `/cable` (the `async` adapter, so one server process only). The browser connects to `ws://localhost:4000/cable?token=<access_token>`; [`ApplicationCable::Connection`](app/channels/application_cable/connection.rb) finds the user from the token or rejects the connection. [`CarsChannel`](app/channels/cars_channel.rb) streams from `cars`, and `Car` broadcasts `{ id, action }` (`created`, `updated`, `destroyed`) after every commit. There's no car data in the message; clients refetch through the API. Changes made from `bin/rails console`, or with methods that skip callbacks, aren't broadcast.
