import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Calendar, Menu, X, ShoppingBag, Phone } from 'lucide-react'
import { salonInfo } from '../seed'
import { BrandLogo } from './BrandLogo'

export function Navbar({
  pathname,
  selectedCount,
  onNavigate,
  onOpenBooking,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleLinkClick = (e, target) => {
    e.preventDefault()
    setMobileOpen(false)
    if (target.startsWith('#')) {
      if (pathname !== '/') {
        onNavigate('/')
        setTimeout(() => {
          document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' })
        }, 80)
      } else {
        document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' })
      }
      return
    }
    onNavigate(target)
  }

  const navItems = [
    { target: '/', label: 'Strona główna', isPage: true },
    { target: '/uslugi', label: 'Usługi i Cennik', isPage: true },
    { target: '#galeria', label: 'Galeria', isPage: false },
    { target: '#stylistki', label: 'Stylistki', isPage: false },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8DDD4]/80 bg-[#FAF7F4]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Ordeno Nail Logo */}
        <a href="/" onClick={(e) => handleLinkClick(e, '/')}>
          <BrandLogo />
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) => {
            const active = item.isPage && pathname === item.target
            return (
              <a
                key={item.target}
                href={item.target}
                onClick={(e) => handleLinkClick(e, item.target)}
                className={`text-sm font-medium transition-colors ${
                  active
                    ? 'font-semibold text-[#A66E5D]'
                    : 'text-[#5A4B44] hover:text-[#2A221E]'
                }`}
              >
                {item.label}
              </a>
            )
          })}
        </nav>

        {/* Actions */}
        <div className="hidden items-center gap-3 lg:flex">
          <a
            href={`tel:${salonInfo.phone.replace(/\s+/g, '')}`}
            className="flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium text-[#6D5E57] transition-colors hover:bg-[#F3ECE5] hover:text-[#2A221E]"
          >
            <Phone className="h-3.5 w-3.5 text-[#C88F7D]" />
            <span>{salonInfo.phone}</span>
          </a>

          <button
            type="button"
            onClick={() => onOpenBooking()}
            className="relative inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#2A221E] px-5 py-2.5 text-sm font-medium text-[#FAF7F4] shadow-sm transition-all hover:bg-[#3E322C] active:scale-[0.98]"
          >
            {selectedCount > 0 ? (
              <ShoppingBag className="h-4 w-4 text-[#E7C6B9]" />
            ) : (
              <Calendar className="h-4 w-4 text-[#E7C6B9]" />
            )}
            <span>Zarezerwuj wizytę</span>
            {selectedCount > 0 && (
              <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#C88F7D] px-1.5 text-[11px] font-semibold text-white">
                {selectedCount}
              </span>
            )}
          </button>
        </div>

        {/* Mobile Menu Button */}
        <div className="flex items-center gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => onOpenBooking()}
            className="relative inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2A221E] px-3.5 py-2 text-xs font-medium text-[#FAF7F4]"
          >
            <Calendar className="h-3.5 w-3.5 text-[#E7C6B9]" />
            <span>Rezerwuj</span>
            {selectedCount > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C88F7D] px-1 text-[10px] font-semibold text-white">
                {selectedCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Otwórz menu"
            className="rounded-full border border-[#E5D9CF] p-2 text-[#2A221E]"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden border-t border-[#E8DDD4] bg-[#FAF7F4] lg:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-4">
              {navItems.map((item) => (
                <a
                  key={item.target}
                  href={item.target}
                  onClick={(e) => handleLinkClick(e, item.target)}
                  className={`rounded-xl px-3 py-2.5 text-sm font-medium ${
                    item.isPage && pathname === item.target
                      ? 'bg-[#F3ECE5] font-semibold text-[#A66E5D]'
                      : 'text-[#2A221E] hover:bg-[#F3ECE5]'
                  }`}
                >
                  {item.label}
                </a>
              ))}
              <a
                href={`tel:${salonInfo.phone.replace(/\s+/g, '')}`}
                className="mt-2 flex items-center gap-2 rounded-xl bg-[#F3ECE5] px-3 py-2.5 text-sm font-medium text-[#2A221E]"
              >
                <Phone className="h-4 w-4 text-[#C88F7D]" />
                {salonInfo.phone}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
