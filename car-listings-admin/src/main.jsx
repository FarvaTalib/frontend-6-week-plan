import '@ant-design/v5-patch-for-react-19'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { Navigate, RouterProvider, createBrowserRouter } from 'react-router-dom'
import { PersistGate } from 'redux-persist/integration/react'
import './index.css'
import AntdProvider from './components/AntdProvider.jsx'
import AllCarsPage from './pages/AllCarsPage.jsx'
import Layout from './components/Layout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import RequireAdmin from './components/RequireAdmin.jsx'
import CurrentUserProvider from './contexts/CurrentUserProvider.jsx'
import LocaleProvider from './contexts/LocaleProvider.jsx'
import CarPage from './pages/CarPage.jsx'
import CarsPage from './pages/CarsPage.jsx'
import CarsTablePage from './pages/CarsTablePage.jsx'
import DealerPage from './pages/DealerPage.jsx'
import DealersIndexPage from './pages/DealersIndexPage.jsx'
import DealersPage from './pages/DealersPage.jsx'
import EditDealerPage from './pages/EditDealerPage.jsx'
import EditCarPage from './pages/EditCarPage.jsx'
import LabsPage from './pages/LabsPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NewCarPage from './pages/NewCarPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import { persistor, store } from './store/index.js'

const router = createBrowserRouter(
  [
    { path: '/login', element: <LoginPage /> },
    {
      path: '/',
      element: (
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      ),
      children: [
        { index: true, element: <Navigate to="/cars" replace /> },
        {
          path: 'cars',
          children: [
            { index: true, element: <CarsPage /> },
            { path: 'table', element: <CarsTablePage /> },
            { path: 'all', element: <AllCarsPage /> },
            {
              path: 'new',
              element: (
                <RequireAdmin>
                  <NewCarPage />
                </RequireAdmin>
              ),
            },
            { path: ':id', element: <CarPage /> },
            {
              path: ':id/edit',
              element: (
                <RequireAdmin>
                  <EditCarPage />
                </RequireAdmin>
              ),
            },
          ],
        },
        {
          path: 'dealers',
          element: <DealersPage />,
          children: [
            { index: true, element: <DealersIndexPage /> },
            { path: ':id', element: <DealerPage /> },
            {
              path: ':id/edit',
              element: (
                <RequireAdmin>
                  <EditDealerPage />
                </RequireAdmin>
              ),
            },
          ],
        },
        { path: 'labs', element: <LabsPage /> },
        { path: '*', element: <NotFoundPage /> },
      ],
    },
  ],
  {
    basename: import.meta.env.BASE_URL,
    future: {
      v7_fetcherPersist: true,
      v7_normalizeFormMethod: true,
      v7_partialHydration: true,
      v7_relativeSplatPath: true,
      v7_skipActionErrorRevalidation: true,
    },
  },
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Provider store={store}>
      <PersistGate loading={null} persistor={persistor}>
        <LocaleProvider>
          <AntdProvider>
            <CurrentUserProvider>
              <RouterProvider router={router} future={{ v7_startTransition: true }} />
            </CurrentUserProvider>
          </AntdProvider>
        </LocaleProvider>
      </PersistGate>
    </Provider>
  </StrictMode>,
)
