import { useState, useEffect, useCallback } from 'react'
import { Navbar } from './components/Navbar'
import { HeroSection } from './components/HeroSection'
import { PillarsSection } from './components/PillarsSection'
import { FeaturedServicesPreview } from './components/FeaturedServicesPreview'
import { ServicesPage } from './components/ServicesPage'
import { BookingPage } from './components/BookingPage'
import { GallerySection } from './components/GallerySection'
import { StylistsSection } from './components/StylistsSection'
import { ReviewsAndFaqSection } from './components/ReviewsAndFaqSection'
import { Footer } from './components/Footer'
import { AdminLogin } from './components/admin/AdminLogin'
import {
  AdminLayout,
  AdminOverviewPage,
  AdminBookingsPage,
  AdminServicesPage,
  AdminStylistsPage,
} from './pages/admin'
import { fetchMeApi, logoutApi } from './api/auth.api'
import { getAccessToken } from './api/client'

const ADMIN_SESSION_KEY = 'ordeno_admin_session_v1'

function readStoredAdmin() {
  try {
    if (!getAccessToken()) return null
    const raw = window.localStorage.getItem(ADMIN_SESSION_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname || '/')
  const [adminUser, setAdminUser] = useState(() => readStoredAdmin())
  const [pendingRedirect, setPendingRedirect] = useState(() => {
    const p = window.location.pathname || ''
    return p.startsWith('/admin') && p !== '/admin/login' ? p : '/admin'
  })

  const [selectedServiceIds, setSelectedServiceIds] = useState([])
  const [initialStylistId, setInitialStylistId] = useState(null)

  const isAdminRoute =
    pathname === '/admin' || pathname.startsWith('/admin/')

  const navigate = useCallback((nextPath, { replace = false } = {}) => {
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({}, '', nextPath)
      } else {
        window.history.pushState({}, '', nextPath)
      }
    }
    setPathname(nextPath)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  useEffect(() => {
    const onPopState = () => {
      setPathname(window.location.pathname || '/')
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  useEffect(() => {
    if (!isAdminRoute) return
    if (!adminUser && pathname !== '/admin/login') {
      window.history.replaceState({}, '', '/admin/login')
    } else if (adminUser && pathname === '/admin/login') {
      window.history.replaceState({}, '', '/admin')
    }
  }, [isAdminRoute, adminUser, pathname])

  const handleAdminLoginSuccess = (user) => {
    setAdminUser(user)
    try {
      window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(user))
    } catch {
      // ignore
    }
    const target =
      pendingRedirect &&
      pendingRedirect.startsWith('/admin') &&
      pendingRedirect !== '/admin/login'
        ? pendingRedirect
        : '/admin'
    navigate(target, { replace: true })
  }

  useEffect(() => {
    const token = getAccessToken()
    if (!token) return

    const controller = new AbortController()
    fetchMeApi({ signal: controller.signal })
      .then((user) => {
        if (user && user.role === 'ADMIN') {
          setAdminUser(user)
          try {
            window.localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(user))
          } catch {
            // ignore
          }
        } else {
          logoutApi()
          setAdminUser(null)
          try {
            window.localStorage.removeItem(ADMIN_SESSION_KEY)
          } catch {
            // ignore
          }
        }
      })
      .catch((err) => {
        if (
          err.name !== 'AbortError' &&
          (err.statusCode === 401 || err.statusCode === 403)
        ) {
          logoutApi()
          setAdminUser(null)
          try {
            window.localStorage.removeItem(ADMIN_SESSION_KEY)
          } catch {
            // ignore
          }
        }
      })

    return () => controller.abort()
  }, [])

  const handleAdminLogout = () => {
    logoutApi()
    setAdminUser(null)
    try {
      window.localStorage.removeItem(ADMIN_SESSION_KEY)
    } catch {
      // ignore
    }
    setPendingRedirect('/admin')
    navigate('/admin/login', { replace: true })
  }

  const handleToggleService = (serviceId) => {
    setSelectedServiceIds((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    )
  }

  const handleGoToBooking = (options = {}) => {
    if (options.stylistId) setInitialStylistId(options.stylistId)
    navigate('/rezerwacja')
  }

  const handleQuickBookService = (service) => {
    if (!selectedServiceIds.includes(service.id)) {
      setSelectedServiceIds((prev) => [...prev, service.id])
    }
    navigate('/rezerwacja')
  }

  const handleBookLook = (serviceId) => {
    if (typeof serviceId === 'number' && !selectedServiceIds.includes(serviceId)) {
      setSelectedServiceIds((prev) => [...prev, serviceId])
    }
    navigate('/rezerwacja')
  }

  const handleSelectStylist = (stylistId) => {
    setInitialStylistId(stylistId)
    navigate('/rezerwacja')
  }

  // Admin Routes (/admin, /admin/login, /admin/rezerwacje, /admin/uslugi, /admin/stylistki)
  if (isAdminRoute) {
    if (!adminUser) {
      return (
        <AdminLogin
          onLoginSuccess={handleAdminLoginSuccess}
          onBackToSite={() => navigate('/')}
        />
      )
    }

    const adminPath =
      (pathname === '/admin/login' ? '/admin' : pathname).replace(/\/+$/, '') ||
      '/admin'

    const adminPages = {
      '/admin': {
        title: 'Pulpit Zarządzania',
        subtitle:
          'Bieżące statystyki salonu Ordeno Nail przy ul. Mokotowskiej 48',
        element: <AdminOverviewPage onNavigate={navigate} />,
      },
      '/admin/rezerwacje': {
        title: 'Zarządzanie Rezerwacjami',
        subtitle:
          'Potwierdzaj wizyty online i dodawaj rezerwacje telefoniczne w salonie',
        element: <AdminBookingsPage />,
      },
      '/admin/uslugi': {
        title: 'Edytor Usług i Cennika',
        subtitle:
          'Zmiany cen i przypisań są natychmiast widoczne na stronie dla klientek',
        element: <AdminServicesPage />,
      },
      '/admin/stylistki': {
        title: 'Zespół Stylistek i Grafik',
        subtitle: 'Zarządzanie zespołem, godzinami pracy oraz zakresem usług',
        element: <AdminStylistsPage />,
      },
    }

    const currentAdminPage = adminPages[adminPath] || adminPages['/admin']

    return (
      <AdminLayout
        pathname={adminPath}
        title={currentAdminPage.title}
        subtitle={currentAdminPage.subtitle}
        adminUser={adminUser}
        onNavigate={navigate}
        onLogout={handleAdminLogout}
      >
        {currentAdminPage.element}
      </AdminLayout>
    )
  }

  // Public Client Routes (/, /uslugi, /rezerwacja)
  return (
    <div className="min-h-screen bg-[#FAF7F4] text-[#2A221E]">
      <Navbar
        pathname={pathname}
        selectedCount={selectedServiceIds.length}
        onNavigate={navigate}
        onOpenBooking={handleGoToBooking}
      />

      <main>
        {pathname === '/uslugi' ? (
          <ServicesPage
            selectedServiceIds={selectedServiceIds}
            onToggleService={handleToggleService}
            onQuickBookService={handleQuickBookService}
            onGoToBooking={() => navigate('/rezerwacja')}
            onGoHome={() => navigate('/')}
          />
        ) : pathname === '/rezerwacja' ? (
          <BookingPage
            selectedServiceIds={selectedServiceIds}
            onToggleService={handleToggleService}
            initialStylistId={initialStylistId}
            onResetAfterBooking={() => setSelectedServiceIds([])}
            onNavigate={navigate}
          />
        ) : (
          <>
            <HeroSection
              onOpenBooking={handleGoToBooking}
              onViewServices={() => navigate('/uslugi')}
            />

            <PillarsSection />

            <FeaturedServicesPreview
              onQuickBookService={handleQuickBookService}
              onViewAllServices={() => navigate('/uslugi')}
            />

            <GallerySection onBookLook={handleBookLook} />

            <StylistsSection onSelectStylist={handleSelectStylist} />

            <ReviewsAndFaqSection />
          </>
        )}
      </main>

      <Footer onOpenBooking={handleGoToBooking} onNavigate={navigate} />
    </div>
  )
}
