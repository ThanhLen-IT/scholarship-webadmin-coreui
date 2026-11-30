import { Suspense, lazy, useEffect } from 'react'
import { createHashRouter, RouterProvider, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { CSpinner, useColorModes } from '@coreui/react'
import { AuthProvider, RequireAdmin, useAuth } from './auth/AuthContext'
import './scss/style.scss'
const DefaultLayout = lazy(() => import('./layout/DefaultLayout'))
const Login = lazy(() => import('./views/authentication/login/Login'))
const ForgotPassword = lazy(() => import('./views/authentication/forgot-password/ForgotPassword'))
const ResetPassword = lazy(() => import('./views/authentication/reset-password/ResetPassword'))
function Logout() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  useEffect(() => {
    logout()
    navigate('/authentication/login', { replace: true })
  }, [logout, navigate])
  return (
    <div className="p-5 text-center">
      <CSpinner />
    </div>
  )
}
const router = createHashRouter([
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    children: [
      { path: '/authentication/login', element: <Login /> },
      { path: '/authentication/logout', element: <Logout /> },
      { path: '/login', element: <Navigate to="/authentication/login" replace /> },
      { path: '/authentication/forgot-password', element: <ForgotPassword /> },
      { path: '/authentication/reset-password', element: <ResetPassword /> },
      {
        path: '*',
        element: (
          <RequireAdmin>
            <DefaultLayout />
          </RequireAdmin>
        ),
      },
    ],
  },
])
export default function App() {
  const { isColorModeSet, setColorMode } = useColorModes('coreui-free-react-admin-template-theme')
  const theme = useSelector((state) => state.theme)
  useEffect(() => {
    if (!isColorModeSet()) setColorMode(theme)
  }, [isColorModeSet, setColorMode, theme])
  return (
    <Suspense
      fallback={
        <div className="p-5 text-center">
          <CSpinner />
        </div>
      }
    >
      <RouterProvider router={router} />
    </Suspense>
  )
}
