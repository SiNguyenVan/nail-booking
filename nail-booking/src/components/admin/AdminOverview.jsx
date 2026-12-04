import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  TrendingUp,
  CalendarCheck,
  Clock,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Loader2,
  AlertCircle,
} from 'lucide-react'
import { fetchDashboardOverview } from '../../api/dashboard.api'
import { updateAppointmentStatusApi } from '../../api/appointment.api'

const STATUS_META = {
  pending: { label: 'Oczekująca', cls: 'bg-[#FDF3E3] text-[#9A6318]' },
  confirmed: { label: 'Potwierdzona', cls: 'bg-[#E9F3EC] text-[#2F6B43]' },
  in_progress: { label: 'W trakcie', cls: 'bg-[#E8F0FE] text-[#2B59A2]' },
  completed: { label: 'Zakończona', cls: 'bg-[#EFECE9] text-[#574B44]' },
  cancelled: { label: 'Anulowana', cls: 'bg-[#FBECEB] text-[#A23B35]' },
  no_show: { label: 'Nieobecność', cls: 'bg-[#F6E8EE] text-[#8E3B59]' },
}

export function AdminOverview({ onNavigateTab }) {
  const [reloadTick, setReloadTick] = useState(0)
  const [updatingId, setUpdatingId] = useState(null)
  const [actionError, setActionError] = useState('')
  const [result, setResult] = useState({
    key: '',
    data: null,
    error: '',
  })

  const requestKey = String(reloadTick)

  useEffect(() => {
    const controller = new AbortController()

    fetchDashboardOverview({}, { signal: controller.signal })
      .then((data) => {
        setResult({ key: requestKey, data, error: '' })
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setResult({
            key: requestKey,
            data: null,
            error: err.message || 'Nie udało się pobrać danych pulpitu.',
          })
        }
      })

    return () => controller.abort()
  }, [requestKey])

  const isLoading = result.key !== requestKey && !result.data
  const errorMessage = result.key === requestKey ? result.error : ''
  const overview = result.data

  const handleStatusAction = async (booking, nextStatus) => {
    if (!booking.rawId) return
    setActionError('')
    setUpdatingId(booking.rawId)
    try {
      await updateAppointmentStatusApi(booking.rawId, { status: nextStatus })
      setReloadTick((t) => t + 1)
    } catch (err) {
      setActionError(err.message || 'Nie udało się zaktualizować statusu wizyty.')
    } finally {
      setUpdatingId(null)
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm text-[#7A685F]">
        <Loader2 className="h-5 w-5 animate-spin text-[#A66E5D]" />
        <span>Ładowanie pulpitu zarządzania...</span>
      </div>
    )
  }

  if (errorMessage && !overview) {
    return (
      <div className="flex flex-col items-center justify-between gap-3 rounded-3xl border border-red-200 bg-red-50/80 p-6 sm:flex-row">
        <div className="flex items-center gap-2.5 text-sm text-red-800">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
        <button
          type="button"
          onClick={() => setReloadTick((t) => t + 1)}
          className="cursor-pointer rounded-full bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800"
        >
          Spróbuj ponownie
        </button>
      </div>
    )
  }

  if (!overview) return null

  const { kpis: stats, weeklyRevenue, pending, upcoming } = overview
  const maxWeekly = Math.max(
    1,
    ...weeklyRevenue.days.map((d) => d.total || 0)
  )

  const kpis = [
    {
      label: 'Wartość aktywnych wizyt',
      value: `${stats.activeRevenue.toLocaleString('pl-PL')} zł`,
      sub: `Zrealizowano: ${stats.completedRevenue.toLocaleString('pl-PL')} zł`,
      icon: TrendingUp,
      accent: 'bg-[#F5E7DF] text-[#A66E5D]',
    },
    {
      label: 'Aktywne rezerwacje',
      value: String(stats.activeCount),
      sub: `${stats.pendingCount} oczekuje na akceptację`,
      icon: CalendarCheck,
      accent: 'bg-[#E9F3EC] text-[#2F6B43]',
    },
    {
      label: 'Zakończone wizyty',
      value: String(stats.completedCount),
      sub: `Łącznie w systemie: ${stats.totalCount}`,
      icon: CheckCircle2,
      accent: 'bg-[#EFE8F4] text-[#6B4A84]',
    },
    {
      label: 'Średnia wartość wizyty',
      value: `${stats.averageValue.toLocaleString('pl-PL')} zł`,
      sub: 'Wszystkie kategorie zabiegów',
      icon: Sparkles,
      accent: 'bg-[#FDF3E3] text-[#9A6318]',
    },
  ]

  return (
    <div className="space-y-6">
      {actionError && (
        <div className="flex items-center gap-2 rounded-2xl border border-[#E8C2BF] bg-[#FBECEB] px-4 py-3 text-xs font-medium text-[#A23B35]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: idx * 0.05 }}
              className="rounded-3xl border border-[#EAE0D7] bg-white p-5 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#7A685F]">
                  {kpi.label}
                </span>
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.accent}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <p className="font-display mt-3 text-3xl font-semibold text-[#2A221E]">
                {kpi.value}
              </p>
              <p className="mt-1 text-xs text-[#8C7A70]">{kpi.sub}</p>
            </motion.div>
          )
        })}
      </div>

      {/* Chart + Pending Approvals */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-[#EAE0D7] bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-2xl font-semibold text-[#2A221E]">
                Przychód tygodniowy salonu
              </h3>
              <p className="text-xs text-[#7A685F]">
                Zestawienie przychodów z ostatnich 7 dni ({weeklyRevenue.startDate} –{' '}
                {weeklyRevenue.endDate}) w PLN
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium text-[#6D5E57]">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#2A221E]" />
                Manicure &amp; Żel
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#C88F7D]" />
                Pedicure &amp; Pielęgnacja
              </span>
            </div>
          </div>

          <div className="mt-8 grid h-56 grid-cols-7 items-end gap-3 sm:gap-5">
            {weeklyRevenue.days.map((item, idx) => {
              const total = item.total || 0
              const totalHeightPct =
                total > 0 ? Math.max(8, Math.round((total / maxWeekly) * 100)) : 2
              const nailsRatio = total > 0 ? Math.round((item.nails / total) * 100) : 0
              return (
                <div
                  key={item.date}
                  className="group flex h-full flex-col items-center justify-end gap-2"
                >
                  <span className="text-[11px] font-semibold text-[#6D5E57] opacity-0 transition-opacity group-hover:opacity-100">
                    {total} zł
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${totalHeightPct}%` }}
                    transition={{ duration: 0.55, delay: idx * 0.05 }}
                    className="flex w-full max-w-[38px] flex-col overflow-hidden rounded-t-xl bg-[#F3ECE5]"
                  >
                    {total > 0 && (
                      <>
                        <div
                          style={{ height: `${100 - nailsRatio}%` }}
                          className="w-full bg-[#C88F7D]"
                          title={`Pedicure & Pielęgnacja: ${item.spa} zł`}
                        />
                        <div
                          style={{ height: `${nailsRatio}%` }}
                          className="w-full bg-[#2A221E]"
                          title={`Manicure & Żel: ${item.nails} zł`}
                        />
                      </>
                    )}
                  </motion.div>
                  <span
                    title={item.date}
                    className="text-xs font-medium text-[#7A685F]"
                  >
                    {item.day}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Pending Queue */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#EAE0D7] bg-white p-6 shadow-xs lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#2A221E]">
                  Wymagają potwierdzenia
                </h3>
                <p className="text-xs text-[#7A685F]">
                  Nowe zgłoszenia ze strony i telefoniczne
                </p>
              </div>
              <span className="rounded-full bg-[#FDF3E3] px-2.5 py-1 text-xs font-semibold text-[#9A6318]">
                {pending.totalPending}
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {pending.items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E5D7CC] bg-[#FAF7F4] p-6 text-center">
                  <CheckCircle2 className="mx-auto h-7 w-7 text-[#476342]" />
                  <p className="mt-2 text-sm font-medium text-[#2A221E]">
                    Wszystkie wizyty potwierdzone!
                  </p>
                  <p className="text-xs text-[#7A685F]">
                    Brak oczekujących rezerwacji.
                  </p>
                </div>
              ) : (
                pending.items.slice(0, 4).map((b) => {
                  const isBusy = updatingId === b.rawId
                  return (
                    <div
                      key={b.id}
                      className="rounded-2xl border border-[#EFE6DD] bg-[#FAF7F4] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-[#2A221E]">
                            {b.clientName}
                          </p>
                          <p className="text-xs text-[#7A685F]">
                            {b.date} · {b.time} · {b.stylistName}
                          </p>
                        </div>
                        <span className="font-semibold text-[#2A221E]">
                          {b.totalPrice} zł
                        </span>
                      </div>
                      {b.serviceNames.length > 0 && (
                        <p className="mt-1.5 truncate text-xs text-[#5F5049]">
                          {b.serviceNames.join(', ')}
                        </p>
                      )}
                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-[11px] font-medium text-[#7A685F]">
                          {b.duration} min · {b.clientPhone}
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusAction(b, 'CANCELLED')}
                            className="cursor-pointer rounded-full border border-[#E5D5CA] bg-white px-3 py-1 text-[11px] font-medium text-[#A23B35] hover:bg-[#FBECEB] disabled:opacity-60"
                          >
                            Odrzuć
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleStatusAction(b, 'CONFIRMED')}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#2A221E] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#3E322C] disabled:opacity-60"
                          >
                            {isBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                            Potwierdź
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('bookings')}
            className="mt-5 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#DFD1C6] py-2.5 text-xs font-semibold text-[#2A221E] transition-colors hover:bg-[#F3ECE5]"
          >
            <span>Zobacz wszystkie rezerwacje</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Upcoming Schedule Strip */}
      <div className="rounded-3xl border border-[#EAE0D7] bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#2A221E]">
              Najbliższy grafik wizyt
            </h3>
            <p className="text-xs text-[#7A685F]">
              Podgląd najnowszych rezerwacji w salonie
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('bookings')}
            className="cursor-pointer text-xs font-semibold text-[#A66E5D] hover:underline"
          >
            Zarządzaj grafikiem →
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#EFE6DD] text-xs uppercase tracking-wider text-[#8C766A]">
                <th className="pb-3 font-semibold">Kod &amp; Termin</th>
                <th className="pb-3 font-semibold">Klientka</th>
                <th className="pb-3 font-semibold">Usługa</th>
                <th className="pb-3 font-semibold">Stylistka</th>
                <th className="pb-3 font-semibold">Kwota</th>
                <th className="pb-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4ECE5]">
              {upcoming.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-xs text-[#8A776D]"
                  >
                    Brak rezerwacji do wyświetlenia.
                  </td>
                </tr>
              ) : (
                upcoming.map((b) => {
                  const st = STATUS_META[b.status] || STATUS_META.pending
                  return (
                    <tr key={b.id} className="hover:bg-[#FAF7F4]/70">
                      <td className="py-3.5 pr-3">
                        <p className="font-mono text-xs font-semibold text-[#2A221E]">
                          {b.id}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-[#7A685F]">
                          <Clock className="h-3 w-3 text-[#C88F7D]" />
                          {b.date} · {b.time}
                        </p>
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="font-medium text-[#2A221E]">{b.clientName}</p>
                        <p className="text-xs text-[#8A776D]">{b.clientPhone}</p>
                      </td>
                      <td className="max-w-[240px] py-3.5 pr-3">
                        <p className="truncate text-xs font-medium text-[#3F342E]">
                          {b.serviceNames.join(', ') || '—'}
                        </p>
                        <p className="text-[11px] text-[#8A776D]">
                          {b.duration} min
                        </p>
                      </td>
                      <td className="py-3.5 pr-3">
                        <p className="text-xs font-medium text-[#2A221E]">
                          {b.stylistName}
                        </p>
                      </td>
                      <td className="py-3.5 pr-3 font-semibold text-[#2A221E]">
                        {b.totalPrice} zł
                      </td>
                      <td className="py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
