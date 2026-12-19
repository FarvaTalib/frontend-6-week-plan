import { useEffect, useRef } from 'react'
import { useSelector } from 'react-redux'
import { NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom'
import '../App.css'
import { usingMockApi } from '../api/client.js'
import { useCurrentUser } from '../hooks/useCurrentUser.js'
import { useLocale } from '../hooks/useLocale.js'
import { selectFavouriteCount } from '../store/favouritesSlice.js'

function Layout() {
  const favouriteCount = useSelector(selectFavouriteCount)
  const { pathname } = useLocation()
  const mainRef = useRef(null)
  const lastPathname = useRef(pathname)
  const { t, locale, setLocale } = useLocale()
  const { user, isAdmin, signOut } = useCurrentUser()
  const navigate = useNavigate()

  async function handleSignOut() {
    await signOut()
    navigate('/login', { replace: true })
  }

  useEffect(() => {
    if (lastPathname.current === pathname) return
    lastPathname.current = pathname
    mainRef.current.focus()
  }, [pathname])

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
            <li>
              <NavLink to="/cars/table">{t('nav.table')}</NavLink>
            </li>
            <li>
              <NavLink to="/cars/all">{t('nav.all')}</NavLink>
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
        <p className="saved-count">{t('header.saved', { count: favouriteCount })}</p>
        <div className="header-controls">
          <p className="signed-in">
            {t('header.signedInAs')} <strong>{user.name}</strong> ({t(`role.${user.role}`)})
          </p>
          <button type="button" onClick={handleSignOut}>
            {t('auth.signOut')}
          </button>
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
        <Outlet />
      </main>
      <ScrollRestoration />
    </div>
  )
}

export default Layout
