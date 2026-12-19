import { combineReducers, configureStore } from '@reduxjs/toolkit'
import { render } from '@testing-library/react'
import { Provider } from 'react-redux'
import { RouterProvider, createMemoryRouter } from 'react-router-dom'
import LocaleProvider from '../contexts/LocaleProvider.jsx'
import cars from '../store/carsSlice.js'
import favourites from '../store/favouritesSlice.js'

export function makeStore() {
  return configureStore({ reducer: combineReducers({ cars, favourites }) })
}

export function renderRoutes(routes, { path = '/', store = makeStore(), wrap = (children) => children } = {}) {
  const router = createMemoryRouter(routes, {
    initialEntries: [path],
    future: {
      v7_fetcherPersist: true,
      v7_normalizeFormMethod: true,
      v7_partialHydration: true,
      v7_relativeSplatPath: true,
      v7_skipActionErrorRevalidation: true,
    },
  })
  const view = render(
    <Provider store={store}>
      <LocaleProvider>{wrap(<RouterProvider router={router} future={{ v7_startTransition: true }} />)}</LocaleProvider>
    </Provider>,
  )
  return { ...view, router, store }
}
