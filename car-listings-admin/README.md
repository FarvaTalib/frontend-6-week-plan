# car-listings-admin

The course app: Vite + React 19, linted with oxlint. Started on Week 1, Day 5 and built on day by day.

```bash
yarn install
yarn dev      # http://localhost:5173
yarn lint
yarn build
```

## Where the data comes from (since Week 2, Day 3)

The app loads cars through one axios instance in [`src/api/client.js`](src/api/client.js):

- **`VITE_API_URL` set** (for example `http://localhost:4000` in `.env.development`; copy [`.env.example`](.env.example)): it calls the Rails API in [`../cars-api`](../cars-api/).
- **`VITE_API_URL` empty** (the GitHub Pages builds): an in-browser mock adapter ([`src/api/mockAdapter.js`](src/api/mockAdapter.js)) answers with the same JSON, so the published page still works. Add `?delay=3` or `?fail` to the page address to see the loading and error states.
