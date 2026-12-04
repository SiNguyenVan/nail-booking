import { useState, useMemo, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
  Check,
  CheckCircle2,
  X,
  Phone,
  Loader2,
  AlertCircle,
  Eye,
} from 'lucide-react'
import { fetchAppointmentCalendarSummary } from '../../api/appointment.api'

const WEEKDAYS_PL = ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Nd']

const STATUS_ORDER = [
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'NO_SHOW',
]

const STATUS_DOT = {
  PENDING: { cls: 'bg-[#D98E2B]', label: 'Oczekujące' },
  CONFIRMED: { cls: 'bg-[#2F6B43]', label: 'Potwierdzone' },
  IN_PROGRESS: { cls: 'bg-[#2B59A2]', label: 'W trakcie' },
  COMPLETED: { cls: 'bg-[#8C7A70]', label: 'Zakończone' },
  CANCELLED: { cls: 'bg-[#C4514B]', label: 'Anulowane' },
  NO_SHOW: { cls: 'bg-[#8E3B59]', label: 'Nieobecność' },
}

const STATUS_BADGE = {
  pending: { label: 'Oczekująca', cls: 'bg-[#FDF3E3] text-[#9A6318]' },
  confirmed: { label: 'Potwierdzona', cls: 'bg-[#E9F3EC] text-[#2F6B43]' },
  in_progress: { label: 'W trakcie', cls: 'bg-[#E8F0FE] text-[#2B59A2]' },
  completed: { label: 'Zakończona', cls: 'bg-[#EFECE9] text-[#574B44]' },
  cancelled: { label: 'Anulowana', cls: 'bg-[#FBECEB] text-[#A23B35]' },
  no_show: { label: 'Nieobecność', cls: 'bg-[#F6E8EE] text-[#8E3B59]' },
}

function toIsoDate(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, '0')
  const d = String(day).padStart(2, '0')
  return `${year}-${m}-${d}`
}

function toYearMonth(year, monthIndex) {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`
}

function formatFullPolishDate(iso) {
  if (!iso) return 'Wszystkie dni'
  const [y, m, d] = iso.split('-').map(Number)
  const dateObj = new Date(y, m - 1, d)
  return new Intl.DateTimeFormat('pl-PL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj)
}

export function AdminBookingsCalendar({
  selectedDate,
  dayBookings = [],
  dayTotal = 0,
  isDayLoading = false,
  dayError = '',
  summaryReloadKey = 0,
  onSelectDate,
  onRetryDay,
  onUpdateBookingStatus,
  onCompleteBooking,
  onViewDetail,
}) {
  const now = new Date()
  const todayIso = toIsoDate(now.getFullYear(), now.getMonth(), now.getDate())

  const [viewYear, setViewYear] = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())
  const [summaryMap, setSummaryMap] = useState({})

  const monthKey = toYearMonth(viewYear, viewMonth)

  // Load count-by-status summary for every day in the viewed month (1 lightweight API call)
  useEffect(() => {
    const controller = new AbortController()

    fetchAppointmentCalendarSummary(monthKey, { signal: controller.signal })
      .then((res) => {
        const nextMap = {}
        for (const day of res.days || []) {
          nextMap[day.date] = day
        }
        setSummaryMap(nextMap)
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.error('Failed to load calendar summary:', err)
        }
      })

    return () => controller.abort()
  }, [monthKey, summaryReloadKey])

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1)
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    const startOffset = (firstDay.getDay() + 6) % 7

    const cells = []
    for (let i = 0; i < startOffset; i++) {
      cells.push({ type: 'empty', key: `empty-${i}` })
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toIsoDate(viewYear, viewMonth, day)
      cells.push({
        type: 'day',
        key: iso,
        day,
        iso,
        summary: summaryMap[iso] || null,
      })
    }
    return cells
  }, [viewYear, viewMonth, summaryMap])

  const monthTitle = useMemo(() => {
    const d = new Date(viewYear, viewMonth, 1)
    return new Intl.DateTimeFormat('pl-PL', {
      month: 'long',
      year: 'numeric',
    }).format(d)
  }, [viewYear, viewMonth])

  const selectedDayRevenue = dayBookings
    .filter((b) => b.status !== 'cancelled' && b.status !== 'no_show')
    .reduce((sum, b) => sum + b.totalPrice, 0)

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1)
      setViewMonth(11)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1)
      setViewMonth(0)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const goToday = () => {
    setViewYear(now.getFullYear())
    setViewMonth(now.getMonth())
    onSelectDate?.(todayIso)
  }

  return (
    <section className="rounded-3xl border border-[#EAE0D7] bg-white p-6 shadow-xs">
      {/* Section Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#F0E7DF] pb-5 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#A66E5D]">
            <CalendarDays className="h-3.5 w-3.5" />
            Widok Kalendarza
          </span>
          <h2 className="font-display mt-1 text-2xl font-semibold text-[#2A221E] sm:text-3xl">
            Kalendarz Rezerwacji
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={goToday}
            className="cursor-pointer rounded-full border border-[#E2D4C9] bg-[#FAF7F4] px-3.5 py-1.5 text-xs font-semibold text-[#2A221E] transition-colors hover:bg-[#F3ECE5]"
          >
            Dziś
          </button>
          <div className="inline-flex items-center gap-1 rounded-full border border-[#E2D4C9] bg-white p-1">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Poprzedni miesiąc"
              className="cursor-pointer rounded-full p-1.5 text-[#5F5049] hover:bg-[#F3ECE5]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[135px] text-center text-xs font-semibold capitalize text-[#2A221E]">
              {monthTitle}
            </span>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Następny miesiąc"
              className="cursor-pointer rounded-full p-1.5 text-[#5F5049] hover:bg-[#F3ECE5]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Calendar Grid + Selected Day Agenda */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: Month Calendar */}
        <div className="lg:col-span-7">
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#8C766A]">
            {WEEKDAYS_PL.map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {calendarCells.map((cell) => {
              if (cell.type === 'empty') {
                return <div key={cell.key} className="h-16 sm:h-20" />
              }

              const isToday = cell.iso === todayIso
              const isSelected = cell.iso === selectedDate
              const summary = cell.summary
              const activeCount = summary?.activeCount || 0
              const countsByStatus = summary?.countsByStatus || {}

              // Build colored status dots from count-by-status API
              const statusDots = []
              for (const statusKey of STATUS_ORDER) {
                const count = countsByStatus[statusKey] || 0
                if (count > 0) {
                  statusDots.push({
                    status: statusKey,
                    count,
                    cls: STATUS_DOT[statusKey].cls,
                    label: STATUS_DOT[statusKey].label,
                  })
                }
              }

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => onSelectDate?.(cell.iso)}
                  className={`flex h-16 cursor-pointer flex-col justify-between rounded-2xl border p-2 text-left transition-all sm:h-20 ${
                    isSelected
                      ? 'border-[#2A221E] bg-[#2A221E] text-[#FAF7F4] shadow-sm'
                      : isToday
                        ? 'border-[#A66E5D] bg-[#FFF8F5] text-[#2A221E]'
                        : 'border-[#EFE6DD] bg-[#FAF7F4]/60 text-[#2A221E] hover:border-[#D5BFB0] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">{cell.day}</span>
                    {activeCount > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                          isSelected
                            ? 'bg-[#E7C6B9] text-[#2A221E]'
                            : 'bg-[#EFE2D8] text-[#7A4B3C]'
                        }`}
                      >
                        {activeCount}
                      </span>
                    )}
                  </div>

                  {/* Status Dots with count per status */}
                  <div className="flex flex-wrap items-center gap-1">
                    {statusDots.map((item) => (
                      <span
                        key={item.status}
                        title={`${item.label}: ${item.count}`}
                        className="inline-flex items-center gap-0.5"
                      >
                        <span className={`h-2 w-2 rounded-full ${item.cls}`} />
                        {item.count > 1 && (
                          <span
                            className={`text-[9px] font-bold leading-none ${
                              isSelected ? 'text-[#E7C6B9]' : 'text-[#7A685F]'
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </button>
              )
            })}
          </div>

          {/* Legend */}
          <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-[#7A685F]">
            {STATUS_ORDER.map((statusKey) => (
              <span key={statusKey} className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${STATUS_DOT[statusKey].cls}`} />
                {STATUS_DOT[statusKey].label}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Selected Day Timeline (shares the 1 paginated API result) */}
        <div className="flex flex-col rounded-2xl border border-[#EFE6DD] bg-[#FAF7F4] p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-3 border-b border-[#E8DDD4] pb-3.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A66E5D]">
                Harmonogram dnia
              </p>
              <h3 className="font-display mt-0.5 text-xl font-semibold capitalize text-[#2A221E]">
                {formatFullPolishDate(selectedDate)}
              </h3>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-[#8A776D]">
                Wizyt: {dayTotal}
              </p>
              <p className="font-semibold text-[#2A221E]">
                {selectedDayRevenue} zł
              </p>
            </div>
          </div>

          <div className="mt-4 flex-1 space-y-3">
            {isDayLoading ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFCFC4] bg-white/70 p-6 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-[#A66E5D]" />
                <p className="mt-2 text-xs font-medium text-[#7A685F]">
                  Ładowanie wizyt{selectedDate ? ` z dnia ${selectedDate}` : ''}...
                </p>
              </div>
            ) : dayError ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 p-6 text-center">
                <AlertCircle className="h-6 w-6 text-red-600" />
                <p className="mt-2 text-xs font-medium text-red-800">{dayError}</p>
                {onRetryDay && (
                  <button
                    type="button"
                    onClick={onRetryDay}
                    className="mt-3 cursor-pointer rounded-full bg-red-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
                  >
                    Spróbuj ponownie
                  </button>
                )}
              </div>
            ) : dayBookings.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFCFC4] bg-white/70 p-6 text-center">
                <CalendarDays className="h-7 w-7 text-[#C8B2A6]" />
                <p className="mt-2 text-sm font-medium text-[#2A221E]">
                  Brak wizyt w wybranym dniu
                </p>
                <p className="mt-0.5 text-xs text-[#8A776D]">
                  Kliknij inny dzień z oznaczeniem, aby zobaczyć szczegóły.
                </p>
              </div>
            ) : (
              dayBookings.map((b) => {
                const badge = STATUS_BADGE[b.status] || STATUS_BADGE.pending
                return (
                  <motion.div
                    key={b.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="rounded-2xl border border-[#EAE0D7] bg-white p-4 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#F5E7DF] px-2 py-1 text-xs font-bold text-[#945C4B]">
                          <Clock className="h-3 w-3" />
                          {b.time}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#6D5E57]">
                          {b.id}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="mt-2.5 flex items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-[#2A221E]">
                        {b.clientName}
                      </p>
                      <span className="font-semibold text-[#2A221E]">
                        {b.totalPrice} zł
                      </span>
                    </div>

                    {b.serviceNames.length > 0 && (
                      <p className="mt-0.5 text-xs text-[#5F5049]">
                        {b.serviceNames.join(' + ')}
                      </p>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-[#7A685F]">
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-[#C88F7D]" />
                        {b.stylistName}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3 text-[#C88F7D]" />
                        {b.clientPhone}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#F3EAE2] pt-2.5">
                      {b.rawId && onViewDetail && (
                        <button
                          type="button"
                          onClick={() => onViewDetail(b.rawId)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D8C7BA] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#2A221E] hover:border-[#A66E5D] hover:bg-[#FAF7F4]"
                        >
                          <Eye className="h-3 w-3 text-[#A66E5D]" />
                          Szczegóły
                        </button>
                      )}
                      {(b.status === 'pending' || b.status === 'confirmed') && (
                        <>
                          {b.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateBookingStatus(b.id, 'confirmed')
                              }
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#2A221E] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#3E322C]"
                            >
                              <Check className="h-3 w-3" />
                              Potwierdź
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onCompleteBooking(b.id)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#2F6B43] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#255535]"
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            Zakończ
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBookingStatus(b.id, 'cancelled')
                            }
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#E9D4D2] px-2.5 py-1 text-[11px] font-medium text-[#A23B35] hover:bg-[#FBECEB]"
                          >
                            <X className="h-3 w-3" />
                            Anuluj
                          </button>
                        </>
                      )}
                    </div>
                  </motion.div>
                )
              })
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
