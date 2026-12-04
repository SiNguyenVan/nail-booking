import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  LayoutDashboard,
  CalendarDays,
  Scissors,
  HeartHandshake,
  ArrowLeft,
  Menu,
  X,
  LogOut,
} from 'lucide-react'
import { BrandLogo } from '../../components/BrandLogo'

const ADMIN_NAV_ITEMS = [
  { id: 'overview', path: '/admin', label: 'Pulpit', icon: LayoutDashboard },
  {
    id: 'bookings',
    path: '/admin/rezerwacje',
    label: 'Rezerwacje',
    icon: CalendarDays,
  },
  {
    id: 'services',
    path: '/admin/uslugi',
    label: 'Usługi i Cennik',
    icon: Scissors,
  },
  {
    id: 'stylists',
    path: '/admin/stylistki',
    label: 'Stylistki',
    icon: HeartHandshake,
  },
]

export function AdminLayout({
  pathname,
  title,
  subtitle,
  adminUser,
  pendingCount = 0,
  onNavigate,
  onLogout,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const normalizedPath = pathname.replace(/\/+$/, '') || '/admin'

  const handleNav = (path) => {
    setMobileMenuOpen(false)
    onNavigate(path)
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F4] text-[#2A221E]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 border-b border-[#3A2F2A] bg-[#221B18]/95 text-[#FAF7F4] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => handleNav('/admin')}
            className="cursor-pointer text-left"
          >
            <BrandLogo dark subtitle="Panel Admina" />
          </button>

          {/* Desktop Header Navigation */}
          <nav
            aria-label="Nawigacja panelu administratora"
            className="hidden items-center gap-1 lg:flex"
          >
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = normalizedPath === item.path
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`relative flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'text-[#2A221E]'
                      : 'text-[#D6C7BF] hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="admin-header-active-pill"
                      className="absolute inset-0 rounded-full bg-[#E7C6B9]"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <Icon className="relative z-10 h-3.5 w-3.5" />
                  <span className="relative z-10">{item.label}</span>
                  {item.id === 'bookings' && pendingCount > 0 && (
                    <span
                      className={`relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                        active
                          ? 'bg-[#2A221E] text-[#E7C6B9]'
                          : 'bg-[#A66E5D] text-white'
                      }`}
                    >
                      {pendingCount}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          {/* Right Controls */}
          <div className="hidden items-center gap-2.5 lg:flex">
            <button
              type="button"
              onClick={() => handleNav('/')}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-[#FAF7F4] transition-colors hover:bg-white/15"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#E7C6B9]" />
              <span>Strona klienta</span>
            </button>

            <div className="flex items-center gap-2 border-l border-white/15 pl-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E7C6B9] text-xs font-bold text-[#2A221E]">
                {adminUser?.initials || 'AD'}
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Wyloguj się"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-[#E8A59E] transition-colors hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Wyloguj</span>
              </button>
            </div>
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Otwórz menu administratora"
            className="rounded-xl border border-white/15 p-2 text-[#FAF7F4] lg:hidden"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Mobile Header Dropdown */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="overflow-hidden border-t border-white/10 bg-[#2A221E] lg:hidden"
            >
              <div className="space-y-1 px-4 py-4">
                {ADMIN_NAV_ITEMS.map((item) => {
                  const Icon = item.icon
                  const active = normalizedPath === item.path
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleNav(item.path)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        active
                          ? 'bg-[#E7C6B9] text-[#2A221E]'
                          : 'text-[#DFD3CC] hover:bg-white/10'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </span>
                      {item.id === 'bookings' && pendingCount > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            active
                              ? 'bg-[#2A221E] text-[#E7C6B9]'
                              : 'bg-[#A66E5D] text-white'
                          }`}
                        >
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  )
                })}

                <div className="mt-3 flex gap-2 border-t border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => handleNav('/')}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-white"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 text-[#E7C6B9]" />
                    <span>Strona klienta</span>
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#A23B35]/20 py-2.5 text-xs font-semibold text-[#F4B3AD]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Wyloguj</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Page Heading Banner */}
      <div className="border-b border-[#EAE0D7] bg-white/75">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 py-6 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#2A221E]">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-1 text-xs text-[#7A685F] sm:text-sm">
                {subtitle}
              </p>
            )}
          </div>
          <p className="font-mono text-xs text-[#9B887D]">{normalizedPath}</p>
        </div>
      </div>

      {/* Page Body */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  )
}
