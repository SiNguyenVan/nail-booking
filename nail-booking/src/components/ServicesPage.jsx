import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Check,
  Clock,
  Plus,
  Search,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  SlidersHorizontal,
  Loader2,
  AlertCircle,
  Eye,
} from 'lucide-react'
import { fetchCategories, fetchServices } from '../api/catalog.api'
import { Pagination } from './Pagination'
import { ServiceDetailModal } from './ServiceDetailModal'

const PAGE_SIZE = 6

const SORT_MAP = {
  default: { sortBy: 'id', sortOrder: 'asc' },
  'price-asc': { sortBy: 'price', sortOrder: 'asc' },
  'price-desc': { sortBy: 'price', sortOrder: 'desc' },
  'duration-asc': { sortBy: 'duration_minutes', sortOrder: 'asc' },
}

export function ServicesPage({
  categories: initialCategories = [],
  services: allKnownServices = [],
  selectedServiceIds,
  onToggleService,
  onQuickBookService,
  onGoToBooking,
  onGoHome,
}) {
  const [categories, setCategories] = useState(initialCategories)
  const [activeCategory, setActiveCategory] = useState('all')
  const [sortBy, setSortBy] = useState('default')
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [reloadTick, setReloadTick] = useState(0)
  const [detailServiceId, setDetailServiceId] = useState(null)

  const [servicesResult, setServicesResult] = useState({
    key: '',
    data: [],
    pagination: {
      page: 1,
      limit: PAGE_SIZE,
      total: 0,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    },
    error: '',
  })
  const [serviceCache, setServiceCache] = useState(() => new Map())

  // Load all categories sorted by display_order from backend
  useEffect(() => {
    const controller = new AbortController()
    fetchCategories({ signal: controller.signal })
      .then((cats) => setCategories(cats))
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('Failed to load categories:', err)
        }
      })
    return () => controller.abort()
  }, [reloadTick])

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery])

  const requestKey = `${debouncedQuery}|${activeCategory}|${sortBy}|${currentPage}|${reloadTick}`

  // Load searched & paginated services from backend
  useEffect(() => {
    const controller = new AbortController()
    const sortParams = SORT_MAP[sortBy] || SORT_MAP.default

    fetchServices(
      {
        q: debouncedQuery,
        categoryId: activeCategory === 'all' ? null : activeCategory,
        page: currentPage,
        limit: PAGE_SIZE,
        sortBy: sortParams.sortBy,
        sortOrder: sortParams.sortOrder,
      },
      { signal: controller.signal }
    )
      .then((res) => {
        setServicesResult({
          key: requestKey,
          data: res.data,
          pagination: res.pagination,
          error: '',
        })
        setServiceCache((prev) => {
          const next = new Map(prev)
          res.data.forEach((svc) => next.set(svc.id, svc))
          return next
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setServicesResult((prev) => ({
            ...prev,
            key: requestKey,
            error: err.message || 'Nie udało się pobrać listy usług.',
          }))
        }
      })

    return () => controller.abort()
  }, [debouncedQuery, activeCategory, sortBy, currentPage, requestKey])

  const isLoading = servicesResult.key !== requestKey
  const errorMessage = servicesResult.key === requestKey ? servicesResult.error : ''
  const services = servicesResult.data
  const pagination = servicesResult.pagination

  const effectiveCategories = categories.length > 0 ? categories : initialCategories

  const categoryTabs = useMemo(
    () => [{ id: 'all', label: 'Wszystkie usługi' }, ...effectiveCategories],
    [effectiveCategories]
  )

  const selectedTotals = useMemo(() => {
    const lookup = new Map(serviceCache)
    allKnownServices.forEach((svc) => {
      if (!lookup.has(svc.id)) lookup.set(svc.id, svc)
    })

    const items = selectedServiceIds
      .map((id) => lookup.get(id))
      .filter(Boolean)

    return {
      count: items.length,
      price: Number(items.reduce((sum, s) => sum + s.price, 0).toFixed(2)),
      duration: items.reduce((sum, s) => sum + s.duration, 0),
    }
  }, [allKnownServices, serviceCache, selectedServiceIds])

  const handleCategoryChange = (catId) => {
    setActiveCategory(catId)
    setCurrentPage(1)
  }

  const handleSearchChange = (value) => {
    setSearchQuery(value)
    setCurrentPage(1)
  }

  return (
    <section className="min-h-[80vh] bg-gradient-to-b from-[#F6EFE8] via-[#FAF7F4] to-[#FAF7F4] py-12 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#7A685F] transition-colors hover:text-[#2A221E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Powrót na stronę główną</span>
        </button>

        {/* Page Hero Header */}
        <div className="mt-5 flex flex-col justify-between gap-6 border-b border-[#EAE0D7] pb-8 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-[#A66E5D]">
              <Sparkles className="h-3.5 w-3.5" />
              Ordeno Nail · Nail &amp; Salon
            </span>
            <h1 className="font-display mt-3 text-4xl font-semibold text-[#2A221E] sm:text-5xl">
              Usługi i Cennik
            </h1>
            <p className="mt-3 text-base text-[#6D5E57]">
              Wybierz jedną lub kilka usług i przejdź bezpośrednio do rezerwacji terminu
              w naszym salonie przy ul. Mokotowskiej 48 w Warszawie.
            </p>
          </div>

          {/* Search + Sort */}
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B887D]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Szukaj zabiegu..."
                className="w-full rounded-full border border-[#E4D7CD] bg-white py-2.5 pl-10 pr-4 text-sm text-[#2A221E] placeholder:text-[#9B887D] focus:border-[#C88F7D] focus:outline-none sm:w-56"
              />
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E4D7CD] bg-white px-3.5 py-2">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#A66E5D]" />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value)
                  setCurrentPage(1)
                }}
                className="bg-transparent text-xs font-medium text-[#2A221E] focus:outline-none"
              >
                <option value="default">Sortuj: Polecane</option>
                <option value="price-asc">Cena: od najniższej</option>
                <option value="price-desc">Cena: od najwyższej</option>
                <option value="duration-asc">Czas: najkrótsze</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="mt-7 flex flex-wrap gap-2">
          {categoryTabs.map((cat) => {
            const isActive = activeCategory === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategoryChange(cat.id)}
                className={`relative cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#FAF7F4]'
                    : 'border border-[#E6DAD0] bg-white/80 text-[#5C4D46] hover:border-[#C88F7D]'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="services-page-cat-pill"
                    className="absolute inset-0 rounded-full bg-[#A66E5D]"
                    transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
              </button>
            )
          })}
        </div>

        {/* Error State */}
        {errorMessage && (
          <div className="mt-8 flex flex-col items-center justify-between gap-3 rounded-3xl border border-red-200 bg-red-50/80 p-6 text-center sm:flex-row sm:text-left">
            <div className="flex items-center gap-3 text-sm text-red-800">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="cursor-pointer rounded-full bg-red-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-800"
            >
              Spróbuj ponownie
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="mt-8 flex items-center justify-center gap-2 py-12 text-sm text-[#7A685F]">
            <Loader2 className="h-5 w-5 animate-spin text-[#A66E5D]" />
            <span>Ładowanie usług...</span>
          </div>
        )}

        {/* Paginated Services Grid */}
        {!isLoading && !errorMessage && (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {services.map((service) => {
              const isSelected = selectedServiceIds.includes(service.id)
              return (
                <motion.article
                  layout
                  key={service.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className={`flex flex-col justify-between rounded-3xl border p-6 transition-all duration-300 ${
                    isSelected
                      ? 'border-[#A66E5D] bg-[#FFFDFB] shadow-lg shadow-[#A66E5D]/10 ring-1 ring-[#A66E5D]/30'
                      : 'border-[#EAE0D7] bg-white/95 hover:border-[#D5BFB0] hover:shadow-md'
                  }`}
                >
                  <div>
                    {service.image && (
                      <div className="mb-4 overflow-hidden rounded-2xl bg-[#F6EFE8]">
                        <img
                          src={service.image}
                          alt={service.name}
                          loading="lazy"
                          className="h-44 w-full object-cover transition-transform duration-500 hover:scale-105"
                        />
                      </div>
                    )}
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        {service.badge && (
                          <span className="rounded-full bg-[#F5E7DF] px-2.5 py-0.5 text-[11px] font-semibold text-[#945C4B]">
                            {service.badge}
                          </span>
                        )}
                      </div>
                      <span className="font-display shrink-0 text-2xl font-semibold text-[#2A221E]">
                        {service.price} zł
                      </span>
                    </div>

                    <h2 className="font-display mt-3.5 text-2xl font-semibold leading-snug text-[#2A221E]">
                      {service.name}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#6B5B53]">
                      {service.shortDesc}
                    </p>

                    {service.highlights?.length > 0 && (
                      <ul className="mt-4 flex flex-wrap gap-1.5">
                        {service.highlights.map((item) => (
                          <li
                            key={item}
                            className="rounded-lg bg-[#FAF7F4] px-2.5 py-1 text-xs text-[#726159]"
                          >
                            • {item}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#F0E7DF] pt-4">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7A685F]">
                      <Clock className="h-3.5 w-3.5 text-[#C88F7D]" />
                      {service.duration} min
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailServiceId(service.id)}
                        title="Szczegóły usługi"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E4D7CD] bg-[#FAF7F4] px-3 py-2 text-xs font-semibold text-[#5F5049] transition-colors hover:border-[#A66E5D] hover:text-[#2A221E]"
                      >
                        <Eye className="h-3.5 w-3.5 text-[#A66E5D]" />
                        <span>Szczegóły</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleService(service.id)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all ${
                          isSelected
                            ? 'bg-[#A66E5D] text-white'
                            : 'border border-[#D9C7BA] bg-white text-[#2A221E] hover:bg-[#F3ECE5]'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Dodano
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Wybierz
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onQuickBookService(service)}
                        className="cursor-pointer rounded-full bg-[#2A221E] px-3.5 py-2 text-xs font-medium text-[#FAF7F4] transition-colors hover:bg-[#3E322C]"
                      >
                        Rezerwuj
                      </button>
                    </div>
                  </div>
                </motion.article>
              )
            })}
          </div>
        )}

        {!isLoading && !errorMessage && services.length === 0 && (
          <div className="mt-10 rounded-3xl border border-dashed border-[#DCCBC0] bg-white/70 p-10 text-center">
            <p className="text-base font-medium text-[#2A221E]">
              Nie znaleziono usług spełniających wybrane kryteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all')
                setSearchQuery('')
                setSortBy('default')
                setCurrentPage(1)
              }}
              className="mt-3 cursor-pointer text-sm font-semibold text-[#A66E5D] underline underline-offset-4"
            >
              Wyczyść filtry
            </button>
          </div>
        )}

        {!isLoading && !errorMessage && (
          <Pagination
            currentPage={pagination.page}
            totalItems={pagination.total}
            pageSize={pagination.limit}
            onPageChange={(page) => {
              setCurrentPage(page)
              window.scrollTo({ top: 180, behavior: 'smooth' })
            }}
            itemLabel="usług"
          />
        )}

        {selectedTotals.count > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 flex flex-col items-center justify-between gap-4 rounded-3xl bg-[#2A221E] p-5 text-[#FAF7F4] shadow-xl sm:flex-row sm:px-7"
          >
            <div>
              <p className="text-xs uppercase tracking-widest text-[#E7C6B9]">
                Twój wybrany zestaw ({selectedTotals.count}{' '}
                {selectedTotals.count === 1 ? 'usługa' : 'usługi'})
              </p>
              <p className="mt-1 text-lg font-semibold">
                Razem: {selectedTotals.price} zł · szacowany czas{' '}
                {selectedTotals.duration} min
              </p>
            </div>
            <button
              type="button"
              onClick={onGoToBooking}
              className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#E7C6B9] px-6 py-3 text-sm font-semibold text-[#2A221E] transition-colors hover:bg-[#F3D8CD]"
            >
              <span>Przejdź do strony rezerwacji</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </motion.div>
        )}
        <ServiceDetailModal
          serviceId={detailServiceId}
          isSelected={
            detailServiceId !== null &&
            selectedServiceIds.includes(detailServiceId)
          }
          onClose={() => setDetailServiceId(null)}
          onToggleService={onToggleService}
          onQuickBookService={onQuickBookService}
        />
      </div>
    </section>
  )
}
