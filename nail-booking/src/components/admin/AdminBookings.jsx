import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import confetti from 'canvas-confetti'
import {
  Search,
  Plus,
  Check,
  X,
  CheckCircle2,
  Clock,
  Phone,
  Sparkles,
  Calendar,
  User,
  Loader2,
  AlertCircle,
  Eye,
} from 'lucide-react'
import { Pagination } from '../Pagination'
import { AdminBookingsCalendar } from './AdminBookingsCalendar'
import { AdminAppointmentDetailModal } from './AdminAppointmentDetailModal'
import {
  fetchAppointments,
  fetchAppointmentStaff,
  createAppointmentApi,
  updateAppointmentStatusApi,
} from '../../api/appointment.api'
import { fetchAllServices } from '../../api/catalog.api'

const BOOKINGS_PAGE_SIZE = 5

const STATUS_FILTERS = [
  { id: 'all', label: 'Wszystkie' },
  { id: 'pending', label: 'Oczekujące' },
  { id: 'confirmed', label: 'Potwierdzone' },
  { id: 'in_progress', label: 'W trakcie' },
  { id: 'completed', label: 'Zakończone' },
  { id: 'cancelled', label: 'Anulowane' },
  { id: 'no_show', label: 'Nieobecność' },
]

const STATUS_BADGE = {
  pending: { label: 'Oczekująca', cls: 'bg-[#FDF3E3] text-[#9A6318]' },
  confirmed: { label: 'Potwierdzona', cls: 'bg-[#E9F3EC] text-[#2F6B43]' },
  in_progress: { label: 'W trakcie', cls: 'bg-[#E8F0FE] text-[#2B59A2]' },
  completed: { label: 'Zakończona', cls: 'bg-[#EFECE9] text-[#574B44]' },
  cancelled: { label: 'Anulowana', cls: 'bg-[#FBECEB] text-[#A23B35]' },
  no_show: { label: 'Nieobecność', cls: 'bg-[#F6E8EE] text-[#8E3B59]' },
}

export function AdminBookings() {
  const todayIso = new Date().toISOString().split('T')[0]

  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [dateFilter, setDateFilter] = useState(todayIso)
  const [staffFilter, setStaffFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [reloadTick, setReloadTick] = useState(0)
  const [showManualModal, setShowManualModal] = useState(false)
  const [detailAppointmentId, setDetailAppointmentId] = useState(null)

  const [staffList, setStaffList] = useState([])
  const [allServices, setAllServices] = useState([])
  const [manualError, setManualError] = useState('')
  const [isCreatingManual, setIsCreatingManual] = useState(false)
  const [appointmentsResult, setAppointmentsResult] = useState({
    key: '',
    data: [],
    pagination: {
      page: 1,
      limit: BOOKINGS_PAGE_SIZE,
      total: 0,
      totalPages: 1,
      hasNext: false,
      hasPrev: false,
    },
    error: '',
  })

  const [clientName, setClientName] = useState('')
  const [clientPhone, setClientPhone] = useState('+48')
  const [clientEmail, setClientEmail] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [stylistId, setStylistId] = useState('')
  const [date, setDate] = useState(todayIso)
  const [time, setTime] = useState('15:00')
  const [notes, setNotes] = useState('')

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  // Load real active staff list once on mount
  useEffect(() => {
    const controller = new AbortController()

    fetchAppointmentStaff({ signal: controller.signal })
      .then((items) => {
        setStaffList(items)
        if (items.length > 0) {
          setStylistId((prev) => prev || String(items[0].id))
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('Failed to load staff:', err)
        }
      })

    return () => controller.abort()
  }, [])

  // Load real services when opening manual booking modal
  useEffect(() => {
    if (!showManualModal || allServices.length > 0) return
    const controller = new AbortController()
    fetchAllServices({ signal: controller.signal })
      .then((items) => {
        setAllServices(items)
        if (items.length > 0) {
          setServiceId((prev) => prev || String(items[0].id))
        }
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('Failed to load services:', err)
        }
      })
    return () => controller.abort()
  }, [showManualModal, allServices.length])

  const requestKey = `${debouncedSearch}|${dateFilter}|${staffFilter}|${statusFilter}|${currentPage}|${reloadTick}`

  // Load paginated & filtered appointments from BE
  useEffect(() => {
    const controller = new AbortController()

    fetchAppointments(
      {
        page: currentPage,
        limit: BOOKINGS_PAGE_SIZE,
        q: debouncedSearch,
        date: dateFilter,
        staffId: staffFilter,
        status: statusFilter === 'all' ? '' : statusFilter.toUpperCase(),
        sortBy: 'start_at',
        sortOrder: 'desc',
      },
      { signal: controller.signal }
    )
      .then((res) => {
        setAppointmentsResult({
          key: requestKey,
          data: res.data,
          pagination: res.pagination,
          error: '',
        })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setAppointmentsResult((prev) => ({
            ...prev,
            key: requestKey,
            error: err.message || 'Nie udało się pobrać listy rezerwacji.',
          }))
        }
      })

    return () => controller.abort()
  }, [debouncedSearch, dateFilter, staffFilter, statusFilter, currentPage, requestKey])

  const isLoading = appointmentsResult.key !== requestKey
  const errorMessage = appointmentsResult.key === requestKey ? appointmentsResult.error : ''
  const paginated = appointmentsResult.data
  const pagination = appointmentsResult.pagination

  const handleLocalStatusChange = async (id, nextStatus) => {
    const match = paginated.find((b) => b.id === id)
    const rawId = match?.rawId ?? Number(String(id).replace('APT-', ''))
    if (!Number.isInteger(rawId) || rawId < 1) return

    try {
      await updateAppointmentStatusApi(rawId, { status: nextStatus.toUpperCase() })
      setReloadTick((t) => t + 1)
    } catch (err) {
      console.error('Failed to update appointment status:', err)
    }
  }

  const handleCompleteWithCelebration = async (id) => {
    await handleLocalStatusChange(id, 'completed')
    confetti({
      particleCount: 45,
      spread: 55,
      origin: { y: 0.7 },
      colors: ['#E7C6B9', '#C88F7D', '#C6A26B', '#2A221E'],
    })
  }

  const handleCreateManual = async (e) => {
    e.preventDefault()
    setManualError('')
    setIsCreatingManual(true)
    try {
      await createAppointmentApi({
        staff_ids: [Number(stylistId)],
        service_ids: [Number(serviceId)],
        customer_name: clientName.trim(),
        customer_phone: clientPhone.trim(),
        customer_email: clientEmail.trim(),
        date,
        time,
        note: notes.trim() || null,
      })
      setShowManualModal(false)
      setClientName('')
      setClientPhone('+48')
      setClientEmail('')
      setNotes('')
      setDateFilter(date)
      setCurrentPage(1)
      setReloadTick((t) => t + 1)
    } catch (err) {
      setManualError(err.message || 'Nie udało się utworzyć wizyty.')
    } finally {
      setIsCreatingManual(false)
    }
  }

  const hasActiveFilters =
    Boolean(search.trim()) ||
    Boolean(dateFilter) ||
    Boolean(staffFilter) ||
    statusFilter !== 'all'

  return (
    <div className="space-y-8">
      {/* Section 1: Reservation Calendar View (1 summary API + shares 1 paginated day API) */}
      <AdminBookingsCalendar
        selectedDate={dateFilter}
        dayBookings={paginated}
        dayTotal={pagination.total}
        isDayLoading={isLoading}
        dayError={errorMessage}
        summaryReloadKey={reloadTick}
        onSelectDate={(iso) => {
          setDateFilter(iso)
          setCurrentPage(1)
        }}
        onRetryDay={() => setReloadTick((t) => t + 1)}
        onUpdateBookingStatus={handleLocalStatusChange}
        onCompleteBooking={handleCompleteWithCelebration}
        onViewDetail={(rawId) => setDetailAppointmentId(rawId)}
      />

      {/* Section 2: Paginated Bookings List */}
      <div className="space-y-5">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A66E5D]">
            Lista Zamówień
          </span>
          <h2 className="font-display mt-0.5 text-2xl font-semibold text-[#2A221E]">
            Wszystkie Rezerwacje ({pagination.total})
          </h2>
        </div>

        {/* Toolbar */}
        <div className="flex flex-col gap-4 rounded-3xl border border-[#EAE0D7] bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(f.id)
                    setCurrentPage(1)
                  }}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    statusFilter === f.id
                      ? 'bg-[#2A221E] text-[#FAF7F4]'
                      : 'bg-[#FAF7F4] text-[#6D5E57] hover:bg-[#F3ECE5]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowManualModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#A66E5D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#8E5B4B]"
            >
              <Plus className="h-4 w-4" />
              <span>Dodaj wizytę</span>
            </button>
          </div>

          {/* Filter by Name, Date, Staff */}
          <div className="flex flex-wrap items-center gap-2.5 border-t border-[#F0E7DF] pt-4">
            <div className="relative min-w-[210px] flex-1 sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B887D]" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Szukaj po nazwisku, telefonie..."
                className="w-full rounded-full border border-[#E4D7CD] bg-[#FAF7F4] py-2 pl-9 pr-4 text-xs text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
              />
            </div>

            <div className="relative inline-flex items-center">
              <Calendar className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#9B887D]" />
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value)
                  setCurrentPage(1)
                }}
                aria-label="Filtruj według daty"
                className="rounded-full border border-[#E4D7CD] bg-[#FAF7F4] py-2 pl-9 pr-3 text-xs text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
              />
            </div>

            <div className="relative inline-flex items-center">
              <User className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-[#9B887D]" />
              <select
                value={staffFilter}
                onChange={(e) => {
                  setStaffFilter(e.target.value)
                  setCurrentPage(1)
                }}
                aria-label="Filtruj według pracownika"
                className="rounded-full border border-[#E4D7CD] bg-[#FAF7F4] py-2 pl-9 pr-7 text-xs font-medium text-[#2A221E] focus:border-[#A66E5D] focus:outline-none"
              >
                <option value="">Wszyscy pracownicy</option>
                {staffList.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setDateFilter('')
                  setStaffFilter('')
                  setStatusFilter('all')
                  setCurrentPage(1)
                }}
                className="cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold text-[#A66E5D] hover:bg-[#FAF7F4]"
              >
                Wyczyść filtry
              </button>
            )}
          </div>
        </div>

        {/* Error State */}
        {errorMessage && (
          <div className="flex flex-col items-center justify-between gap-3 rounded-3xl border border-red-200 bg-red-50/80 p-5 sm:flex-row">
            <div className="flex items-center gap-2.5 text-xs font-medium text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setReloadTick((t) => t + 1)}
              className="cursor-pointer rounded-full bg-red-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
            >
              Spróbuj ponownie
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#7A685F]">
            <Loader2 className="h-5 w-5 animate-spin text-[#A66E5D]" />
            <span>Ładowanie rezerwacji...</span>
          </div>
        )}

        {/* Bookings List */}
        {!isLoading && !errorMessage && (
          <div className="grid gap-4">
            {paginated.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#DFCFC4] bg-white p-12 text-center">
                <p className="text-sm font-medium text-[#2A221E]">
                  Brak rezerwacji pasujących do filtrów.
                </p>
              </div>
            ) : (
              paginated.map((b) => {
                const badge = STATUS_BADGE[b.status] || STATUS_BADGE.pending
                return (
                  <motion.div
                    layout
                    key={b.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-3xl border border-[#EAE0D7] bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#2A221E]">
                            {b.id}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                          <span className="text-[11px] text-[#9A877D]">
                            Dodano: {b.createdAt}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                          <h4 className="font-display text-2xl font-semibold text-[#2A221E]">
                            {b.clientName}
                          </h4>
                          <span className="inline-flex items-center gap-1 text-xs text-[#6D5E57]">
                            <Phone className="h-3 w-3 text-[#C88F7D]" />
                            {b.clientPhone}
                          </span>
                        </div>

                        {b.serviceNames.length > 0 && (
                          <p className="text-sm font-medium text-[#4A3D36]">
                            {b.serviceNames.join(' + ')}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-[#7A685F]">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#C88F7D]" />
                            {b.date} o {b.time}
                            {b.endTime ? `–${b.endTime}` : ''} ({b.duration} min)
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Sparkles className="h-3.5 w-3.5 text-[#C88F7D]" />
                            Stylistka:{' '}
                            <strong className="text-[#2A221E]">{b.stylistName}</strong>
                          </span>
                        </div>

                        {b.notes && (
                          <p className="mt-1 rounded-xl bg-[#FAF7F4] px-3 py-1.5 text-xs text-[#6D5E57]">
                            Notatka: {b.notes}
                          </p>
                        )}
                        {b.cancelReason && (
                          <p className="mt-1 rounded-xl bg-[#FBECEB] px-3 py-1.5 text-xs text-[#A23B35]">
                            Powód: {b.cancelReason}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-row items-center justify-between gap-4 border-t border-[#F0E7DF] pt-4 lg:flex-col lg:items-end lg:border-t-0 lg:pt-0">
                        <div className="text-left lg:text-right">
                          <p className="font-display text-2xl font-semibold text-[#2A221E]">
                            {b.totalPrice} zł
                          </p>
                          <p className="text-[11px] text-[#8A776D]">
                            {b.paymentStatus === 'paid'
                              ? 'Opłacona'
                              : 'Płatność w salonie'}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {b.rawId && (
                            <button
                              type="button"
                              onClick={() => setDetailAppointmentId(b.rawId)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D8C7BA] bg-white px-3.5 py-2 text-xs font-semibold text-[#2A221E] hover:border-[#A66E5D] hover:bg-[#FAF7F4]"
                            >
                              <Eye className="h-3.5 w-3.5 text-[#A66E5D]" />
                              Szczegóły
                            </button>
                          )}

                          {b.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => handleLocalStatusChange(b.id, 'confirmed')}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#2A221E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#3E322C]"
                            >
                              <Check className="h-3.5 w-3.5" />
                              Potwierdź
                            </button>
                          )}

                          {(b.status === 'pending' || b.status === 'confirmed') && (
                            <button
                              type="button"
                              onClick={() => handleCompleteWithCelebration(b.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#2F6B43] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#255535]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Zakończ
                            </button>
                          )}

                          {b.status !== 'cancelled' &&
                            b.status !== 'completed' &&
                            b.status !== 'no_show' && (
                              <button
                                type="button"
                                onClick={() => handleLocalStatusChange(b.id, 'cancelled')}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E9D4D2] bg-white px-3 py-2 text-xs font-medium text-[#A23B35] hover:bg-[#FBECEB]"
                              >
                                <X className="h-3.5 w-3.5" />
                                Anuluj
                              </button>
                            )}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )
              })
            )}
          </div>
        )}

        {!isLoading && !errorMessage && (
          <Pagination
            currentPage={pagination.page}
            totalItems={pagination.total}
            pageSize={pagination.limit}
            onPageChange={setCurrentPage}
            itemLabel="rezerwacji"
          />
        )}
      </div>

      {/* Appointment Detail Modal */}
      <AdminAppointmentDetailModal
        appointmentId={detailAppointmentId}
        onClose={() => setDetailAppointmentId(null)}
        onUpdateStatus={handleLocalStatusChange}
        onCompleteBooking={handleCompleteWithCelebration}
      />

      {/* Manual Booking Modal */}
      <AnimatePresence>
        {showManualModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowManualModal(false)}
              className="absolute inset-0 bg-[#2A221E]/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="relative z-10 w-full max-w-lg rounded-3xl border border-[#E7DBD0] bg-[#FAF7F4] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-[#EAE0D7] pb-4">
                <h3 className="font-display text-2xl font-semibold text-[#2A221E]">
                  Dodaj rezerwację (Recepcja)
                </h3>
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="cursor-pointer rounded-full p-1.5 text-[#6D5E57] hover:bg-[#EFE6DD]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {manualError && (
                <div className="mt-4 flex items-center gap-2 rounded-2xl border border-[#E8C2BF] bg-[#FBECEB] px-3.5 py-2.5 text-xs font-medium text-[#A23B35]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{manualError}</span>
                </div>
              )}

              <form onSubmit={handleCreateManual} className="mt-4 space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-[#5F5049]">
                      Imię i nazwisko *
                    </label>
                    <input
                      required
                      value={clientName}
                      onChange={(e) => setClientName(e.target.value)}
                      placeholder="np. Marta Kowalska"
                      className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#5F5049]">
                      Telefon *
                    </label>
                    <input
                      required
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      placeholder="+48600000000"
                      className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5F5049]">
                    Adres e-mail *
                  </label>
                  <input
                    required
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="klientka@example.pl"
                    className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-[#5F5049]">
                      Usługa
                    </label>
                    <select
                      value={serviceId}
                      onChange={(e) => setServiceId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                    >
                      {allServices.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} ({s.price} zł)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#5F5049]">
                      Stylistka
                    </label>
                    <select
                      value={stylistId}
                      onChange={(e) => setStylistId(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                    >
                      {staffList.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-[#5F5049]">
                      Data
                    </label>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-[#5F5049]">
                      Godzina
                    </label>
                    <input
                      type="time"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm focus:border-[#A66E5D] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-[#5F5049]">
                    Notatka
                  </label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Opcjonalne uwagi..."
                    className="mt-1 w-full rounded-xl border border-[#E2D4C9] bg-white px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowManualModal(false)}
                    className="cursor-pointer rounded-full border border-[#DFD1C6] px-4 py-2 text-xs font-semibold text-[#2A221E]"
                  >
                    Anuluj
                  </button>
                  <button
                    type="submit"
                    disabled={isCreatingManual}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#2A221E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#3E322C] disabled:opacity-60"
                  >
                    {isCreatingManual && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    <span>Zapisz wizytę</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}
