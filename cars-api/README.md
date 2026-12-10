# cars-api

A small Rails 8.1 API-only app that serves the course's cars to [`car-listings-admin`](../car-listings-admin/). Added on Week 2, Day 3 (Lesson 8).

## Run it

```bash
cd cars-api
bundle install
bin/rails db:prepare        # creates SQLite, migrates and seeds 12 cars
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
| `GET /cars/:id` | One car |
| `POST /cars` | Create; body `{ "car": { title, make, body, km, price, location } }`. 201 or 422 with errors |
| `PATCH /cars/:id`, `DELETE /cars/:id` | Scaffold defaults |

Every car is rendered with the same fields: `id, title, make, body, km, price, location` (`CarsController::FIELDS`). No timestamps leak out.

**Development only:** `?delay=1.5` sleeps that many seconds (max 5), and `?fail=1` answers 503. The frontend uses them to show the loading and error states and the race condition.

## CORS

The browser blocks the frontend from reading responses from another origin unless the API says it's allowed. [`config/initializers/cors.rb`](config/initializers/cors.rb) uses `rack-cors` to allow the origins in `FRONTEND_ORIGINS` (comma-separated, default `http://localhost:5173,http://127.0.0.1:5173`):

```bash
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5180 bin/rails server -p 4000
```
