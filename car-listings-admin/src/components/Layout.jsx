import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import '../App.css'
import { usingMockApi } from '../api/client.js'

const SAVED_KEY = 'car-listings-admin:saved'

function readSavedIds() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY)) ?? []
  } catch {
    return []
  }
}

function Layout() {
  const [favouriteIds, setFavouriteIds] = useState(readSavedIds)
  const { pathname } = useLocation()
  const mainRef = useRef(null)
  const lastPathname = useRef(pathname)

  useEffect(() => {
    localStorage.setItem(SAVED_KEY, JSON.stringify(favouriteIds))
  }, [favouriteIds])

  useEffect(() => {
    if (lastPathname.current === pathname) return
    lastPathname.current = pathname
    mainRef.current.focus()
  }, [pathname])

  function toggleFavourite(id) {
    setFavouriteIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]))
  }

  return (
    <div className="admin">
      <header className="admin__header">
        <p className="brand">Car Listings Admin</p>
        <nav aria-label="Main">
          <ul className="nav">
            <li>
              <NavLink to="/cars" end>
                Cars
              </NavLink>
            </li>
            <li>
              <NavLink to="/cars/new">Add a car</NavLink>
            </li>
            <li>
              <NavLink to="/labs">Labs</NavLink>
            </li>
          </ul>
        </nav>
        <p className="saved-count">Saved: {favouriteIds.length}</p>
      </header>
      {usingMockApi && (
        <p className="notice">
          Demo build: no Rails server here, so an in-browser mock API answers instead. Add <code>?delay=3</code> or{' '}
          <code>?fail</code> to the address to see the loading and error states.
        </p>
      )}
      <main ref={mainRef} tabIndex={-1} className="admin__main">
        <Outlet context={{ favouriteIds, toggleFavourite }} />
      </main>
      <ScrollRestoration />
    </div>
  )
}

export default Layout
