import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router-dom'
import '../App.css'
import { usingMockApi } from '../api/client.js'
import { useCurrentUser } from '../hooks/useCurrentUser.js'
import { useLocale } from '../hooks/useLocale.js'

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
  const { t, locale, setLocale } = useLocale()
  const { user, users, isAdmin, switchUser } = useCurrentUser()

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
        <p className="brand">{t('app.name')}</p>
        <nav aria-label={t('nav.label')}>
          <ul className="nav">
            <li>
              <NavLink to="/cars" end>
                {t('nav.cars')}
              </NavLink>
            </li>
            {isAdmin && (
              <li>
                <NavLink to="/cars/new">{t('nav.add')}</NavLink>
              </li>
            )}
            <li>
              <NavLink to="/dealers">{t('nav.dealers')}</NavLink>
            </li>
            <li>
              <NavLink to="/labs">{t('nav.labs')}</NavLink>
            </li>
          </ul>
        </nav>
        <p className="saved-count">{t('header.saved', { count: favouriteIds.length })}</p>
        <div className="header-controls">
          <div className="field">
            <label htmlFor="current-user">{t('header.signedInAs')}</label>
            <select id="current-user" value={user.id} onChange={(event) => switchUser(Number(event.target.value))}>
              {users.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.name} ({t(`role.${candidate.role}`)})
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="language">{t('header.language')}</label>
            <select id="language" value={locale} onChange={(event) => setLocale(event.target.value)}>
              <option value="en" lang="en">
                English
              </option>
              <option value="ar" lang="ar">
                العربية
              </option>
            </select>
          </div>
        </div>
      </header>
      {usingMockApi && <p className="notice">{t('app.demoNotice')}</p>}
      <main ref={mainRef} tabIndex={-1} className="admin__main">
        <Outlet context={{ favouriteIds, toggleFavourite }} />
      </main>
      <ScrollRestoration />
    </div>
  )
}

export default Layout
